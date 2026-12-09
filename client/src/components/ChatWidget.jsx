import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client.js';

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

  const handleSend = async (event) => {
    event.preventDefault();
    const content = input.trim();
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
            // Provider replies can exceed the request's per-message limit.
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
      // Keep the failed question editable without duplicating it on retry.
      setMessages(messages);
      setInput(content);
    } finally {
      sendingRef.current = false;
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="fixed bottom-28 right-4 sm:right-8 z-40 text-white">
      {isOpen && (
        <section
          id="protopeak-chat"
          role="dialog"
          aria-label="ProtoPeak help"
          onKeyDown={(event) => { if (event.key === 'Escape') close(); }}
          className="absolute bottom-16 right-0 w-[calc(100vw-2rem)] sm:w-80 max-h-[calc(100dvh-12rem)] flex flex-col rounded-2xl bg-slate-900 border border-white/10 shadow-2xl shadow-indigo-950/60 overflow-hidden"
        >
          <header className="flex items-center justify-between gap-3 p-4 border-b border-white/10">
            <div>
              <h2 className="text-sm font-bold text-indigo-200">ProtoPeak Help</h2>
              <p className="text-xs text-slate-400">Ask how to use the platform</p>
            </div>
            <button type="button" onClick={close} aria-label="Close help" className="p-2 rounded-lg text-slate-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-indigo-400">✕</button>
          </header>

          <div ref={historyRef} role="log" aria-live="polite" aria-relevant="additions" aria-busy={loading} className="min-h-0 h-72 overflow-y-auto p-4 space-y-3 text-sm">
            {messages.length === 0 && (
              <p className="text-slate-400">Hi! Ask me how to launch a startup, post a prototype update, or use Discover.</p>
            )}
            {messages.map((message, index) => (
              <div key={index} className={`rounded-xl px-3 py-2 whitespace-pre-wrap break-words ${message.role === 'user' ? 'ml-6 bg-indigo-600 text-white' : 'mr-6 bg-white/5 text-slate-200 border border-white/10'}`}>
                <span className="sr-only">{message.role === 'user' ? 'You: ' : 'Helper: '}</span>
                {message.content}
              </div>
            ))}
            {loading && <p role="status" className="text-xs text-indigo-300 animate-pulse">Thinking...</p>}
          </div>

          {error && <p role="alert" className="mx-4 mb-3 p-3 text-xs text-rose-200 bg-rose-500/15 border border-rose-500/30 rounded-xl">{error}</p>}

          <form onSubmit={handleSend} className="p-3 border-t border-white/10 space-y-2">
            <label htmlFor="protopeak-chat-input" className="sr-only">Your ProtoPeak question</label>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                id="protopeak-chat-input"
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={500}
                readOnly={loading}
                placeholder="Ask about ProtoPeak..."
                className="min-w-0 flex-1 bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 text-sm placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button type="submit" disabled={loading || !input.trim()} className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-xl text-xs font-semibold focus-visible:outline-2 focus-visible:outline-indigo-300">Send</button>
            </div>
            <p className="text-[10px] text-slate-400">AI answers may be imperfect. {input.length}/500</p>
          </form>
        </section>
      )}
      <button
        ref={toggleRef}
        type="button"
        onClick={() => isOpen ? close() : setIsOpen(true)}
        aria-expanded={isOpen}
        aria-controls="protopeak-chat"
        className="h-12 px-4 bg-indigo-600 hover:bg-indigo-500 border border-indigo-400/40 rounded-full text-sm font-semibold shadow-xl focus-visible:outline-2 focus-visible:outline-indigo-300"
      >
        {isOpen ? 'Close Help' : 'Ask ProtoPeak'}
      </button>
    </div>
  );
}
