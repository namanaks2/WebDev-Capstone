import PageHeading from '../components/PageHeading.jsx';
import StatusNotice from '../components/StatusNotice.jsx';
import { useAnalyticsOverview } from '../hooks/useAnalyticsOverview.js';
import { formatCount, formatPercent } from '../utils/formatters.js';

export default function GeographicSummaryPage() {
    const { data, error, isLoading, retry } = useAnalyticsOverview();
    const zones = data?.latestZones || [];

    return (
        <div>
            <PageHeading
                description="Privacy-preserving zone aggregates from the latest saved comparison. Source zone and State/UT labels are not displayed or retained."
                eyebrow="Geographic summary"
                title="Zone-wise data"
            />

            <section aria-labelledby="map-data-requirements" className="mb-5 max-w-4xl border border-[#D9DDE6] bg-white p-4 sm:p-5">
                <h2 className="font-semibold text-[#1A3353]" id="map-data-requirements">
                    Why this page is not a map
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#526174]">
                    No verified geographic boundaries or coordinate data are included in this project, so rendering a map would require inventing geography. The table below preserves aggregate comparisons using anonymous, within-session zone labels.
                </p>
                <p className="mt-3 text-sm font-semibold text-[#526174]">
                    A real map requires all of the following:
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-[#526174]">
                    <li>An authoritative, licensed and versioned GeoJSON or TopoJSON boundary dataset for the intended electoral-zone level.</li>
                    <li>A verified mapping from the source electoral identifiers to stable boundary feature identifiers.</li>
                    <li>Documented data provenance, geographic coverage, effective date and coordinate reference system.</li>
                </ul>
            </section>

            <div className="mb-5 max-w-4xl">
                <StatusNotice tone="info">
                    No map is shown until those geographic data requirements are met. Anonymous aggregate values remain available below.
                </StatusNotice>
            </div>

            {isLoading && <StatusNotice role="status">Loading zone summaries.</StatusNotice>}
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
                    {data.latest ? (
                        <p className="mb-3 text-sm text-[#718096]">
                            Latest session: {data.latest.previousVersion} → {data.latest.newVersion}
                        </p>
                    ) : (
                        <p className="mb-3 text-sm text-[#718096]">No saved comparison is available yet.</p>
                    )}
                    <div className="overflow-x-auto border border-[#D9DDE6] bg-white">
                        {zones.length ? (
                            <table className="w-full min-w-[680px] text-left text-sm">
                                <thead className="border-b border-[#D9DDE6] bg-[#F4F6F9] text-xs uppercase tracking-wide text-[#718096]">
                                    <tr>
                                        <th className="px-4 py-3 font-semibold">Anonymous zone</th>
                                        <th className="px-4 py-3 text-right font-semibold">Previous</th>
                                        <th className="px-4 py-3 text-right font-semibold">Current</th>
                                        <th className="px-4 py-3 text-right font-semibold">Added</th>
                                        <th className="px-4 py-3 text-right font-semibold">Deleted</th>
                                        <th className="px-4 py-3 text-right font-semibold">Addition rate</th>
                                        <th className="px-4 py-3 text-right font-semibold">Deletion rate</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E6E9EF]">
                                    {zones.map((zone, index) => (
                                        <tr key={`${zone.state_ut}-${zone.zone_id}-${index}`}>
                                            <td className="px-4 py-3">
                                                {zone.zone_name || zone.zone_id || '—'}
                                                {zone.zone_name && zone.zone_id && (
                                                    <span className="ml-2 text-xs text-[#718096]">{zone.zone_id}</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right tabular-nums">{formatCount(zone.previousCount)}</td>
                                            <td className="px-4 py-3 text-right tabular-nums">{formatCount(zone.newCount)}</td>
                                            <td className="px-4 py-3 text-right tabular-nums">{formatCount(zone.additions)}</td>
                                            <td className="px-4 py-3 text-right tabular-nums">{formatCount(zone.deletions)}</td>
                                            <td className="px-4 py-3 text-right tabular-nums">{formatPercent(zone.additionRate)}</td>
                                            <td className="px-4 py-3 text-right tabular-nums">{formatPercent(zone.deletionRate)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="px-4 py-6 text-sm text-[#718096]">
                                No zone aggregates were returned.
                            </p>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
