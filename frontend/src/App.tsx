import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Pages (stubs — will be built in Phase 2)
function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-primary">
      <div className="glass rounded-2xl p-8 max-w-md w-full text-center">
        <h1 className="text-3xl font-bold gradient-text mb-2">FlowMind AI</h1>
        <p className="text-fm-text-secondary mb-6">Enterprise AI Workflow Orchestration</p>
        <p className="text-fm-text-muted text-sm">Authentication module — coming in Phase 2</p>
      </div>
    </div>
  );
}

function DashboardPage() {
  return (
    <div className="min-h-screen bg-bg-primary p-8">
      <h1 className="text-3xl font-bold gradient-text mb-2">Dashboard</h1>
      <p className="text-fm-text-secondary">Dashboard module — coming in Phase 2</p>
    </div>
  );
}

export default function App() {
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
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
