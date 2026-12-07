import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import Recipe from '../src/models/Recipe.js';
import Favorite from '../src/models/Favorite.js';
import MealPlan from '../src/models/MealPlan.js';
import GroceryList from '../src/models/GroceryList.js';
import UserPreference from '../src/models/UserPreference.js';
import { setupTestDb, teardownTestDb, clearTestDb } from './testDb.js';
import { TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD } from './setup.js';
import { createAdminAgent } from './testAuth.js';

describe('Admin Authentication & Public vs Protected Routes', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  it('GET /api/auth/me returns authenticated: false when unauthenticated', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.authenticated).toBe(false);
    expect(res.body.data.admin).toBeNull();
  });

  it('POST /api/auth/login rejects invalid credentials with 401', async () => {
    const wrongPass = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: 'wrong-password' });
    expect(wrongPass.status).toBe(401);
    expect(wrongPass.body.success).toBe(false);

    const wrongEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-admin@example.com', password: TEST_ADMIN_PASSWORD });
    expect(wrongEmail.status).toBe(401);
    expect(wrongEmail.body.success).toBe(false);
  });

  it('POST /api/auth/login sets HttpOnly cookie, /me reflects session, and /logout clears it', async () => {
    const agent = request.agent(app);

    const loginRes = await agent
      .post('/api/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.authenticated).toBe(true);
    expect(loginRes.body.data.admin.email).toBe(TEST_ADMIN_EMAIL);

    const setCookieHeader = loginRes.headers['set-cookie']?.join(';') || '';
    expect(setCookieHeader).toContain('ro_admin_session=');
    expect(setCookieHeader).toContain('HttpOnly');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.authenticated).toBe(true);

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.data.authenticated).toBe(false);

    const meAfterLogout = await agent.get('/api/auth/me');
    expect(meAfterLogout.status).toBe(200);
    expect(meAfterLogout.body.data.authenticated).toBe(false);
  });

  it('rejects unauthenticated requests to all admin-only mutation and preference endpoints with 401', async () => {
    const fakeId = '507f1f77bcf86cd799439011';

    const checks = [
      request(app).post('/api/recipes').send({ title: 'Test' }),
      request(app).put(`/api/recipes/${fakeId}`).send({ title: 'Updated' }),
      request(app).delete(`/api/recipes/${fakeId}`),
      request(app).post('/api/favorites').send({ recipeId: fakeId }),
      request(app).delete(`/api/favorites/${fakeId}`),
      request(app).post('/api/meal-plans').send({ weekStartDate: '2026-11-23', days: [] }),
      request(app).put(`/api/meal-plans/${fakeId}`).send({ days: [] }),
      request(app).delete(`/api/meal-plans/${fakeId}`),
      request(app).post('/api/grocery-lists/generate').send({ weekStartDate: '2026-11-23' }),
      request(app).put(`/api/grocery-lists/${fakeId}`).send({ items: [] }),
      request(app).post(`/api/grocery-lists/${fakeId}/items`).send({ ingredientName: 'Salt' }),
      request(app).patch(`/api/grocery-lists/${fakeId}/items/${fakeId}`).send({ isPurchased: true }),
      request(app).delete(`/api/grocery-lists/${fakeId}/items/${fakeId}`),
      request(app).get('/api/preferences'),
      request(app).put('/api/preferences').send({ pantryIngredients: ['salt'] }),
    ];

    const responses = await Promise.all(checks);
    for (const res of responses) {
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.details.code).toBe('ADMIN_AUTH_REQUIRED');
    }
  });

  it('allows public GET access to recipes, favorites, meal plans, grocery lists, and non-personalized insights', async () => {
    const recipe = await Recipe.create({
      title: 'Public Pasta',
      description: 'Simple garlic pasta.',
      cuisine: 'Italian',
      mealType: 'Dinner',
      prepTimeMinutes: 15,
      servings: 2,
      ingredients: [{ name: 'Garlic', quantity: 2, unit: 'clove' }],
      instructions: [{ step: 1, text: 'Cook pasta.' }],
    });
    await Favorite.create({ recipeId: recipe._id });
    await UserPreference.create({
      profileKey: 'default',
      preferredCuisines: ['Italian'],
      pantryIngredients: ['garlic'],
    });
    await MealPlan.create({
      weekStartDate: new Date('2026-11-23T00:00:00.000Z'),
      days: [],
    });
    await GroceryList.create({
      weekStartDate: new Date('2026-11-23T00:00:00.000Z'),
      items: [{ ingredientName: 'Garlic', quantity: 2, unit: 'clove', isPurchased: false }],
    });

    const recipesRes = await request(app).get('/api/recipes');
    expect(recipesRes.status).toBe(200);
    expect(recipesRes.body.data.length).toBe(1);

    const favsRes = await request(app).get('/api/favorites');
    expect(favsRes.status).toBe(200);
    expect(favsRes.body.data.length).toBe(1);

    const planRes = await request(app).get('/api/meal-plans/2026-11-23');
    expect(planRes.status).toBe(200);

    const groceryRes = await request(app).get('/api/grocery-lists/2026-11-23');
    expect(groceryRes.status).toBe(200);
    expect(groceryRes.body.data.items.length).toBe(1);

    // Public insights omit personal saved recipes and pantry recommendations
    const publicInsightsRes = await request(app).get('/api/insights');
    expect(publicInsightsRes.status).toBe(200);
    expect(publicInsightsRes.body.data.isPersonalized).toBe(false);
    expect(publicInsightsRes.body.data.preferredCuisines.length).toBe(1);
    expect(publicInsightsRes.body.data.commonIngredients.length).toBe(1);
    expect(publicInsightsRes.body.data.frequentlySavedRecipes).toEqual([]);
    expect(publicInsightsRes.body.data.recommendations).toEqual([]);

    // Admin insights include full personalized data
    const adminAgent = await createAdminAgent(app);
    const adminInsightsRes = await adminAgent.get('/api/insights');
    expect(adminInsightsRes.status).toBe(200);
    expect(adminInsightsRes.body.data.isPersonalized).toBe(true);
    expect(adminInsightsRes.body.data.frequentlySavedRecipes.length).toBe(1);
    expect(adminInsightsRes.body.data.recommendations.length).toBe(1);
  });
});
