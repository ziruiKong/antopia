// The sign of ANTOPIA: an ant on the ground, seen from the side and a little from above, in points of a dot matrix.
// The legs on its far side are paler. The ants that stand for agents are seen from above; those are in ant.js.
import { raw } from './core.js'

export const W = 20, H = 12, BODY = 'M13,3h0M14,3h0M15,3h0M10,4h0M12,4h0M13,4h0M14,4h0M15,4h0M8,5h0M9,5h0M10,5h0M11,5h0M12,5h0M13,5h0M14,5h0M15,5h0M7,6h0M8,6h0M9,6h0M10,6h0M11,6h0M9,7h0', BACK = 'M2,5h0M3,5h0M4,5h0M5,5h0M1,6h0M2,6h0M3,6h0M4,6h0M5,6h0M6,6h0M0,7h0M1,7h0M2,7h0M3,7h0M4,7h0M5,7h0M6,7h0M0,8h0M1,8h0M2,8h0M3,8h0M4,8h0M5,8h0M1,9h0M2,9h0M3,9h0M4,9h0',
  NEAR = 'M17,1h0M18,1h0M19,1h0M16,2h0M16,5h0M17,5h0M12,6h0M18,6h0M19,6h0M8,7h0M13,7h0M7,8h0M9,8h0M14,8h0M7,9h0M10,9h0M14,9h0M5,10h0M6,10h0M10,10h0M15,10h0M4,11h0M10,11h0', FAR = 'M7,0h0M12,0h0M13,0h0M8,1h0M11,1h0M3,2h0M4,2h0M8,2h0M11,2h0M5,3h0M6,3h0M9,3h0M11,3h0M7,4h0M9,4h0M11,4h0'
export const antsign = raw(`<svg class="sig" viewBox="-.5 -.5 ${W} ${H}" aria-hidden="true"><path class="s3" d="${FAR}"/><path class="s2" d="${NEAR}"/><path class="s1" d="${BODY}"/><path class="s0" d="${BACK}"/></svg>`)
