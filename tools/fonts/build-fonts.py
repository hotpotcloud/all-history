#!/usr/bin/env python3
"""
把开源中文字体切成两片自托管 woff2：常用（GB2312 一级 3755 字）+ 扩展（二级 3008 字）。

为什么不用 fontsource 的整包：
- 思源宋体整包 1.5 MB，一次全下；霞鹜文楷整包 8.8 MB（含 4.6 万字），更不该整下。
- 阅读场景 99% 的字落在 GB2312 一级，先只下 600 KB 左右的首片，剩下的等真的读到生僻字再拉。

用法（在仓库根目录）：
    python tools/fonts/build-fonts.py

输入取 node_modules 里的 fontsource 包，输出到 apps/web/public/fonts/ 并重写
apps/web/src/styles/fonts.css（含按实际子集算出的 unicode-range）。
"""
from __future__ import annotations

import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "apps" / "web" / "public" / "fonts"
CSS_OUT = ROOT / "apps" / "web" / "src" / "styles" / "fonts.css"

# 字体源：家族名、源文件、输出前缀、是否出扩展片
# 扩展片（GB2312 二级）只给正文用的字族做；标题用的粗/细字面只出常用片。
SOURCES = [
    {
        "family": "Quanshi Song",
        "file": ROOT / "node_modules/@fontsource/noto-serif-sc/files/noto-serif-sc-chinese-simplified-400-normal.woff2",
        "prefix": "song",
        "ext": True,
    },
    {
        "family": "Quanshi Song Bold",
        "file": ROOT / "node_modules/@fontsource/noto-serif-sc/files/noto-serif-sc-chinese-simplified-700-normal.woff2",
        "prefix": "songb",
        "ext": False,
    },
    {
        "family": "Quanshi Kai",
        "file": ROOT / "node_modules/@fontsource/lxgw-wenkai/files/lxgw-wenkai-latin-500-normal.woff2",
        "prefix": "kai",
        "ext": True,
    },
    {
        "family": "Quanshi Kai Light",
        "file": ROOT / "node_modules/@fontsource/lxgw-wenkai/files/lxgw-wenkai-latin-300-normal.woff2",
        "prefix": "kail",
        "ext": False,
    },
    {
        "family": "Quanshi Hei",
        "file": ROOT / "node_modules/@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-400-normal.woff2",
        "prefix": "hei",
        "ext": True,
    },
]

# 标点与符号：古籍正文离不开，逐片都要带
PUNCT = "，。、；：？！“”‘’（）《》〈〉【】〔〕—…·．　"
ASCII = "".join(chr(c) for c in range(0x20, 0x7F))


def gb2312_chars(level: int) -> list[str]:
    """level=1 取 GB2312 一级汉字（区位 16–55），level=2 取二级（56–87）"""
    lo_hi, hi_hi = (0xB0, 0xD7) if level == 1 else (0xD8, 0xF7)
    out: list[str] = []
    for hi in range(lo_hi, hi_hi + 1):
        for lo in range(0xA1, 0xFF):
            try:
                ch = bytes([hi, lo]).decode("gb2312")
            except UnicodeDecodeError:
                continue
            if "\u4e00" <= ch <= "\u9fff":
                out.append(ch)
    return out


def ranges(chars: list[str]) -> str:
    """把码点列表压成 unicode-range 文本：连续码点合并成 a-b"""
    pts = sorted({ord(c) for c in chars})
    parts: list[str] = []
    start = prev = pts[0]
    for p in pts[1:]:
        if p == prev + 1:
            prev = p
            continue
        parts.append(f"U+{start:X}" if start == prev else f"U+{start:X}-{prev:X}")
        start = prev = p
    parts.append(f"U+{start:X}" if start == prev else f"U+{start:X}-{prev:X}")
    return ",".join(parts)


def build(src: Path, dst: Path, chars: list[str]) -> int:
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.desubroutinize = True
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True

    font = TTFont(str(src), lazy=False)
    subsetter = subset.Subsetter(options=opts)
    subsetter.populate(text="".join(chars))
    subsetter.subset(font)
    dst.parent.mkdir(parents=True, exist_ok=True)
    font.flavor = "woff2"
    font.save(str(dst))
    size = dst.stat().st_size
    del font
    return size


def main() -> int:
    core = gb2312_chars(1)
    ext = gb2312_chars(2)
    print(f"字表：常用 {len(core)} 字 / 扩展 {len(ext)} 字")

    css_faces: list[str] = [
        "/* 由 tools/fonts/build-fonts.py 生成，勿手改。",
        "   两片分开：常用片先加载，扩展片由 unicode-range 触发。 */",
    ]

    total = 0
    for spec in SOURCES:
        src: Path = spec["file"]
        if not src.exists():
            print(f"跳过：找不到源文件 {src.relative_to(ROOT)}", file=sys.stderr)
            return 1

        packs = [("core", core + list(ASCII) + list(PUNCT))]
        if spec["ext"]:
            packs.append(("ext", ext + list(PUNCT)))
        for name, chars in packs:
            dst = OUT_DIR / f"{spec['prefix']}-{name}.woff2"
            size = build(src, dst, chars)
            total += size
            kb = size / 1024
            print(f"  {dst.name:<18} {kb:7.1f} KB  ({len(chars)} 字)")
            css_faces.append(
                "\n".join(
                    [
                        "@font-face {",
                        f"  font-family: '{spec['family']}';",
                        "  font-style: normal;",
                        "  font-weight: 400;",
                        "  font-display: swap;",
                        f"  src: url('/fonts/{dst.name}') format('woff2');",
                        f"  unicode-range: {ranges(chars)};",
                        "}",
                    ]
                )
            )

    CSS_OUT.parent.mkdir(parents=True, exist_ok=True)
    CSS_OUT.write_text("\n".join(css_faces) + "\n", encoding="utf-8")
    print(f"\n合计 {total / 1024 / 1024:.2f} MB → {OUT_DIR.relative_to(ROOT)}")
    print(f"CSS → {CSS_OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())