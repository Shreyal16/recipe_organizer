import request from 'supertest';
import { ADMIN_COOKIE_NAME, signSessionToken } from '../src/utils/auth.js';
import { TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD } from './setup.js';

/**
 * Returns a valid Cookie header array signed for the test Administrator.
 */
export const getAdminCookieHeader = () => {
  const token = signSessionToken({ email: TEST_ADMIN_EMAIL });
  return [`${ADMIN_COOKIE_NAME}=${token}`];
};

/**
 * Creates a Supertest agent authenticated via real POST /api/auth/login.
 */
export const createAdminAgent = async (app) => {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/login')
    .send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD });

  if (res.status !== 200) {
    throw new Error(`Failed to authenticate test admin agent: HTTP ${res.status}`);
  }
  return agent;
};

export default {
  getAdminCookieHeader,
  createAdminAgent,
};
