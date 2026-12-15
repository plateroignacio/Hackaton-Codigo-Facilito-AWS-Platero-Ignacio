import type { Session } from './api'

type Config = { origin: string; domain: string; clientId: string }
const grants = ['scans:read', 'scans:write', 'analysis:write']
const encode = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
const random = () => encode(crypto.getRandomValues(new Uint8Array(32)))

// Protocol only. The host owns the popup, per-attempt channel and session lifecycle.
export async function begin(config: Config, transport = fetch) {
  const { origin, domain, clientId } = config
  if (
    typeof domain !== 'string' ||
    typeof clientId !== 'string' ||
    new URL(origin).origin !== origin ||
    !origin.startsWith('https://') ||
    !/^[a-z0-9-]+\.auth\.us-east-2\.amazoncognito\.com$/.test(domain) ||
    !/^[a-z0-9]{1,128}$/i.test(clientId)
  )
    throw Error('Invalid login configuration')
  const verifier = random()
  const state = random()
  const channelName = 'nuvarkis-pkce-' + state
  const redirect = origin + '/callback.html'
  const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  const url = new URL('https://' + domain + '/oauth2/authorize')
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirect,
    scope: grants.map((g) => 'nuvarkis/' + g).join(' '),
    state,
    nonce: random(),
    code_challenge_method: 'S256',
    code_challenge: encode(new Uint8Array(challenge)),
  }).toString()
  const cancel = new AbortController()
  const started = Date.now()
  let consumed = false
  async function redeem(
    event: Pick<MessageEvent, 'target' | 'origin' | 'data'>,
    channel: BroadcastChannel,
  ): Promise<Session> {
    if (
      consumed ||
      !channel ||
      event.origin !== origin ||
      event.target !== channel ||
      channel.name !== channelName ||
      event.data?.state !== state ||
      event.data?.error ||
      typeof event.data?.code !== 'string' ||
      !event.data.code ||
      event.data.code.length > 2048 ||
      Date.now() - started > 180000
    )
      throw Error('Invalid callback')
    consumed = true
    cancel.signal.throwIfAborted()
    const response = await transport(origin + '/oauth2/token', {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      credentials: 'omit',
      signal: AbortSignal.any([cancel.signal, AbortSignal.timeout(10000)]),
      referrerPolicy: 'same-origin',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: event.data.code,
        client_id: clientId,
        redirect_uri: redirect,
        code_verifier: verifier,
      }),
    })
    if (!response.ok) throw Error('Exchange failed')
    const data = await response.json()
    cancel.signal.throwIfAborted()
    if (
      data.token_type !== 'Bearer' ||
      typeof data.access_token !== 'string' ||
      !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(data.access_token) ||
      data.access_token.length > 16384 ||
      !Number.isInteger(data.expires_in) ||
      data.expires_in <= 5 ||
      data.expires_in > 300
    )
      throw Error('Unexpected login response')
    // These untrusted hints affect presentation only. Gateway verifies the signed JWT.
    const payload = data.access_token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')
    const claims = JSON.parse(atob(payload))
    const expiresAt = Math.min(claims.exp * 1000, Date.now() + data.expires_in * 1000) - 5000
    if (
      typeof claims.exp !== 'number' ||
      claims.token_use !== 'access' ||
      claims.client_id !== clientId ||
      !Number.isFinite(expiresAt) ||
      expiresAt <= Date.now() ||
      typeof claims.scope !== 'string'
    )
      throw Error('Invalid access token')
    const scopes = grants.filter((s) => claims.scope.split(' ').includes('nuvarkis/' + s))
    if (!scopes.includes('scans:read')) throw Error('Missing read access')
    return { token: data.access_token, expiresAt, scopes }
  }
  return {
    url: url.href,
    channelName,
    redeem,
    cancel: () => cancel.abort(),
    logout:
      'https://' +
      domain +
      '/logout?' +
      new URLSearchParams({ client_id: clientId, logout_uri: origin + '/' }),
  }
}
