import { useCallback, useEffect, useState } from 'react';

import PageHeading from '../components/PageHeading.jsx';
import StatusNotice from '../components/StatusNotice.jsx';
import { useAuth } from '../context/useAuth.js';
import { adminApi } from '../services/adminApi.js';
import { formatDateTime, humanize } from '../utils/formatters.js';

const EMPTY_FORM = {
    name: '',
    email: '',
    password: '',
    role: 'reviewer'
};

export default function AdminUsersPage() {
    const { refreshUser } = useAuth();
    const [users, setUsers] = useState([]);
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const loadUsers = useCallback(async () => {
        setIsLoading(true);
        setError('');
        try {
            const result = await adminApi.listUsers({ page });
            if (!result?.success || !Array.isArray(result.users) || !result.pagination) {
                throw new Error('The user-management response was incomplete.');
            }
            setUsers(result.users);
            setPagination(result.pagination);
        } catch (requestError) {
            setError(requestError.message);
            if (requestError.status === 401) {
                void refreshUser();
            }
        } finally {
            setIsLoading(false);
        }
    }, [page, refreshUser]);

    useEffect(() => {
        void loadUsers();
    }, [loadUsers]);

    async function handleCreate(event) {
        event.preventDefault();
        setError('');
        setNotice('');
        setIsSaving(true);
        try {
            const result = await adminApi.createUser(form);
            if (!result?.success || !result.user) {
                throw new Error('The account was not returned by the user-management API.');
            }
            if (page === 1) void loadUsers();
            else setPage(1);
            setForm(EMPTY_FORM);
            setNotice(`${result.user.name} was created with the ${humanize(result.user.role)} role.`);
        } catch (requestError) {
            setError(requestError.message);
            if (requestError.status === 401) {
                void refreshUser();
            }
        } finally {
            setIsSaving(false);
        }
    }

    async function updateUser(user, updates) {
        setError('');
        setNotice('');
        try {
            const result = await adminApi.updateUser(user.id, updates);
            if (!result?.success || !result.user) {
                throw new Error('The updated account was not returned by the API.');
            }
            setUsers(current => current.map(item => (
                item.id === result.user.id ? result.user : item
            )));
            setNotice(`${result.user.name}'s account was updated.`);
        } catch (requestError) {
            setError(requestError.message);
            if (requestError.status === 401) {
                void refreshUser();
            }
        }
    }

    return (
        <div>
            <PageHeading
                description="Create and manage reviewer and viewer accounts. Administrator accounts are not editable here."
                eyebrow="Administration"
                title="User management"
            />

            <div className="mb-6 max-w-4xl">
                <StatusNotice tone="info">
                    New accounts created here can be reviewers or viewers only. Passwords are never returned by the API.
                </StatusNotice>
            </div>

            {error && <div className="mb-4"><StatusNotice role="alert" tone="error">{error}</StatusNotice></div>}
            {notice && <div className="mb-4"><StatusNotice role="status">{notice}</StatusNotice></div>}

            <section className="mb-8 max-w-4xl border border-[#D9DDE6] bg-white p-5 sm:p-6">
                <h2 className="text-lg font-semibold text-[#1A3353]">Create an account</h2>
                <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={handleCreate}>
                    <label className="text-sm font-semibold text-[#1C2B3A]">
                        Name
                        <input
                            autoComplete="name"
                            className="mt-1 min-h-11 w-full border border-[#BFC9D6] bg-white px-3 font-normal"
                            maxLength={100}
                            onChange={event => setForm(current => ({ ...current, name: event.target.value }))}
                            required
                            value={form.name}
                        />
                    </label>
                    <label className="text-sm font-semibold text-[#1C2B3A]">
                        Email
                        <input
                            autoComplete="email"
                            className="mt-1 min-h-11 w-full border border-[#BFC9D6] bg-white px-3 font-normal"
                            onChange={event => setForm(current => ({ ...current, email: event.target.value }))}
                            required
                            type="email"
                            value={form.email}
                        />
                    </label>
                    <label className="text-sm font-semibold text-[#1C2B3A]">
                        Temporary password
                        <input
                            autoComplete="new-password"
                            className="mt-1 min-h-11 w-full border border-[#BFC9D6] bg-white px-3 font-normal"
                            minLength={12}
                            onChange={event => setForm(current => ({ ...current, password: event.target.value }))}
                            required
                            type="password"
                            value={form.password}
                        />
                        <span className="mt-1 block text-xs font-normal text-[#718096]">At least 12 characters; share it securely.</span>
                    </label>
                    <label className="text-sm font-semibold text-[#1C2B3A]">
                        Role
                        <select
                            className="mt-1 min-h-11 w-full border border-[#BFC9D6] bg-white px-3 font-normal"
                            onChange={event => setForm(current => ({ ...current, role: event.target.value }))}
                            value={form.role}
                        >
                            <option value="reviewer">Reviewer</option>
                            <option value="viewer">Viewer</option>
                        </select>
                    </label>
                    <div className="sm:col-span-2">
                        <button
                            className="min-h-11 border border-[#1A3353] bg-[#1A3353] px-5 text-sm font-semibold text-white hover:bg-[#254471] disabled:opacity-60"
                            disabled={isSaving}
                            type="submit"
                        >
                            {isSaving ? 'Creating account…' : 'Create account'}
                        </button>
                    </div>
                </form>
            </section>

            <section>
                <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-semibold text-[#1A3353]">Accounts</h2>
                        <p className="mt-1 text-sm text-[#718096]">Role and active status changes apply on the next authenticated request.</p>
                    </div>
                    <button
                        className="min-h-10 border border-[#BFC9D6] bg-white px-4 text-sm font-semibold text-[#1A3353] hover:border-[#254471]"
                        disabled={isLoading}
                        onClick={() => void loadUsers()}
                        type="button"
                    >
                        Refresh
                    </button>
                </div>
                {isLoading ? (
                    <StatusNotice role="status">Loading accounts.</StatusNotice>
                ) : users.length ? (
                    <div className="overflow-x-auto border border-[#D9DDE6] bg-white">
                        <table className="w-full min-w-[820px] text-left text-sm">
                            <thead className="border-b border-[#D9DDE6] bg-[#F4F6F9] text-xs uppercase tracking-wide text-[#718096]">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Account</th>
                                    <th className="px-4 py-3 font-semibold">Role</th>
                                    <th className="px-4 py-3 font-semibold">Status</th>
                                    <th className="px-4 py-3 font-semibold">Created</th>
                                    <th className="px-4 py-3 font-semibold">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E6E9EF]">
                                {users.map(user => (
                                    <tr key={user.id}>
                                        <td className="px-4 py-3">
                                            <span className="block font-semibold text-[#1C2B3A]">{user.name}</span>
                                            <span className="text-xs text-[#718096]">{user.email}</span>
                                        </td>
                                        <td className="px-4 py-3 capitalize">{humanize(user.role)}</td>
                                        <td className="px-4 py-3">{user.isActive ? 'Active' : 'Inactive'}</td>
                                        <td className="px-4 py-3">{formatDateTime(user.createdAt)}</td>
                                        <td className="px-4 py-3">
                                            {user.role === 'admin' ? (
                                                <span className="text-xs text-[#718096]">Protected administrator</span>
                                            ) : (
                                                <div className="flex flex-wrap gap-2">
                                                    <select
                                                        aria-label={`Role for ${user.email}`}
                                                        className="min-h-9 border border-[#BFC9D6] bg-white px-2"
                                                        onChange={event => {
                                                            if (event.target.value !== user.role) {
                                                                void updateUser(user, { role: event.target.value });
                                                            }
                                                        }}
                                                        value={user.role}
                                                    >
                                                        <option value="reviewer">Reviewer</option>
                                                        <option value="viewer">Viewer</option>
                                                    </select>
                                                    <button
                                                        className="min-h-9 border border-[#BFC9D6] bg-white px-3 text-xs font-semibold text-[#1A3353] hover:border-[#254471]"
                                                        onClick={() => void updateUser(user, { isActive: !user.isActive })}
                                                        type="button"
                                                    >
                                                        {user.isActive ? 'Deactivate' : 'Activate'}
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="border border-[#D9DDE6] bg-white px-5 py-7 text-sm text-[#718096]">No accounts are available.</p>
                )}
                {pagination && pagination.total > 0 && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#526174]">
                        <p>
                            Page {pagination.page} of {pagination.totalPages} · {pagination.total} accounts
                        </p>
                        <div className="flex gap-2">
                            <button
                                className="min-h-10 border border-[#BFC9D6] bg-white px-3 font-semibold hover:border-[#254471] disabled:cursor-not-allowed disabled:opacity-50"
                                disabled={isLoading || page <= 1}
                                onClick={() => setPage(current => Math.max(1, current - 1))}
                                type="button"
                            >
                                Previous
                            </button>
                            <button
                                className="min-h-10 border border-[#BFC9D6] bg-white px-3 font-semibold hover:border-[#254471] disabled:cursor-not-allowed disabled:opacity-50"
                                disabled={isLoading || page >= pagination.totalPages}
                                onClick={() => setPage(current => Math.min(pagination.totalPages, current + 1))}
                                type="button"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
}
