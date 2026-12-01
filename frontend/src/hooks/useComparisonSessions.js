import { useEffect, useState } from 'react';

import { rollApi } from '../services/rollApi.js';
import { useAuth } from '../context/useAuth.js';

export function useComparisonSessions(page, limit) {
    const { refreshUser } = useAuth();
    const [requestNumber, setRequestNumber] = useState(0);
    const [result, setResult] = useState({
        data: null,
        error: '',
        isLoading: true
    });

    useEffect(() => {
        let active = true;
        setResult({ data: null, error: '', isLoading: true });

        rollApi.listSessions({ page, limit })
            .then(data => {
                if (!data?.success || !Array.isArray(data.sessions) || !data.pagination) {
                    throw new Error('The history response was incomplete.');
                }

                if (active) {
                    setResult({ data, error: '', isLoading: false });
                }
            })
            .catch(error => {
                if (active) {
                    setResult({ data: null, error: error.message, isLoading: false });
                    if (error.status === 401) {
                        void refreshUser();
                    }
                }
            });

        return () => {
            active = false;
        };
    }, [page, limit, requestNumber, refreshUser]);

    return {
        ...result,
        retry: () => setRequestNumber(value => value + 1)
    };
}
