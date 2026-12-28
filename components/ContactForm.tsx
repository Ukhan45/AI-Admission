'use client';
import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Mail, MessageSquare, Send, Tag, User } from 'lucide-react';

// globals.css forces dark input text with !important, so these rules are more specific.
const css = `
.cf .cf-input{width:100%;border-radius:14px;border:1px solid #25405F;background:#0A1524;padding:13px 16px 13px 44px;font-size:14px;color:#F4F8FC!important;-webkit-text-fill-color:#F4F8FC!important;caret-color:#00D6A0;outline:none;transition:border-color .2s,box-shadow .2s}
.cf .cf-input:hover{border-color:#35587F}
.cf .cf-input:focus{border-color:#00D6A0;box-shadow:0 0 0 4px rgba(0,214,160,.15)}
.cf .cf-input::placeholder{color:#6F84A0!important;-webkit-text-fill-color:#6F84A0!important}
.cf .cf-input:-webkit-autofill,.cf .cf-input:-webkit-autofill:focus{-webkit-text-fill-color:#F4F8FC!important;-webkit-box-shadow:0 0 0 1000px #0A1524 inset!important;box-shadow:0 0 0 1000px #0A1524 inset!important;caret-color:#00D6A0!important}
`;
const label = 'block text-sm font-semibold text-[#C7D4E5]';
const icon = 'pointer-events-none absolute left-4 top-4 h-4 w-4 text-[#00D6A0]';

export default function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(0);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Your message could not be sent.');
      form.reset();
      setCount(0);
      setNote({ ok: true, text: 'Thank you. Your message has been sent.' });
    } catch (err) {
      setNote({ ok: false, text: err instanceof Error ? err.message : 'Your message could not be sent.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={send} className="cf relative mb-10 overflow-hidden rounded-3xl border border-[#1D3350] bg-gradient-to-br from-[#10213A] to-[#0C1726] p-6 shadow-2xl shadow-black/30 sm:p-10">
      <style>{css}</style>
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#00D6A0] via-[#34E0B1] to-[#3B82F6]" />
      <div className="mb-7 flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#00D6A0]/15 text-[#00D6A0]"><Send className="h-5 w-5" aria-hidden="true" /></span>
        <div>
          <h2 className="text-2xl font-bold text-[#F4F8FC]">Send Us a Message</h2>
          <p className="text-sm text-[#A9B8CC]">Fill in the form and we will reply by email.</p>
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="" htmlFor="cf-name">
          <span className={label}>Name</span>
          <span className="relative mt-2 block">
            <User className={icon} aria-hidden="true" />
            <input id="cf-name" name="name" required maxLength={80} autoComplete="name" placeholder="Your full name" className="cf-input" />
          </span>
        </label>
        <label className="" htmlFor="cf-email">
          <span className={label}>Email</span>
          <span className="relative mt-2 block">
            <Mail className={icon} aria-hidden="true" />
            <input id="cf-email" name="email" required type="email" maxLength={254} autoComplete="email" placeholder="you@example.com" className="cf-input" />
          </span>
        </label>
        <label className="sm:col-span-2 " htmlFor="cf-subject">
          <span className={label}>Subject</span>
          <span className="relative mt-2 block">
            <Tag className={icon} aria-hidden="true" />
            <input id="cf-subject" name="subject" required maxLength={150} placeholder="What is this about?" className="cf-input" />
          </span>
        </label>
        <label className="sm:col-span-2" htmlFor="cf-message">
          <span className={label}>Message</span>
          <span className="relative mt-2 block">
            <MessageSquare className={icon} aria-hidden="true" />
            <textarea id="cf-message" name="message" required minLength={10} maxLength={3000} rows={6} placeholder="Tell us how we can help…" onChange={(e) => setCount(e.target.value.length)} className="cf-input resize-y" />
          </span>
          <span className="mt-1 block text-right text-xs text-[#6F84A0]">{count} / 3000</span>
        </label>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <button type="submit" disabled={busy} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#00D6A0] to-[#34E0B1] px-8 py-3.5 text-sm font-bold text-[#03150F] shadow-lg shadow-[#00D6A0]/20 transition hover:brightness-110 disabled:opacity-60">
        <Send className="h-4 w-4" aria-hidden="true" />
        {busy ? 'Sending…' : 'Send Message'}
      </button>
      {note && (
        <p role="status" className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${note.ok ? 'border-[#00D6A0]/40 bg-[#00D6A0]/10 text-[#00D6A0]' : 'border-red-400/40 bg-red-400/10 text-red-300'}`}>
          {note.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {note.text}
        </p>
      )}
    </form>
  );
}