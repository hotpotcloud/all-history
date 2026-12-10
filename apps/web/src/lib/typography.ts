/** 竖排版式的度量：正文渲染与纸页尺寸必须用同一套算法，否则会切半列 */
import { PAGE, READER } from './constants';

/** 竖排字号：窄屏会把用户偏好钳到上限，但不改写偏好本身 */
export function vFontSize(colSize: number, compact: boolean) {
  return compact ? Math.min(colSize, READER.colMobileMax) : colSize;
}

/** 竖排列宽 = 字号 × 行高，也是界行周期 */
export function vColPx(colSize: number, lineHeight: number, compact: boolean) {
  return Math.round(vFontSize(colSize, compact) * lineHeight);
}

/** 每叶列数按视口宽度分三档 */
export function vCols(vw: number) {
  if (vw < 700) return PAGE.colsNarrow;
  if (vw < 1100) return PAGE.colsMid;
  return PAGE.colsWide;
}

/** 纸页总宽 = 整数列 + 两侧页边 */
export function vPaperW(colPx: number, cols: number) {
  return cols * colPx + PAGE.gutter * 2;
}