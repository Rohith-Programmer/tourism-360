import React, { useState } from 'react';
import {
  AlertOctagon,
  Loader2,
  PhoneCall,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { detectUrgentSafetyQuery, formatFriendlyTimestamp } from '../../utils/safetyUtils';

interface AssistantReply {
  role: 'user' | 'ai';
  text: string;
  urgencyLevel?: 'general' | 'caution' | 'urgent';
  recommendedAction?: string;
  disclaimer?: string;
  generatedAt?: string;
}

interface AiSafetyAssistantPanelProps {
  destination: string;
  onDestinationChange: (val: string) => void;
  hasGpsCoordinates: boolean;
}

const QUICK_TOPICS = [
  'Common tourist scams to watch for',
  'Local cultural precautions and dress norms',
  'Basic first-aid steps for heat exhaustion',
  'Solo and night travel safety tips',
  'Important local laws for tourists',
  'How to find verified emergency care nearby',
];

export const AiSafetyAssistantPanel: React.FC<AiSafetyAssistantPanelProps> = ({
  destination,
  onDestinationChange,
  hasGpsCoordinates,
}) => {
  const { language } = useLanguage();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantReply[]>([]);

  const lastQuestionUrgent = detectUrgentSafetyQuery(question);

  const askSafetyAssistant = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;

    setError(null);
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setQuestion('');
    setLoading(true);

    try {
      const res = await fetch('/api/safety/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          destination: destination.trim() || 'India',
          language,
          hasGpsCoordinates,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || 'Unable to get safety guidance right now.');
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          text: json.answer || 'No guidance returned.',
          urgencyLevel: json.urgencyLevel || 'general',
          recommendedAction: json.recommendedAction,
          disclaimer: json.disclaimer,
          generatedAt: json.generatedAt,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach AI Safety Assistant. For emergencies, dial 112 or 108.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-emerald-100 rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700">
            <Sparkles className="w-4 h-4" />
            <span>AI-Generated Tourist Guidance (Gemini)</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            AI Safety Assistant
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Ask about destination safety, local laws, cultural precautions, tourist scams, basic
            first-aid awareness, or travel tips. AI responses do <strong>not</strong> replace
            emergency services, medical professionals, or verified live alerts.
          </p>
        </div>

        <div className="w-full md:w-64">
          <label
            htmlFor="ai-safety-dest"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Destination Context
          </label>
          <input
            id="ai-safety-dest"
            type="text"
            maxLength={120}
            value={destination}
            onChange={(e) => onDestinationChange(e.target.value)}
            placeholder="e.g., Varanasi, Manali, Kochi"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>

      {/* Live Urgent Detection Banner */}
      {lastQuestionUrgent && (
        <div
          role="alert"
          className="bg-red-50 border border-red-300 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-xs text-red-900">
            <AlertOctagon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <p>
              <strong>Urgent Situation Detected:</strong> Do not wait for an AI reply. Contact
              verified Indian emergency services immediately.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="tel:112"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Call 112</span>
            </a>
            <a
              href="tel:108"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-red-300 text-red-800 hover:bg-red-100 text-xs font-semibold rounded-lg"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>108</span>
            </a>
          </div>
        </div>
      )}

      {/* Quick Prompts */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-600">Quick Safety Topics</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              disabled={loading}
              onClick={() => askSafetyAssistant(topic)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/70 text-emerald-900 transition-colors disabled:opacity-50"
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Feed */}
      <div className="space-y-3 min-h-[140px] max-h-[420px] overflow-y-auto pr-1">
        {messages.length === 0 && (
          <div className="bg-[#FBFDFB] border border-dashed border-emerald-200 rounded-xl p-6 text-center space-y-1.5">
            <ShieldAlert className="w-6 h-6 text-emerald-700/70 mx-auto" />
            <p className="text-sm font-medium text-slate-800">
              Ask a safety question for {destination.trim() || 'India'}
            </p>
            <p className="text-xs text-slate-600">
              Select a quick topic above or type your question below.
            </p>
          </div>
        )}

        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-xl p-4 text-sm leading-relaxed space-y-2 ${
              m.role === 'user'
                ? 'bg-emerald-700 text-white ml-6 sm:ml-16'
                : m.urgencyLevel === 'urgent'
                  ? 'bg-red-50 border border-red-200 text-slate-900 mr-2 sm:mr-8'
                  : 'bg-[#FBFDFB] border border-emerald-200 text-slate-800 mr-2 sm:mr-8'
            }`}
          >
            {m.role === 'ai' && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-orange-700">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI-Generated Guidance · Not a Verified Live Alert</span>
                </span>
                {m.urgencyLevel === 'urgent' && (
                  <span className="text-red-700 uppercase tracking-wide">Urgent — Call 112 / 108</span>
                )}
                {m.generatedAt && (
                  <span className="text-slate-500 font-normal font-mono-tabular">
                    {formatFriendlyTimestamp(m.generatedAt)}
                  </span>
                )}
              </div>
            )}

            <p className="whitespace-pre-wrap text-xs sm:text-sm">{m.text}</p>

            {m.role === 'ai' && m.recommendedAction && (
              <div
                className={`rounded-lg px-3 py-2 text-xs ${
                  m.urgencyLevel === 'urgent'
                    ? 'bg-red-100/80 border border-red-200 text-red-950'
                    : 'bg-emerald-50 border border-emerald-100 text-emerald-950'
                }`}
              >
                <strong>Next step:</strong> {m.recommendedAction}
                {m.urgencyLevel === 'urgent' && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    <a
                      href="tel:112"
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-600 text-white rounded-md font-semibold"
                    >
                      <PhoneCall className="w-3 h-3" /> Call 112
                    </a>
                    <a
                      href="tel:108"
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-red-300 text-red-800 rounded-md font-semibold"
                    >
                      <PhoneCall className="w-3 h-3" /> Call 108
                    </a>
                  </div>
                )}
              </div>
            )}

            {m.role === 'ai' && m.disclaimer && (
              <p className="text-[11px] text-slate-500">{m.disclaimer}</p>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-600 p-2">
            <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
            <span>Generating AI safety guidance…</span>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="text-xs text-orange-900 bg-orange-50 border border-orange-200 rounded-lg px-3.5 py-2.5">
          {error}
        </div>
      )}

      {/* Question Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          askSafetyAssistant(question);
        }}
        className="flex gap-2 pt-2 border-t border-emerald-100"
      >
        <input
          type="text"
          maxLength={800}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about scams, laws, cultural tips, or first-aid awareness..."
          aria-label="Safety question"
          className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>Ask AI</span>
        </button>
      </form>
    </div>
  );
};
