import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client.js';

const STARTER_PROMPTS = [
  'How do I launch a startup?',
  'Who can post on the feed?',
  'How do I filter startups?',
];

function renderFormattedText(text) {
  const lines = String(text || '').split('\n');

  return lines.map((line, lineIdx) => {
    const trimmed = line.trimStart();
    const isBullet = /^(\d+\.|[-*•])\s+/.test(trimmed);
    const cleanLine = isBullet ? trimmed.replace(/^(\d+\.|[-*•])\s+/, '') : line;
    const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g);

    const formattedSpans = parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={i} className="font-semibold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={i}>{part}</span>;
    });

    if (isBullet) {
      const markerMatch = trimmed.match(/^(\d+\.|[-*•])\s+/);
      const marker = markerMatch?.[1] === '-' || markerMatch?.[1] === '*' ? '•' : markerMatch?.[1];
      return (
        <div key={lineIdx} className="flex items-start gap-2 mt-1.5 first:mt-0">
          <span className="text-indigo-400 font-semibold shrink-0">{marker}</span>
          <span className="flex-1">{formattedSpans}</span>
        </div>
      );
    }

    if (!cleanLine.trim()) {
      return <div key={lineIdx} className="h-2" />;
    }

    return (
      <p key={lineIdx} className={lineIdx > 0 ? 'mt-1.5' : ''}>
        {formattedSpans}
      </p>
    );
  });
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const historyRef = useRef(null);
  const sendingRef = useRef(false);
  const toggleRef = useRef(null);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && historyRef.current) {
      historyRef.current.scrollTop = historyRef.current.scrollHeight;
    }
  }, [isOpen, messages, loading, error]);

  const close = () => {
    setIsOpen(false);
    toggleRef.current?.focus();
  };

  const sendMessage = async (rawText) => {
    const content = String(rawText || '').trim();
    if (!content || content.length > 500 || sendingRef.current) return;

    const nextMessages = [...messages, { role: 'user', content }];
    sendingRef.current = true;
    setMessages(nextMessages);
    setInput('');
    setError('');
    setLoading(true);

    try {
      const data = await apiRequest('/ai/chat', {
        method: 'POST',
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          messages: nextMessages.slice(-10).map(({ role, content: text }) => ({
            role,
            content: text.slice(0, 500),
          })),
        }),
      });
      if (typeof data.reply !== 'string' || !data.reply.trim()) {
        throw new Error('Empty reply');
      }
      setMessages((previous) => [...previous, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      if (err.status === 429) {
        setError('Too many chat requests. Please try again in 15 minutes.');
      } else if (err.status === 504 || err.name === 'TimeoutError' || err.name === 'AbortError') {
        setError('The helper took too long to respond. Please try again.');
      } else {
        setError('The helper is unavailable right now. Please try again shortly.');
      }
      setMessages(messages);
      setInput(content);
    } finally {
      sendingRef.current = false;
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleSend = async (event) => {
    event.preventDefault();
    await sendMessage(input);
  };

  return (
    <div className="fixed bottom-6 right-4 sm:right-6 z-40 text-white">
      {isOpen && (
        <section
          id="protopeak-chat"
          role="dialog"
          aria-label="ProtoPeak help"
          onKeyDown={(event) => {
            if (event.key === 'Escape') close();
          }}
          className="absolute bottom-16 right-0 w-[calc(100vw-2rem)] sm:w-[400px] max-h-[calc(100dvh-6rem)] flex flex-col rounded-2xl bg-[#0f172a]/95 backdrop-blur-xl border border-indigo-400/20 shadow-2xl shadow-black/70 overflow-hidden"
        >
          <header className="flex items-center justify-between gap-3 px-4 py-3.5 bg-gradient-to-r from-indigo-950/90 via-slate-900 to-slate-900 border-b border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold tracking-tight text-white truncate">
                  ProtoPeak Assistant
                </h2>
                <p className="text-xs text-slate-400 truncate">
                  Guides, roles, Discover & feed help
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setError('');
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-white/10 transition"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={close}
                aria-label="Close help"
                className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-indigo-400 transition"
              >
                ✕
              </button>
            </div>
          </header>

          <div
            ref={historyRef}
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            aria-busy={loading}
            className="min-h-0 h-96 overflow-y-auto px-4 py-4 space-y-3.5 text-[13.5px] leading-relaxed"
          >
            {messages.length === 0 && (
              <div className="space-y-3.5">
                <div className="rounded-2xl rounded-tl-sm bg-white/[0.06] border border-white/10 px-3.5 py-3 text-slate-200">
                  Hi! Ask me how to launch a startup, post a prototype update, or explore Discover.
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 px-1">
                    Quick questions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={loading}
                        onClick={() => sendMessage(prompt)}
                        className="text-left text-xs px-3 py-1.5 rounded-full bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 border border-indigo-400/25 transition disabled:opacity-50"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {messages.map((message, index) => {
              const isUser = message.role === 'user';
              return (
                <div
                  key={index}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[11px] text-slate-400 mb-1 px-1">
                    {isUser ? 'You' : 'ProtoPeak'}
                  </span>
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 break-words ${
                      isUser
                        ? 'rounded-tr-sm bg-indigo-600 text-white shadow-md shadow-indigo-950/60'
                        : 'rounded-tl-sm bg-white/[0.06] text-slate-200 border border-white/10'
                    }`}
                  >
                    {isUser ? message.content : renderFormattedText(message.content)}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex flex-col items-start">
                <span className="text-[11px] text-slate-400 mb-1 px-1">ProtoPeak</span>
                <div
                  role="status"
                  className="rounded-2xl rounded-tl-sm bg-white/[0.06] border border-white/10 px-3.5 py-2.5 text-xs text-indigo-300 flex items-center gap-1.5"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce" />
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:240ms]" />
                  <span className="ml-1">Thinking...</span>
                </div>
              </div>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="mx-4 mb-2.5 px-3 py-2 text-xs text-rose-200 bg-rose-500/15 border border-rose-500/30 rounded-xl"
            >
              {error}
            </p>
          )}

          <form
            onSubmit={handleSend}
            className="px-3.5 py-3 bg-slate-950/70 border-t border-white/10 space-y-1.5"
          >
            <label htmlFor="protopeak-chat-input" className="sr-only">
              Your ProtoPeak question
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                id="protopeak-chat-input"
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={500}
                readOnly={loading}
                placeholder="Ask about ProtoPeak..."
                className="min-w-0 flex-1 bg-slate-900/90 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400 transition"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 rounded-xl text-xs font-semibold text-white focus-visible:outline-2 focus-visible:outline-indigo-300 transition shrink-0"
              >
                Send
              </button>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400 px-0.5">
              <span>AI answers may be imperfect.</span>
              <span>{input.length}/500</span>
            </div>
          </form>
        </section>
      )}

      <button
        ref={toggleRef}
        type="button"
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        aria-expanded={isOpen}
        aria-controls="protopeak-chat"
        className="h-11 px-4 bg-indigo-600 hover:bg-indigo-500 border border-indigo-400/40 rounded-full text-sm font-semibold text-white shadow-xl shadow-indigo-950/70 focus-visible:outline-2 focus-visible:outline-indigo-300 transition"
      >
        {isOpen ? 'Close Help' : 'Ask ProtoPeak'}
      </button>
    </div>
  );
}