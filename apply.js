// Applying for a role: six steps on a page of their own. What is typed stays in this browser until it is sent.
import { h } from './core.js'
import { antsign } from './sign.js'
import { wordmark } from './logo.js'
import { calm, picture, ROLES } from './roles.js'

const $ = id => document.getElementById(id), slug = s => s.toLowerCase().replaceAll(' ', '-'), KEEP = 'antopia.apply'
const TO = document.querySelector('meta[name=apply]').content
$('logo').innerHTML = String(h`${antsign}${wordmark}`)

// One question for each role, next to the two that everyone answers.
const ASK = [
  'Tell us about a program you wrote that had to deal with something unreliable. How did you handle it?',
  'Pick an interface you use every day. What would you change first, and how would you test it?',
  'Tell us about something you built that moves or senses. What went wrong on the way?',
  'Describe a process you have seen up close. Where would an agent help, and where should it stay out?',
  'Who would pay for a place where several agents work together, and why?',
  'Tell us about a group you kept going. What made people come back?',
]
let d = {}, file = null, step = 0, far = 0, sent = false
try { d = JSON.parse(localStorage.getItem(KEEP)) || {} } catch { /* nothing kept */ }
const asked = ROLES.findIndex(([w]) => slug(w) === new URLSearchParams(location.search).get('role'))
if (asked >= 0) d.role = asked
d.role ??= 0

const text = (k, label, o = {}) => h`<label class="${o.half ? 'half' : ''}"><span>${label}${o.free ? h`<i>Optional</i>` : ''}</span><input name="${k}" type="${o.type || 'text'}" value="${d[k] || ''}" autocomplete="${o.auto || 'off'}" placeholder="${o.hint || ''}" maxlength="${o.max || 120}" ${o.free ? '' : 'required'}></label>`
const long = (k, label, most) => h`<label><span>${label}</span><textarea name="${k}" rows="6" maxlength="${most}" required>${d[k] || ''}</textarea><small><b data-n="${k}">${(d[k] || '').length}</b> / ${most}</small></label>`
const pick = (k, label, l) => h`<fieldset><legend>${label}</legend><div class="pk">${l.map(x => h`<label><input type="radio" name="${k}" value="${x}" ${d[k] === x ? 'checked' : ''} required><span>${x}</span></label>`)}</div></fieldset>`
const size = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'

const STEPS = [
  ['Role', () => h`<h2>Which role?</h2><div class="rl">${ROLES.map(([w, what], i) => h`<label><input type="radio" name="role" value="${i}" ${+d.role === i ? 'checked' : ''}><span><b>${w}</b>${what}</span></label>`)}</div>`],
  ['You', () => h`<h2>About you</h2><div class="two">${text('first', 'First name', { auto: 'given-name', half: 1 })}${text('last', 'Last name', { auto: 'family-name', half: 1 })}</div>${text('mail', 'E-mail', { type: 'email', auto: 'email' })}<div class="two">${text('phone', 'Phone', { type: 'tel', auto: 'tel', half: 1, free: 1, max: 40 })}${text('city', 'City', { auto: 'address-level2', half: 1 })}</div>`],
  ['Work', () => h`<h2>CV and work</h2><div class="cv"><span class="lb">CV</span>${file ? h`<div class="cvf"><span class="pg">PDF</span><span><b>${file.name}</b>${size(file.size)}</span><button type="button" data-do="nofile">Remove</button></div>` : h`<label class="drop"><input type="file" name="cv" accept="application/pdf,.pdf" required><b>Choose a PDF</b><span>or drop it here, up to 10 MB</span></label>`}</div>${text('school', 'School or employer', { auto: 'organization' })}<div class="two">${text('site', 'Portfolio', { type: 'url', hint: 'https://', half: 1, free: 1, max: 300, auto: 'url' })}${text('git', 'GitHub or other link', { type: 'url', hint: 'https://', half: 1, free: 1, max: 300 })}</div>`],
  ['Questions', () => h`<h2>Three questions</h2>${long('made', 'Something you made, and which part was yours', 1500)}${long('own', ASK[d.role], 1500)}${long('why', 'Why ANTOPIA?', 800)}`],
  ['Time', () => h`<h2>When and how much</h2>${pick('kind', 'You are looking for', ['Internship', 'Part time', 'Full time'])}${pick('from', 'You could start', ['Now', 'Within a month', 'Within three months', 'Later'])}${pick('where', 'You would work', ['Remotely', 'In person', 'Either'])}`],
  ['Review', () => h`<h2>Check and send</h2>${review()}<label class="yes"><input type="checkbox" name="yes" required ${d.yes ? 'checked' : ''}><span>ANTOPIA may use this to consider my application.</span></label>`],
]
const rows = () => [
  [0, [['Role', ROLES[d.role][0]]]],
  [1, [['Name', `${d.first || ''} ${d.last || ''}`.trim()], ['E-mail', d.mail], ['Phone', d.phone], ['City', d.city]]],
  [2, [['CV', file && `${file.name}, ${size(file.size)}`], ['School or employer', d.school], ['Portfolio', d.site], ['Link', d.git]]],
  [3, [['Something you made', d.made], [ASK[d.role], d.own], ['Why ANTOPIA?', d.why]]],
  [4, [['Looking for', d.kind], ['Start', d.from], ['Work', d.where]]],
]
const review = () => rows().map(([i, l]) => h`<section class="rv"><header><h3>${STEPS[i][0]}</h3><button type="button" data-go="${i}">Edit</button></header><dl>${l.filter(x => x[1]).map(([k, v]) => h`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></section>`)

/** What is wrong with one field, in words, or nothing. */
function wrong(f) {
  const v = f.type === 'file' ? file : f.value.trim()
  if (f.type === 'radio') return f.required && !$('sheet').querySelector(`[name="${f.name}"]:checked`) ? 'Choose one.' : ''
  if (f.type === 'checkbox') return f.required && !f.checked ? 'Tick this to send.' : ''
  if (f.required && !v) return f.type === 'file' ? 'Add your CV as a PDF.' : 'Fill this in.'
  if (v && f.type === 'email' && !/^\S+@\S+\.\S{2,}$/.test(v)) return 'Write it like name@example.com.'
  if (v && f.type === 'url' && !URL.canParse(v)) return 'Start it with https://'
  return ''
}
function mark(f, m) {
  const at = f.closest('fieldset, .cv, label')
  at.querySelector('.er')?.remove(); at.classList.toggle('bad1', !!m); f.toggleAttribute('aria-invalid', !!m)
  if (m) at.insertAdjacentHTML('beforeend', String(h`<em class="er">${m}</em>`))
}
function check() {
  const seen = new Set(), l = [...$('sheet').querySelectorAll('input, textarea')].filter(f => !seen.has(f.name) && seen.add(f.name)).map(f => [f, wrong(f)])
  l.forEach(([f, m]) => mark(f, m))
  l.find(x => x[1])?.[0].focus()
  return !l.some(x => x[1])
}
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(d)) } catch { /* private window */ } }

function side() {
  $('title').textContent = ROLES[d.role][0]
  $('steps').style.setProperty('--at', sent ? 1 : step / (STEPS.length - 1))
  $('steps').innerHTML = String(h`${STEPS.map(([w], i) => h`<li class="${sent || i < step ? 'done1' : ''}"><button type="button" data-go="${i}" ${i > far || sent ? 'disabled' : ''} ${i === step && !sent ? h`aria-current="step"` : ''}>${w}</button></li>`)}`)
}
function show(focus) {
  $('sheet').innerHTML = String(h`<div class="pane">${STEPS[step][1]()}</div><footer>${step ? h`<button type="button" class="apq" data-go="${step - 1}">Back</button>` : ''}<button class="apb">${step === STEPS.length - 1 ? 'Send application' : 'Continue'}</button></footer>`)
  side()
  if (focus) { scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); const t = $('sheet').querySelector('h2'); t.tabIndex = -1; t.focus({ preventScroll: true }) }
}
/** Goes to a step; the browser's Back button goes through them too. */
function to(i, push = true) { step = i; far = Math.max(far, i); if (push) history.pushState(i, '', location.pathname + location.search); show(true) }
addEventListener('popstate', e => { if (!sent) to(Math.min(far, e.state || 0), false) })
history.replaceState(0, '')

const letter = () => rows().map(([i, l]) => `${STEPS[i][0].toUpperCase()}\n${l.filter(x => x[1]).map(([k, v]) => `${k}: ${v}`).join('\n')}`).join('\n\n')
async function send() {
  const subject = `${ROLES[d.role][0]}: ${d.first} ${d.last}`
  if (TO.startsWith('https://')) {                                     // a form service: everything goes there, with the CV
    const f = new FormData(); f.set('subject', subject); f.set('email', d.mail); f.set('message', letter()); f.set('cv', file)
    const b = $('sheet').querySelector('.apb'); b.disabled = true; b.textContent = 'Sending'
    const ok = await fetch(TO, { method: 'POST', body: f, headers: { Accept: 'application/json' } }).then(r => r.ok, () => false)
    if (!ok) { b.disabled = false; b.textContent = 'Send application'; return mark($('sheet').querySelector('[name=yes]'), 'It was not sent. Check your connection and try again.') }
    return over(h`<h2>Thank you, ${d.first}.</h2><p>Your application is with us. We will write to ${d.mail}.</p><a class="apb" href="careers">Back to the roles</a>`)
  }
  const q = o => new URLSearchParams(o).toString().replace(/\+/g, '%20'), body = letter()
  if (!TO) return over(h`<h2>Applications are not open yet.</h2><p>Your answers are kept in this browser.</p><button type="button" class="apb" data-do="copy">Copy my answers</button><a class="apq" href="careers">Back to the roles</a>`, false)
  over(h`<h2>One last step.</h2><p>Your letter to <b>${TO}</b> is written. Attach <b>${file.name}</b> and send it.</p><a class="apb" target="_blank" rel="noreferrer" href="https://mail.google.com/mail/?${q({ view: 'cm', to: TO, su: subject, body })}">Open in Gmail</a><a class="apb alt" href="mailto:${TO}?${q({ subject, body })}">Open my mail app</a><button type="button" class="apb alt" data-do="copy">Copy the letter</button>`, false)
}
function over(what, clear = true) { sent = true; if (clear) localStorage.removeItem(KEEP); $('sheet').innerHTML = String(h`<div class="pane fin">${what}</div>`); side(); scrollTo(0, 0) }

const sheet = $('sheet')
function take(f) {
  const at = sheet.querySelector('[name=cv]')
  if (!f) return
  if (!/\.pdf$/i.test(f.name)) return mark(at, 'That is not a PDF.')
  if (f.size > 10485760) return mark(at, 'That file is over 10 MB.')
  file = f; show()
}
sheet.oninput = e => {
  const f = e.target
  if (f.type === 'file') return take(f.files[0])
  d[f.name] = f.type === 'checkbox' ? f.checked : f.name === 'role' ? +f.value : f.value
  keep(); if (f.name === 'role') side()
  const n = sheet.querySelector(`[data-n="${f.name}"]`); if (n) n.textContent = f.value.length
  if (f.closest('.bad1') && !wrong(f)) mark(f, '')
}
sheet.addEventListener('focusout', e => { if (e.target.value && e.target.matches('input:not([type=radio],[type=checkbox],[type=file])')) mark(e.target, wrong(e.target)) })
sheet.ondragover = e => { e.preventDefault(); sheet.querySelector('.drop')?.classList.add('on1') }
sheet.ondragleave = () => sheet.querySelector('.drop')?.classList.remove('on1')
sheet.ondrop = e => { e.preventDefault(); if (sheet.querySelector('.drop')) take(e.dataTransfer.files[0]) }
sheet.onsubmit = e => {
  e.preventDefault()
  if (!check()) return
  if (step < STEPS.length - 1) return to(step + 1)
  const gap = STEPS.findIndex((_, i) => i < 5 && missing(i))
  gap < 0 ? send() : (to(gap), check())
}
/** A step that was passed can lack something again: the CV is not kept when the page is loaded anew. */
const missing = i => [[], ['first', 'last', 'mail', 'city'], ['school'], ['made', 'own', 'why'], ['kind', 'from', 'where']][i].some(k => !d[k]?.trim()) || (i === 2 && !file)
document.onclick = async e => {
  const g = e.target.closest('[data-go]'), b = e.target.closest('[data-do]')
  if (g && !g.disabled) to(+g.dataset.go)
  if (b?.dataset.do === 'nofile') { file = null; show() }
  if (b?.dataset.do === 'copy') { await navigator.clipboard.writeText(letter()); b.textContent = 'Copied' }
}
addEventListener('beforeunload', e => { if (file && !sent) e.preventDefault() })
picture($('shape'), () => +d.role)
show()
