/**
 * Application Routes with Code Splitting - T221
 * 
 * Lazy-loaded routes for optimal bundle splitting.
 */

import { lazy, Suspense, ComponentType } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { EditorSkeleton, DocumentListSkeleton, PanelSkeleton } from './components/ui/Skeleton';

// Loading fallbacks
function EditorLoading() {
  return (
    <div className="flex-1 flex flex-col">
      <EditorSkeleton />
    </div>
  );
}

function DashboardLoading() {
  return (
    <div className="flex-1 p-6">
      <DocumentListSkeleton count={8} />
    </div>
  );
}

function SettingsLoading() {
  return (
    <div className="flex-1 p-6 max-w-2xl mx-auto">
      <PanelSkeleton />
    </div>
  );
}

function GenericLoading() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
    </div>
  );
}

// Lazy load components
const Editor = lazy(() => import('./components/editor/Editor'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Settings = lazy(() => import('./pages/Settings'));
const DocumentView = lazy(() => import('./pages/DocumentView'));
const ProjectView = lazy(() => import('./pages/ProjectView'));
const Trash = lazy(() => import('./pages/Trash'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Premium = lazy(() => import('./pages/Premium'));
const Profile = lazy(() => import('./pages/Profile'));
const Help = lazy(() => import('./pages/Help'));
const Onboarding = lazy(() => import('./components/onboarding/Onboarding'));

// Auth pages
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));

// Error pages
const NotFound = lazy(() => import('./pages/NotFound'));
const ServerError = lazy(() => import('./pages/ServerError'));

// Helper to wrap component in Suspense
function withSuspense<P extends object>(
  Component: ComponentType<P>,
  Fallback: ComponentType = GenericLoading
) {
  return function SuspenseWrapper(props: P) {
    return (
      <Suspense fallback={<Fallback />}>
        <Component {...props} />
      </Suspense>
    );
  };
}

// Wrapped components
const LazyEditor = withSuspense(Editor, EditorLoading);
const LazyDashboard = withSuspense(Dashboard, DashboardLoading);
const LazySettings = withSuspense(Settings, SettingsLoading);
const LazyDocumentView = withSuspense(DocumentView, EditorLoading);
const LazyProjectView = withSuspense(ProjectView, DashboardLoading);
const LazyTrash = withSuspense(Trash, DashboardLoading);
const LazyAnalytics = withSuspense(Analytics, GenericLoading);
const LazyPremium = withSuspense(Premium, GenericLoading);
const LazyProfile = withSuspense(Profile, SettingsLoading);
const LazyHelp = withSuspense(Help, GenericLoading);
const LazyOnboarding = withSuspense(Onboarding, GenericLoading);

// Auth
const LazyLogin = withSuspense(Login, GenericLoading);
const LazyRegister = withSuspense(Register, GenericLoading);
const LazyForgotPassword = withSuspense(ForgotPassword, GenericLoading);
const LazyResetPassword = withSuspense(ResetPassword, GenericLoading);

// Errors
const LazyNotFound = withSuspense(NotFound, GenericLoading);
const LazyServerError = withSuspense(ServerError, GenericLoading);

// Preload functions for predictive loading
export const preloadEditor = () => import('./components/editor/Editor');
export const preloadDashboard = () => import('./pages/Dashboard');
export const preloadSettings = () => import('./pages/Settings');
export const preloadAnalytics = () => import('./pages/Analytics');

// Protected route wrapper
interface ProtectedRouteProps {
  children: React.ReactNode;
  isAuthenticated: boolean;
  redirectTo?: string;
}

function ProtectedRoute({ children, isAuthenticated, redirectTo = '/login' }: ProtectedRouteProps) {
  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }
  return <>{children}</>;
}

// Public only route (redirect if authenticated)
interface PublicOnlyRouteProps {
  children: React.ReactNode;
  isAuthenticated: boolean;
  redirectTo?: string;
}

function PublicOnlyRoute({ children, isAuthenticated, redirectTo = '/dashboard' }: PublicOnlyRouteProps) {
  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }
  return <>{children}</>;
}

// Main application routes
interface AppRoutesProps {
  isAuthenticated: boolean;
  hasCompletedOnboarding: boolean;
}

export function AppRoutes({ isAuthenticated, hasCompletedOnboarding }: AppRoutesProps) {
  // Show onboarding for new authenticated users
  if (isAuthenticated && !hasCompletedOnboarding) {
    return (
      <Routes>
        <Route path="/onboarding" element={<LazyOnboarding />} />
        <Route path="*" element={<Navigate to="/onboarding" replace />} />
      </Routes>
    );
  }
  
  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={
          <PublicOnlyRoute isAuthenticated={isAuthenticated}>
            <LazyLogin />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute isAuthenticated={isAuthenticated}>
            <LazyRegister />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicOnlyRoute isAuthenticated={isAuthenticated}>
            <LazyForgotPassword />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/reset-password/:token"
        element={
          <PublicOnlyRoute isAuthenticated={isAuthenticated}>
            <LazyResetPassword />
          </PublicOnlyRoute>
        }
      />
      
      {/* Protected routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <LazyDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/document/:id"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <LazyDocumentView />
          </ProtectedRoute>
        }
      />
      <Route
        path="/document/:id/edit"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <LazyEditor />
          </ProtectedRoute>
        }
      />
      <Route
        path="/project/:id"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <LazyProjectView />
          </ProtectedRoute>
        }
      />
      <Route
        path="/trash"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <LazyTrash />
          </ProtectedRoute>
        }
      />
      <Route
        path="/analytics"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <LazyAnalytics />
          </ProtectedRoute>
        }
      />
      <Route
        path="/premium"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <LazyPremium />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings/*"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <LazySettings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <LazyProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/help"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <LazyHelp />
          </ProtectedRoute>
        }
      />
      
      {/* Redirects */}
      <Route path="/" element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />} />
      
      {/* Error pages */}
      <Route path="/500" element={<LazyServerError />} />
      <Route path="*" element={<LazyNotFound />} />
    </Routes>
  );
}

export default AppRoutes;
