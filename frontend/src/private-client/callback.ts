const params = new URLSearchParams(location.search)
const invalid =
  location.hash ||
  params.has('error') ||
  params.getAll('code').length !== 1 ||
  params.getAll('state').length !== 1
history.replaceState(null, '', '/callback.html')
const state = params.get('state')
if (location.protocol === 'https:' && state && /^[A-Za-z0-9_-]{43}$/.test(state)) {
  const channel = new BroadcastChannel('nuvarkis-pkce-' + state)
  channel.postMessage(invalid ? { state, error: true } : { code: params.get('code'), state })
  channel.close()
}
window.close()
export {}
