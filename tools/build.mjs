/*
 * Builds every picture the profile README shows, in paradoxe.one's hand:
 * white paper, blue-black ink, one blue, Bricolage, the mascot on its blue flat.
 *
 * GitHub shows an SVG as an <img>, so it can load no font and no outside file.
 * Every word is therefore drawn as path data from the real Bricolage file, and
 * every picture is embedded as a data URI. Each asset has a light and a dark
 * version; the README lets GitHub pick one with <picture>.
 *
 *   cd tools && npm install && npm run build
 *
 * Sources are read from the paradoxe.one checkout next to this repo
 * (override with SITE=/path/to/paradoxe-one).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as fontkit from 'fontkit'
import sharp from 'sharp'

const here = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(here, '..', 'assets')
const SITE = process.env.SITE ?? path.join(here, '..', '..', 'paradoxe-one')

/* ---------- palette (paradoxe-one/DESIGN.md) ---------- */
const THEMES = {
  light: {
    paper: '#ffffff', wash: '#e8f2ff', card: '#ffffff', surface: '#f2f5f9',
    ink: '#0f1623', ink2: '#4b5768', line: '#e1e6ed', line2: '#cdd5df',
    blue: '#0b84ff', blueInk: '#0068d9', shadow: 'rgba(15,22,35,.10)',
  },
  dark: {
    paper: '#0b111b', wash: '#0f2240', card: '#131b28', surface: '#131b28',
    ink: '#f4f6fa', ink2: '#a3adbb', line: 'rgba(244,246,250,.10)', line2: 'rgba(244,246,250,.18)',
    blue: '#3d9bff', blueInk: '#6cb3ff', shadow: 'rgba(0,0,0,.45)',
  },
}

/* ---------- type: words as paths ---------- */
const brico = fontkit.openSync(path.join(SITE, 'public/fonts/bricolage.woff2'))
const kana = fontkit.openSync(path.join(SITE, 'public/fonts/zen-maru-kana-700.woff2'))
const cache = new Map()
function face(weight, size) {
  const opsz = Math.max(12, Math.min(96, size))
  const key = `${weight}/${Math.round(opsz)}`
  if (!cache.has(key)) cache.set(key, brico.getVariation({ wght: weight, opsz, wdth: 100 }))
  return cache.get(key)
}

/* Returns { d, width } for a line of text set at (0, 0) on its baseline. */
function shape(str, { size, weight = 450, track = 0, font }) {
  const f = font ?? face(weight, size)
  const run = f.layout(str)
  const s = size / f.unitsPerEm
  const trackPx = track * size
  let x = 0
  let d = ''
  run.glyphs.forEach((g, i) => {
    const p = run.positions[i]
    const gx = x + p.xOffset * s
    const gy = -p.yOffset * s
    const path = g.path.scale(s, -s).translate(gx, gy)
    d += path.toSVG()
    x += p.xAdvance * s + trackPx
  })
  if (str.length) x -= trackPx
  return { d, width: x }
}

function text(str, x, y, opts) {
  const { d, width } = shape(str, opts)
  return { svg: `<path transform="translate(${x.toFixed(2)} ${y.toFixed(2)})" fill="${opts.fill}" d="${d}"/>`, width }
}

/* ---------- small helpers ---------- */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const jpeg = async (input, w, h, q = 82, position = 'top') =>
  'data:image/jpeg;base64,' +
  (await sharp(input).resize(w, h, { fit: 'cover', position }).jpeg({ quality: q, mozjpeg: true }).toBuffer()).toString('base64')

function write(name, svg) {
  fs.writeFileSync(path.join(OUT, name), svg.replace(/\n\s*/g, '\n').trim() + '\n')
  console.log(name.padEnd(26), (fs.statSync(path.join(OUT, name)).size / 1024).toFixed(1), 'kB')
}

const ICONS = {
  arrow: '<path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  telegram: '<path fill="currentColor" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.479.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.830-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>',
  email: '<path fill="currentColor" d="M1.5 8.67v8.58a3 3 0 0 0 3 3h15a3 3 0 0 0 3-3V8.67l-8.928 5.493a3 3 0 0 1-3.144 0L1.5 8.67z"/><path fill="currentColor" d="M22.5 6.908V6.75a3 3 0 0 0-3-3h-15a3 3 0 0 0-3 3v.158l9.714 5.978a1.5 1.5 0 0 0 1.572 0L22.5 6.908z"/>',
  discord: '<path fill="currentColor" d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.020 15.330c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.210 0 2.176 1.095 2.157 2.420 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.210 0 2.176 1.095 2.157 2.420 0 1.333-.946 2.418-2.157 2.418z"/>',
}

/* The bell off the collar (paradoxe-one/src/Bell.tsx), at 32 units. */
function bell(dark) {
  return `
  <defs>
    <radialGradient id="bellg" cx="34%" cy="26%" r="78%">
      <stop offset="0%" stop-color="#6cb3ff"/><stop offset="52%" stop-color="#0b84ff"/><stop offset="100%" stop-color="#0068d9"/>
    </radialGradient>
    <clipPath id="belld"><circle cx="16" cy="16" r="14.6"/></clipPath>
    <mask id="moon"><circle cx="16.6" cy="17.5" r="4" fill="#fff"/><circle cx="18.7" cy="15.5" r="3.7" fill="#000"/></mask>
  </defs>
  <circle cx="16" cy="16" r="14.6" fill="url(#bellg)" stroke="rgba(0,72,160,.45)" stroke-width=".9"/>
  <ellipse cx="11.2" cy="9" rx="5.4" ry="3.5" fill="#fff" opacity=".3" transform="rotate(-24 11.2 9)"/>
  <g clip-path="url(#belld)" stroke="rgba(255,255,255,.9)" fill="none">
    <path d="M1.4 11H30.6" stroke-width="1.7"/><path d="M16 21.3v9" stroke-width="1.5" stroke-linecap="round"/>
  </g>
  ${dark
    ? '<circle cx="16.6" cy="17.5" r="4" fill="#fff" mask="url(#moon)"/>'
    : '<circle cx="16" cy="17.5" r="3" fill="#fff"/>'}`
}

/* ---------- content ---------- */
const PROFILE = {
  role: 'SECURITY & SOFTWARE ENGINEERING',
  name: 'Paradoxe',
  kana: 'パラドックス',
  tagline: 'The work matters. The name does not.',
  about: 'I build websites and explore systems — how they work, and why they fail.',
  focus: ['Cybersecurity', 'Software', 'Web', 'Systems', 'Electronics'],
  place: 'BANGKOK, THAILAND · UTC+7',
}

const WORKS = [
  { slug: 'qcbook', name: 'The QCBook', host: 'theqcbook.com', summary: 'For those who know.', meta: 'PERSONAL' },
  { slug: 'leplugg', name: 'Le Plugg', host: 'leplugg.eu', summary: '$525 in coupons and the guide, screen by screen.', meta: 'CLIENT · 2026' },
  { slug: 'jufinds', name: 'Jufinds', host: 'jufinds.vercel.app', summary: 'A giveaway, drawn live on TikTok.', meta: '2026' },
  { slug: 'eclosion', name: 'Éclosion', host: 'flowers-site-phi.vercel.app', summary: 'A burst of flowers in your own colours.', meta: 'PERSONAL · 2026' },
]

/* Open source, shown above the sites as one wide card. Its picture is the top
   of the work's preview on paradoxe.one (public/works/<slug>.webp): Tahoe Day
   and Tahoe Night split across the same desktop. */
const FEATURE = {
  slug: 'tahoe',
  name: 'Tahoe',
  host: 'github.com/paradoxeee/omarchy-tahoe-theme',
  summary: 'Liquid-glass light and dark themes for Omarchy, that trade places at sunrise and sunset.',
  meta: 'OPEN SOURCE · OMARCHY THEME · 2026',
  tags: ['Day', 'Night', 'Glass icons', 'Auto switch'],
}

const BUTTONS = [
  { slug: 'site', label: 'paradoxe.one', icon: 'arrow', trail: true, primary: true },
  { slug: 'plugg', label: 'Le Plugg', icon: 'arrow', trail: true },
  { slug: 'telegram', label: 'Telegram', icon: 'telegram' },
  { slug: 'email', label: 'Email', icon: 'email' },
  { slug: 'discord', label: 'paradoxee', icon: 'discord' },
]

/* ---------- hero card ---------- */
async function hero(mode) {
  const t = THEMES[mode]
  const W = 1000, H = 350
  const parts = []

  // Copy column.
  const x = 64
  parts.push(text(PROFILE.role, x, 84, { size: 12.5, weight: 560, track: 0.16, fill: t.blueInk }).svg)
  const name = text(PROFILE.name, x - 4, 160, { size: 84, weight: 800, track: -0.035, fill: t.ink })
  parts.push(name.svg)
  parts.push(text(PROFILE.kana, x + name.width + 18, 160, { size: 19, font: kana, track: 0.08, fill: t.ink2 }).svg)
  parts.push(text(PROFILE.tagline, x, 206, { size: 23, weight: 650, track: -0.012, fill: t.ink }).svg)
  parts.push(text(PROFILE.about, x, 238, { size: 16, weight: 450, fill: t.ink2 }).svg)

  // Focus chips.
  let cx = x
  for (const label of PROFILE.focus) {
    const lw = shape(label, { size: 13.5, weight: 560 }).width
    const w = lw + 26
    parts.push(`<rect x="${cx}" y="262" width="${w.toFixed(1)}" height="32" rx="10" fill="${t.surface}" stroke="${t.line}"/>`)
    parts.push(text(label, cx + 13, 283, { size: 13.5, weight: 560, fill: t.ink }).svg)
    cx += w + 8
  }

  // Baseline label.
  parts.push(`<circle cx="${x + 4}" cy="${H - 30}" r="4" fill="${t.blue}"/>`)
  parts.push(text(PROFILE.place, x + 18, H - 25.5, { size: 11.5, weight: 520, track: 0.15, fill: t.ink2 }).svg)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`Paradoxe (${PROFILE.kana}) — Security & software engineering. ${PROFILE.tagline} ${PROFILE.about} Bangkok, Thailand.`)}">
  <title>Paradoxe — ${esc(PROFILE.tagline)}</title>
  <defs>
    <clipPath id="card"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="24"/></clipPath>
    <radialGradient id="wash" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 0) scale(720 420)">
      <stop offset="0" stop-color="${t.wash}"/><stop offset="1" stop-color="${t.wash}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="collar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${t.blue}" stop-opacity="0"/><stop offset=".45" stop-color="${t.blue}" stop-opacity=".5"/><stop offset="1" stop-color="${t.blue}"/>
    </linearGradient>
    <pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r=".6" fill="#fff" opacity=".18"/><circle cx="4" cy="4" r=".6" fill="#000" opacity=".12"/>
    </pattern>
    <filter id="lift" x="-30%" y="-30%" width="160%" height="170%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#0f1623" flood-opacity="${mode === 'dark' ? '.5' : '.22'}"/>
    </filter>
  </defs>
  <g clip-path="url(#card)">
    <rect width="${W}" height="${H}" fill="${t.paper}"/>
    <rect width="${W}" height="${H}" fill="url(#wash)"/>
    <rect width="${W}" height="2" fill="url(#collar)"/>
    <rect x="${W - 64 - 0.75}" y="0" width="1.5" height="22" fill="${t.blue}"/>
  </g>
  <g transform="translate(${W - 64 - 16} 20)">${bell(mode === 'dark')}</g>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="24" fill="none" stroke="${t.line}" stroke-width="1.5"/>
  ${parts.join('\n')}
</svg>`
}

/* ---------- buttons (14px radius, not pills) ---------- */
function button(mode, b) {
  const t = THEMES[mode]
  const size = 15, H = 46, pad = 20, ico = 16, gap = 9
  const lw = shape(b.label, { size, weight: 650, track: 0.005 }).width
  const W = Math.ceil(pad * 2 + lw + gap + ico) + 4
  const fg = b.primary ? '#ffffff' : t.ink
  const iconFg = b.primary ? '#ffffff' : b.trail ? t.ink2 : t.blueInk
  const bg = b.primary ? '#0068d9' : t.card
  const lx = b.trail ? pad + 2 : pad + 2 + ico + gap
  const ix = b.trail ? pad + 2 + lw + gap : pad + 2
  const label = text(b.label, lx, H / 2 + 5.5, { size, weight: 650, track: 0.005, fill: fg }).svg
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + 10}" viewBox="0 0 ${W} ${H + 10}" role="img" aria-label="${esc(b.label)}">
  <defs><filter id="s" x="-20%" y="-40%" width="140%" height="190%">
    <feDropShadow dx="0" dy="${b.primary ? 6 : 4}" stdDeviation="${b.primary ? 5 : 4}" flood-color="${b.primary ? '#0068d9' : '#0f1623'}" flood-opacity="${b.primary ? '.45' : mode === 'dark' ? '.4' : '.08'}"/>
  </filter></defs>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="14" fill="${bg}" ${b.primary ? '' : `stroke="${t.line2}"`} filter="url(#s)"/>
  ${label}
  <svg x="${ix}" y="${(H - ico) / 2}" width="${ico}" height="${ico}" viewBox="0 0 24 24" color="${iconFg}" style="color:${iconFg}">${ICONS[b.icon]}</svg>
</svg>`
}

/* Heading and sign-off sit straight on GitHub's page, light or dark, so they
   take mid tones that read on both instead of the paper palette. */
const BARE = { blueInk: '#2f8cff', ink2: '#7d8896', line2: 'rgba(125,136,150,.45)', blue: '#2f8cff' }

/* ---------- section heading ---------- */
function heading(mode, label, count) {
  const t = BARE
  const W = 1000, H = 44
  const l = text(label, 2, 22, { size: 12.5, weight: 560, track: 0.16, fill: t.blueInk })
  const r = shape(count, { size: 12.5, weight: 560, track: 0.16 })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
  ${l.svg}
  <rect x="${l.width + 20}" y="17" width="${W - l.width - r.width - 44}" height="1" fill="${t.line2}"/>
  ${text(count, W - r.width - 2, 22, { size: 12.5, weight: 560, track: 0.16, fill: t.ink2 }).svg}
</svg>`
}

/* ---------- a work ---------- */
async function work(mode, w, shot, n) {
  const t = THEMES[mode]
  const W = 490, H = 400
  const ix = 16, iy = 16, iw = W - 32, ih = 248
  const no = String(n).padStart(2, '0')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${w.name} — ${w.summary} ${w.host}`)}">
  <defs>
    <clipPath id="c"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="24"/></clipPath>
    <clipPath id="i"><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="14"/></clipPath>
  </defs>
  <g clip-path="url(#c)">
    <rect width="${W}" height="${H}" fill="${t.card}"/>
    <image href="${shot}" x="${ix}" y="${iy}" width="${iw}" height="${ih}" clip-path="url(#i)" preserveAspectRatio="xMidYMin slice"/>
    <rect x="${ix + 0.5}" y="${iy + 0.5}" width="${iw - 1}" height="${ih - 1}" rx="14" fill="none" stroke="${t.line}"/>
  </g>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="24" fill="none" stroke="${t.line}" stroke-width="1.5"/>
  ${text(`${no} — ${w.meta}`, 26, 298, { size: 11, weight: 560, track: 0.16, fill: t.blueInk }).svg}
  ${text(w.name, 25, 334, { size: 28, weight: 800, track: -0.03, fill: t.ink }).svg}
  ${text(w.summary, 26, 362, { size: 15, weight: 450, fill: t.ink2 }).svg}
  ${(() => {
    const h = shape(w.host, { size: 12.5, weight: 560 })
    return text(w.host, W - 26 - h.width - 20, 334, { size: 12.5, weight: 560, fill: t.ink2 }).svg +
      `<svg x="${W - 26 - 14}" y="${334 - 12}" width="14" height="14" viewBox="0 0 24 24" style="color:${t.blueInk}">${ICONS.arrow}</svg>`
  })()}
</svg>`
}

/* ---------- the featured work: one wide card ---------- */
function feature(mode, w, shot) {
  const t = THEMES[mode]
  const W = 1000, ix = 16, iy = 16, iw = W - 32, ih = 605
  const H = iy + ih + 132
  const y0 = iy + ih
  let x = 26
  const tags = w.tags.map((tag) => {
    const l = shape(tag, { size: 12, weight: 560 })
    const pw = l.width + 24
    const svg = `<rect x="${x}" y="${y0 + 90}" width="${pw}" height="26" rx="13" fill="${t.surface}" stroke="${t.line}"/>` +
      text(tag, x + 12, y0 + 107.5, { size: 12, weight: 560, fill: t.ink2 }).svg
    x += pw + 8
    return svg
  }).join('')
  const h = shape(w.host, { size: 12.5, weight: 560 })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${w.name} — ${w.summary} ${w.host}`)}">
  <defs>
    <clipPath id="c"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="28"/></clipPath>
    <clipPath id="i"><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="16"/></clipPath>
  </defs>
  <g clip-path="url(#c)">
    <rect width="${W}" height="${H}" fill="${t.card}"/>
    <image href="${shot}" x="${ix}" y="${iy}" width="${iw}" height="${ih}" clip-path="url(#i)" preserveAspectRatio="xMidYMin slice"/>
    <rect x="${ix + 0.5}" y="${iy + 0.5}" width="${iw - 1}" height="${ih - 1}" rx="16" fill="none" stroke="${t.line}"/>
  </g>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="28" fill="none" stroke="${t.line}" stroke-width="1.5"/>
  ${text(w.meta, 26, y0 + 30, { size: 11, weight: 560, track: 0.16, fill: t.blueInk }).svg}
  ${text(w.name, 25, y0 + 66, { size: 32, weight: 800, track: -0.03, fill: t.ink }).svg}
  ${text(w.summary, 150, y0 + 64, { size: 15, weight: 450, fill: t.ink2 }).svg}
  ${tags}
  ${text(w.host, W - 26 - h.width - 20, y0 + 107.5, { size: 12.5, weight: 560, fill: t.ink2 }).svg}
  <svg x="${W - 26 - 14}" y="${y0 + 107.5 - 12}" width="14" height="14" viewBox="0 0 24 24" style="color:${t.blueInk}">${ICONS.arrow}</svg>
</svg>`
}

/* ---------- sign-off ---------- */
function signoff(mode) {
  const t = BARE
  const W = 1000, H = 64
  const r = shape('PARADOXE.ONE', { size: 11.5, weight: 560, track: 0.16 })
  const left = text('PARADOXE', 2, 40, { size: 11.5, weight: 560, track: 0.16, fill: t.ink2 })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(PROFILE.tagline)}">
  <rect x="0" y="12" width="${W}" height="1" fill="${t.line2}"/>
  ${left.svg}
  ${text(PROFILE.kana, left.width + 14, 40.5, { size: 11, font: kana, track: 0.1, fill: t.ink2 }).svg}
  <circle cx="${W / 2}" cy="36" r="3" fill="${t.blue}"/>
  ${text('PARADOXE.ONE', W - r.width - 2, 40, { size: 11.5, weight: 560, track: 0.16, fill: t.ink2 }).svg}
</svg>`
}

/* ---------- build ---------- */
fs.mkdirSync(OUT, { recursive: true })
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.svg')) fs.rmSync(path.join(OUT, f))

const shots = {}
for (const w of WORKS) shots[w.slug] = await jpeg(path.join(SITE, 'public/works', `${w.slug}.webp`), 916, 496, 74)
const featureShot = await jpeg(path.join(SITE, 'public/works', `${FEATURE.slug}.webp`), 1452, 908, 78)

for (const mode of ['light']) {
  write(`hero-${mode}.svg`, await hero(mode))
  for (const b of BUTTONS) write(`btn-${b.slug}-${mode}.svg`, button(mode, b))
  write(`oss-heading-${mode}.svg`, heading(mode, 'OPEN SOURCE', 'OMARCHY'))
  write(`feature-${FEATURE.slug}-${mode}.svg`, feature(mode, FEATURE, featureShot))
  write(`work-heading-${mode}.svg`, heading(mode, 'SELECTED WORK', `${String(WORKS.length).padStart(2, '0')} SITES`))
  for (const [i, w] of WORKS.entries()) write(`work-${w.slug}-${mode}.svg`, await work(mode, w, shots[w.slug], i + 1))
  write(`signoff-${mode}.svg`, signoff(mode))
}
