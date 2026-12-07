import { ADMIN_COOKIE_NAME, parseCookies, verifySessionToken } from '../utils/auth.js';
import { sendError } from '../utils/apiResponse.js';

/**
 * Attaches `req.admin` if a valid HttpOnly admin session cookie is present.
 * Never rejects unauthenticated requests on its own so public endpoints stay open.
 */
export const attachAuth = (req, res, next) => {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[ADMIN_COOKIE_NAME];
  req.admin = verifySessionToken(token);
  next();
};

/**
 * Enforces Administrator access on protected routes.
 */
export const requireAdmin = (req, res, next) => {
  if (!req.admin || req.admin.role !== 'admin') {
    return sendError(
      res,
      'Administrator authentication required.',
      401,
      { code: 'ADMIN_AUTH_REQUIRED' }
    );
  }
  return next();
};

export default {
  attachAuth,
  requireAdmin,
};
