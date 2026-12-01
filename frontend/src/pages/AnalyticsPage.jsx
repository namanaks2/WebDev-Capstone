import { Link } from 'react-router-dom';

import PageHeading from '../components/PageHeading.jsx';
import StatTile from '../components/StatTile.jsx';
import StatusNotice from '../components/StatusNotice.jsx';
import { useAnalyticsOverview } from '../hooks/useAnalyticsOverview.js';
import { formatCount, formatDateTime, formatPercent, humanize } from '../utils/formatters.js';
import {
    buildComparisonChartData,
    buildZoneChartData,
    COMPARISON_METRICS,
    ZONE_METRICS
} from '../utils/analyticsChartData.js';

function MetricBar({ metric, value, maxValue }) {
    const width = Number.isFinite(value) && maxValue > 0
        ? `${(value / maxValue) * 100}%`
        : '0%';

    return (
        <div className="grid grid-cols-[5.5rem_minmax(4rem,1fr)_3.5rem] items-center gap-2 text-xs">
            <span className="text-[#526174]">{metric.label}</span>
            <span aria-hidden="true" className="h-2 overflow-hidden bg-[#EEF1F4]">
                <span
                    className="block h-full"
                    style={{ backgroundColor: metric.color, width }}
                />
            </span>
            <span className="text-right font-medium tabular-nums text-[#1C2B3A]">
                {formatCount(value)}
            </span>
        </div>
    );
}

function ChartLegend({ metrics }) {
    return (
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#526174]">
            {metrics.map(metric => (
                <li className="inline-flex items-center gap-2" key={metric.key}>
                    <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5"
                        style={{ backgroundColor: metric.color }}
                    />
                    {metric.label}
                </li>
            ))}
        </ul>
    );
}

function ComparisonTrendChart({ history }) {
    const { sessions, maxValue } = buildComparisonChartData(history);

    return (
        <section className="mt-8" aria-labelledby="comparison-chart-title">
            <div className="mb-3">
                <h2 className="text-lg font-semibold text-[#1A3353]" id="comparison-chart-title">
                    Comparison counts
                </h2>
                <p className="mt-1 text-sm text-[#718096]">
                    Counts from the latest API-returned sessions. No sessions or values are interpolated.
                </p>
            </div>
            {sessions.length ? (
                <figure className="space-y-4 border border-[#D9DDE6] bg-white p-4 sm:p-5">
                    <figcaption className="sr-only">
                        Added, deleted, retained and modified counts for returned comparison sessions.
                    </figcaption>
                    <ChartLegend metrics={COMPARISON_METRICS} />
                    <div className="space-y-5">
                        {sessions.map(session => (
                            <div className="border-t border-[#E6E9EF] pt-4" key={session.sessionId}>
                                <p className="mb-3 text-sm font-semibold text-[#1C2B3A]">
                                    {formatDateTime(session.analysedAt)} · {session.previousVersion} → {session.newVersion}
                                </p>
                                <div className="space-y-2">
                                    {COMPARISON_METRICS.map(metric => (
                                        <MetricBar
                                            key={metric.key}
                                            maxValue={maxValue}
                                            metric={metric}
                                            value={session[metric.key]}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </figure>
            ) : (
                <p className="border border-[#D9DDE6] bg-white px-4 py-6 text-sm text-[#718096]">
                    No saved comparison counts are available to chart.
                </p>
            )}
        </section>
    );
}

function ZoneComparisonChart({ zones }) {
    const { zones: chartZones, maxValue } = buildZoneChartData(zones);

    return (
        <section className="mt-8" aria-labelledby="zone-chart-title">
            <div className="mb-3">
                <h2 className="text-lg font-semibold text-[#1A3353]" id="zone-chart-title">
                    Latest zone comparison
                </h2>
                <p className="mt-1 text-sm text-[#718096]">
                    Anonymous zone aggregates ranked by additions and deletions. The chart shows at most 10 zones returned by the API.
                </p>
            </div>
            {chartZones.length ? (
                <figure className="space-y-4 border border-[#D9DDE6] bg-white p-4 sm:p-5">
                    <figcaption className="sr-only">
                        Zone additions, deletions and retained counts from the latest comparison.
                    </figcaption>
                    <ChartLegend metrics={ZONE_METRICS} />
                    <div className="space-y-5">
                        {chartZones.map(zone => (
                            <div className="border-t border-[#E6E9EF] pt-4" key={zone.key}>
                                <p className="mb-3 text-sm font-semibold text-[#1C2B3A]">
                                    {zone.label}
                                </p>
                                <div className="space-y-2">
                                    {ZONE_METRICS.map(metric => (
                                        <MetricBar
                                            key={metric.key}
                                            maxValue={maxValue}
                                            metric={metric}
                                            value={zone[metric.key]}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </figure>
            ) : (
                <p className="border border-[#D9DDE6] bg-white px-4 py-6 text-sm text-[#718096]">
                    No zone aggregates are available to chart.
                </p>
            )}
        </section>
    );
}

export default function AnalyticsPage() {
    const { data, error, isLoading, retry } = useAnalyticsOverview();
    const latest = data?.latest;
    const categories = data?.latestFindingCategories || [];

    return (
        <div>
            <PageHeading
                description="Aggregate trends and rule-based findings from saved comparison sessions. No individual electoral records are used."
                eyebrow="Aggregate overview"
                title="Analytics"
            />

            {isLoading && <StatusNotice role="status">Loading aggregate analytics.</StatusNotice>}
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

            {data && (
                <>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <StatTile label="Saved comparisons" value={formatCount(data.totalSessions)} />
                        <StatTile
                            label="Latest comparison"
                            value={latest ? formatDateTime(latest.analysedAt) : '—'}
                            description={latest ? `${latest.previousVersion} → ${latest.newVersion}` : 'No saved comparison'}
                        />
                        <StatTile
                            label="Current-roll records"
                            value={latest ? formatCount(latest.newCount) : '—'}
                            description="From the latest saved session"
                        />
                        <StatTile
                            label="Latest findings"
                            value={latest ? formatCount(latest.findingCount) : '—'}
                            description="Rule-based findings requiring review"
                        />
                    </div>

                    <ComparisonTrendChart history={data.history} />
                    <ZoneComparisonChart zones={data.latestZones} />

                    <section className="mt-8">
                        <div className="mb-3">
                            <h2 className="text-lg font-semibold text-[#1A3353]">Saved comparison series</h2>
                            <p className="mt-1 text-sm text-[#718096]">
                                {data.hasTrend
                                    ? 'The API has multiple sessions available; no interpolated values are shown.'
                                    : 'A trend comparison requires at least two saved sessions.'}
                            </p>
                        </div>
                        {data.history.length ? (
                            <div className="overflow-x-auto border border-[#D9DDE6] bg-white">
                                <table className="w-full min-w-[760px] text-left text-sm">
                                    <thead className="border-b border-[#D9DDE6] bg-[#F4F6F9] text-xs uppercase tracking-wide text-[#718096]">
                                        <tr>
                                            <th className="px-4 py-3 font-semibold">Date</th>
                                            <th className="px-4 py-3 font-semibold">Versions</th>
                                            <th className="px-4 py-3 text-right font-semibold">Added</th>
                                            <th className="px-4 py-3 text-right font-semibold">Addition rate</th>
                                            <th className="px-4 py-3 text-right font-semibold">Deleted</th>
                                            <th className="px-4 py-3 text-right font-semibold">Deletion rate</th>
                                            <th className="px-4 py-3 text-right font-semibold">Findings</th>
                                            <th className="px-4 py-3"><span className="sr-only">Result</span></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#E6E9EF]">
                                        {data.history.map(session => (
                                            <tr key={session.sessionId}>
                                                <td className="px-4 py-3">{formatDateTime(session.analysedAt)}</td>
                                                <td className="px-4 py-3">{session.previousVersion} → {session.newVersion}</td>
                                                <td className="px-4 py-3 text-right tabular-nums">{formatCount(session.added)}</td>
                                                <td className="px-4 py-3 text-right tabular-nums">{formatPercent(session.additionRate)}</td>
                                                <td className="px-4 py-3 text-right tabular-nums">{formatCount(session.deleted)}</td>
                                                <td className="px-4 py-3 text-right tabular-nums">{formatPercent(session.deletionRate)}</td>
                                                <td className="px-4 py-3 text-right tabular-nums">{formatCount(session.findingCount)}</td>
                                                <td className="px-4 py-3 text-right">
                                                    <Link
                                                        className="font-semibold text-[#254471] hover:underline"
                                                        to={`/history/${encodeURIComponent(session.sessionId)}`}
                                                    >
                                                        Open
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="border border-[#D9DDE6] bg-white px-5 py-7 text-sm text-[#718096]">
                                No saved comparison data is available yet.
                            </div>
                        )}
                    </section>

                    <section className="mt-8">
                        <h2 className="mb-3 text-lg font-semibold text-[#1A3353]">Latest finding categories</h2>
                        {categories.length ? (
                            <ul className="divide-y divide-[#E6E9EF] border border-[#D9DDE6] bg-white">
                                {categories.map(item => (
                                    <li className="flex items-center justify-between gap-4 px-4 py-3 text-sm" key={item.category}>
                                        <span className="text-[#526174]">{humanize(item.category)}</span>
                                        <span className="font-semibold tabular-nums text-[#1A3353]">{formatCount(item.count)}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="border border-[#D9DDE6] bg-white px-4 py-5 text-sm text-[#718096]">
                                No rule-based findings were returned for the latest comparison.
                            </p>
                        )}
                    </section>
                </>
            )}
        </div>
    );
}
