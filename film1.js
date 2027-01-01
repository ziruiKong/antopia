// The page of the built-in browser as a film (live.py): a video while something moves, and once it rests one picture with every
// point as it is, laid over it. Until the film runs, and wherever it can't, surf.js shows single pictures.
import { post } from './core.js?v=6fda234961'

let pc = null, rest = 0
const H264 = c => /h264/i.test(c.mimeType), rank = c => H264(c) ? /profile-level-id=64/.test(c.sdpFmtpLine) ? 0 : 1 : 2
/** Called when you press or type: what follows is shown at once. */
let hand = 0
export const touched = () => { hand = performance.now() }
export function stop() { clearTimeout(rest); pc?.close(); pc = null }

/** cv: the canvas above. on(v): the first picture is there. off(): it ended by itself. */
export async function film(id, box, cv, on, off) {
  stop()
  if (!window.RTCPeerConnection || !HTMLVideoElement.prototype.requestVideoFrameCallback) return
  const mine = pc = new RTCPeerConnection(), v = document.createElement('video'), live = () => pc === mine
  let begun = false, sent = 0, last = 0, n = 0, asked = 0, echo = 0, odd = 0
  const end = () => { if (!live()) return; stop(); v.remove(); cv.style.opacity = ''; off(begun) }
  v.muted = v.autoplay = v.playsInline = true; v.disablePictureInPicture = true
  const x = mine.addTransceiver('video', { direction: 'recvonly' }), l = RTCRtpReceiver.getCapabilities('video')?.codecs
  if (l) x.setCodecPreferences([...l].sort((a, b) => rank(a) - rank(b)))
  /** The page as it is, point for point. If it moves again meanwhile, the film goes on. */
  async function still() {
    const at = n; asked = performance.now()
    const r = await post('www', { do: 'still', id }).catch(() => null)
    if (!live() || !r?.pic) return
    const pic = await createImageBitmap(new Blob([Uint8Array.from(atob(r.pic), c => c.charCodeAt(0))], { type: 'image/png' })).catch(() => null)
    if (!pic || !live()) return
    if (box.clientHeight && Math.abs(pic.width / pic.height / (box.clientWidth / box.clientHeight) - 1) > .012 && ++odd < 6) {      // taken while the page had another shape
      pic.close()
      await post('www', { do: 'size', id, w: box.clientWidth, h: box.clientHeight, scale: devicePixelRatio || 1, again: true }).catch(() => { })
      return live() && (rest = setTimeout(still, 260))
    }
    odd = 0
    if (n > at + 1 && performance.now() - last < 90) return pic.close()
    if (cv.width !== pic.width || cv.height !== pic.height) { cv.width = pic.width; cv.height = pic.height }
    const skew = Math.abs(pic.width / pic.height / (r.w / r.h) - 1) > .012
    cv.style.width = r.w + 'px'; cv.style.height = (skew ? r.w * pic.height / pic.width : r.h) + 'px'; v.style.width = r.w + 'px'; v.style.height = r.h + 'px'; cv.getContext('2d', { alpha: false }).drawImage(pic, 0, 0); pic.close(); cv.style.opacity = ''; cv.style.visibility = ''; asked = performance.now()
  }
  const fit = (w, h) => { for (const e of [v, cv]) { e.style.width = w + 'px'; e.style.height = h + 'px' } }
  const frame = now => {
    if (!live()) return
    v.requestVideoFrameCallback(frame)
    const w = box.clientWidth, t = box.clientHeight
    const odd1 = w && t && Math.abs(v.videoWidth / v.videoHeight / (w / t) - 1) > .012
    v.style.objectFit = odd1 ? 'contain' : ''      // never stretched, not even for a moment
    if (odd1) {      // the browser changed the size of the page by itself
      if (now - sent > 350) { sent = now; post('www', { do: 'size', id, w, h: t, scale: devicePixelRatio || 1, again: true }).catch(() => { }) }
      if (!begun) return
    }
    n++; const gap = now - last; last = now
    if (!begun) { begun = true; fit(box.clientWidth, box.clientHeight); box.prepend(v); on(v) }
    const own = gap > 200 && now - asked < 260 && now - hand > 700      // taking the picture can itself bring one more
    if (own && ++echo > 2) return
    if (!own) echo = 0
    if (gap < 150 || now - hand < 700) cv.style.opacity = '0'
    clearTimeout(rest); rest = setTimeout(still, 170)
  }
  v.requestVideoFrameCallback(frame)
  const see = setInterval(() => {            // a page at rest sends nothing, so a wrong shape would stay
    if (!live()) return clearInterval(see)
    const w = box.clientWidth, t = box.clientHeight, now = performance.now()
    if (v.videoHeight && w && t && now - sent > 700 && Math.abs(v.videoWidth / v.videoHeight / (w / t) - 1) > .012) { sent = now; post('www', { do: 'size', id, w, h: t, scale: devicePixelRatio || 1, again: true }).then(() => { clearTimeout(rest); rest = setTimeout(still, 300) }).catch(() => { }) }
  }, 500)
  mine.ontrack = e => { try { e.receiver.jitterBufferTarget = 0 } catch { /* older */ } v.srcObject = new MediaStream([e.track]); v.play().catch(() => { }) }
  mine.onconnectionstatechange = () => { if (['failed', 'disconnected', 'closed'].includes(mine.connectionState)) end() }
  setTimeout(() => !begun && end(), 15000)
  try {
    await mine.setLocalDescription(await mine.createOffer())
    await new Promise(r => { if (mine.iceGatheringState === 'complete') r(); mine.onicegatheringstatechange = () => mine.iceGatheringState === 'complete' && r(); setTimeout(r, 1200) })
    const r = await post('www', { do: 'film', id, sdp: mine.localDescription.sdp })
    if (live()) await mine.setRemoteDescription({ type: 'answer', sdp: r.sdp })
  } catch { end() }
}
export const filmSize = (box, w, h) => { const v = box?.querySelector('video'); if (v) { v.style.width = w + 'px'; v.style.height = h + 'px' } }
