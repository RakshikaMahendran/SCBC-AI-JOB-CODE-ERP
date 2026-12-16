import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../firebase/firebase.js', () => ({
  db: null,
  requireDb: () => {
    throw new Error('Mocked');
  },
  isFirebaseConfigured: false,
  isEmulatorMode: false,
  firebaseConfigStatus: {
    isConfigured: false,
    isEmulatorMode: false,
    planTarget: 'Firebase Spark (Free Plan)',
  },
}));

vi.mock('react-chartjs-2', () => ({
  Bar: () => <div data-testid="mock-bar-chart" />,
  Doughnut: () => <div data-testid="mock-doughnut-chart" />,
}));

import { StaffProvider } from '../context/StaffContext.jsx';
import { DataProvider } from '../context/DataContext.jsx';
import Layout from '../components/layout/Layout.jsx';
import { AppRoutes } from '../App.jsx';

function renderAtRoute(route) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <StaffProvider>
        <DataProvider>
          <Layout>
            <AppRoutes />
          </Layout>
        </DataProvider>
      </StaffProvider>
    </MemoryRouter>
  );
}

describe('VTR Application Routing & Layout', () => {
  it('opens directly to Dashboard without login and displays VTR branding + sidebar', () => {
    renderAtRoute('/');
    expect(screen.getByRole('heading', { name: /VAT Registration Overview/i })).toBeInTheDocument();
    expect(screen.getByText(/VTR – VAT Registration/i)).toBeInTheDocument();
    expect(screen.getByText(/CORPORATE LEGAL DIVISION/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Select Staff \(Required\)/i })).toBeInTheDocument();
  });

  it('renders all key sidebar routes cleanly', () => {
    const routes = [
      ['/companies', /All Companies/i],
      ['/companies/new', /Register Company/i],
      ['/vtr/new', /New VTR Registration/i],
      ['/vtr', /All VTR Applications/i],
      ['/vtr/pending', /Pending Applications/i],
      ['/vtr/approved', /Approved Registrations/i],
      ['/vtr/history', /Registration History/i],
      ['/documents', /Documents/i],
      ['/reports', /Reports & Analytics/i],
      ['/notifications', /Notifications/i],
      ['/staff', /Staff Management/i],
      ['/audit-logs', /Audit Logs/i],
      ['/settings', /Settings & VTR Rules/i],
      ['/profile', /My Profile/i],
    ];

    routes.forEach(([path, headingRegex]) => {
      const { unmount } = renderAtRoute(path);
      expect(screen.getByRole('heading', { level: 1, name: headingRegex })).toBeInTheDocument();
      unmount();
    });
  });

  it('renders 404 page on unknown route', () => {
    renderAtRoute('/unknown-route');
    expect(screen.getByText('404')).toBeInTheDocument();
  });
});
