import crypto from 'crypto';

export const ADMIN_COOKIE_NAME = 'ro_admin_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const DEV_FALLBACK_SECRET = 'recipe-organizer-local-dev-auth-secret-change-in-prod';

/**
 * Resolves the HMAC secret used to sign admin session cookies.
 */
export const getAuthSecret = () => {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured) return configured;

  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET environment variable is required in production.');
  }

  return DEV_FALLBACK_SECRET;
};

/**
 * Parses a Cookie header string into a key-value map.
 */
export const parseCookies = (cookieHeader = '') => {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;

  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex === -1) continue;
    const key = pair.slice(0, eqIndex).trim();
    const rawVal = pair.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
};

/**
 * Hashes a plaintext password using scrypt with a random 16-byte salt.
 * Output format: `<saltHex>:<derivedKeyHex>`
 */
export const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
};

/**
 * Verifies a plaintext password against either a stored `<salt>:<hash>` scrypt hash
 * or (when no hash is set) a fallback plaintext ADMIN_PASSWORD using timing-safe comparison.
 */
export const verifyPassword = (candidatePassword, { adminPasswordHash, adminPassword } = {}) => {
  if (typeof candidatePassword !== 'string' || candidatePassword.length === 0) {
    return false;
  }

  const hashValue = adminPasswordHash?.trim();
  if (hashValue) {
    const parts = hashValue.split(':');
    if (parts.length !== 2) return false;
    const [salt, storedHex] = parts;
    if (!salt || !storedHex) return false;

    try {
      const storedBuf = Buffer.from(storedHex, 'hex');
      const derivedBuf = crypto.scryptSync(candidatePassword, salt, storedBuf.length);
      if (derivedBuf.length !== storedBuf.length) return false;
      return crypto.timingSafeEqual(derivedBuf, storedBuf);
    } catch {
      return false;
    }
  }

  if (typeof adminPassword === 'string' && adminPassword.length > 0) {
    const candidateDigest = crypto.createHash('sha256').update(candidatePassword).digest();
    const expectedDigest = crypto.createHash('sha256').update(adminPassword).digest();
    return crypto.timingSafeEqual(candidateDigest, expectedDigest);
  }

  return false;
};

/**
 * Signs an admin session token using HMAC-SHA256.
 */
export const signSessionToken = ({ email, ttlMs = SESSION_TTL_MS }) => {
  const secret = getAuthSecret();
  const now = Date.now();
  const payload = {
    email,
    role: 'admin',
    iat: now,
    exp: now + ttlMs,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
};

/**
 * Verifies an HMAC-SHA256 signed session token and checks expiry.
 * Returns `{ email, role }` when valid, or `null` otherwise.
 */
export const verifySessionToken = (token) => {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  let secret;
  try {
    secret = getAuthSecret();
  } catch {
    return null;
  }

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!decoded || decoded.role !== 'admin' || !decoded.email) return null;
    if (typeof decoded.exp !== 'number' || decoded.exp <= Date.now()) return null;

    return {
      email: decoded.email,
      role: 'admin',
    };
  } catch {
    return null;
  }
};

/**
 * Cookie attributes for single-origin SameSite=Lax HttpOnly admin sessions.
 */
export const getAdminCookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
  secure: process.env.NODE_ENV === 'production',
  maxAge: SESSION_TTL_MS,
});
