import { useState } from 'react';

import { useAuth } from '../context/useAuth.js';
import { askAssistant } from '../services/chatApi.js';

export default function AssistantPanel({ mode = 'floating' }) {
    const { refreshUser } = useAuth();
    const isPage = mode === 'page';
    const [isOpen, setIsOpen] = useState(isPage);
    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState([]);
    const [error, setError] = useState('');
    const [isSending, setIsSending] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        const question = message.trim();
        if (!question || isSending) return;

        setMessage('');
        setError('');
        setMessages(current => [...current, { role: 'user', text: question }].slice(-10));
        setIsSending(true);
        try {
            const response = await askAssistant(question);
            if (typeof response?.answer !== 'string' || !response.answer.trim()) {
                throw new Error('The assistant response was incomplete.');
            }
            setMessages(current => [...current, {
                role: 'assistant',
                text: response.answer,
                provider: response.provider
            }].slice(-10));
        } catch (requestError) {
            setError(requestError.message);
            if (requestError.status === 401) {
                void refreshUser();
            }
        } finally {
            setIsSending(false);
        }
    }

    return (
        <div className={isPage ? 'w-full' : 'fixed bottom-4 right-4 z-40'}>
            {(isOpen || isPage) && (
                <section
                    aria-label="VoteSuraksha assistant"
                    className={isPage
                        ? 'flex min-h-[32rem] w-full max-w-4xl flex-col border border-[#BFC9D6] bg-white'
                        : 'mb-3 flex h-[min(34rem,calc(100vh-7rem))] w-[min(24rem,calc(100vw-2rem))] flex-col border border-[#BFC9D6] bg-white shadow-lg'}
                >
                    <header className="border-b border-[#D9DDE6] bg-[#F4F6F9] px-4 py-3">
                        <h2 className="font-semibold text-[#1A3353]">VoteSuraksha assistant</h2>
                        <p className="mt-1 text-xs leading-5 text-[#526174]">
                            Answers use platform information and aggregate comparison summaries only.
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#718096]">
                            Gemini responses are identified. If configured, your question and aggregate context are sent to Gemini; otherwise answers use the local fallback.
                        </p>
                    </header>
                    <div aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-4">
                        {!messages.length && (
                            <p className="text-sm leading-6 text-[#718096]">
                                Ask about the workflow, roles, privacy, or latest saved aggregate results.
                            </p>
                        )}
                        {messages.map((item, index) => (
                            <article
                                className={item.role === 'user'
                                    ? 'ml-5 border border-[#D9DDE6] bg-[#F6F7F5] p-3'
                                    : 'mr-3 border-l-2 border-[#254471] bg-white p-3'}
                                key={`${item.role}-${index}`}
                            >
                                <p className="text-xs font-semibold uppercase tracking-wide text-[#526174]">
                                    {item.role === 'user'
                                        ? 'You'
                                        : item.provider === 'gemini'
                                            ? 'Assistant · Gemini'
                                            : item.provider === 'local-fallback'
                                                ? 'Assistant · local fallback'
                                                : 'Assistant'}
                                </p>
                                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#1C2B3A]">{item.text}</p>
                            </article>
                        ))}
                        {isSending && <p className="text-sm text-[#718096]" role="status">Preparing an answer…</p>}
                    </div>
                    {error && <p className="mx-4 mb-2 text-sm text-[#8A3434]" role="alert">{error}</p>}
                    <form className="border-t border-[#D9DDE6] p-3" onSubmit={handleSubmit}>
                        <label className="sr-only" htmlFor="assistant-message">Ask a question</label>
                        <textarea
                            className="min-h-20 w-full resize-y border border-[#BFC9D6] p-2 text-sm focus-visible:outline-2 focus-visible:outline-[#254471]"
                            id="assistant-message"
                            maxLength={1000}
                            onChange={event => setMessage(event.target.value)}
                            placeholder="Type a question"
                            value={message}
                        />
                        <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="text-xs text-[#718096]">{message.length}/1000</span>
                            <button
                                className="min-h-9 border border-[#1A3353] bg-[#1A3353] px-4 text-sm font-semibold text-white hover:bg-[#254471] disabled:opacity-60"
                                disabled={!message.trim() || isSending}
                                type="submit"
                            >
                                Send
                            </button>
                        </div>
                    </form>
                </section>
            )}
            {!isPage && (
                <button
                    aria-expanded={isOpen}
                    className="ml-auto block min-h-11 border border-[#1A3353] bg-[#1A3353] px-4 text-sm font-semibold text-white hover:bg-[#254471] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254471]"
                    onClick={() => setIsOpen(value => !value)}
                    type="button"
                >
                    {isOpen ? 'Close assistant' : 'Ask assistant'}
                </button>
            )}
        </div>
    );
}
