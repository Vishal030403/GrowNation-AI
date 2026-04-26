import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUp } from 'lucide-react';
import { postAIChat } from '@/src/lib/aiClient';
import { useAIAssistant } from '@/src/context/AIAssistantContext';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';
import { ErrorState } from '@/src/components/ui/ErrorState';

type CoachMessage = {
  id: string;
  role: 'user' | 'assistant';
  insight: string;
  reason?: string;
  actions?: string[];
};

export function AICoach() {
  const { userData } = useAIAssistant();
  const { isOnline } = useNetworkStatus();
  const [messages, setMessages] = useState<CoachMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      insight: 'I can help you decide your next best career move.',
      reason: 'I will analyze your profile context and suggest practical steps.',
      actions: ['Ask about higher-paying roles', 'Find low-risk upskill options', 'Plan a 30-day growth path'],
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastPromptRef = useRef('');

  const suggestedPrompts = useMemo(
    () => ['How can I increase my income in 3 months?', 'What role fits me best right now?', 'Show me a low-risk upskill plan'],
    [],
  );

  useEffect(() => {
    if (!scrollContainerRef.current) return;
    scrollContainerRef.current.scrollTo({
      top: scrollContainerRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, isLoading]);

  const sendMessage = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;

    const userMessage: CoachMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      insight: trimmed,
    };
    lastPromptRef.current = trimmed;
    setMessages((current) => [...current, userMessage]);
    setInputValue('');
    setError('');

    if (!isOnline) {
      setMessages((current) => [
        ...current,
        {
          id: `a-offline-${Date.now()}`,
          role: 'assistant',
          insight: 'You are offline. AI Coach is unavailable right now.',
          reason: 'This feature needs an internet connection to fetch AI guidance.',
          actions: ['Reconnect and retry', 'Review saved profile insights'],
        },
      ]);
      return;
    }

    setIsLoading(true);
    try {
      const response = await postAIChat({
        message: trimmed,
        context: 'general',
        user_data: userData,
      });
      setMessages((current) => [
        ...current,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          insight: response.insight,
          reason: response.reason,
          actions: response.actions,
        },
      ]);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen pt-20 px-4 pb-32 max-w-5xl mx-auto">
      <section className="bg-white rounded-[28px] border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-220px)] min-h-[520px] overflow-hidden">
        <header className="px-5 py-4 border-b border-slate-100 bg-slate-50">
          <p className="text-[11px] font-black tracking-[0.2em] uppercase text-secondary">AI Coach</p>
          <p className="text-sm text-on-surface-variant font-medium mt-1">Decision-ready guidance based on your profile</p>
          {!isOnline && <p className="text-xs text-amber-700 font-semibold mt-1">Offline mode: AI responses are unavailable.</p>}
        </header>

        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-white overscroll-contain">
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <article
                className={`max-w-[88%] rounded-2xl px-4 py-3 border ${
                  message.role === 'user'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-slate-50 text-primary border-slate-200'
                }`}
              >
                <p className={`text-sm ${message.role === 'user' ? 'text-white' : 'text-primary'} font-semibold leading-relaxed break-words`}>
                  {message.insight}
                </p>
                {message.reason && (
                  <p className={`mt-2 text-sm ${message.role === 'user' ? 'text-white/90' : 'text-on-surface-variant'} break-words`}>
                    {message.reason}
                  </p>
                )}
                {message.actions && message.actions.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {message.actions.slice(0, 3).map((action) => (
                      <li key={action} className={`text-xs ${message.role === 'user' ? 'text-white/90' : 'text-on-surface-variant'}`}>
                        • {action}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            </motion.div>
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-slate-100 border border-slate-200 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-on-surface-variant">AI Coach is thinking</span>
                  <span className="inline-flex gap-1">
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <footer className="px-4 py-3 border-t border-slate-100 bg-white space-y-3">
          {error && <ErrorState compact message={error} onRetry={() => void sendMessage(lastPromptRef.current || 'Give me a quick career suggestion')} />}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {suggestedPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => void sendMessage(prompt)}
                disabled={isLoading}
                className="shrink-0 text-[10px] px-3 py-2 rounded-xl border border-secondary/20 bg-secondary/5 text-secondary font-black uppercase tracking-widest"
              >
                {prompt}
              </button>
            ))}
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage(inputValue);
            }}
            className="flex items-center gap-2"
          >
            <input
              value={inputValue}
              onChange={(event) => setInputValue(event.target.value)}
              placeholder="Ask your AI Coach..."
              className="flex-1 h-12 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/30"
            />
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              className="h-12 w-12 rounded-xl bg-primary text-white flex items-center justify-center disabled:opacity-50"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
          </form>
        </footer>
      </section>
    </div>
  );
}
