import AssistantPanel from '../components/AssistantPanel.jsx';
import PageHeading from '../components/PageHeading.jsx';

export default function ChatbotPage() {
    return (
        <div>
            <PageHeading
                description="Ask about VoteSuraksha or the aggregate results of recent saved comparisons. Individual electoral records and source zone labels are not included in assistant context."
                eyebrow="Aggregate-only assistance"
                title="Chatbot"
            />
            <p className="mb-4 max-w-4xl border-l-2 border-[#254471] bg-white px-4 py-3 text-sm leading-6 text-[#526174]">
                Answers identify whether they came from the local fallback or configured Gemini. When Gemini is configured, your question and sanitized aggregate context are sent to that external service.
            </p>
            <AssistantPanel mode="page" />
        </div>
    );
}
