import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import PlatformAdminDashboard from './pages/PlatformAdminDashboard';
import ManageCommunityAdmins from './pages/ManageCommunityAdmins';
import PlatformCommunities from './pages/PlatformCommunities';
import Households from './pages/Households';
import Profile from './pages/Profile';
import Placeholder from './pages/Placeholder';
import Home from './pages/Home';
import Readings from './pages/Readings';
import UsageHistory from './pages/UsageHistory';
import Billing from './pages/Billing';
import MyBills from './pages/MyBills';
import Tariffs from './pages/Tariffs';
import Purchases from './pages/Purchases';
import Leakage from './pages/Leakage';
import Notifications from './pages/Notifications';
import Reports from './pages/Reports';
import Support from './pages/Support';
import Announcements from './pages/Announcements';
import VerifyAdmin from './pages/VerifyAdmin';

const HomeSelector = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (user) {
    return <Layout />;
  }

  return <Home />;
};

const DashboardRedirect = () => {
  const { user } = useAuth();
  if (user?.role === 'PLATFORM_ADMIN') {
    return <Navigate to="/platform-admin/dashboard" replace />;
  }
  return <Navigate to="/dashboard" replace />;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<HomeSelector />}>
            <Route index element={<DashboardRedirect />} />
            
            <Route
              path="platform-admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}>
                  <PlatformAdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="platform-admin/community-admins"
              element={
                <ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}>
                  <ManageCommunityAdmins />
                </ProtectedRoute>
              }
            />
            <Route
              path="platform-admin/communities"
              element={
                <ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}>
                  <PlatformCommunities />
                </ProtectedRoute>
              }
            />

            <Route
              path="dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            
            <Route
              path="households"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Households />
                </ProtectedRoute>
              }
            />
            <Route
              path="tariffs"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Tariffs />
                </ProtectedRoute>
              }
            />
            <Route
              path="billing"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Billing />
                </ProtectedRoute>
              }
            />
            <Route
              path="readings"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Readings />
                </ProtectedRoute>
              }
            />
            <Route
              path="purchases"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Purchases />
                </ProtectedRoute>
              }
            />
            <Route
              path="leakage"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Leakage />
                </ProtectedRoute>
              }
            />
            <Route
              path="announcements"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Announcements />
                </ProtectedRoute>
              }
            />

            <Route
              path="history"
              element={
                <ProtectedRoute allowedRoles={['RESIDENT']}>
                  <UsageHistory />
                </ProtectedRoute>
              }
            />
            <Route
              path="bills"
              element={
                <ProtectedRoute allowedRoles={['RESIDENT']}>
                  <MyBills />
                </ProtectedRoute>
              }
            />
            <Route
              path="notifications"
              element={
                <ProtectedRoute>
                  <Notifications />
                </ProtectedRoute>
              }
            />

            <Route
              path="reports"
              element={
                <ProtectedRoute>
                  <Reports />
                </ProtectedRoute>
              }
            />
            <Route
              path="support"
              element={
                <ProtectedRoute>
                  <Support />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-admin" element={<VerifyAdmin />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
