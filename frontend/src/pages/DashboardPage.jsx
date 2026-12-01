import { Link } from 'react-router-dom';

import ComparisonTable from '../components/ComparisonTable.jsx';
import PageHeading from '../components/PageHeading.jsx';
import StatTile from '../components/StatTile.jsx';
import StatusNotice from '../components/StatusNotice.jsx';
import { useComparisonSessions } from '../hooks/useComparisonSessions.js';
import { useAuth } from '../context/useAuth.js';
import { formatCount, formatDateTime } from '../utils/formatters.js';

export default function DashboardPage() {
    const { user } = useAuth();
    const { data, error, isLoading, retry } = useComparisonSessions(1, 5);
    const sessions = data?.sessions || [];
    const latest = sessions[0];
    const canCompare = ['admin', 'reviewer'].includes(user.role);

    return (
        <div>
            <PageHeading
                actions={canCompare && (
                    <Link
                        className="inline-flex min-h-11 items-center border border-[#1A3353] bg-[#1A3353] px-4 text-sm font-semibold text-white hover:bg-[#254471] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471]"
                        to="/compare/new"
                    >
                        Start a new comparison
                    </Link>
                )}
                description="Review saved comparison sessions and their aggregate results."
                eyebrow="VoteSuraksha workspace"
                title={`Welcome, ${user.name}`}
            />

            {isLoading && (
                <StatusNotice role="status">
                    Loading saved comparison history.
                </StatusNotice>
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
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <StatTile
                            description="All saved sessions"
                            label="Comparisons"
                            value={formatCount(data.pagination.total)}
                        />
                        <StatTile
                            description={latest ? `${latest.previousVersion} → ${latest.newVersion}` : 'No comparison yet'}
                            label="Latest comparison"
                            value={latest ? formatDateTime(latest.analysedAt) : '—'}
                        />
                        <StatTile
                            description={latest ? `Previous version: ${formatCount(latest.previousCount)}` : 'No saved result'}
                            label="Latest current-roll records"
                            value={latest ? formatCount(latest.newCount) : '—'}
                        />
                        <StatTile
                            description="Latest saved comparison"
                            label="Findings needing review"
                            value={latest ? formatCount(latest.needsReviewCount) : '—'}
                        />
                    </div>

                    <section className="mt-8">
                        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-semibold text-[#1A3353]">Recent comparisons</h2>
                                <p className="mt-1 text-sm text-[#718096]">
                                    Only saved session metadata and aggregate counts are shown.
                                </p>
                            </div>
                            <Link
                                className="text-sm font-semibold text-[#254471] hover:underline"
                                to="/history"
                            >
                                View all history
                            </Link>
                        </div>

                        {sessions.length ? (
                            <ComparisonTable sessions={sessions} />
                        ) : (
                            <div className="border border-[#D9DDE6] bg-white px-5 py-8">
                                <h3 className="font-semibold text-[#1C2B3A]">No comparisons saved yet</h3>
                                <p className="mt-2 text-sm leading-6 text-[#718096]">
                                    {canCompare
                                        ? 'Start a comparison with previous and current CSV files. The files are processed temporarily; only aggregate results are saved.'
                                        : 'Saved comparison results will appear here when available.'}
                                </p>
                                {canCompare && (
                                    <Link
                                        className="mt-4 inline-flex min-h-10 items-center border border-[#1A3353] bg-[#1A3353] px-4 text-sm font-semibold text-white hover:bg-[#254471]"
                                        to="/compare/new"
                                    >
                                        Start a new comparison
                                    </Link>
                                )}
                            </div>
                        )}
                    </section>
                </>
            )}

            {!canCompare && (
                <p className="mt-6 text-sm text-[#718096]">
                    Your viewer role has read-only access to saved comparisons.
                </p>
            )}
        </div>
    );
}
