import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders } from './testUtils';
import LoginPage from '../pages/LoginPage';
import RecipesPage from '../pages/RecipesPage';
import MealPlannerPage from '../pages/MealPlannerPage';
import GroceryListPage from '../pages/GroceryListPage';
import InsightsPage from '../pages/InsightsPage';
import Sidebar from '../components/layout/Sidebar';
import * as authService from '../services/authService';
import * as recipeService from '../services/recipeService';
import * as mealPlanService from '../services/mealPlanService';
import * as groceryListService from '../services/groceryListService';
import * as insightsService from '../services/insightsService';
import * as preferenceService from '../services/preferenceService';
import { mockRecipes, mockMealPlan, mockGroceryList } from './fixtures/mockData';

vi.mock('../services/authService');
vi.mock('../services/recipeService');
vi.mock('../services/mealPlanService');
vi.mock('../services/groceryListService');
vi.mock('../services/insightsService');
vi.mock('../services/preferenceService');
vi.mock('../services/favoriteService', () => ({
  getFavorites: vi.fn().mockResolvedValue({ success: true, data: [] }),
  addFavorite: vi.fn().mockResolvedValue({ success: true, data: {} }),
  removeFavorite: vi.fn().mockResolvedValue({ success: true, data: {} }),
  default: {
    getFavorites: vi.fn().mockResolvedValue({ success: true, data: [] }),
    addFavorite: vi.fn().mockResolvedValue({ success: true, data: {} }),
    removeFavorite: vi.fn().mockResolvedValue({ success: true, data: {} }),
  },
}));

describe('Public Visitor vs Private Admin Access Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Sidebar Navigation Auth Controls', () => {
    it('shows Admin Login link in Read-Only mode when logged out', () => {
      renderWithProviders(<Sidebar />, { isAdmin: false });
      expect(screen.getByRole('link', { name: /Admin Login/i })).toHaveAttribute('href', '/login');
      expect(screen.getByText(/Read-Only/i)).toBeInTheDocument();
    });

    it('shows Admin Mode Active and Sign Out button when authenticated', () => {
      renderWithProviders(<Sidebar />, {
        isAdmin: true,
        admin: { email: 'chef@example.com', role: 'admin' },
      });
      expect(screen.getByText(/Admin Mode Active/i)).toBeInTheDocument();
      expect(screen.getByText('chef@example.com')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Sign Out/i })).toBeInTheDocument();
    });
  });

  describe('LoginPage Component', () => {
    it('submits credentials, signs in as administrator, and redirects', async () => {
      const user = userEvent.setup();
      authService.getSession.mockResolvedValue({
        success: true,
        data: { authenticated: false, admin: null },
      });
      authService.login.mockResolvedValue({
        success: true,
        data: { authenticated: true, admin: { email: 'admin@example.com', role: 'admin' } },
      });

      renderWithProviders(
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>Dashboard Landing</div>} />
        </Routes>,
        { initialEntries: ['/login'], isAdmin: null }
      );

      await waitFor(() => {
        expect(screen.getByLabelText(/Administrator Email/i)).toBeInTheDocument();
      });

      await user.type(screen.getByLabelText(/Administrator Email/i), 'admin@example.com');
      await user.type(screen.getByLabelText('Password *'), 'Secret123!');
      await user.click(screen.getByRole('button', { name: /Sign in as Administrator/i }));

      await waitFor(() => {
        expect(authService.login).toHaveBeenCalledWith({
          email: 'admin@example.com',
          password: 'Secret123!',
        });
        expect(screen.getByText('Dashboard Landing')).toBeInTheDocument();
      });
    });

    it('renders error banner on invalid admin credentials', async () => {
      const user = userEvent.setup();
      authService.login.mockRejectedValue({
        status: 401,
        message: 'Invalid administrator email or password.',
      });

      renderWithProviders(<LoginPage />, { isAdmin: false });

      await user.type(screen.getByLabelText(/Administrator Email/i), 'wrong@example.com');
      await user.type(screen.getByLabelText('Password *'), 'badpass');
      await user.click(screen.getByRole('button', { name: /Sign in as Administrator/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/Invalid administrator email or password/i)
        ).toBeInTheDocument();
      });
    });
  });

  describe('Public Read-Only Locked Controls', () => {
    it('shows locked Add Recipe button on RecipesPage and opens Admin prompt on click', async () => {
      const user = userEvent.setup();
      recipeService.getRecipes.mockResolvedValue({
        success: true,
        data: mockRecipes,
        meta: { page: 1, limit: 12, total: 3, totalPages: 1 },
      });

      renderWithProviders(<RecipesPage />, { isAdmin: false });

      await waitFor(() => {
        expect(screen.getByText('Creamy Garlic Tuscan Pasta')).toBeInTheDocument();
      });

      const addBtn = screen.getByRole('button', { name: /Add Recipe/i });
      expect(addBtn).toHaveAttribute('aria-disabled', 'true');

      await user.click(addBtn);

      await waitFor(() => {
        expect(screen.getByText(/Administrator Access Required/i)).toBeInTheDocument();
        expect(screen.getByText(/Sign in as Administrator to add new recipes/i)).toBeInTheDocument();
      });
    });

    it('renders read-only banner and locked slot controls on MealPlannerPage', async () => {
      const user = userEvent.setup();
      mealPlanService.getMealPlan.mockResolvedValue({
        success: true,
        data: mockMealPlan,
      });

      renderWithProviders(<MealPlannerPage />, {
        initialEntries: ['/planner?week=2026-11-23'],
        isAdmin: false,
      });

      await waitFor(() => {
        expect(screen.getByText(/Read-only weekly meal plan preview/i)).toBeInTheDocument();
      });

      const addSlotBtn = screen.getAllByRole('button', {
        name: /Add recipe to Monday Breakfast/i,
      })[0];
      expect(addSlotBtn).toHaveAttribute('aria-disabled', 'true');

      await user.click(addSlotBtn);
      await waitFor(() => {
        expect(
          screen.getByText(/Sign in as Administrator to manage weekly meal plans/i)
        ).toBeInTheDocument();
      });
    });

    it('renders read-only banner and locked actions on GroceryListPage', async () => {
      const user = userEvent.setup();
      groceryListService.getGroceryList.mockResolvedValue({
        success: true,
        data: mockGroceryList,
      });

      renderWithProviders(<GroceryListPage />, { isAdmin: false });

      await waitFor(() => {
        expect(screen.getByText(/Read-only grocery checklist preview/i)).toBeInTheDocument();
        expect(screen.getByText('Baby Spinach')).toBeInTheDocument();
      });

      const checkboxBtn = screen.getAllByRole('button', { name: /Mark as purchased/i })[0];
      expect(checkboxBtn).toHaveAttribute('aria-disabled', 'true');

      await user.click(checkboxBtn);
      await waitFor(() => {
        expect(
          screen.getByText(/Sign in as Administrator to edit grocery lists/i)
        ).toBeInTheDocument();
      });
    });

    it('shows public collection charts and locks personal sections on InsightsPage for visitors', async () => {
      insightsService.getInsights.mockResolvedValue({
        success: true,
        data: {
          isPersonalized: false,
          preferredCuisines: [{ cuisine: 'Italian', count: 5 }],
          popularMealTypes: [{ mealType: 'Dinner', count: 5 }],
          commonIngredients: [{ ingredient: 'garlic', count: 4 }],
          frequentlySavedRecipes: [],
          recommendations: [],
        },
      });

      renderWithProviders(<InsightsPage />, { isAdmin: false });

      await waitFor(() => {
        expect(screen.getByText(/Pantry Ingredients & Personal Preferences/i)).toBeInTheDocument();
        expect(screen.getByText(/Personalized Pantry Recommendations/i)).toBeInTheDocument();
      });

      expect(preferenceService.getPreferences).not.toHaveBeenCalled();
    });
  });
});
