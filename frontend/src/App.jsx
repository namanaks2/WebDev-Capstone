import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';

import AuthLayout from './components/AuthLayout.jsx';
import ApplicationLayout from './components/ApplicationLayout.jsx';
import AccountPage from './pages/AccountPage.jsx';
import AdminUsersPage from './pages/AdminUsersPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import ComparisonDetailPage from './pages/ComparisonDetailPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ChatbotPage from './pages/ChatbotPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import GeographicSummaryPage from './pages/GeographicSummaryPage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NewComparisonPage from './pages/NewComparisonPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import { useAuth } from './context/useAuth.js';

function SessionStatus({ title, description, error, onRetry }) {
    return (
        <AuthLayout title={title} description={description}>
            {error ? (
                <>
                    <p
                        className="mt-6 border border-[#E6C7C7] bg-[#FFF6F5] px-4 py-3 text-sm text-[#8A3434]"
                        role="alert"
                    >
                        {error}
                    </p>
                    <button
                        className="mt-5 min-h-11 w-full border border-[#1A3353] bg-[#1A3353] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#254471] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471]"
                        onClick={onRetry}
                        type="button"
                    >
                        Try again
                    </button>
                </>
            ) : (
                <p className="mt-7 text-sm text-[#526174]" role="status">
                    Checking your session
                </p>
            )}
        </AuthLayout>
    );
}

function GuestRoute({ children }) {
    const { user, isLoading, initializationError, refreshUser } = useAuth();

    if (isLoading) {
        return <SessionStatus title="Checking your session" description="Please wait while we verify your sign-in." />;
    }

    if (initializationError) {
        return (
            <SessionStatus
                title="Unable to verify your session"
                description="We could not reach the authentication service."
                error={initializationError}
                onRetry={() => void refreshUser()}
            />
        );
    }

    return user ? <Navigate to="/dashboard" replace /> : children;
}

function ProtectedRoute() {
    const { user, isLoading, initializationError, refreshUser } = useAuth();
    const location = useLocation();

    if (isLoading) {
        return <SessionStatus title="Checking your session" description="Please wait while we verify your sign-in." />;
    }

    if (initializationError) {
        return (
            <SessionStatus
                title="Unable to verify your session"
                description="We could not reach the authentication service."
                error={initializationError}
                onRetry={() => void refreshUser()}
            />
        );
    }

    return user
        ? <Outlet />
        : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

function RequireRoles({ allowedRoles, children }) {
    const { user } = useAuth();

    if (!allowedRoles.includes(user.role)) {
        return (
            <section aria-labelledby="access-denied-title" className="max-w-2xl border border-[#D9DDE6] bg-white p-6 sm:p-8">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#254471]">
                    Access restricted
                </p>
                <h1 className="mt-2 text-2xl font-bold text-[#1A3353]" id="access-denied-title">
                    This action is not available to your role.
                </h1>
                <p className="mt-3 text-sm leading-6 text-[#526174]">
                    Viewers can read saved comparison results. CSV comparison is limited to reviewers and admins.
                </p>
            </section>
        );
    }

    return children;
}

export default function App() {
    return (
        <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route
                path="/login"
                element={(
                    <GuestRoute>
                        <LoginPage />
                    </GuestRoute>
                )}
            />
            <Route
                path="/register"
                element={(
                    <GuestRoute>
                        <RegisterPage />
                    </GuestRoute>
                )}
            />
            <Route element={<ProtectedRoute />}>
                <Route element={<ApplicationLayout />}>
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route
                        path="/compare/new"
                        element={(
                            <RequireRoles allowedRoles={['admin', 'reviewer']}>
                                <NewComparisonPage />
                            </RequireRoles>
                        )}
                    />
                    <Route path="/history" element={<HistoryPage />} />
                    <Route path="/history/:sessionId" element={<ComparisonDetailPage />} />
                    <Route path="/analytics" element={<AnalyticsPage />} />
                    <Route path="/geographic" element={<GeographicSummaryPage />} />
                    <Route path="/chatbot" element={<ChatbotPage />} />
                    <Route
                        path="/admin/users"
                        element={(
                            <RequireRoles allowedRoles={['admin']}>
                                <AdminUsersPage />
                            </RequireRoles>
                        )}
                    />
                    <Route path="/account" element={<AccountPage />} />
                </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}
