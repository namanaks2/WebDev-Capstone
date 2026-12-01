export default function PageHeading({ title, description, eyebrow, actions }) {
    return (
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-[#D9DDE6] pb-5">
            <div className="max-w-3xl">
                {eyebrow && (
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#254471]">
                        {eyebrow}
                    </p>
                )}
                <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-[#1A3353] sm:text-3xl">
                    {title}
                </h1>
                {description && (
                    <p className="mt-2 text-sm leading-6 text-[#718096]">
                        {description}
                    </p>
                )}
            </div>
            {actions && (
                <div className="flex flex-wrap items-center gap-2">
                    {actions}
                </div>
            )}
        </div>
    );
}
