import { useCallback, useEffect, useMemo, useState } from 'react';

import { authApi } from '../services/authApi.js';
import AuthContext from './authContext.js';

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [initializationError, setInitializationError] = useState('');

    const refreshUser = useCallback(async () => {
        setIsLoading(true);
        setInitializationError('');

        try {
            setUser(await authApi.getCurrentUser());
        } catch (error) {
            setUser(null);
            setInitializationError(error.message);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void refreshUser();
    }, [refreshUser]);

    const login = useCallback(async (credentials) => {
        const authenticatedUser = await authApi.login(credentials);
        setUser(authenticatedUser);
        setInitializationError('');
        return authenticatedUser;
    }, []);

    const register = useCallback(async (details) => {
        const authenticatedUser = await authApi.register(details);
        setUser(authenticatedUser);
        setInitializationError('');
        return authenticatedUser;
    }, []);

    const logout = useCallback(async () => {
        await authApi.logout();
        setUser(null);
    }, []);

    const value = useMemo(() => ({
        user,
        isLoading,
        initializationError,
        refreshUser,
        login,
        register,
        logout
    }), [user, isLoading, initializationError, refreshUser, login, register, logout]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
