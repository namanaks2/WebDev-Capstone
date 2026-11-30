import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

import BrandMark from './BrandMark.jsx';
import AssistantPanel from './AssistantPanel.jsx';
import { useAuth } from '../context/useAuth.js';

const navigation = [
    { to: '/dashboard', label: 'Dashboard', end: true },
    { to: '/compare/new', label: 'New comparison', roles: ['admin', 'reviewer'] },
    { to: '/history', label: 'History' },
    { to: '/analytics', label: 'Analytics' },
    { to: '/geographic', label: 'Zone data' },
    { to: '/chatbot', label: 'Chatbot' },
    { to: '/admin/users', label: 'User management', roles: ['admin'] },
    { to: '/account', label: 'Account' }
];

export default function ApplicationLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState('');
    const availableNavigation = navigation.filter(
        item => !item.roles || item.roles.includes(user.role)
    );

    async function handleLogout() {
        setLogoutError('');
        setIsLoggingOut(true);

        try {
            await logout();
            navigate('/login', { replace: true });
        } catch (error) {
            setLogoutError(error.message);
        } finally {
            setIsLoggingOut(false);
        }
    }

    return (
        <div className="min-h-screen bg-[#F6F7F5] text-[#1C2B3A]">
            <header className="border-t-4 border-[#1A3353] border-b border-[#D9DDE6] bg-white">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-10">
                    <Link
                        aria-label="VoteSuraksha public homepage"
                        className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#254471]"
                        to="/"
                    >
                        <BrandMark compact />
                    </Link>
                    <div className="flex items-center gap-3 sm:gap-5">
                        <div className="hidden text-right sm:block">
                            <p className="text-sm font-semibold text-[#1C2B3A]">{user.name}</p>
                            <p className="text-xs text-[#718096]">{user.email}</p>
                        </div>
                        <span className="border border-[#BFC9D6] bg-[#F4F6F9] px-2.5 py-1 text-xs font-semibold capitalize text-[#254471]">
                            {user.role}
                        </span>
                        <button
                            className="min-h-10 border border-[#BFC9D6] bg-white px-3 text-sm font-semibold text-[#1A3353] hover:border-[#254471] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471] disabled:cursor-not-allowed disabled:opacity-60"
                            disabled={isLoggingOut}
                            onClick={handleLogout}
                            type="button"
                        >
                            {isLoggingOut ? 'Signing out' : 'Sign out'}
                        </button>
                    </div>
                </div>
            </header>

            {logoutError && (
                <p className="mx-auto max-w-7xl px-5 pt-4 text-sm text-[#8A3434] sm:px-8 lg:px-10" role="alert">
                    Unable to sign out: {logoutError}
                </p>
            )}

            <nav
                aria-label="Application navigation"
                className="border-b border-[#D9DDE6] bg-white"
            >
                <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-5 sm:px-8 lg:px-10">
                    {availableNavigation.map(item => (
                        <NavLink
                            className={({ isActive }) => (
                                `inline-flex min-h-12 shrink-0 items-center border-b-2 px-3 text-sm font-medium ${
                                    isActive
                                        ? 'border-[#1A3353] bg-[#F6F7F5] text-[#1A3353]'
                                        : 'border-transparent text-[#526174] hover:bg-[#F6F7F5] hover:text-[#1A3353]'
                                }`
                            )}
                            end={item.end}
                            key={item.to}
                            to={item.to}
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </div>
            </nav>

            <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8 sm:py-9 lg:px-10">
                <Outlet />
            </main>

            <footer className="border-t border-[#D9DDE6] bg-white">
                <p className="mx-auto max-w-7xl px-5 py-4 text-xs leading-5 text-[#718096] sm:px-8 lg:px-10">
                    Demonstration project for fictional data only. Statistical signals require human review and are not conclusions.
                </p>
            </footer>
            {location.pathname !== '/chatbot' && <AssistantPanel />}
        </div>
    );
}
