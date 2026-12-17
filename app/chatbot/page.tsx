'use client';

import { useState, useRef, useEffect } from 'react';
import { incrementStat } from '@/lib/stats';
import { auth } from '@/lib/firebase';
import MarkdownMessage from '@/components/MarkdownMessage';
import AIDisclaimer from '@/components/AIDisclaimer';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const TOPIC_CHIPS = [
  { label: '🎓 University Selection', prompt: 'How do I choose the right university for my field?' },
  { label: '📝 SOP Tips',             prompt: 'Give me tips for writing a strong Statement of Purpose.' },
  { label: '💰 Scholarships',         prompt: 'What scholarships are available for international students?' },
  { label: '🌍 Visa Process',         prompt: 'What is the student visa process for studying abroad?' },
  { label: '📊 IELTS / TOEFL',        prompt: 'What IELTS score do I need for top universities?' },
  { label: '📅 Application Timeline', prompt: 'What is the typical application timeline for Fall intake?' },
];

const STARTER_QUESTIONS = [
  'What GPA do I need for universities in Germany?',
  'How do I get a scholarship for Canada?',
  'Can I study in the UK without IELTS?',
  'What documents are needed for a student visa?',
];

function formatTime(date: Date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const INITIAL_MESSAGE: Message = {
  role: 'assistant',
  content: "Hi! I'm your AI Admissions Assistant. I can help you with university selection, SOPs, scholarships, visa processes, and more.\n\nWhat would you like to know? 🎓",
  timestamp: new Date(),
};

export default function Chatbot() {
  // Load the page fonts once
  useEffect(() => {
    const href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap';
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, []);

  const [messages, setMessages]     = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput]           = useState('');
  const [loading, setLoading]       = useState(false);

  const bottomRef   = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
  }, [input]);

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const userMsg: Message = { role: 'user', content, timestamp: new Date() };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput('');
    setLoading(true);

    try {
      const token = await auth.currentUser?.getIdToken();

      if (!token) {
        setMessages([...updated, {
          role: 'assistant',
          content: 'You must be logged in to use the chat. Please log in and try again.',
          timestamp: new Date(),
        }]);
        return;
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messages: updated.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Beta daily limit reached: show the real message instead of a generic error
        if (data?.code === 'daily_limit') {
          setMessages([...updated, {
            role: 'assistant',
            content: data.error,
            timestamp: new Date(),
          }]);
          return;
        }
        throw new Error('Failed');
      }

      setMessages([...updated, {
        role: 'assistant',
        content: data.reply,
        timestamp: new Date(),
      }]);

      incrementStat('chatMessages');
    } catch {
      setMessages([...updated, {
        role: 'assistant',
        content: 'Sorry, something went wrong. Please try again.',
        timestamp: new Date(),
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const clearChat = () => {
    setMessages([{ ...INITIAL_MESSAGE, timestamp: new Date() }]);
    setInput('');
  };

  const showStarters = messages.length === 1;

  return (
    <>
    <style>{`
      /* globals.css forces dark text on all inputs; this scoped block keeps this dark page readable. */
      .cb-page { color-scheme: dark; }
      .cb-page textarea {
        color: #F4F8FC !important;
        -webkit-text-fill-color: #F4F8FC !important;
        caret-color: #00D6A0;
      }
      .cb-page textarea::placeholder {
        color: #5E7391 !important;
        -webkit-text-fill-color: #5E7391 !important;
      }
      .cb-page textarea:disabled { opacity: .6 !important; }
      .cb-page * { scrollbar-width: thin; scrollbar-color: #2A4666 transparent; }
      .cb-page a:focus-visible, .cb-page button:focus-visible, .cb-page textarea:focus-visible { outline: 2px solid #00D6A0; outline-offset: 2px; }
      @media (max-width: 1023px) { .cb-page { padding-top: 80px !important; } }
    `}</style>
    <div className="cb-page min-h-screen bg-[#060D19] p-4 sm:p-6" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>
      <div className="max-w-[1100px] mx-auto">

        {/* ── HEADER ── */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 bg-[#0F2D2A] px-4 py-2 rounded-full text-[#00D6A0] text-sm font-semibold mb-4">
            ✨ AI ASSISTANT
          </div>

          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              {/* Responsive heading: text-3xl on mobile, text-5xl on desktop */}
              <h1 className="text-3xl sm:text-4xl font-bold text-[#F4F8FC]">
                AI Chat Assistant
              </h1>
              <p className="text-[#7488A3] mt-3 text-base">
                Get AI-powered guidance for admissions, SOPs, scholarships, visas, and universities.
              </p>
            </div>

            {messages.length > 1 && (
              <button
                onClick={clearChat}
                className="bg-[#0E1A2B] border border-[#1D3350] hover:border-[#1F7F68] text-[#F4F8FC] px-4 py-2 sm:px-5 sm:py-3 rounded-full transition font-medium text-sm sm:text-base"
              >
                🗑 New Chat
              </button>
            )}
          </div>
        </div>

        {/* ── TOPIC CHIPS ── */}
        <div className="flex flex-wrap gap-2 sm:gap-3 mb-6">
          {TOPIC_CHIPS.map((chip) => (
            <button
              key={chip.label}
              onClick={() => send(chip.prompt)}
              disabled={loading}
              className="bg-[#0E1A2B] border border-[#1D3350] text-[#F4F8FC] hover:bg-[#0F2D2A] hover:text-[#00D6A0] hover:border-[#1F7F68] px-3 py-2 sm:px-4 rounded-2xl text-xs sm:text-sm font-medium transition-all duration-200 disabled:opacity-40"
            >
              {chip.label}
            </button>
          ))}
        </div>

        <AIDisclaimer context="chat" dark />

        {/* ── CHAT CONTAINER ── */}
        <div className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] overflow-hidden">

          {/* Chat header */}
          <div className="border-b border-[#1D3350] px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#F4F8FC]">Admissions AI</h2>
              <p className="text-xs sm:text-sm text-[#7488A3] mt-1">Ask anything about studying abroad</p>
            </div>
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-r from-[#0E6B55] to-[#0B4A44] border border-[#1A8F73] flex items-center justify-center text-white font-bold text-sm">
              AI
            </div>
          </div>

          {/* Messages */}
          <div className="h-[60vh] sm:h-[65vh] overflow-y-auto px-4 sm:px-6 py-6 space-y-5 bg-[#091321]">

            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`min-w-0 max-w-[85%] sm:max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                  <div className={`px-4 sm:px-5 py-3 sm:py-4 rounded-3xl text-sm leading-relaxed min-w-0 ${msg.role === 'user' ? 'whitespace-pre-wrap' : ''} ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-[#0E6B55] to-[#0B4A44] border border-[#1A8F73] text-white rounded-br-md'
                      : 'bg-[#12233A] border border-[#1D3350] text-[#F4F8FC] rounded-bl-md'
                  }`}>
                    {msg.role === 'user' ? msg.content : <MarkdownMessage content={msg.content} />}
                  </div>
                  <span className="text-[11px] text-[#7488A3] mt-1 px-2">{formatTime(msg.timestamp)}</span>
                </div>
              </div>
            ))}

            {/* Starter questions */}
            {showStarters && (
              <div className="pt-4">
                <p className="text-sm text-[#7488A3] mb-4 font-medium">Suggested Questions</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STARTER_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => send(q)}
                      disabled={loading}
                      className="text-left bg-[#12233A] border border-[#1D3350] hover:border-[#1F7F68] hover:bg-[#0F2D2A] rounded-2xl p-4 transition"
                    >
                      <p className="text-[#F4F8FC] text-sm font-medium">{q}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Loading dots */}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-[#12233A] border border-[#1D3350] px-5 py-4 rounded-3xl rounded-bl-md flex gap-2">
                  <span className="w-2.5 h-2.5 bg-[#00D6A0] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2.5 h-2.5 bg-[#00D6A0] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2.5 h-2.5 bg-[#00D6A0] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input area */}
          <div className="border-t border-[#1D3350] bg-[#0E1A2B] p-4 sm:p-5">
              <div className="flex items-end gap-2 sm:gap-3">
                <div className="flex-1">
                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKey}
                    placeholder="Ask about universities, scholarships, SOPs..."
                    disabled={loading}
                    rows={1}
                    maxLength={1000}
                    className="w-full bg-[#12233A] border border-[#1D3350] text-[#F4F8FC] placeholder-[#5E7391] focus:border-[#2A6B63] focus:ring-4 focus:ring-[#00D6A0]/10 rounded-2xl px-4 sm:px-5 py-3 sm:py-4 text-sm outline-none resize-none overflow-hidden transition"
                  />
                </div>
                <button
                  onClick={() => send()}
                  disabled={loading || !input.trim()}
                  className="bg-[#00D6A0] hover:brightness-110 text-[#03150F] px-5 sm:px-7 py-3 sm:py-4 rounded-full font-bold transition disabled:opacity-50 text-sm sm:text-base whitespace-nowrap"
                >
                  Send
                </button>
              </div>

              <div className="flex justify-between mt-3 px-1">
                <p className="text-xs text-[#7488A3] hidden sm:block">
                  Press Enter to send • Shift + Enter for new line
                </p>
                <p className="text-xs text-[#7488A3] sm:hidden">Enter to send</p>
                <p className={`text-xs ${input.length > 900 ? 'text-[#FB7185]' : 'text-[#7488A3]'}`}>
                  {input.length}/1000
                </p>
              </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}