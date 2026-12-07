import {
  ADMIN_COOKIE_NAME,
  getAdminCookieOptions,
  signSessionToken,
  verifyPassword,
} from '../utils/auth.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * POST /api/auth/login
 * Authenticates the Administrator against server environment credentials and sets an HttpOnly cookie.
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const configuredPassword = process.env.ADMIN_PASSWORD;

  if (!configuredEmail || (!configuredHash && !configuredPassword)) {
    return sendError(
      res,
      'Administrator authentication is not configured on the server.',
      503,
      { code: 'AUTH_NOT_CONFIGURED' }
    );
  }

  if (process.env.NODE_ENV === 'production' && !process.env.AUTH_SECRET?.trim()) {
    return sendError(
      res,
      'AUTH_SECRET must be configured in production.',
      503,
      { code: 'AUTH_NOT_CONFIGURED' }
    );
  }

  const normalizedInputEmail = email.trim().toLowerCase();
  const isEmailValid = normalizedInputEmail === configuredEmail;
  const isPasswordValid = verifyPassword(password, {
    adminPasswordHash: configuredHash,
    adminPassword: configuredPassword,
  });

  if (!isEmailValid || !isPasswordValid) {
    return sendError(
      res,
      'Invalid administrator email or password.',
      401,
      { code: 'INVALID_CREDENTIALS' }
    );
  }

  const token = signSessionToken({ email: configuredEmail });
  res.cookie(ADMIN_COOKIE_NAME, token, getAdminCookieOptions());

  return sendSuccess(
    res,
    {
      authenticated: true,
      admin: {
        email: configuredEmail,
        role: 'admin',
      },
    },
    'Signed in as Administrator',
    200
  );
});

/**
 * POST /api/auth/logout
 * Clears the admin HttpOnly session cookie.
 */
export const logout = asyncHandler(async (req, res) => {
  const cookieOpts = getAdminCookieOptions();
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: cookieOpts.httpOnly,
    sameSite: cookieOpts.sameSite,
    path: cookieOpts.path,
    secure: cookieOpts.secure,
  });

  return sendSuccess(
    res,
    {
      authenticated: false,
      admin: null,
    },
    'Signed out successfully',
    200
  );
});

/**
 * GET /api/auth/me
 * Returns current session status (never 401 on public visit).
 */
export const getSession = asyncHandler(async (req, res) => {
  if (!req.admin) {
    return sendSuccess(
      res,
      {
        authenticated: false,
        admin: null,
      },
      null,
      200
    );
  }

  return sendSuccess(
    res,
    {
      authenticated: true,
      admin: {
        email: req.admin.email,
        role: req.admin.role,
      },
    },
    null,
    200
  );
});

export default {
  login,
  logout,
  getSession,
};
