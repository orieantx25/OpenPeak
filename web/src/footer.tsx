import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { canMove } from './motion.tsx'
import { SITE } from './site.ts'
import { Arrow } from './ui.tsx'

const LINKS = [['/companies', 'Companies'], ['/startups', 'Startups'], ['/your-company', 'Analyse your company'], ['/articles', 'Articles'], ['/method', 'Method and sources']]
const clear = (g: CanvasRenderingContext2D) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore() }

/** The site name as empty letters. The border draws itself when first seen, then a light follows the pointer along it. */
function Name() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current, g = cv?.getContext('2d'); if (!cv || !g) return
    const layer = () => document.createElement('canvas').getContext('2d')!, base = layer(), lit = layer(), spot = layer(), all = [g, base, lit, spot]
    const START = 2200, SWEEP = 1500 // how long the border takes to draw, then how long the light takes to cross it, in ms
    let W = 0, H = 0, size = 0, line = 2, words: [string, number][] = [], frame = 0, last = 0, clock = canMove() ? -1 : START + SWEEP, live = true, over = false, px = 0, py = 0, x = 0, y = 0, glow = 0
    /** Strokes the letters, then clears their insides, so overlapping shapes in the typeface leave no lines behind. */
    const border = (c: CanvasRenderingContext2D, width: number, paint: CanvasGradient, dash?: number) => {
      c.lineWidth = width * 2; c.lineJoin = 'round'; c.strokeStyle = paint; c.setLineDash(dash === undefined ? [] : [dash, 1e5])
      for (const [t, ty] of words) c.strokeText(t, W / 2, ty)
      c.shadowBlur = 0; c.globalCompositeOperation = 'destination-out'; for (const [t, ty] of words) c.fillText(t, W / 2, ty); c.globalCompositeOperation = 'source-over'
    }
    const sky = (c: CanvasRenderingContext2D) => { const f = c.createLinearGradient(0, 0, 0, H); ([[0, '#fff7e6'], [0.24, '#ffb21f'], [0.55, '#f0476f'], [0.95, '#8f89ff']] as const).forEach(([o, h]) => f.addColorStop(o, h)); return f }
    const light = (lx: number, ly: number, r: number, power: number) => {
      if (power < 0.01) return; clear(spot); spot.globalCompositeOperation = 'source-over'; spot.drawImage(lit.canvas, 0, 0, W, H); spot.globalCompositeOperation = 'destination-in'
      const m = spot.createRadialGradient(lx, ly, 0, lx, ly, r); m.addColorStop(0, '#000'); m.addColorStop(0.35, '#000c'); m.addColorStop(1, '#0000'); spot.fillStyle = m; spot.fillRect(0, 0, W, H)
      g.globalAlpha = power; g.drawImage(spot.canvas, 0, 0, W, H); g.globalAlpha = 1
    }
    const draw = () => {
      clear(g); if (clock < 0) return
      const t = clock / START
      if (t < 1) border(g, line, sky(g), t ** 1.3 * size * 4.8); else g.drawImage(base.canvas, 0, 0, W, H)
      const s = (clock - START) / SWEEP; if (s > 0 && s < 1) light((s * 1.4 - 0.2) * W, H * 0.45, size * 0.8, Math.sin(s * Math.PI))
      light(x, y, Math.max(130, size * 0.85), glow)
    }
    const tick = (now: number) => {
      frame = 0; const ms = Math.min(50, now - (last || now)); last = now; clock = Math.min(START + SWEEP, clock + ms)
      const k = 1 - Math.exp(-ms / 90); x += (px - x) * k; y += (py - y) * k; glow += ((over ? 1 : 0) - glow) * (1 - Math.exp(-ms / 220))
      draw(); const still = clock >= START + SWEEP && Math.hypot(px - x, py - y) < 0.3 && Math.abs((over ? 1 : 0) - glow) < 0.005
      if (!still && live) frame = requestAnimationFrame(tick); else last = 0
    }
    const wake = () => { frame ||= requestAnimationFrame(tick) }
    const build = () => {
      const w = cv.clientWidth; if (!w || w === W) return; W = w
      // A phone gets one word on each line, so the letters stay big.
      const lines = W < 640 ? SITE.name.split(' ') : [SITE.name], face = (c: CanvasRenderingContext2D, n: number) => { c.font = `800 ${n}px "Archivo Variable",system-ui,sans-serif`; if ('fontStretch' in c) c.fontStretch = 'semi-condensed'; c.textAlign = 'center' }
      face(g, 100); size = Math.min(W < 640 ? 260 : 420, (100 * W * 0.95) / Math.max(...lines.map((l) => g.measureText(l).width))); line = Math.max(1.5, size / 110)
      const step = size * 0.92, top = size * 0.84, scale = Math.min(2, devicePixelRatio || 1); words = lines.map((l, i) => [l, top + i * step]); H = Math.round(top + (lines.length - 1) * step + size * 0.11)
      cv.style.height = `${H}px`; for (const c of all) { c.canvas.width = W * scale; c.canvas.height = H * scale; c.setTransform(scale, 0, 0, scale, 0, 0); face(c, size) }
      border(base, line, sky(base)); const warm = lit.createLinearGradient(0, 0, 0, H); warm.addColorStop(0, '#fffdf6'); warm.addColorStop(1, '#ffc24a')
      lit.shadowColor = '#ffb21f'; lit.shadowBlur = size * 0.11 * scale; border(lit, line * 2.1, warm); draw()
    }
    const ro = new ResizeObserver(build), io = new IntersectionObserver(([e]) => { if (!e.isIntersecting || !W) return; io.disconnect(); if (clock < 0) { clock = 0; wake() } }, { threshold: 0.35 })
    // The letters are measured in the site's own typeface, so wait for it.
    void Promise.resolve(document.fonts?.load('800 100px "Archivo Variable"')).catch(() => {}).then(() => { if (!live) return; build(); ro.observe(cv); io.observe(cv) })
    const move = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top; if (!over && glow < 0.05) { x = px; y = py } over = true; if (clock >= 0) wake() }, leave = () => { over = false; if (clock >= 0) wake() }
    const on = [['pointerdown', move], ['pointermove', move], ['pointerleave', leave], ['pointercancel', leave]] as const
    if (canMove()) on.forEach(([n, f]) => cv.addEventListener(n, f))
    return () => { live = false; cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); on.forEach(([n, f]) => cv.removeEventListener(n, f)) }
  }, [])
  return <canvas ref={ref} aria-hidden="true" className="relative block w-full h-[30vw]" />
}

export function Footer() {
  const link = 'inline-flex items-center min-h-11 hover:text-[#ffb21f] transition-colors'
  return <footer className="on-colour relative overflow-hidden bg-night text-onnight">
    <div className="absolute inset-x-0 bottom-0 h-[30rem] max-h-[70%]" style={{ background: 'radial-gradient(60% 85% at 50% 100%,#d81e5b66,#4a42d04d 48%,transparent 78%)' }} aria-hidden="true" />
    <div className="wrap relative pt-12 sm:pt-14">
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
        <Link to="/" className="poster text-3xl flex items-center gap-3 min-h-11"><svg width="38" height="38" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#4a42d0" /><circle cx="22" cy="10" r="4" fill="#ffb21f" /><path d="M2 27 12 10l6 9 3-4 9 12z" fill="#fff7e6" /></svg>{SITE.name}</Link>
        <nav aria-label="Footer" className="max-xl:order-3 max-xl:w-full"><ul className="flex flex-wrap gap-x-8 font-semibold">{LINKS.map(([to, l]) => <li key={to}><Link className={link} to={to}>{l}</Link></li>)}</ul></nav>
        <a className="inline-flex items-center gap-3 min-h-12 px-6 rounded-full bg-[#ffb21f] text-[#170f3d] font-semibold hover:bg-[#fff7e6] transition-colors" href={SITE.briefUrl}>Contact us <Arrow /></a>
      </div>
      <p className="mt-8 pt-8 border-t-2 border-onnight/15 text-sm leading-relaxed max-w-none text-pretty opacity-85">Research and education only, not investment, legal or restructuring advice. Figures come from published company reports and can contain errors, so check the linked source before relying on one.</p>
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-1 mt-5 text-sm"><p>© 2026 <a className="link" href={SITE.ownerUrl}>{SITE.owner}</a></p><ul className="flex gap-x-7"><li><Link className={link} to="/privacy">Privacy</Link></li><li><Link className={link} to="/terms">Terms of use</Link></li></ul></div>
    </div>
    <div className="relative max-w-[1500px] mx-auto px-3 pt-10 sm:pt-14"><Name /></div>
  </footer>
}
