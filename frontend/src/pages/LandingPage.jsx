import { Link } from 'react-router-dom';

import BrandMark from '../components/BrandMark.jsx';
import PublicHeader from '../components/PublicHeader.jsx';

const workflowSteps = [
    {
        number: '01',
        title: 'Provide two versions',
        description: 'Select a previous and a current electoral-roll CSV for comparison.'
    },
    {
        number: '02',
        title: 'Compare records',
        description: 'Entries are matched using record_id, with additions, deletions, retentions and modifications summarized.'
    },
    {
        number: '03',
        title: 'Review the signals',
        description: 'Zone summaries and statistical flags help direct attention; people remain responsible for interpreting them.'
    }
];

const capabilities = [
    {
        number: '01',
        title: 'Revision comparison',
        description: 'See the counts of additions, deletions, retained entries and modifications between two roll versions.'
    },
    {
        number: '02',
        title: 'Zone-level summaries',
        description: 'Organize comparison results by State/UT and zone to make patterns easier to examine.'
    },
    {
        number: '03',
        title: 'Signals for human review',
        description: 'Threshold-based statistical flags can help identify areas for closer review, without making conclusions about cause or intent.'
    }
];

export default function LandingPage() {
    return (
        <div className="min-h-screen bg-[#F6F7F5] text-[#1C2B3A]">
            <PublicHeader />

            <main>
                <section aria-labelledby="intro-title" className="border-b border-[#D9DDE6]">
                    <div className="mx-auto grid max-w-7xl gap-12 px-5 py-14 sm:px-8 sm:py-18 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-16 lg:px-10 lg:py-24">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#254471]">
                                Electoral roll review · Demonstration
                            </p>
                            <h1
                                className="mt-5 max-w-3xl font-serif text-4xl leading-[1.08] tracking-tight text-[#1A3353] sm:text-5xl lg:text-6xl"
                                id="intro-title"
                            >
                                Review roll changes with clarity and care.
                            </h1>
                            <p className="mt-6 max-w-2xl text-base leading-7 text-[#526174] sm:text-lg sm:leading-8">
                                VoteSuraksha compares two electoral-roll versions, organizes changes by zone and surfaces unusual patterns for human examination. It helps structure a review; it does not decide what a change means.
                            </p>
                            <div className="mt-8 flex flex-wrap items-center gap-3">
                                <Link
                                    className="inline-flex min-h-11 items-center justify-center border border-[#1A3353] bg-[#1A3353] px-5 py-3 text-sm font-semibold text-white hover:bg-[#254471] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471]"
                                    to="/login"
                                >
                                    Sign in
                                </Link>
                                <Link
                                    className="inline-flex min-h-11 items-center justify-center border border-[#BFC9D6] bg-white px-5 py-3 text-sm font-semibold text-[#1A3353] hover:border-[#254471] hover:bg-[#F9FAFB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471]"
                                    to="/register"
                                >
                                    Create an account
                                </Link>
                            </div>
                        </div>

                        <aside
                            aria-label="Comparison overview"
                            className="border border-[#D9DDE6] bg-white p-6 sm:p-8"
                        >
                            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#718096]">
                                Comparison overview
                            </p>
                            <h2 className="mt-3 font-serif text-2xl leading-tight text-[#1A3353]">
                                A structured review, step by step
                            </h2>
                            <ol className="mt-7 border-l border-[#D9DDE6]">
                                {workflowSteps.map((step, index) => (
                                    <li
                                        className={`relative pl-7 ${index < workflowSteps.length - 1 ? 'pb-6' : ''}`}
                                        key={step.number}
                                    >
                                        <span className="absolute -left-[1px] top-0 flex h-6 w-6 -translate-x-1/2 items-center justify-center border border-[#BFC9D6] bg-white text-[10px] font-bold text-[#254471]">
                                            {step.number}
                                        </span>
                                        <h3 className="text-sm font-semibold text-[#1C2B3A]">
                                            {step.title}
                                        </h3>
                                        <p className="mt-1 text-sm leading-6 text-[#718096]">
                                            {step.description}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                            <p className="mt-6 border-t border-[#E6E9EF] pt-5 text-xs leading-5 text-[#718096]">
                                Records are matched by <code className="font-mono text-[#254471]">record_id</code>. Statistical flags are prompts for review, not findings of wrongdoing.
                            </p>
                        </aside>
                    </div>
                </section>

                <section
                    aria-labelledby="problem-title"
                    className="border-b border-[#D9DDE6] bg-white"
                    id="problem"
                >
                    <div className="mx-auto grid max-w-7xl gap-5 px-5 py-14 sm:px-8 sm:py-18 md:grid-cols-[0.8fr_1.2fr] md:gap-14 lg:px-10">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#254471]">
                                The review challenge
                            </p>
                            <h2
                                className="mt-4 max-w-md font-serif text-3xl leading-tight tracking-tight text-[#1A3353] sm:text-4xl"
                                id="problem-title"
                            >
                                Local changes can be hard to see in a full revision.
                            </h2>
                        </div>
                        <div className="max-w-3xl">
                            <p className="text-base leading-7 text-[#526174]">
                                Comparing roll versions row by row can make it difficult to summarize additions, deletions and other changes across zones. VoteSuraksha brings those changes into a consistent comparison view so reviewers can decide where closer examination may be useful.
                            </p>
                            <p className="mt-5 border-l-2 border-[#254471] pl-4 text-sm leading-6 text-[#526174]">
                                A statistical signal is a starting point for human review, not a verdict about an individual, a zone or an election.
                            </p>
                        </div>
                    </div>
                </section>

                <section
                    aria-labelledby="workflow-title"
                    className="border-b border-[#D9DDE6] bg-[#F6F7F5]"
                    id="workflow"
                >
                    <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-18 lg:px-10">
                        <div className="max-w-2xl">
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#254471]">
                                How it works
                            </p>
                            <h2
                                className="mt-4 font-serif text-3xl leading-tight tracking-tight text-[#1A3353] sm:text-4xl"
                                id="workflow-title"
                            >
                                Three steps to a reviewable comparison.
                            </h2>
                            <p className="mt-4 text-base leading-7 text-[#526174]">
                                The workflow starts with two CSV revisions and ends with structured results for a person to examine.
                            </p>
                        </div>

                        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-7">
                            {workflowSteps.map(step => (
                                <li className="border-t-2 border-[#254471] pt-4" key={step.number}>
                                    <span className="font-mono text-xs font-bold text-[#254471]">
                                        {step.number}
                                    </span>
                                    <h3 className="mt-2 text-base font-semibold text-[#1C2B3A]">
                                        {step.title}
                                    </h3>
                                    <p className="mt-2 text-sm leading-6 text-[#718096]">
                                        {step.description}
                                    </p>
                                </li>
                            ))}
                        </ol>

                        <p className="mt-8 border-t border-[#D9DDE6] pt-5 text-sm leading-6 text-[#526174]">
                            Input compatibility: the canonical 19-column CSV format and the recognized legacy 13-column format.
                        </p>
                    </div>
                </section>

                <section
                    aria-labelledby="capabilities-title"
                    className="border-b border-[#D9DDE6] bg-white"
                    id="capabilities"
                >
                    <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-18 lg:px-10">
                        <div className="max-w-2xl">
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#254471]">
                                Key capabilities
                            </p>
                            <h2
                                className="mt-4 font-serif text-3xl leading-tight tracking-tight text-[#1A3353] sm:text-4xl"
                                id="capabilities-title"
                            >
                                A clearer view of what changed.
                            </h2>
                        </div>

                        <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-7">
                            {capabilities.map(item => (
                                <article className="border-t border-[#D9DDE6] pt-5" key={item.number}>
                                    <span className="font-mono text-xs font-bold text-[#254471]">
                                        {item.number}
                                    </span>
                                    <h3 className="mt-3 text-base font-semibold text-[#1C2B3A]">
                                        {item.title}
                                    </h3>
                                    <p className="mt-2 text-sm leading-6 text-[#718096]">
                                        {item.description}
                                    </p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                <section
                    aria-labelledby="responsible-use-title"
                    className="bg-[#F6F7F5]"
                    id="responsible-use"
                >
                    <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-18 lg:px-10">
                        <div className="grid gap-5 border border-[#D9DDE6] bg-white p-6 sm:p-8 md:grid-cols-[0.7fr_1.3fr] md:gap-12">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#254471]">
                                    Responsible use
                                </p>
                                <h2
                                    className="mt-3 font-serif text-2xl leading-tight text-[#1A3353] sm:text-3xl"
                                    id="responsible-use-title"
                                >
                                    A demonstration, not an official service.
                                </h2>
                            </div>
                            <div className="text-sm leading-6 text-[#526174]">
                                <p>
                                    VoteSuraksha is not an Election Commission service. This demonstration is for fictional records and zones only; do not use it with real voter data.
                                </p>
                                <p className="mt-4">
                                    Statistical flags are not evidence of fraud, wrongdoing or liability. Any signal requires careful human review and context.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="border-t border-[#D9DDE6] bg-white">
                <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
                    <div>
                        <Link
                            aria-label="VoteSuraksha homepage"
                            className="inline-flex focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#254471]"
                            to="/"
                        >
                            <BrandMark compact />
                        </Link>
                        <p className="mt-2 max-w-xl text-xs leading-5 text-[#718096]">
                            An independent demonstration project for structured electoral-roll comparison and review.
                        </p>
                    </div>
                    <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
                        <Link className="text-[#405166] hover:text-[#1A3353] hover:underline" to="/login">
                            Sign in
                        </Link>
                        <Link className="text-[#405166] hover:text-[#1A3353] hover:underline" to="/register">
                            Register
                        </Link>
                        <a className="text-[#405166] hover:text-[#1A3353] hover:underline" href="#responsible-use">
                            Responsible use
                        </a>
                    </nav>
                </div>
                <div className="border-t border-[#E6E9EF]">
                    <p className="mx-auto max-w-7xl px-5 py-4 text-xs leading-5 text-[#718096] sm:px-8 lg:px-10">
                        Fictional data only. Statistical signals require human review and are not conclusions.
                    </p>
                </div>
            </footer>
        </div>
    );
}
