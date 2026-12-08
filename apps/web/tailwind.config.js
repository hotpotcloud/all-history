/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#171614',
        ink2: '#4A463C',
        ink3: '#7A7365',
        paper: '#E7DFD0',
        'paper-hi': '#F1EADC',
        'paper-lo': '#D9CFBC',
        indigo: '#1A3244',
        'indigo-deep': '#122435',
        zhu: '#9C2B22',
        /** 深底上用的朱：比 zhu 提亮两档，保证 4.5:1 */
        'zhu-lit': '#D0655A',
        /** 纸面上的次级墨色（替代低透明度） */
        'paper-dim': '#A9B3BC',
        'paper-mute': '#7C8894',
        line: 'rgba(23,22,20,.14)',
        'line-p': 'rgba(231,223,208,.22)'
      },
      fontFamily: {
        serif: ['"Songti SC"', '"SimSun"', '"STSong"', 'Georgia', 'serif'],
        kai: ['"Kaiti SC"', '"KaiTi"', '"STKaiti"', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', '"PingFang SC"', '"Microsoft YaHei"', 'sans-serif']
      },
      boxShadow: {
        book: '0 18px 34px -18px rgba(0,0,0,.72)',
        card: '0 1px 0 rgba(255,255,255,.5), inset 0 0 0 1px rgba(23,22,20,.12)'
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        }
      },
      animation: { 'fade-up': 'fade-up .45s cubic-bezier(.2,.75,.25,1) both' }
    }
  },
  plugins: [require('tailwindcss-animate')]
};