import { useState } from 'react';

import PageHeading from '../components/PageHeading.jsx';
import ComparisonTable from '../components/ComparisonTable.jsx';
import StatusNotice from '../components/StatusNotice.jsx';
import { useComparisonSessions } from '../hooks/useComparisonSessions.js';

const PAGE_SIZE = 20;

export default function HistoryPage() {
    const [page, setPage] = useState(1);
    const { data, error, isLoading, retry } = useComparisonSessions(page, PAGE_SIZE);
    const sessions = data?.sessions || [];
    const pagination = data?.pagination;

    return (
        <div>
            <PageHeading
                description="Browse saved comparison summaries. Original CSV files and individual electoral records are not included."
                eyebrow="Saved sessions"
                title="Comparison history"
            />

            {isLoading && (
                <StatusNotice role="status">Loading comparison history.</StatusNotice>
            )}
            {error && (
                <div className="space-y-3">
                    <StatusNotice role="alert" tone="error">{error}</StatusNotice>
                    <button
                        className="min-h-10 border border-[#BFC9D6] bg-white px-4 text-sm font-semibold text-[#1A3353] hover:border-[#254471]"
                        onClick={retry}
                        type="button"
                    >
                        Try again
                    </button>
                </div>
            )}

            {!isLoading && !error && (
                <>
                    {sessions.length ? (
                        <ComparisonTable sessions={sessions} />
                    ) : (
                        <div className="border border-[#D9DDE6] bg-white px-5 py-8">
                            <h2 className="font-semibold text-[#1C2B3A]">No saved comparisons</h2>
                            <p className="mt-2 text-sm text-[#718096]">
                                Completed comparison sessions will appear here.
                            </p>
                        </div>
                    )}

                    {pagination && pagination.total > 0 && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#526174]">
                            <p>
                                Page {pagination.page} of {pagination.totalPages} · {pagination.total} saved sessions
                            </p>
                            <div className="flex gap-2">
                                <button
                                    className="min-h-10 border border-[#BFC9D6] bg-white px-3 font-semibold hover:border-[#254471] disabled:cursor-not-allowed disabled:opacity-50"
                                    disabled={page <= 1}
                                    onClick={() => setPage(current => Math.max(1, current - 1))}
                                    type="button"
                                >
                                    Previous
                                </button>
                                <button
                                    className="min-h-10 border border-[#BFC9D6] bg-white px-3 font-semibold hover:border-[#254471] disabled:cursor-not-allowed disabled:opacity-50"
                                    disabled={page >= pagination.totalPages}
                                    onClick={() => setPage(current => Math.min(pagination.totalPages, current + 1))}
                                    type="button"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
