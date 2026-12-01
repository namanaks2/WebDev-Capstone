export default function StatTile({ label, value, description }) {
    return (
        <section className="border border-[#D9DDE6] bg-white p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#718096]">
                {label}
            </h2>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#1A3353]">
                {value}
            </p>
            {description && (
                <p className="mt-1 text-xs leading-5 text-[#718096]">
                    {description}
                </p>
            )}
        </section>
    );
}
