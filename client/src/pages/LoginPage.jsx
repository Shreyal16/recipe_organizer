import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChefHat,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowLeft,
  LogOut,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import ErrorBanner from '../components/common/ErrorBanner';

export default function LoginPage() {
  const { isAdmin, admin, login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const fromPath = location.state?.from
    ? `${location.state.from.pathname || '/'}${location.state.from.search || ''}`
    : '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your administrator email and password.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await login({ email: email.trim(), password });
      navigate(fromPath === '/login' ? '/' : fromPath, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      setSubmitting(true);
      await logout();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8 sm:py-12">
      <div className="mb-4">
        <Link to="/">
          <Button variant="ghost" size="sm" icon={ArrowLeft}>
            Back to Public Website
          </Button>
        </Link>
      </div>

      <div className="bg-surface-card border border-surface-border rounded-3xl p-6 sm:p-8 shadow-sm transition-colors">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-brand-600 text-white flex items-center justify-center shadow-sm mb-3">
            {isAdmin ? <ShieldCheck className="w-6 h-6" /> : <ChefHat className="w-6 h-6" />}
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800/60 mb-2">
            Private Administrator Portal
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-surface-text tracking-tight">
            {isAdmin ? 'Administrator Session Active' : 'Administrator Sign In'}
          </h1>
          <p className="text-xs text-surface-muted mt-1.5 leading-relaxed">
            {isAdmin
              ? 'You have full management access across recipes, favorites, weekly meal plans, grocery lists, and personalized insights.'
              : 'Public browsing requires no login. Sign in to unlock recipe editing, meal planning, grocery management, and pantry preferences.'}
          </p>
        </div>

        {isAdmin ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                  Signed in as Administrator
                </p>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 truncate">
                  {admin?.email || 'Admin'}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => navigate('/')}
              >
                Go to Dashboard
              </Button>
              <Button
                variant="secondary"
                icon={LogOut}
                loading={submitting}
                onClick={handleLogout}
              >
                Sign Out
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <ErrorBanner message={error} />}

            <Input
              label="Administrator Email"
              id="admin-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              icon={Mail}
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <div className="w-full">
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-gray-700 dark:text-surface-text uppercase tracking-wider mb-1.5"
              >
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Enter administrator password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full rounded-lg text-sm text-gray-900 border border-gray-300 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 bg-white pl-9 pr-10 py-2"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              icon={ShieldCheck}
              loading={submitting}
              className="w-full"
            >
              Sign in as Administrator
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
