const crypto = require('node:crypto');

const COOKIE_NAME = 'tinhoc6_session';
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function normalizeCode(raw) {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, '')
    .toUpperCase();
}

function generateAccessCode(prefix = 'HS') {
  const cleanPrefix = normalizeCode(prefix).replace(/[^A-Z0-9-]/g, '') || 'HS';
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `${cleanPrefix}-${suffix}`;
}

// Never use a public default or a login code as the session signing key.
const localSessionSecret = crypto.randomBytes(32).toString('hex');

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret !== 'change-this-to-a-random-secret-string') return secret;
  return process.env.TURSO_AUTH_TOKEN || localSessionSecret;
}

function signToken(payload, secret = getSessionSecret()) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token, secret = getSessionSecret()) {
  if (!token || typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;

  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!body || !sig) return null;

  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload || !payload.uid || !payload.exp) return null;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

function extractSessionToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[COOKIE_NAME] || null;
}

function isHttpsRequest(req) {
  return (
    req.headers['x-forwarded-proto'] === 'https' ||
    Boolean(req.socket && req.socket.encrypted)
  );
}

function buildSessionCookie(req, token) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SECONDS}`
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

function buildClearSessionCookie(req) {
  const parts = [
    `${COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0'
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

function createUserSessionToken(user, googleLinkId) {
  return signToken({
    uid: user.id,
    googleLinkId,
    role: user.role,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000
  });
}

function serializeUser(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    code: row.code,
    fullName: row.full_name || '',
    className: row.class_name || '',
    role: row.role,
    isActive: Boolean(row.is_active),
    claimedAt: row.claimed_at || null,
    createdAt: row.created_at || null
  };
}

module.exports = {
  COOKIE_NAME,
  parseCookies,
  isHttpsRequest,
  normalizeCode,
  generateAccessCode,
  verifyToken,
  extractSessionToken,
  buildSessionCookie,
  buildClearSessionCookie,
  createUserSessionToken,
  serializeUser
};
