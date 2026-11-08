import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import ProtectedRoute from '@/components/auth/ProtectedRoute';

// Placeholder dashboard — will be built in Phase 2B
function DashboardPage() {
  const { user, logout } = useAuthStore();

  return (
    <div className="min-h-screen bg-bg-primary p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold gradient-text mb-2">Dashboard</h1>
        <p className="text-fm-text-secondary mb-6">
          Welcome back, <span className="text-fm-text-primary font-medium">{user?.name}</span>
        </p>
        <div className="glass rounded-xl p-6 mb-4">
          <h2 className="text-lg font-semibold text-fm-text-primary mb-3">Your Profile</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex gap-2">
              <dt className="text-fm-text-muted w-20">Name:</dt>
              <dd className="text-fm-text-primary">{user?.name}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-fm-text-muted w-20">Email:</dt>
              <dd className="text-fm-text-primary">{user?.email}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-fm-text-muted w-20">Role:</dt>
              <dd className="text-fm-text-primary capitalize">{user?.role}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-fm-text-muted w-20">ID:</dt>
              <dd className="text-fm-text-muted font-mono text-xs">{user?.id}</dd>
            </div>
          </dl>
        </div>
        <p className="text-fm-text-muted text-sm mb-4">
          Full dashboard UI will be built in Phase 2B.
        </p>
        <button
          onClick={logout}
          className="px-5 py-2.5 rounded-xl bg-bg-elevated border border-border-default text-fm-text-primary text-sm font-medium hover:border-border-hover hover:bg-bg-hover transition-all cursor-pointer"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}

function AuthRedirect({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isInitialized } = useAuthStore();
  if (isInitialized && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  const restoreSession = useAuthStore((s) => s.restoreSession);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#171020',
            color: '#F7F0F8',
            border: '1px solid rgba(189, 69, 232, 0.2)',
          },
        }}
      />
      <Routes>
        <Route path="/login" element={<AuthRedirect><LoginPage /></AuthRedirect>} />
        <Route path="/register" element={<AuthRedirect><RegisterPage /></AuthRedirect>} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
