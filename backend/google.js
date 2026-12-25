const { randomBytes } = require('node:crypto');
const { parseCookies, isHttpsRequest } = require('./auth');

function createGoogleClient() {
  const { OAuth2Client } = require('google-auth-library');
  return new OAuth2Client();
}

const NONCE_COOKIE = 'tinhoc6_google_nonce';

function readNonce(req) {
  const nonce = parseCookies(req.headers.cookie)[NONCE_COOKIE];
  return /^[a-f0-9]{64}$/.test(nonce) ? nonce : null;
}

// Keep the same browser nonce across lesson tabs. It is not a login session.
function googleConfig(req, res, clientId) {
  if (!clientId) return { clientId: null };
  const nonce = readNonce(req) || randomBytes(32).toString('hex');
  res.setHeader('Set-Cookie', [
    NONCE_COOKIE + '=' + nonce, 'Path=/', 'HttpOnly', 'SameSite=Strict',
    ...(isHttpsRequest(req) ? ['Secure'] : [])
  ].join('; '));
  return { clientId, nonce };
}

async function googleIdentity(req, credential, clientId, client) {
  const nonce = readNonce(req);
  if (!nonce || typeof credential !== 'string' || !credential || credential.length > 8192) {
    return null;
  }
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
    const payload = ticket.getPayload();
    if (payload.nonce !== nonce || payload.exp * 1000 <= Date.now() ||
        typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 255) {
      return null;
    }
    return { sub: payload.sub, email: payload.email_verified ? payload.email : undefined };
  } catch {
    // Verification errors can include the full credential. Never log or return it.
    return null;
  }
}

module.exports = { createGoogleClient, googleConfig, googleIdentity };
