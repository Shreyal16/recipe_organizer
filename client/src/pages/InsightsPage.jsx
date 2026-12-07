import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import insightsService from '../services/insightsService';
import { useAuth } from '../context/AuthContext';
import CuisineDistributionChart from '../components/insights/CuisineDistributionChart';
import PopularMealTypesChart from '../components/insights/PopularMealTypesChart';
import CommonIngredientsChart from '../components/insights/CommonIngredientsChart';
import SavedRecipesList from '../components/insights/SavedRecipesList';
import PantryPreferencesCard from '../components/insights/PantryPreferencesCard';
import RecommendationsList from '../components/insights/RecommendationsList';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorBanner from '../components/common/ErrorBanner';
import Button from '../components/common/Button';
import { Sparkles, RefreshCw, Brain, Lock, ShieldCheck, Package } from 'lucide-react';

export default function InsightsPage() {
  const { isAdmin, promptAdminLogin } = useAuth();
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchInsights = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      else setRefreshing(true);
      setError(null);

      const res = await insightsService.getInsights();
      setInsights(res.data);
    } catch (err) {
      console.error('Failed to load insights:', err);
      setError(err.message || 'Failed to fetch AI insights. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights, isAdmin]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-sm font-medium text-surface-muted">
          Computing personalized culinary insights & recommendations...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800/60 mb-2">
            <Brain className="w-3.5 h-3.5" />
            <span>Smart Rule-Based AI Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-text tracking-tight">
            Recipe Insights & Smart Personalization
          </h1>
          <p className="text-sm text-surface-muted mt-1 max-w-2xl">
            Analyze your culinary habits, track collection staples, manage pantry ingredients, and explore rule-based recipe suggestions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchInsights(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-surface-border bg-surface-card hover:bg-surface-subtle text-surface-text transition-colors self-start sm:self-auto shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Recalculating...' : 'Refresh Insights'}
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => fetchInsights()} />}

      {/* 1. Preferences & Pantry Input Card (Admin Only) */}
      <section>
        {isAdmin ? (
          <PantryPreferencesCard onPreferencesSaved={() => fetchInsights(true)} />
        ) : (
          <div className="bg-surface-card border border-surface-border rounded-2xl p-6 shadow-xs transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-surface-text flex items-center gap-2">
                    Pantry Ingredients &amp; Personal Preferences
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface-subtle text-surface-muted border border-surface-border">
                      <Lock className="w-3 h-3" /> Admin Only
                    </span>
                  </h3>
                  <p className="text-xs text-surface-muted mt-1 max-w-2xl">
                    Public visitors can view collection-wide recipe analytics below. Sign in as Administrator to customize pantry ingredients, cuisine preferences, and unlock personalized recipe recommendations.
                  </p>
                </div>
              </div>

              <Button
                variant="primary"
                size="sm"
                icon={ShieldCheck}
                onClick={() => promptAdminLogin('manage pantry ingredients and preferences')}
                className="self-start sm:self-auto shrink-0"
              >
                Sign in as Admin
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* 2. Top-Level Public Visualizations Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category 1: Preferred Cuisines (Collection Analytics) */}
        <CuisineDistributionChart data={insights?.preferredCuisines || []} />

        {/* Category 4: Popular Meal Types (Collection Analytics) */}
        <PopularMealTypesChart data={insights?.popularMealTypes || []} />
      </section>

      {/* 3. Middle Section: Public Common Ingredients & Admin Saved Recipes */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category 3: Common Ingredients (Collection Analytics) */}
        <CommonIngredientsChart data={insights?.commonIngredients || []} />

        {/* Category 2: Frequently Saved Recipes (Admin Personalized) */}
        {isAdmin ? (
          <SavedRecipesList recipes={insights?.frequentlySavedRecipes || []} />
        ) : (
          <div className="bg-surface-card border border-surface-border rounded-2xl p-6 shadow-xs flex flex-col items-center justify-center min-h-[220px] text-center">
            <div className="w-11 h-11 rounded-2xl bg-surface-subtle border border-surface-border flex items-center justify-center text-surface-muted mb-3">
              <Lock className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-surface-text">
              Saved Recipes &amp; Personal Activity
            </h4>
            <p className="text-xs text-surface-muted mt-1 max-w-xs leading-relaxed">
              Personal saved recipe summaries are private to the site administrator.
            </p>
            <Link
              to="/login"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
            >
              Sign in as Admin →
            </Link>
          </div>
        )}
      </section>

      {/* 4. Category 5: Personalized Ingredient-Based Recipe Recommendations */}
      <section>
        {isAdmin ? (
          <RecommendationsList
            recommendations={insights?.recommendations || []}
            onMealAdded={() => fetchInsights(true)}
          />
        ) : (
          <div className="bg-surface-card border border-surface-border rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800/60 flex items-center justify-center text-brand-600 dark:text-brand-400 shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-surface-text flex items-center gap-2">
                  Personalized Pantry Recommendations
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface-subtle text-surface-muted border border-surface-border">
                    <Lock className="w-3 h-3" /> Locked
                  </span>
                </h3>
                <p className="text-xs text-surface-muted mt-1">
                  Sign in as Administrator to receive custom match scores tailored to your kitchen pantry and dietary profile.
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              icon={Lock}
              locked
              onClick={() => promptAdminLogin('access personalized recipe recommendations')}
              className="self-start sm:self-auto shrink-0"
            >
              Unlock Recommendations
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
