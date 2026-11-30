import { useState } from 'react';
import { Link } from 'react-router-dom';

import BrandMark from './BrandMark.jsx';
import { useAuth } from '../context/useAuth.js';

const publicLinks = [
    { href: '#problem', label: 'The challenge' },
    { href: '#workflow', label: 'How it works' },
    { href: '#capabilities', label: 'Capabilities' },
    { href: '#responsible-use', label: 'Responsible use' }
];

function NavigationLinks({ onNavigate }) {
    return publicLinks.map(({ href, label }) => (
        <a
            className="text-sm text-[#405166] hover:text-[#1A3353] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#254471]"
            href={href}
            key={href}
            onClick={onNavigate}
        >
            {label}
        </a>
    ));
}

function AccountActions({
    isLoading,
    isLoggingOut,
    onLogout,
    onNavigate,
    user,
    vertical = false
}) {
    if (isLoading) {
        return (
            <span className="text-sm text-[#718096]" role="status">
                Checking sign-in
            </span>
        );
    }

    if (user) {
        return (
            <div className={vertical ? 'flex flex-col gap-3' : 'flex items-center gap-4'}>
                <span className="text-sm text-[#526174]">
                    {user.name || 'Signed in'}
                </span>
                <Link
                    className="inline-flex min-h-10 items-center justify-center px-3 py-2 text-sm font-semibold text-[#1A3353] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471]"
                    onClick={onNavigate}
                    to="/dashboard"
                >
                    Dashboard
                </Link>
                <button
                    className="min-h-10 border border-[#BFC9D6] bg-white px-4 py-2 text-sm font-semibold text-[#1A3353] hover:border-[#254471] hover:bg-[#F6F7F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471] disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isLoggingOut}
                    onClick={onLogout}
                    type="button"
                >
                    {isLoggingOut ? 'Signing out' : 'Sign out'}
                </button>
            </div>
        );
    }

    return (
        <div className={vertical ? 'flex flex-col gap-3' : 'flex items-center gap-3'}>
            <Link
                className="inline-flex min-h-10 items-center justify-center px-3 py-2 text-sm font-semibold text-[#1A3353] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471]"
                onClick={onNavigate}
                to="/login"
            >
                Sign in
            </Link>
            <Link
                className="inline-flex min-h-10 items-center justify-center border border-[#1A3353] bg-[#1A3353] px-4 py-2 text-sm font-semibold text-white hover:bg-[#254471] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471]"
                onClick={onNavigate}
                to="/register"
            >
                Register
            </Link>
        </div>
    );
}

export default function PublicHeader() {
    const { user, isLoading, logout } = useAuth();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState('');

    async function handleLogout() {
        setLogoutError('');
        setIsLoggingOut(true);

        try {
            await logout();
            setIsMenuOpen(false);
        } catch (error) {
            setLogoutError(error.message);
        } finally {
            setIsLoggingOut(false);
        }
    }

    function closeMenu() {
        setIsMenuOpen(false);
    }

    return (
        <header className="border-t-4 border-[#1A3353] border-b border-[#D9DDE6] bg-[#F6F7F5]">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4 sm:px-8 lg:px-10">
                <Link
                    aria-label="VoteSuraksha homepage"
                    className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#254471]"
                    to="/"
                >
                    <BrandMark />
                </Link>

                <div className="hidden items-center gap-8 lg:flex">
                    <nav aria-label="Main navigation" className="flex items-center gap-6">
                        <NavigationLinks />
                    </nav>
                    <AccountActions
                        isLoading={isLoading}
                        isLoggingOut={isLoggingOut}
                        onLogout={handleLogout}
                        user={user}
                    />
                </div>

                <button
                    aria-controls="mobile-navigation"
                    aria-expanded={isMenuOpen}
                    aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
                    className="inline-flex min-h-10 items-center gap-2 border border-[#BFC9D6] bg-white px-3 text-sm font-semibold text-[#1A3353] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471] lg:hidden"
                    onClick={() => setIsMenuOpen(open => !open)}
                    type="button"
                >
                    <span aria-hidden="true">{isMenuOpen ? '×' : '☰'}</span>
                    <span>{isMenuOpen ? 'Close' : 'Menu'}</span>
                </button>
            </div>

            {isMenuOpen && (
                <div
                    className="border-t border-[#D9DDE6] bg-white px-5 py-5 sm:px-8 lg:hidden"
                    id="mobile-navigation"
                >
                    <nav aria-label="Mobile navigation" className="flex flex-col gap-4">
                        <NavigationLinks onNavigate={closeMenu} />
                    </nav>
                    <div className="mt-5 border-t border-[#E6E9EF] pt-5">
                        <AccountActions
                            isLoading={isLoading}
                            isLoggingOut={isLoggingOut}
                            onLogout={handleLogout}
                            onNavigate={closeMenu}
                            user={user}
                            vertical
                        />
                    </div>
                </div>
            )}

            {logoutError && (
                <p
                    className="mx-auto max-w-7xl px-5 pb-4 text-sm text-[#8A3434] sm:px-8 lg:px-10"
                    role="alert"
                >
                    Unable to sign out: {logoutError}
                </p>
            )}
        </header>
    );
}
