// The entrance of the page: the flat mark alone on black becomes eight lamps over a calm sea at night. Then the page itself is the trip:
// scrolling down, the eight run together into one and rise as the moon, while the eye draws back over the bow of a boat
// and onto its boards, and then over the stern to the beach.
// Places are in lengths of the ring's radius; the water lies at height 0. The eye stands on the near side and looks away, towards -z.
import { sea, light } from './sea.js?v=237c47170a'
const TAU = Math.PI * 2, k01 = x => Math.max(0, Math.min(1, x)), soft = (a, b, x) => { x = k01((x - a) / (b - a)); return x * x * (3 - 2 * x) }, mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k))
const inout = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a); return a.map(v => v / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const WARM = light('#f7e3d6'), ZOOM = .344, MID = 1.56, EYE = [0, .62, 8.8], TO = [0, 1.12, 0]
const RING = Array.from({ length: 8 }, (_, i) => [Math.sin(i / 8 * TAU), Math.cos(i / 8 * TAU)])
const ring = (i, o) => { const c = Math.cos(o.spin), s = Math.sin(o.spin), [a, b] = RING[i], x = a * c + b * s, h = b * c - a * s, z = h * Math.sin(o.pitch), y = h * Math.cos(o.pitch), cy = Math.cos(o.yaw), sy = Math.sin(o.yaw); return [x * cy + z * sy, y + MID, -x * sy + z * cy] }

/** away() says how many screens the page has gone down; marks says at which of them the places of the trip lie. */
export function voyage(cv, { away, marks }) {
  const g = sea(cv); if (!g) return null
  const P = new Float32Array(36), C = new Float32Array(36), R = new Float32Array(32), shot = { P, C, R, T: 0, zoom: ZOOM }, mouse = { x: 0, y: 0, sx: 0, sy: 0, on: false }
  let now = 0, t = 0, began = null, rip = 0, pulse = 0, lastRip = 0, from = null, slow = 0, count = 0, odd = 0, alive = false, a = 0, still = false
  const drop = (x, z, a) => { const k = rip++ % 8 * 4; R[k] = x; R[k + 1] = z; R[k + 2] = t; R[k + 3] = a }
  const aim = (x, y) => { if (!shot.ahead) return null; const u = (x / innerWidth * 2 - 1) * g.wide * shot.zoom, v = (1 - y / innerHeight * 2) * shot.zoom, d = shot.ahead.map((a, i) => a + shot.right[i] * u + shot.up[i] * v); if (d[1] > -.012) return null; const k = -shot.eye[1] / d[1]; return k > 40 ? null : [shot.eye[0] + d[0] * k, shot.eye[2] + d[2] * k] }
  // The eight can be touched: each hangs at its place in the ring as if on a spring.
  const balls = Array.from({ length: 8 }, () => ({ o: [0, 0, 0], v: [0, 0, 0], at: null, near: 0, hit: 1e9, wet: -9 })); let held = null, hand = null, join = 0
  const ray = () => shot.ahead ? norm(shot.ahead.map((a, i) => a + shot.right[i] * mouse.x * g.wide * shot.zoom - shot.up[i] * mouse.y * shot.zoom)) : null
  const under = () => { const d = !calm && alive && join < .25 && ray(); let best = null, far = 1e9; if (d) for (const b of balls) { if (!b.at) continue; const q = b.at.map((v, i) => v - shot.eye[i]), z = dot(q, d), r = Math.sqrt(Math.max(0, dot(q, q) - z * z)); if (r < .29 && z < far) { best = b; far = z } } return best }
  const ring1 = b => { const k = balls.indexOf(b); balls.forEach((c, i) => { const n = Math.min((i - k + 8) % 8, (k - i + 8) % 8); c.hit = t + n * .085; c.out = n ? .55 : 0 }) }
  function swing(home, dt) {
    const free = 1 - soft(0, .5, join), d = mouse.on && free > 0 ? ray() : null, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n
    // the pointer's own way through the room, from one picture to the next, is what brushes them aside
    const tip = d && home[0] ? d.map(v => v * 8.8) : null, way = tip && hand && dt ? tip.map((v, i) => (v - hand[i]) / dt) : [0, 0, 0], fast = Math.hypot(...way), cap = fast > 9 ? 9 / fast : 1; hand = tip
    if (held && free < .6) held = null
    for (let s = 0; s < n; s++) {
      balls.forEach((b, i) => {
        const p = home[i].map((v, k) => v + b.o[k]); let pull = 34, slow = 3.4, goal = [0, 0, 0]
        if (d) { const q = p.map((v, k) => v - shot.eye[k]), z = dot(q, d), side = q.map((v, k) => v - d[k] * z), r = Math.hypot(...side), k1 = Math.max(0, 1 - r / .62); if (!held && !s) b.near += ((r < .27 ? 1 : 0) - b.near) * (1 - Math.exp(-dt * 12)); if (!held && k1 > 0) for (let k = 0; k < 3; k++) b.v[k] += way[k] * cap * k1 * k1 * 11 * h
          if (held === b) { pull = 420; slow = 36; goal = d.map((v, k) => shot.eye[k] + v * b.deep + b.grip[k] - home[i][k]); const l = Math.hypot(...goal), most = 2.1; if (l > most) goal = goal.map(v => v * (most + .35 * Math.tanh(l - most)) / l) } } else if (!s) b.near *= Math.exp(-dt * 6)
        if (b.out && t > b.hit) { const c = [home[i][0], home[i][1] - MID, home[i][2]]; for (let k = 0; k < 3; k++) b.v[k] += c[k] * b.out; b.out = 0 }
        for (let k = 0; k < 3; k++) { b.v[k] += ((goal[k] - b.o[k]) * pull - b.v[k] * slow) * h; b.o[k] += b.v[k] * h }
        // they float: none goes under, and where one touches the water it leaves a ring
        const low = .245 - home[i][1] - b.o[1]; if (low > 0) { b.o[1] += low; if (b.v[1] < -.5 || t - b.wet > .5) { if (t - b.wet > .3) drop(home[i][0] + b.o[0], home[i][2] + b.o[2], Math.min(1, .3 + Math.abs(b.v[1]) * .3)); b.wet = t } b.v[1] = Math.abs(b.v[1]) * .35 }
      })
      for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
        const a = balls[i], b = balls[j], w = [0, 1, 2].map(k => home[j][k] + b.o[k] - home[i][k] - a.o[k]), l = Math.hypot(...w) || 1e-4; if (l >= .5) continue
        const u = w.map(v => v / l), hit = dot(u, b.v) - dot(u, a.v), fa = held === a ? 0 : held === b ? 1 : .5, fb = 1 - fa; if (hit < -.6) { b.hit = a.hit = t }
        for (let k = 0; k < 3; k++) { const m = (.5 - l) * u[k]; a.o[k] -= m * fa; b.o[k] += m * fb; if (hit < 0) { a.v[k] += hit * u[k] * 1.7 * fa; b.v[k] -= hit * u[k] * 1.7 * fb } }
      }
    }
    return home.map((p, i) => { const b = balls[i], s = t - b.hit, lit = s > 0 ? Math.exp(-s * 3.2) * (1 - Math.exp(-s * 22)) : 0; b.at = p.map((v, k) => v + b.o[k] * free); b.shine = (lit * .9 + b.near * .22 + (held === b ? .2 : 0)) * free; return b.at })
  }
  const hold = on => { document.documentElement.style.cursor = on }
  addEventListener('pointerout', e => { if (!e.relatedTarget) { mouse.on = false; hand = null } }); addEventListener('selectstart', e => { if (held) e.preventDefault() })
  for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, () => { if (held) { held = null; hold(under() ? 'grab' : '') } })
  addEventListener('pointermove', e => { mouse.on = e.pointerType !== 'touch'; mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; if (!held) { const b = mouse.on && !e.target.closest?.('a,button,summary') && away() < .6 && under(); hold(b ? 'grab' : '') }
    if (!alive || calm || held || e.pointerType === 'touch' || t - lastRip < .16 || away() > .9) return; const p = aim(e.clientX, e.clientY); if (p && (!from || Math.hypot(p[0] - from[0], p[1] - from[1]) > .5)) { drop(p[0], p[1], .34); from = p; lastRip = t } }, { passive: true })
  addEventListener('pointerdown', e => { if (!alive || calm || away() > .9 || e.button || e.target.closest?.('a,button,summary')) return
    mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; const b = away() < .6 && under()
    if (b) { ring1(b); const d = ray(), q = b.at.map((v, i) => v - shot.eye[i]); if (e.pointerType === 'touch') { b.v = b.v.map((v, i) => v + d[i] * 2.2) } else { held = b; b.deep = dot(q, d); b.grip = q.map((v, i) => v - d[i] * b.deep); hold('grabbing') } return }
    const p = aim(e.clientX, e.clientY); if (p) drop(p[0], p[1], 1); pulse = 1 }, { passive: true })

  function put(dt) {
    mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 2.2)); mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 2.2)); pulse *= Math.exp(-dt * 1.6)
    const e = began === null ? 1 : k01((now - began) / 3600), slim = k01((1.25 - g.wide) / .8), sx = calm ? 0 : mouse.sx, sy = calm ? 0 : mouse.sy
    // the eye comes in from far away, straight on, and the flat ring turns into the room
    const come = inout(k01(e * 1.02)), turned = soft(.25, 1, e); shot.zoom = ZOOM * mix(1, 1.62, slim)
    const o = { spin: began === null ? t * .05 : (now - began) / 1000 * .05 * turned, yaw: turned * (.50 * Math.cos(t * .17) + sx * .35), pitch: turned * (-.16 + .05 * Math.sin(t * .23) + sy * .16) }
    const eye = mix3([0, MID, 1.24 / (.13 * shot.zoom)], EYE, come), to = mix3([0, MID, 0], TO, come)
    // the trip: back onto the boat, slowly along it while one reads, and over its stern to the beach
    const was = a; a = calm ? 0 : a + (away() - a) * (1 - Math.exp(-dt * 11)); still = Math.abs(a - was) < 4e-4
    const m = marks, on = k01(a / m.board), idle = k01((a - m.board) / Math.max(.1, m.leave - m.board)), off = soft(m.leave, m.land, a), last = soft(m.near, m.end, a), stand = soft(.04, 1, on)
    eye[0] += .66 * soft(.2, 1, on) + 4.1 * off + 3.0 * last
    eye[1] += 1.42 * soft(0, .56, on) - .22 * soft(.6, 1, on) + .95 * Math.sin(Math.PI * off) + .72 * off + .48 * last
    eye[2] += 6.5 * stand + .9 * idle + (36.6 - 16.2) * off + 3.6 * last
    const tilt = -.150 * soft(0, .9, on) - .042 * off - .020 * last; to[0] = eye[0] * come; to[1] = eye[1] + (eye[2] - to[2]) * Math.tan((TO[1] - EYE[1]) / 8.8 * come + tilt)
    if (e < 1 && a < .002) to[1] = mix(MID, TO[1], come)
    const lift = Math.sin(t * .52) * .030 + Math.sin(t * .31 + 1) * .018, heave = lift - .15, roll = Math.sin(t * .43) * .016, aboard = stand * (1 - off); shot.boat = [heave, roll, on > .01 ? 1 : 0]; eye[1] += lift * aboard - .08 * aboard
    { const x = .19, y = 1.68, c = Math.cos(roll), s = Math.sin(roll); P.set([x * c - y * s, x * s + y * c + heave, 13.22, .066], 32); C.set([...WARM, 1.35 * soft(.02, .35, on)], 32) }
    eye[0] += sx * .42 * come; eye[1] += -sy * .13 * come + (calm ? 0 : Math.sin(t * .37) * .025 * come)
    shot.eye = eye; shot.ahead = norm(to.map((v, i) => v - eye[i])); shot.right = norm(cross(shot.ahead, [0, 1, 0])); shot.up = cross(shot.right, shot.ahead)
    // the eight: they turn faster, draw together and melt while they rise clear of the horizon, and the one that is left (as much glass as all of them) goes up to where the moon stands
    join = calm ? 0 : inout(k01((on - .04) / .44)); const fly = calm ? 1 : inout(k01((on - .46) / .42)), r1 = .24 * (1 + soft(.45, 1, join)); o.spin += join * join * 3.4; o.yaw *= 1 - join; o.pitch *= 1 - join
    const mid = Math.max(MID, mix(MID, eye[1] + Math.hypot(eye[0], eye[2]) * .125, soft(.05, .8, join)))
    swing(Array.from({ length: 8 }, (_, i) => ring(i, o)), e > .7 ? dt : 0).map((p, i) => [p[0] * (1 - join), mid + (p[1] - MID) * (1 - join), p[2] * (1 - join), r1 * (1 + .07 * balls[i].shine), balls[i].shine]).sort((a, b) => a[2] - b[2]).forEach((p, k) => { P.set(p.slice(0, 4), k * 4); C.set(WARM, k * 4); C[k * 4 + 3] = 1 + (pulse * .7 + p[4]) * (1 - join) })
    // the moon stands to the right of the ring, on a narrow screen closer and higher
    const place = [...norm([mix(Math.min(.66 * g.wide, 1.22), .62 * g.wide, slim) * shot.zoom, .057 + mix(.37, .50, slim) * shot.zoom - .030 * off - .050 * last, -1]), mix(.0225, .027, slim)]
    const c0 = [0, mid, 0].map((v, i) => v - eye[i]), far = Math.hypot(...c0), way = norm(mix3(c0.map(v => v / far), place, fly).map((v, i) => v + (i === 1 ? .10 * Math.sin(Math.PI * fly) * (1 - fly) : 0)))
    shot.moon = [...(calm ? place : way), calm ? place[3] : mix(r1 / far, place[3], fly)]
    const one1 = join >= 1, gone = soft(.12, .75, away())
    Object.assign(shot, calm ? { mk: gone, orb: 0, melt: 0, glow: 1 - gone } : { mk: soft(.45, .95, join), orb: 1 - soft(.15, .95, fly), melt: join, glow: (1 - soft(.45, .95, join)) * mix(1, .3, join) }, { T: t, flat1: 1 - soft(.0, .3, e), X: soft(.06, .72, e), bloom: .46 * soft(0, .3, e), rough: mix(.95, .85, slim), lit: calm ? 1 - gone : one1 ? 0 : 1 })
  }
  function frame(ms) {
    requestAnimationFrame(frame); if (document.hidden) { now = 0; return }
    const dt = now ? Math.min(.1, (ms - now) / 1000) : .016; now = ms; if (!calm) t += dt
    if (away() >= 1.1 && still && odd++ % 2) return        // behind what is being read, half as many pictures do
    put(dt); g.draw(shot)
    if (dt < .09) { slow += dt; if (++count === 50) { const each = slow / 50; if (each > .024 && g.scale > .5) { g.scale = Math.max(.5, g.scale * .84); g.draw(shot) /* the change of size has emptied it */ } slow = count = 0 } }
  }
  // a new size empties the picture, so it is drawn again at once
  addEventListener('resize', () => { g.size(); if (alive && shot.eye) g.draw(shot) })
  return {
    ready: g.ready,
    /** Begins; with the entrance or already there. */
    go(enter) { if (!g.start()) return false; g.size(); began = enter ? performance.now() : null; t = enter ? 0 : 3; alive = true; requestAnimationFrame(frame); return true },
    hurry() { if (began !== null) began = Math.min(began, performance.now() - 2600) }, shot,
    /** Draws the trip as it stands at one place of the page. */
    balls, look(x, dt = 0) { a = x; t += dt; if (began !== null) now = Math.max(now, began + 3600); put(dt); g.draw(shot) }
  }
}
