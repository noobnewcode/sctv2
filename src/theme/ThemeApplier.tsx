import { useEffect, useState } from 'react'
import type { Settings } from '../lib/types'

// [màu ở chế độ sáng, màu ở chế độ tối]
export const ACCENTS: Record<string, { label: string; l: number[]; d: number[] }> = {
  blue:   { label: 'Xanh dương', l: [37, 99, 235],  d: [96, 165, 250] },
  teal:   { label: 'Xanh ngọc',  l: [13, 148, 136], d: [45, 212, 191] },
  purple: { label: 'Tím',        l: [124, 58, 237], d: [167, 139, 250] },
  pink:   { label: 'Hồng pastel', l: [219, 112, 147], d: [244, 164, 192] },
  orange: { label: 'Cam',        l: [234, 88, 12],  d: [251, 146, 60] },
  green:  { label: 'Xanh lá',    l: [22, 163, 74],  d: [74, 222, 128] },
  red:    { label: 'Đỏ',         l: [220, 38, 38],  d: [248, 113, 113] },
  mono:   { label: 'Đen trắng',  l: [21, 38, 43],   d: [230, 240, 238] },
}

export const FONTS: Record<string, { label: string; family: string; google?: string }> = {
  'be-vietnam': { label: 'Be Vietnam Pro', family: '"Be Vietnam Pro"', google: 'Be+Vietnam+Pro:wght@400;500;700;800' },
  nunito:   { label: 'Nunito (tròn, thân thiện)', family: 'Nunito', google: 'Nunito:wght@400;500;700;800' },
  lexend:   { label: 'Lexend (dễ đọc)', family: 'Lexend', google: 'Lexend:wght@400;500;700;800' },
  quicksand: { label: 'Quicksand (mềm mại)', family: 'Quicksand', google: 'Quicksand:wght@400;500;700' },
  baloo:    { label: 'Baloo 2 (vui nhộn)', family: '"Baloo 2"', google: 'Baloo+2:wght@400;500;700;800' },
  patrick:  { label: 'Patrick Hand (viết tay)', family: '"Patrick Hand"', google: 'Patrick+Hand' },
  merri:    { label: 'Merriweather (có chân)', family: 'Merriweather', google: 'Merriweather:wght@400;700' },
  system:   { label: 'Mặc định của máy', family: 'system-ui' },
}

export const BACKGROUNDS: Record<string, { label: string; css: string }> = {
  none:   { label: 'Mặc định', css: '' },
  aurora: { label: 'Cực quang', css: 'linear-gradient(135deg,#a8edea 0%,#fed6e3 100%)' },
  sunset: { label: 'Hoàng hôn', css: 'linear-gradient(160deg,#ff9a9e 0%,#fecfef 50%,#a18cd1 100%)' },
  ocean:  { label: 'Đại dương', css: 'linear-gradient(160deg,#89f7fe 0%,#66a6ff 100%)' },
  forest: { label: 'Rừng xanh', css: 'linear-gradient(160deg,#d4fc79 0%,#96e6a1 100%)' },
  candy:  { label: 'Kẹo ngọt', css: 'linear-gradient(160deg,#ffecd2 0%,#fcb69f 100%)' },
  night:  { label: 'Đêm sao', css: 'radial-gradient(circle at 20% 10%,#3b4a8a 0%,#141a3a 60%,#0a0d22 100%)' },
}

export const bgKey = (uid: string) => 'sct_bgimg_' + uid

export function loadFont(key: string) {
  const f = FONTS[key]
  if (!f?.google || document.getElementById('font-' + key)) return
  const l = document.createElement('link')
  l.id = 'font-' + key; l.rel = 'stylesheet'
  l.href = `https://fonts.googleapis.com/css2?family=${f.google}&display=swap`
  document.head.appendChild(l)
}

const hexToRgb = (h: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h); if (!m) return [37, 99, 235]
  const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const lum = (c: number[]) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255
export function accentRgb(accent: string, dark: boolean) {
  if (accent.startsWith('custom:')) { const c = hexToRgb(accent.slice(7)); return dark ? c.map(v => Math.round(v + (255 - v) * 0.3)) : c }
  const a = ACCENTS[accent] ?? ACCENTS.blue
  return dark ? a.d : a.l
}

export function ThemeApplier({ settings, uid }: { settings: Settings; uid?: string }) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const h = () => setTick(t => t + 1)
    addEventListener('sct-bg', h); return () => removeEventListener('sct-bg', h)
  }, [])
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = settings.themeMode === 'dark' || (settings.themeMode === 'system' && mq.matches), r = document.documentElement
      r.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0F1B1E' : '#EEF3F2')
      const a = accentRgb(settings.accent, dark)
      r.style.setProperty('--accent', a.join(' '))
      r.style.setProperty('--accent-fg', lum(a) > 0.6 ? '15 27 30' : '255 255 255')
      r.style.setProperty('--radius', settings.radius + 'px')
      r.style.setProperty('--pad', settings.density === 'compact' ? '12px' : '18px')
      r.style.fontSize = (settings.fontScale || 100) + '%'
      const key = FONTS[settings.font] ? settings.font : 'be-vietnam'
      loadFont(key); document.body.style.fontFamily = `${FONTS[key].family}, system-ui, sans-serif`

      let el = document.getElementById('app-bg') as HTMLDivElement | null
      if (!el) {
        el = document.createElement('div'); el.id = 'app-bg'
        el.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none'; document.body.prepend(el)
      }
      let img = ''
      if (settings.background === 'custom' && uid) {
        try { const d = localStorage.getItem(bgKey(uid)); if (d) img = `url("${d}")` } catch { /* bỏ qua */ }
      } else img = BACKGROUNDS[settings.background]?.css ?? ''
      if (img) {
        const o = `rgb(var(--bg) / ${(settings.bgDim ?? 35) / 100})`
        el.style.background = `linear-gradient(${o},${o}), ${img}`
        el.style.backgroundSize = 'cover'; el.style.backgroundPosition = 'center'
      } else el.style.background = ''
    }
    apply(); mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [settings, uid, tick])
  return null
}
