import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import authService from '../services/authService';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';

const AuthContext = createContext(null);

export const AuthProvider = ({ children, initialAuth = null }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [isAdmin, setIsAdmin] = useState(
    initialAuth ? Boolean(initialAuth.isAdmin) : false
  );
  const [admin, setAdmin] = useState(initialAuth?.admin || null);
  const [loading, setLoading] = useState(initialAuth === null);

  // Global prompt modal when a public visitor clicks a locked admin-only control
  const [authPrompt, setAuthPrompt] = useState({
    isOpen: false,
    actionLabel: 'perform this action',
  });

  const refreshSession = useCallback(async () => {
    if (initialAuth !== null) return;
    try {
      setLoading(true);
      const res = await authService.getSession();
      const authenticated = Boolean(res?.data?.authenticated);
      setIsAdmin(authenticated);
      setAdmin(authenticated ? res.data.admin : null);
    } catch (err) {
      console.error('Failed to check admin session:', err?.message || err);
      setIsAdmin(false);
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, [initialAuth]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (credentials) => {
    const res = await authService.login(credentials);
    const authenticated = Boolean(res?.data?.authenticated);
    setIsAdmin(authenticated);
    setAdmin(authenticated ? res.data.admin : null);
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setIsAdmin(false);
      setAdmin(null);
    }
  }, []);

  const promptAdminLogin = useCallback((actionLabel = 'manage this feature') => {
    setAuthPrompt({
      isOpen: true,
      actionLabel,
    });
  }, []);

  const closeAuthPrompt = useCallback(() => {
    setAuthPrompt((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handleGoToLogin = () => {
    closeAuthPrompt();
    navigate('/login', { state: { from: location } });
  };

  const value = {
    isAdmin,
    admin,
    loading,
    login,
    logout,
    refreshSession,
    promptAdminLogin,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}

      <Modal
        isOpen={authPrompt.isOpen}
        onClose={closeAuthPrompt}
        title="Administrator Access Required"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-gray-900">
                Sign in as Administrator to {authPrompt.actionLabel}
              </p>
              <p className="text-xs text-gray-600 leading-relaxed">
                Public visitors can browse recipes, view cooking instructions, inspect public analytics, and explore read-only meal plans and grocery lists. Management actions require the administrator login.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
            <Button variant="secondary" size="sm" onClick={closeAuthPrompt}>
              Continue Browsing
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={ShieldCheck}
              onClick={handleGoToLogin}
            >
              Sign in as Admin
            </Button>
          </div>
        </div>
      </Modal>
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      isAdmin: false,
      admin: null,
      loading: false,
      login: async () => {},
      logout: async () => {},
      refreshSession: async () => {},
      promptAdminLogin: () => {},
    };
  }
  return ctx;
};

export default AuthContext;
