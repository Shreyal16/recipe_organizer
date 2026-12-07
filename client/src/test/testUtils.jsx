import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext';
import { AuthProvider } from '../context/AuthContext';
import { FavoritesProvider } from '../context/FavoritesContext';

export function renderWithProviders(
  ui,
  { initialEntries = ['/'], isAdmin = true, admin = null, ...options } = {}
) {
  const resolvedAuth =
    isAdmin === null
      ? null
      : {
          isAdmin,
          admin: isAdmin ? admin || { email: 'admin@test.local', role: 'admin' } : null,
        };

  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ThemeProvider>
        <AuthProvider initialAuth={resolvedAuth}>
          <FavoritesProvider>
            {ui}
          </FavoritesProvider>
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>,
    options
  );
}

export function renderWithRouter(ui, { initialEntries = ['/'], ...options } = {}) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      {ui}
    </MemoryRouter>,
    options
  );
}
