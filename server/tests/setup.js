import { beforeAll, afterAll } from 'vitest';
import { hashPassword } from '../src/utils/auth.js';

export const TEST_ADMIN_EMAIL = 'admin@recipeorganizer.test';
export const TEST_ADMIN_PASSWORD = 'TestAdminPassword!123';
const TEST_ADMIN_HASH = hashPassword(TEST_ADMIN_PASSWORD);
const TEST_AUTH_SECRET = 'test-auth-secret-recipe-organizer';

// Initialize synchronously for test collection as well as inside hooks
process.env.NODE_ENV = 'test';
process.env.ADMIN_EMAIL = TEST_ADMIN_EMAIL;
process.env.ADMIN_PASSWORD_HASH = TEST_ADMIN_HASH;
process.env.AUTH_SECRET = TEST_AUTH_SECRET;

// Global test setup for backend tests
beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.ADMIN_EMAIL = TEST_ADMIN_EMAIL;
  process.env.ADMIN_PASSWORD_HASH = TEST_ADMIN_HASH;
  process.env.AUTH_SECRET = TEST_AUTH_SECRET;
});

afterAll(async () => {
  // Global test teardown
});
