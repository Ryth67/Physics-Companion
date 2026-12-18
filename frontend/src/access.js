// Grants stay on this origin. A different backend destination requires new choices.
let destination = ''
export function bindService(status) {
 destination = status.configured && status.destination || ''
}
const key = purpose => 'pc-external-v1-' + purpose
export function allowed(purpose) {
 try {
  return !!destination && window.location.protocol !== 'file:' &&
   window.localStorage.getItem(key(purpose)) === destination
 } catch { return false }
}
export function choose(purpose, value) {
 if (!destination) return
 if (value) window.localStorage.setItem(key(purpose), destination)
 else window.localStorage.removeItem(key(purpose))
}
export function consent(purpose) {
 if (!destination || (purpose !== 'check' && !allowed(purpose))) throw Error('请先在设置中授权此用途')
 return {'X-Physics-Consent': purpose + ':' + destination}
}
