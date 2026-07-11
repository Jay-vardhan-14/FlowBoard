import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useEffect } from 'react';
import { useAuthStore } from './stores/authStore';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Workspaces from './pages/Workspaces';
import WorkspaceDetail from './pages/WorkspaceDetail';
import DashboardPage from './pages/DashboardPage';
import Board from './pages/Board';

export default function App() {
  const { isAuthenticated, fetchProfile } = useAuthStore();

  // Validate stored token on mount
  useEffect(() => {
    if (isAuthenticated) {
      fetchProfile();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected routes */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/workspaces" element={<Workspaces />} />
          <Route path="/workspaces/new" element={<Workspaces />} />
          <Route path="/workspaces/:id" element={<DashboardPage />} />
          <Route path="/workspaces/:id/boards" element={<WorkspaceDetail />} />
          <Route path="/boards/:id" element={<Board />} />
        </Route>

        {/* Default redirect */}
        <Route path="*" element={<Navigate to={isAuthenticated ? '/workspaces' : '/login'} replace />} />
      </Routes>

      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#141415',
            color: '#FAFAFA',
            border: '1px solid #262628',
            fontSize: '13px',
            borderRadius: '6px',
          },
        }}
      />
    </BrowserRouter>
  );
}
