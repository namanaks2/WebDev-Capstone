import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import PageHeading from '../components/PageHeading.jsx';
import StatusNotice from '../components/StatusNotice.jsx';
import { useAuth } from '../context/useAuth.js';
import { rollApi } from '../services/rollApi.js';

function formatFileSize(bytes) {
    if (bytes < 1024) {
        return `${bytes} bytes`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileSelection({ file, id, label, onChange, onRemove }) {
    return (
        <section className="border border-[#D9DDE6] bg-white p-5">
            <label className="block text-sm font-semibold text-[#1C2B3A]" htmlFor={id}>
                {label}
            </label>
            <p className="mt-1 text-xs text-[#718096]">CSV file, up to 50 MB</p>
            <input
                accept=".csv,text/csv"
                aria-label={`Select ${label.toLowerCase()}`}
                className="sr-only"
                id={id}
                onChange={onChange}
                type="file"
            />

            {file ? (
                <div className="mt-4 border border-[#C5CAD6] bg-[#F6F7F5] p-3">
                    <p className="break-all text-sm font-semibold text-[#1A3353]">{file.name}</p>
                    <p className="mt-1 text-xs text-[#718096]">{formatFileSize(file.size)}</p>
                </div>
            ) : (
                <p className="mt-4 border border-dashed border-[#BFC9D6] bg-[#FAFBFC] px-3 py-5 text-center text-sm text-[#718096]">
                    No file selected
                </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
                <label
                    className="inline-flex min-h-10 cursor-pointer items-center border border-[#1A3353] bg-[#1A3353] px-4 text-sm font-semibold text-white hover:bg-[#254471] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#254471]"
                    htmlFor={id}
                >
                    {file ? 'Replace file' : 'Choose CSV'}
                </label>
                {file && (
                    <button
                        className="min-h-10 border border-[#BFC9D6] bg-white px-4 text-sm font-semibold text-[#1A3353] hover:border-[#254471]"
                        onClick={onRemove}
                        type="button"
                    >
                        Remove file
                    </button>
                )}
            </div>
        </section>
    );
}

function validationMessages(error) {
    const items = error.payload?.detail?.validation_errors;
    if (!Array.isArray(items)) {
        return [];
    }

    return items.flatMap(item => (item.errors || []).map(message => ({
        file: item.file,
        message
    })));
}

export default function NewComparisonPage() {
    const { refreshUser } = useAuth();
    const navigate = useNavigate();
    const [previousFile, setPreviousFile] = useState(null);
    const [currentFile, setCurrentFile] = useState(null);
    const [error, setError] = useState('');
    const [validationErrors, setValidationErrors] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    function selectFile(setFile, event) {
        setError('');
        setValidationErrors([]);
        setFile(event.target.files?.[0] || null);
        event.target.value = '';
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');
        setValidationErrors([]);

        if (!previousFile || !currentFile) {
            setError('Select both the previous and current CSV files before comparing.');
            return;
        }

        setIsSubmitting(true);
        try {
            const comparison = await rollApi.compare(previousFile, currentFile);
            if (typeof comparison?.sessionId !== 'string' || !comparison.sessionId) {
                throw new Error('The comparison response did not include a saved session ID.');
            }

            navigate(`/history/${encodeURIComponent(comparison.sessionId)}`, {
                state: { comparison }
            });
        } catch (requestError) {
            setError(requestError.message);
            setValidationErrors(validationMessages(requestError));
            if (requestError.status === 401) {
                void refreshUser();
            }
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div>
            <PageHeading
                description="Compare two versions using the existing CSV rules. The browser uploads the files to Express without parsing their records."
                eyebrow="Electoral roll review"
                title="New comparison"
            />

            <div className="mb-5 max-w-4xl">
                <StatusNotice tone="warning">
                    Demonstration use only. Do not upload real voter data. CSV files are processed temporarily; only comparison metadata, aggregate statistics and sanitized findings are saved.
                </StatusNotice>
            </div>

            <form className="max-w-4xl space-y-5" onSubmit={handleSubmit}>
                <div className="grid gap-4 md:grid-cols-2">
                    <FileSelection
                        file={previousFile}
                        id="previous-file"
                        label="Previous electoral-roll CSV"
                        onChange={event => selectFile(setPreviousFile, event)}
                        onRemove={() => {
                            setPreviousFile(null);
                            setError('');
                            setValidationErrors([]);
                        }}
                    />
                    <FileSelection
                        file={currentFile}
                        id="current-file"
                        label="Current electoral-roll CSV"
                        onChange={event => selectFile(setCurrentFile, event)}
                        onRemove={() => {
                            setCurrentFile(null);
                            setError('');
                            setValidationErrors([]);
                        }}
                    />
                </div>

                <div className="border border-[#D9DDE6] bg-white px-4 py-3 text-sm leading-6 text-[#526174]">
                    Supports the canonical 19-column and recognized legacy 13-column formats. Records are matched by <code className="font-mono text-[#254471]">record_id</code>. Header and record validation is performed by the backend.
                </div>

                {error && (
                    <StatusNotice role="alert" tone="error">
                        {error}
                    </StatusNotice>
                )}
                {validationErrors.length > 0 && (
                    <ul className="list-disc space-y-1 border border-[#E6C7C7] bg-[#FFF6F5] px-8 py-3 text-sm text-[#8A3434]">
                        {validationErrors.map((item, index) => (
                            <li key={`${item.file}-${index}`}>
                                <span className="font-semibold">{item.file}:</span> {item.message}
                            </li>
                        ))}
                    </ul>
                )}

                <div className="flex flex-wrap items-center gap-3">
                    <button
                        className="min-h-11 border border-[#1A3353] bg-[#1A3353] px-5 text-sm font-semibold text-white hover:bg-[#254471] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471] disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={isSubmitting}
                        type="submit"
                    >
                        {isSubmitting ? 'Comparing CSV files…' : 'Compare versions'}
                    </button>
                    <Link
                        className="text-sm font-semibold text-[#254471] hover:underline"
                        to="/dashboard"
                    >
                        Cancel
                    </Link>
                    {isSubmitting && (
                        <span className="text-sm text-[#718096]" role="status">
                            Files are being validated and compared.
                        </span>
                    )}
                </div>
            </form>
        </div>
    );
}
