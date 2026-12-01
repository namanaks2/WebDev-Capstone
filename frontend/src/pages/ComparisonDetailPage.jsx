import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';

import PageHeading from '../components/PageHeading.jsx';
import StatTile from '../components/StatTile.jsx';
import StatusNotice from '../components/StatusNotice.jsx';
import { useAuth } from '../context/useAuth.js';
import { rollApi } from '../services/rollApi.js';
import { formatCount, formatDateTime, formatPercent, humanize } from '../utils/formatters.js';

function ModelStatus({ statuses }) {
    if (!statuses || typeof statuses !== 'object') {
        return <StatusNotice tone="info">Model status was not returned by the API.</StatusNotice>;
    }

    return (
        <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(statuses).map(([key, model]) => (
                <div className="border border-[#D9DDE6] bg-white px-4 py-3" key={key}>
                    <p className="text-sm font-semibold text-[#1C2B3A]">
                        {model.name || humanize(key)}
                    </p>
                    <p className="mt-1 text-xs text-[#526174]">
                        Status: <span className="font-semibold">{model.status || 'not returned'}</span>
                    </p>
                    {model.reason && (
                        <p className="mt-1 text-xs leading-5 text-[#718096]">{model.reason}</p>
                    )}
                </div>
            ))}
        </div>
    );
}

function ZoneTable({ zones }) {
    if (!zones.length) {
        return <p className="px-4 py-6 text-sm text-[#718096]">No zone summaries were returned.</p>;
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-[#D9DDE6] bg-[#F4F6F9] text-xs uppercase tracking-wide text-[#718096]">
                    <tr>
                        <th className="px-3 py-3 font-semibold">Anonymous zone</th>
                        <th className="px-3 py-3 text-right font-semibold">Previous</th>
                        <th className="px-3 py-3 text-right font-semibold">Current</th>
                        <th className="px-3 py-3 text-right font-semibold">Added</th>
                        <th className="px-3 py-3 text-right font-semibold">Deleted</th>
                        <th className="px-3 py-3 text-right font-semibold">Retained</th>
                        <th className="px-3 py-3 text-right font-semibold">Addition rate</th>
                        <th className="px-3 py-3 text-right font-semibold">Deletion rate</th>
                        <th className="px-3 py-3 font-semibold">Signal</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E9EF]">
                    {zones.map((zone, index) => (
                        <tr className="hover:bg-[#FAFBFC]" key={`${zone.state_ut}-${zone.zone_id}-${index}`}>
                            <td className="px-3 py-3 text-[#1C2B3A]">
                                <span className="block font-medium">{zone.zone_name || '—'}</span>
                                {zone.zone_id && <span className="text-xs text-[#718096]">{zone.zone_id}</span>}
                            </td>
                            <td className="px-3 py-3 text-right tabular-nums">{formatCount(zone.previousCount)}</td>
                            <td className="px-3 py-3 text-right tabular-nums">{formatCount(zone.newCount)}</td>
                            <td className="px-3 py-3 text-right tabular-nums">{formatCount(zone.additions)}</td>
                            <td className="px-3 py-3 text-right tabular-nums">{formatCount(zone.deletions)}</td>
                            <td className="px-3 py-3 text-right tabular-nums">{formatCount(zone.retained)}</td>
                            <td className="px-3 py-3 text-right tabular-nums">{formatPercent(zone.additionRate)}</td>
                            <td className="px-3 py-3 text-right tabular-nums">{formatPercent(zone.deletionRate)}</td>
                            <td className="px-3 py-3">
                                {zone.flagged ? (
                                    <span className="border border-[#E4D5B4] bg-[#FFF9EC] px-2 py-1 text-xs font-semibold text-[#795A1C]">
                                        Flagged for review
                                    </span>
                                ) : (
                                    <span className="text-xs text-[#718096]">—</span>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function FindingsList({ findings }) {
    if (!findings.length) {
        return (
            <p className="px-4 py-6 text-sm text-[#718096]">
                No rule-based findings were returned for this comparison.
            </p>
        );
    }

    return (
        <div className="divide-y divide-[#E6E9EF]">
            {findings.map(finding => (
                <article className="px-4 py-5" key={finding.id}>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#254471]">{finding.id}</span>
                        <span className="border border-[#D9DDE6] bg-[#F4F6F9] px-2 py-1 text-xs font-semibold text-[#405166]">
                            {humanize(finding.anomalyType)}
                        </span>
                        <span className="border border-[#D9DDE6] bg-white px-2 py-1 text-xs text-[#526174]">
                            {humanize(finding.status)}
                        </span>
                    </div>
                    <p className="mt-3 text-sm font-medium leading-6 text-[#1C2B3A]">
                        {finding.description || 'No description was returned.'}
                    </p>
                    <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                            <dt className="text-xs text-[#718096]">Severity</dt>
                            <dd className="mt-1 text-[#526174]">
                                {finding.severity || 'Not supplied by the comparison API'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs text-[#718096]">Observed</dt>
                            <dd className="mt-1 tabular-nums text-[#526174]">
                                {finding.anomalyType === 'high_deletion' || finding.anomalyType === 'high_addition'
                                    ? formatPercent(finding.observedValue)
                                    : formatCount(finding.observedValue)}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs text-[#718096]">Reference / threshold</dt>
                            <dd className="mt-1 text-[#526174]">
                                {finding.referenceValue > 0 ? formatPercent(finding.referenceValue) : '—'}
                                {' / '}
                                {finding.threshold > 0 ? formatPercent(finding.threshold) : '—'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs text-[#718096]">Rule signal score</dt>
                            <dd className="mt-1 text-[#526174]">
                                {Number.isFinite(finding.confidence) ? `${formatCount(finding.confidence)}%` : 'Not returned'}
                            </dd>
                        </div>
                    </dl>
                    {finding.evidence && (
                        <p className="mt-3 text-sm leading-6 text-[#526174]">
                            <span className="font-semibold">Evidence summary:</span> {finding.evidence}
                        </p>
                    )}
                    {finding.rationale && (
                        <p className="mt-2 text-sm leading-6 text-[#718096]">
                            <span className="font-semibold">Rule rationale:</span> {finding.rationale}
                        </p>
                    )}
                    <p className="mt-2 text-xs leading-5 text-[#718096]">
                        The rule signal score is an uncalibrated heuristic, not a probability of fraud or wrongdoing.
                    </p>
                </article>
            ))}
        </div>
    );
}

export default function ComparisonDetailPage() {
    const { sessionId } = useParams();
    const location = useLocation();
    const { refreshUser, user } = useAuth();
    const [isRunningReview, setIsRunningReview] = useState(false);
    const [reviewError, setReviewError] = useState('');
    const [result, setResult] = useState({
        session: null,
        isLoading: true,
        isRefreshing: false,
        error: ''
    });

    useEffect(() => {
        let active = true;
        const comparison = location.state?.comparison;
        const initialSession = comparison?.sessionId === sessionId ? comparison : null;
        setResult({
            session: initialSession,
            isLoading: !initialSession,
            isRefreshing: Boolean(initialSession),
            error: ''
        });

        rollApi.getSession(sessionId)
            .then(response => {
                if (!response?.success || response.session?.sessionId !== sessionId) {
                    throw new Error('The saved comparison response was incomplete.');
                }

                if (active) {
                    setResult({
                        session: response.session,
                        isLoading: false,
                        isRefreshing: false,
                        error: ''
                    });
                }
            })
            .catch(error => {
                if (active) {
                    setResult(current => ({
                        ...current,
                        isLoading: false,
                        isRefreshing: false,
                        error: error.message
                    }));
                    if (error.status === 401) {
                        void refreshUser();
                    }
                }
            });

        return () => {
            active = false;
        };
    }, [sessionId, location.state, refreshUser]);

    const session = result.session;
    const canRunReview = ['admin', 'reviewer'].includes(user.role);

    async function handleRunReview() {
        setReviewError('');
        setIsRunningReview(true);
        try {
            const response = await rollApi.runAiReview(sessionId);
            if (!response?.success || !response.aiReview) {
                throw new Error('The statistical review response was incomplete.');
            }
            setResult(current => ({
                ...current,
                session: { ...current.session, aiReview: response.aiReview }
            }));
        } catch (requestError) {
            setReviewError(requestError.message);
            if (requestError.status === 401) {
                void refreshUser();
            }
        } finally {
            setIsRunningReview(false);
        }
    }

    return (
        <div>
            <PageHeading
                actions={(
                    <Link
                        className="inline-flex min-h-10 items-center border border-[#BFC9D6] bg-white px-4 text-sm font-semibold text-[#1A3353] hover:border-[#254471]"
                        to="/history"
                    >
                        Back to history
                    </Link>
                )}
                description="Stored session metadata, aggregate statistics and rule-based findings. Individual electoral records are not shown."
                eyebrow="Saved comparison"
                title={session ? `${session.previousVersion} → ${session.newVersion}` : 'Comparison result'}
            />

            {result.isLoading && (
                <StatusNotice role="status">Loading the saved comparison result.</StatusNotice>
            )}
            {result.isRefreshing && (
                <p className="mb-4 text-sm text-[#718096]" role="status">
                    Verifying the saved result with the backend.
                </p>
            )}
            {result.error && (
                <div className="mb-5">
                    <StatusNotice
                        role={session ? 'status' : 'alert'}
                        tone={session ? 'warning' : 'error'}
                    >
                        {session
                            ? `The persisted result could not be refreshed: ${result.error}`
                            : result.error}
                    </StatusNotice>
                </div>
            )}

            {session && (
                <>
                    <p className="mb-5 text-sm text-[#718096]">
                        Session {session.sessionId} · Analysed {formatDateTime(session.analysedAt)}
                    </p>

                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        <StatTile label="Previous records" value={formatCount(session.previousCount)} />
                        <StatTile label="Current records" value={formatCount(session.newCount)} />
                        <StatTile label="Added" value={formatCount(session.added)} description={`Rate: ${formatPercent(session.additionRate)}`} />
                        <StatTile label="Deleted" value={formatCount(session.deleted)} description={`Rate: ${formatPercent(session.deletionRate)}`} />
                        <StatTile label="Retained" value={formatCount(session.retained)} />
                        <StatTile label="Modified" value={formatCount(session.modified)} description="Retained records with a changed comparison field" />
                    </div>

                    {session.notice && (
                        <div className="mt-5">
                            <StatusNotice tone="warning">{session.notice}</StatusNotice>
                        </div>
                    )}

                    <section className="mt-8">
                        <h2 className="mb-3 text-lg font-semibold text-[#1A3353]">Model status</h2>
                        <ModelStatus statuses={session.model_status} />
                    </section>

                    <section className="mt-8">
                        <div className="mb-3">
                            <h2 className="text-lg font-semibold text-[#1A3353]">Zone-wise summary</h2>
                            <p className="mt-1 text-sm text-[#718096]">
                                Rates and flags are shown as returned by the comparison service.
                            </p>
                        </div>
                        <div className="border border-[#D9DDE6] bg-white">
                            <ZoneTable zones={session.zoneStats || []} />
                        </div>
                    </section>

                    <section className="mt-8">
                        <div className="mb-3">
                            <h2 className="text-lg font-semibold text-[#1A3353]">Rule-based findings</h2>
                            <p className="mt-1 text-sm text-[#718096]">
                                Severity is not included in the current API response; no severity values are inferred in the interface.
                            </p>
                        </div>
                        <div className="border border-[#D9DDE6] bg-white">
                            <FindingsList findings={session.findings || []} />
                        </div>
                    </section>

                    <section className="mt-8">
                            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-semibold text-[#1A3353]">Statistical aggregate review</h2>
                                    <p className="mt-1 text-sm text-[#718096]">
                                        An unsupervised outlier screen over zone-level rates, not a trained model or proof of wrongdoing.
                                    </p>
                                </div>
                                {canRunReview && !session.aiReview && (
                                    <button
                                        className="min-h-10 border border-[#1A3353] bg-[#1A3353] px-4 text-sm font-semibold text-white hover:bg-[#254471] disabled:opacity-60"
                                        disabled={isRunningReview}
                                        onClick={() => void handleRunReview()}
                                        type="button"
                                    >
                                        {isRunningReview ? 'Reviewing aggregates…' : 'Run statistical review'}
                                    </button>
                                )}
                            </div>
                            {reviewError && (
                                <div className="mb-3">
                                    <StatusNotice role="alert" tone="error">{reviewError}</StatusNotice>
                                </div>
                            )}
                            {session.aiReview ? (
                                <div className="border border-[#D9DDE6] bg-white">
                                    <div className="border-b border-[#E6E9EF] px-4 py-3">
                                        <p className="text-sm font-semibold text-[#1C2B3A]">
                                            Status: {humanize(session.aiReview.status)}
                                        </p>
                                        <p className="mt-1 text-xs text-[#718096]">
                                            {humanize(session.aiReview.model)} · {humanize(session.aiReview.method)} · {formatCount(session.aiReview.zone_count)} zones reviewed
                                        </p>
                                        <p className="mt-1 text-xs text-[#718096]">
                                            Reviewed {formatDateTime(session.aiReview.reviewedAt)}
                                        </p>
                                    </div>
                                    {session.aiReview.notice && (
                                        <p className="border-b border-[#E6E9EF] px-4 py-3 text-sm leading-6 text-[#526174]">
                                            {session.aiReview.notice}
                                        </p>
                                    )}
                                    {session.aiReview.anomalies?.length ? (
                                        <ul className="divide-y divide-[#E6E9EF]">
                                            {session.aiReview.anomalies.map((anomaly, index) => (
                                                <li className="px-4 py-4" key={`${anomaly.state_ut}-${anomaly.zone_id}-${anomaly.metric}-${index}`}>
                                                    <p className="font-semibold text-[#1C2B3A]">
                                                        {anomaly.zone_name || anomaly.zone_id} · {humanize(anomaly.metric)}
                                                    </p>
                                                    <p className="mt-1 text-sm text-[#526174]">
                                                        {anomaly.explanation} Difference from median: {formatPercent(anomaly.difference)}.
                                                    </p>
                                                    <p className="mt-1 text-xs text-[#718096]">
                                                        Anonymous zone label · Detection method: {humanize(anomaly.method)}
                                                    </p>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="px-4 py-4 text-sm text-[#718096]">
                                            No statistical outlier findings were returned.
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <p className="border border-[#D9DDE6] bg-white px-4 py-5 text-sm text-[#718096]">
                                    No saved statistical review is available for this comparison.
                                    {!canRunReview && ' Ask a reviewer or administrator to run one when the service is configured.'}
                                </p>
                            )}
                    </section>
                </>
            )}
        </div>
    );
}
