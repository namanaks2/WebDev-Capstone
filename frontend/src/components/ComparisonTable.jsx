import { Link } from 'react-router-dom';

import { formatCount, formatDateTime } from '../utils/formatters.js';

export default function ComparisonTable({ sessions }) {
    return (
        <div className="overflow-x-auto border border-[#D9DDE6] bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-[#D9DDE6] bg-[#F4F6F9] text-xs uppercase tracking-wide text-[#718096]">
                    <tr>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Versions</th>
                        <th className="px-4 py-3 text-right font-semibold">Previous</th>
                        <th className="px-4 py-3 text-right font-semibold">Current</th>
                        <th className="px-4 py-3 text-right font-semibold">Added</th>
                        <th className="px-4 py-3 text-right font-semibold">Deleted</th>
                        <th className="px-4 py-3 text-right font-semibold">Needs review</th>
                        <th className="px-4 py-3 font-semibold"><span className="sr-only">Open</span></th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E9EF]">
                    {sessions.map(session => (
                        <tr className="hover:bg-[#FAFBFC]" key={session.sessionId}>
                            <td className="whitespace-nowrap px-4 py-3 text-[#526174]">
                                {formatDateTime(session.analysedAt)}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-[#526174]">
                                {session.previousVersion} → {session.newVersion}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-[#1C2B3A]">
                                {formatCount(session.previousCount)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-[#1C2B3A]">
                                {formatCount(session.newCount)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-[#1C2B3A]">
                                {formatCount(session.added)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-[#1C2B3A]">
                                {formatCount(session.deleted)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-[#1C2B3A]">
                                {formatCount(session.needsReviewCount)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right">
                                <Link
                                    className="font-semibold text-[#254471] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471]"
                                    to={`/history/${encodeURIComponent(session.sessionId)}`}
                                >
                                    View result
                                </Link>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
