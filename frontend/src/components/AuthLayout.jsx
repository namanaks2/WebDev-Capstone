import { Link } from 'react-router-dom';

import BrandMark from './BrandMark.jsx';

export default function AuthLayout({ title, description, children, footer }) {
    return (
        <div className="min-h-screen bg-[#F6F7F5] text-[#1C2B3A]">
            <header className="border-t-4 border-[#1A3353] border-b border-[#D9DDE6] bg-white">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4 sm:px-8 lg:px-10">
                    <Link
                        aria-label="VoteSuraksha homepage"
                        className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#254471]"
                        to="/"
                    >
                        <BrandMark />
                    </Link>
                    <Link
                        className="text-sm font-semibold text-[#254471] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#254471]"
                        to="/"
                    >
                        Back to homepage
                    </Link>
                </div>
            </header>

            <main className="mx-auto grid max-w-7xl gap-10 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)] lg:items-start lg:gap-16 lg:px-10 lg:py-16">
                <aside className="hidden max-w-2xl pt-4 lg:block">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#254471]">
                        Electoral roll review · Demonstration
                    </p>
                    <h2 className="mt-5 max-w-xl font-serif text-4xl leading-tight tracking-tight text-[#1A3353]">
                        Review changes with context, not assumptions.
                    </h2>
                    <p className="mt-5 max-w-xl text-base leading-7 text-[#526174]">
                        Compare two roll versions, examine changes by zone and use statistical flags as prompts for human review.
                    </p>

                    <ol className="mt-9 max-w-xl border-t border-[#D9DDE6]">
                        <li className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-[#D9DDE6] py-4">
                            <span className="font-mono text-xs font-bold text-[#254471]">01</span>
                            <span className="text-sm leading-6 text-[#526174]">
                                Compare a previous and current CSV version.
                            </span>
                        </li>
                        <li className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-[#D9DDE6] py-4">
                            <span className="font-mono text-xs font-bold text-[#254471]">02</span>
                            <span className="text-sm leading-6 text-[#526174]">
                                Review additions, deletions, retentions and modifications.
                            </span>
                        </li>
                        <li className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-[#D9DDE6] py-4">
                            <span className="font-mono text-xs font-bold text-[#254471]">03</span>
                            <span className="text-sm leading-6 text-[#526174]">
                                Interpret every statistical signal with care and context.
                            </span>
                        </li>
                    </ol>

                    <p className="mt-6 max-w-xl border-l-2 border-[#A98232] pl-4 text-sm leading-6 text-[#526174]">
                        Demonstration use only. Do not upload real voter data. Statistical signals are not evidence of wrongdoing.
                    </p>
                </aside>

                <section className="w-full">
                    <div className="border border-[#D9DDE6] bg-white p-6 sm:p-8">
                        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#718096]">
                            Secure account access
                        </p>
                        <h1 className="mt-3 font-serif text-3xl leading-tight tracking-tight text-[#1A3353] sm:text-4xl">
                            {title}
                        </h1>
                        <p className="mt-3 text-sm leading-6 text-[#718096]">
                            {description}
                        </p>

                        {children}

                        {footer && (
                            <div className="mt-6 border-t border-[#E6E9EF] pt-5 text-center text-sm text-[#526174]">
                                {footer}
                            </div>
                        )}
                    </div>
                    <p className="mt-4 text-center text-xs leading-5 text-[#718096]">
                        VoteSuraksha is a demonstration project, not an Election Commission service.
                    </p>
                </section>
            </main>
        </div>
    );
}
