// Several jobs from one sentence, side by side. Each sign is made of points that rise out of a slot while its agent works, and turns into a tick when it is done.
import { h, icon } from './core.js?v=6fda234961'
import { S } from './store.js?v=c024a580d3'
import { brief } from './now.js?v=7ed7aec809'
import { resting } from './calm.js?v=f19b84f326'

const W = 132, H = 96, SLOT = H - 9, N = 23, STEP = 2.9
const WORDS = [['globe', /网|web|site|page|online|browse|查一?下|资料/i], ['search', /search|find|compare|research|look|搜|找|比|调研|查/i], ['chat', /mail|letter|reply|message|邮件|回信|消息/i], ['image', /image|picture|poster|logo|design|图|海报|设计/i], ['film', /video|film|视频|剪/i], ['terminal', /test|fix|bug|check|修|测试|检查/i], ['study', /data|chart|table|analy|数据|表|分析|统计/i], ['doc', /write|doc|read|note|report|summar|写|文档|报告|总结|论文/i]]
const kind = t => t.pending?.length ? 'ask' : ['review', 'merged'].includes(t.state) ? 'check' : ['failed', 'stopped', 'discarded'].includes(t.state) ? 'x' : (WORDS.find(([, r]) => r.test(t.title)) || ['code'])[0]
const line = t => t.pending?.length ? 'Needs you' : { queued: 'Next in line', running: brief(t) || 'Starting', waiting: 'Needs you', review: 'Done', merged: 'Merged', failed: 'Failed', stopped: 'Stopped', discarded: 'Set aside' }[t.state]
/** `l`: the tasks one sentence began. */
export const fan = l => h`<div class="fan" style="--n:${Math.min(4, l.length)}">${l.map(t => h`<a data-k="${t.id}" href="#/task/${t.id}/talk" data-state="${t.state}"><canvas class="fan-c" data-own data-k="c${t.id}" data-task="${t.id}" width="${W * 2}" height="${H * 2}" aria-hidden="true"></canvas><b title="${t.title}">${t.title}</b><small class="cut">${line(t)}</small></a>`)}</div>`

const signs = new Map()
/** A sign as places on a small grid. */
function shape(name) {
  if (signs.has(name)) return signs.get(name)
  signs.set(name, null)
  const im = new Image(), src = String(icon(name).s ?? icon(name)).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" ')
  im.onload = () => {
    const c = document.createElement('canvas'), k = 160 / N; c.width = c.height = 160
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 160, 160)
    const d = g.getImageData(0, 0, 160, 160).data, l = []
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let n = 0; for (const [a, b] of [[.5, .5], [.25, .25], [.75, .25], [.25, .75], [.75, .75]]) n += d[((Math.floor((y + b) * k)) * 160 + Math.floor((x + a) * k)) * 4 + 3] > 110; if (n > 1) l.push([W / 2 + (x - (N - 1) / 2) * STEP, 40 + (y - (N - 1) / 2) * STEP]) }
    signs.set(name, l)
    clearTimeout(run); cancelAnimationFrame(run); run = requestAnimationFrame(step)
  }
  im.src = 'data:image/svg+xml,' + encodeURIComponent(src)
  return null
}
const jobs = new Map(), ease = x => 1 - (1 - x) ** 3
let run = 0
function draw(c, o, now) {
  const t = S.tasks[c.dataset.task]; if (!t) return false
  const name = kind(t), to = shape(name), live = ['running', 'queued', 'waiting'].includes(t.state) || t.pending?.length
  if (!to) return true
  if (o.name !== name) {                       // from the sign before, or out of the slot
    const from = o.name ? o.now : null
    o.name = name; o.t0 = now; o.still = false
    o.l = to.map((p, i) => ({ p, a: from?.length ? from[Math.floor(i / to.length * from.length)] : [W / 2 + (Math.random() - .5) * 46, SLOT], w: from?.length ? Math.random() * .25 : (1 - (p[1] - 6) / 70) * .5 * .4 + Math.random() * .35 }))
  }
  const g = c.getContext('2d'), k = c.width / W, ink = getComputedStyle(c).color, s = (now - o.t0) / 1000, hot = name === 'ask' ? 1 : 0
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = ink
  // The slot: a row of points that parts where something comes out.
  const open = live ? .55 + Math.sin(s * 2.1) * .45 : Math.max(0, 1 - s * 1.4)
  for (let i = -13; i <= 13; i++) { const d = Math.exp(-(i * i) / 22) * open; g.globalAlpha = .22 + d * .5; g.beginPath(); g.arc(W / 2 + i * 3.6, SLOT + d * 2.6, .85 + d * .55, 0, 7); g.fill() }
  const at = [], sweep = live && t.state === 'running' ? (s * .62 % 2.4) * 90 - 20 : -99, breathe = live ? Math.sin(s * 1.7) * 1.3 : 0
  let moving = false
  const lit = []
  g.globalAlpha = 1; g.beginPath()
  for (const q of o.l) {
    const x = Math.min(1, Math.max(0, (s - q.w) / .85)), e = ease(x); if (x < 1) moving = true
    const px = q.a[0] + (q.p[0] - q.a[0]) * e + Math.sin(x * Math.PI) * (q.p[0] - W / 2) * .35, py = q.a[1] + (q.p[1] - q.a[1]) * e + breathe * e
    at.push([px, py])
    if (x === 0 && q.a[1] === SLOT) continue
    const heat = hot || Math.max(0, 1 - Math.abs(80 - q.p[1] - sweep) / 9)
    if (heat > .12) { lit.push(px, py, 1.12 + heat * .32, heat); continue }
    g.moveTo(px + 1.12, py); g.arc(px, py, 1.12, 0, 7)
  }
  g.fill()
  for (let i = 0; i < lit.length; i += 4) { g.fillStyle = lit[i + 3] > .55 ? '#f0641e' : '#c4541d'; g.beginPath(); g.arc(lit[i], lit[i + 1], lit[i + 2], 0, 7); g.fill() }
  if (live && t.state === 'running') for (let i = 0; i < 7; i++) {            // what goes on coming out while it works
    const a = (s * .42 + i / 7) % 1, x = W / 2 + Math.sin(i * 2.4 + 1) * (5 + a * 20), y = SLOT - a * 34; g.fillStyle = ink; g.globalAlpha = Math.sin(a * Math.PI) * .5; g.beginPath(); g.arc(x, y, .9, 0, 7); g.fill()
  }
  o.now = at
  return live || moving
}
function step(now) {
  run = 0
  const calm = localStorage.calm === '1' || matchMedia('(prefers-reduced-motion:reduce)').matches
  let more = false
  for (const [c, o] of jobs) {
    if (!c.isConnected) { jobs.delete(c); continue }
    const box = c.getBoundingClientRect(), off = box.bottom < 0 || box.top > innerHeight
    if (off || o.still && o.name === kind(S.tasks[c.dataset.task] || {})) continue
    if (!draw(c, o, now)) o.still = true; else more = true
    if ((calm || resting()) && now - o.t0 < 1500) { o.t0 = now - 1500; draw(c, o, now) }      // no journey to see, only where it ends
  }
  if (more && !resting()) run = requestAnimationFrame(step); else if (more) run = setTimeout(() => { run = requestAnimationFrame(step) }, 1200)
}
/** Called after every drawing of the page. */
export function fans() {
  for (const c of document.querySelectorAll('canvas.fan-c')) if (!jobs.has(c)) jobs.set(c, { name: '', t0: 0, l: [] })
  if (jobs.size && !run) run = requestAnimationFrame(step)
}
