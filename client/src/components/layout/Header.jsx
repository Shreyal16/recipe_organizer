import React from 'react';
import { Link } from 'react-router-dom';
import { ChefHat, Lock, ShieldCheck, LogOut } from 'lucide-react';
import ThemeToggle from '../common/ThemeToggle';
import { useAuth } from '../../context/AuthContext';

export default function Header({ title = 'Recipe Organizer' }) {
  const { isAdmin, logout } = useAuth();
  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <header className="h-16 bg-surface-card border-b border-surface-border sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between transition-colors">
      {/* Mobile Branding / Desktop Title */}
      <div className="flex items-center gap-3">
        <div className="md:hidden flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white shadow-xs">
            <ChefHat className="w-5 h-5" />
          </div>
          <span className="font-bold text-surface-text text-sm">Recipe Planner</span>
        </div>
        <h2 className="hidden md:block text-xl font-bold text-surface-text tracking-tight">
          {title}
        </h2>
      </div>

      {/* Date, Auth Status & Theme Selector */}
      <div className="flex items-center gap-2 sm:gap-3">
        <span className="hidden lg:inline-block text-xs font-medium text-surface-muted bg-surface-subtle px-3 py-1.5 rounded-full border border-surface-border">
          {todayFormatted}
        </span>

        {isAdmin ? (
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800/60">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </span>
            <button
              type="button"
              onClick={logout}
              title="Sign out of Administrator mode"
              aria-label="Sign out of Administrator mode"
              className="inline-flex items-center gap-1 text-xs font-medium text-surface-muted hover:text-red-600 dark:hover:text-red-400 bg-surface-subtle px-2.5 py-1.5 rounded-full border border-surface-border transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-surface-text hover:text-brand-700 dark:hover:text-brand-300 bg-surface-subtle hover:bg-brand-50 dark:hover:bg-brand-950/40 px-3 py-1.5 rounded-full border border-surface-border transition-colors"
            title="Sign in as Administrator"
          >
            <Lock className="w-3.5 h-3.5 text-surface-muted" />
            <span>Admin Login</span>
          </Link>
        )}

        <ThemeToggle />
      </div>
    </header>
  );
}
