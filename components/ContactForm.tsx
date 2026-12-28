'use client';
import { useState, type FormEvent } from 'react';

const box = 'mt-1 w-full rounded-xl border border-[#1D3350] bg-[#12233A] px-4 py-3 text-sm text-[#F4F8FC] outline-none focus:border-[#00D6A0]';

export default function ContactForm() {
  const [busy, setBusy] = useState(false);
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
      setNote({ ok: true, text: 'Thank you. Your message has been sent.' });
    } catch (err) {
      setNote({ ok: false, text: err instanceof Error ? err.message : 'Your message could not be sent.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={send} className="rounded-2xl border border-[#1D3350] bg-[#0E1A2B] p-6 sm:p-8 mb-10">
      <h2 className="text-xl font-semibold mb-5 text-[#F4F8FC]">Send Us a Message</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-[#A9B8CC]">Name<input name="name" required maxLength={80} autoComplete="name" className={box} /></label>
        <label className="text-sm text-[#A9B8CC]">Email<input name="email" type="email" required maxLength={254} autoComplete="email" className={box} /></label>
        <label className="text-sm text-[#A9B8CC] sm:col-span-2">Subject<input name="subject" required maxLength={150} className={box} /></label>
        <label className="text-sm text-[#A9B8CC] sm:col-span-2">Message<textarea name="message" required minLength={10} maxLength={3000} rows={5} className={box} /></label>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <button type="submit" disabled={busy} className="mt-5 rounded-full bg-[#00D6A0] px-8 py-3 text-sm font-bold text-[#03150F] hover:brightness-110 disabled:opacity-60">
        {busy ? 'Sending…' : 'Send Message'}
      </button>
      {note && <p role="status" className={`mt-3 text-sm ${note.ok ? 'text-[#00D6A0]' : 'text-red-400'}`}>{note.text}</p>}
    </form>
  );
}