// The app is made for a computer. A window narrower than this does not get a layout of its own: the page
// keeps its width and is moved sideways. Loaded before everything else.
const LEAST = 861
export const width = () => self === top ? Math.max(innerWidth, LEAST) : innerWidth
if (self === top) {
  const on = () => document.documentElement.toggleAttribute('data-tight', innerWidth < LEAST)
  on(); addEventListener('resize', on)
  for (const s of document.styleSheets) for (let i = s.cssRules.length; i--;) {
    const m = /^\(max-width: ?(\d+)px\)$/.exec(s.cssRules[i].conditionText && s.cssRules[i].media ? s.cssRules[i].conditionText : '')
    if (m && +m[1] < LEAST) s.deleteRule(i)
  }
}
