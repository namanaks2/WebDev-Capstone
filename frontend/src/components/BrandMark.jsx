export default function BrandMark({ compact = false }) {
    return (
        <span className="inline-flex items-center gap-3">
            <span
                aria-hidden="true"
                className="flex h-10 w-10 items-center justify-center border border-[#BFC9D6] bg-white text-sm font-bold tracking-tight text-[#1A3353]"
            >
                VS
            </span>
            <span className="flex flex-col">
                <span className="text-sm font-bold tracking-[0.08em] text-[#1C2B3A]">
                    VoteSuraksha
                </span>
                {!compact && (
                    <span className="mt-0.5 text-xs text-[#718096]">
                        Electoral roll review
                    </span>
                )}
            </span>
        </span>
    );
}
