import React from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { StaffProvider } from './context/StaffContext.jsx';
import { DataProvider } from './context/DataContext.jsx';
import Layout from './components/layout/Layout.jsx';

import DashboardPage from './pages/DashboardPage.jsx';
import AllCompaniesPage from './pages/AllCompaniesPage.jsx';
import RegisterCompanyPage from './pages/RegisterCompanyPage.jsx';
import NewVTRRegistrationPage from './pages/NewVTRRegistrationPage.jsx';
import AllVTRApplicationsPage from './pages/AllVTRApplicationsPage.jsx';
import PendingApplicationsPage from './pages/PendingApplicationsPage.jsx';
import ApprovedRegistrationsPage from './pages/ApprovedRegistrationsPage.jsx';
import RegistrationHistoryPage from './pages/RegistrationHistoryPage.jsx';
import DocumentsPage from './pages/DocumentsPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import StaffPage from './pages/StaffPage.jsx';
import AuditLogsPage from './pages/AuditLogsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

function NotFoundPage() {
  return (
    <div className="error-page">
      <div className="code">404</div>
      <h2>Page Not Found</h2>
      <p>The requested VTR dashboard route does not exist.</p>
      <Link to="/" className="btn btn-gold">
        Return to Dashboard
      </Link>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/companies" element={<AllCompaniesPage />} />
      <Route path="/companies/new" element={<RegisterCompanyPage />} />
      <Route path="/vtr/new" element={<NewVTRRegistrationPage />} />
      <Route path="/vtr/edit/:id" element={<NewVTRRegistrationPage />} />
      <Route path="/vtr" element={<AllVTRApplicationsPage />} />
      <Route path="/vtr/pending" element={<PendingApplicationsPage />} />
      <Route path="/vtr/approved" element={<ApprovedRegistrationsPage />} />
      <Route path="/vtr/history" element={<RegistrationHistoryPage />} />
      <Route path="/documents" element={<DocumentsPage />} />
      <Route path="/reports" element={<ReportsPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="/staff" element={<StaffPage />} />
      <Route path="/audit-logs" element={<AuditLogsPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StaffProvider>
        <DataProvider>
          <Layout>
            <AppRoutes />
          </Layout>
        </DataProvider>
      </StaffProvider>
    </BrowserRouter>
  );
}
