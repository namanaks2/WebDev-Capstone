import PageHeading from '../components/PageHeading.jsx';
import { useAuth } from '../context/useAuth.js';
import { formatDateTime, humanize } from '../utils/formatters.js';

export default function AccountPage() {
    const { user } = useAuth();
    const details = [
        ['Name', user.name],
        ['Email', user.email],
        ['Role', humanize(user.role)],
        ['Account status', user.isActive ? 'Active' : 'Inactive'],
        ['Account created', formatDateTime(user.createdAt)]
    ];

    return (
        <div>
            <PageHeading
                description="Your signed-in account details and access role."
                eyebrow="Account"
                title="Profile"
            />
            <section aria-label="Account details" className="max-w-3xl border border-[#D9DDE6] bg-white">
                <dl className="divide-y divide-[#E6E9EF]">
                    {details.map(([label, value]) => (
                        <div className="grid gap-1 px-5 py-4 sm:grid-cols-[200px_1fr] sm:gap-6" key={label}>
                            <dt className="text-sm font-semibold text-[#526174]">{label}</dt>
                            <dd className="break-words text-sm text-[#1C2B3A]">{value || 'Not provided'}</dd>
                        </div>
                    ))}
                </dl>
                <p className="border-t border-[#E6E9EF] px-5 py-4 text-xs leading-5 text-[#718096]">
                    Account details are read-only here. Contact an administrator for role or account changes.
                </p>
            </section>
        </div>
    );
}
