export function usableToken(token) {
  return typeof token === 'string' && token.length > 0 && token !== 'undefined' && token !== 'null'
}

export function sameSession(suppliedToken, currentToken) {
  return usableToken(suppliedToken) && suppliedToken === currentToken
}

// Login challenge failures must not invalidate an unrelated signed-in session.
export function shouldExpireSession({ status, url = '', authorization, currentToken }) {
  if (status !== 401 || !sameSession(typeof authorization === 'string' && authorization.startsWith('Bearer ') ? authorization.slice(7) : null, currentToken)) return false
  const path = String(url).split(/[?#]/)[0].replace(/\/+$/, '')
  return !/\/(?:auth\/(?:login|register|mfa\/verify|google\/[^/]+)|workspaces\/invitations\/accept-login)$/.test(path)
}
