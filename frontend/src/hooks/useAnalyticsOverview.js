import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '../context/useAuth.js';
import { getAnalytics } from '../services/analyticsApi.js';

export function useAnalyticsOverview() {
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

        getAnalytics()
            .then(data => {
                if (!data?.success || !Array.isArray(data.history) || !Array.isArray(data.latestZones)) {
                    throw new Error('The analytics response was incomplete.');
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
    }, [requestNumber, refreshUser]);

    const retry = useCallback(() => setRequestNumber(value => value + 1), []);
    return { ...result, retry };
}
