'use client';

import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import Link from 'next/link';
import { cleanLetterText } from '@/lib/cleanText';

type Generation = {
  id: string;
  type: string;
  title?: string;
  university: string;
  field?: string;
  content: string;
  createdAt: Date;
};

const TYPE_LABELS: Record<string, { label: string; badge: string }> = {
  sop: { label: 'SOP', badge: 'bg-[#0F2D2A] text-[#34E0B1] border-[#1F7F68]' },
  lor_academic: { label: 'Academic LOR', badge: 'bg-[#1E2A55] text-[#A5B4FC] border-[#3B4A8F]' },
  lor_professional: { label: 'Professional LOR', badge: 'bg-[#2A2350] text-[#C4B5FD] border-[#4C3F8F]' },
  motivation_letter: { label: 'Motivation Letter', badge: 'bg-[#3A3016] text-[#FBBF24] border-[#FBBF24]/30' },
  visa_letter: { label: 'Visa Cover Letter', badge: 'bg-[#0F2433] text-[#7DD3FC] border-[#24516A]' },
};

export default function SopHistory() {
  // Load the page fonts once
  useEffect(() => {
    const href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap';
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, []);

  const [generations, setGenerations] = useState<Generation[]>([]);
  const [selected, setSelected] = useState<Generation | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null); // asks "are you sure?" first
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) loadHistory(user.uid);
      else setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loadHistory = async (userId: string) => {
    try {
      const q = query(
        collection(db, 'generations'),
        where('user_id', '==', userId)
      );
      const snap = await getDocs(q);
      const gens: Generation[] = [];
      snap.forEach((doc) => {
        const d = doc.data();
        gens.push({
          id: doc.id,
          type: d.type || 'sop',
          title: d.title,
          university: d.university || 'General Document',
          field: d.field,
          content: cleanLetterText(d.content || ''),
          createdAt: d.createdAt?.toDate ? d.createdAt.toDate() : new Date(d.createdAt || Date.now()),
        });
      });

      // Sort newest first client-side
      gens.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      setGenerations(gens);
      if (gens.length > 0) setSelected(gens[0]);
    } catch (e) {
      console.error('Error loading document history:', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const retryLoad = () => {
    if (!auth.currentUser) return;
    setLoadError(false);
    setLoading(true);
    loadHistory(auth.currentUser.uid);
  };

  // Permanently deletes one saved document from the signed-in user's history
  const handleDelete = async () => {
    if (!selected) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteDoc(doc(db, 'generations', selected.id));
      const remaining = generations.filter((g) => g.id !== selected.id);
      setGenerations(remaining);
      setSelected(remaining[0] ?? null);
      setConfirmingId(null);
    } catch (e) {
      console.error('Could not delete document:', e);
      setDeleteError('We could not delete this document. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCopy = () => {
    if (!selected) return;
    navigator.clipboard.writeText(selected.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    if (!selected) return;
    const blob = new Blob([selected.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(selected.title || selected.university || 'Document').replace(/[^a-zA-Z0-9_-]/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadDoc = () => {
    if (!selected) return;
    const title = selected.title || `${selected.type.toUpperCase()} - ${selected.university}`;
    const header = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>' + title + '</title><style>body{font-family:Calibri,Arial,sans-serif;font-size:12pt;line-height:1.5;margin:1in;} p{margin-bottom:12pt;}</style></head><body>';
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const body = selected.content.split('\n\n').map(p => `<p>${esc(p).replace(/\n/g, '<br/>')}</p>`).join('');
    const footer = '</body></html>';
    const blob = new Blob([header + body + footer], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^a-zA-Z0-9_-]/g, '_')}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredGens = generations.filter((gen) => {
    if (filterType !== 'all' && gen.type !== filterType) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchUni = gen.university?.toLowerCase().includes(q);
      const matchTitle = gen.title?.toLowerCase().includes(q);
      const matchField = gen.field?.toLowerCase().includes(q);
      if (!matchUni && !matchTitle && !matchField) return false;
    }
    return true;
  });

  // Scoped rules: globals.css forces dark text on all inputs, which would be unreadable on this dark page
  const pageStyle = (
    <style>{`
      .hs-page { color-scheme: dark; }
      .hs-page input {
        color: #F4F8FC !important;
        -webkit-text-fill-color: #F4F8FC !important;
        caret-color: #00D6A0;
      }
      .hs-page input::placeholder {
        color: #5E7391 !important;
        -webkit-text-fill-color: #5E7391 !important;
      }
      .hs-page * { scrollbar-width: thin; scrollbar-color: #2A4666 transparent; }
      .hs-page a:focus-visible, .hs-page button:focus-visible, .hs-page input:focus-visible { outline: 2px solid #00D6A0; outline-offset: 2px; }
      @media (max-width: 1023px) { .hs-page { padding-top: 56px !important; } }
    `}</style>
  );

  if (loading) {
    return (
      <div className="hs-page min-h-screen bg-[#060D19] px-4 py-8" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>
        {pageStyle}
        <div className="max-w-[1100px] mx-auto space-y-4 animate-pulse">
          <div className="h-8 bg-[#12233A] rounded-xl w-48" />
          <div className="h-4 bg-[#12233A] rounded-xl w-64" />
          <div className="h-96 bg-[#12233A] rounded-2xl" />
        </div>
      </div>
    );
  }

  // A failed load must not look like an empty history
  if (loadError) {
    return (
      <div className="hs-page min-h-screen bg-[#060D19] text-[#F4F8FC] flex items-center justify-center px-4" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>
        {pageStyle}
        <div role="alert" className="max-w-md text-center bg-[#12233A] border border-[#1D3350] rounded-2xl p-6">
          <h1 className="text-lg font-bold">We could not load your documents</h1>
          <p className="mt-2 text-sm text-[#A9B8CC]">Check your internet connection and try again. A loading problem does not delete anything.</p>
          <button type="button" onClick={retryLoad} className="mt-4 rounded-full bg-[#00D6A0] px-5 py-2 text-sm font-bold text-[#060D19]">
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="hs-page min-h-screen bg-[#060D19] text-[#F4F8FC]" style={{ fontFamily: "'Nunito', system-ui, sans-serif" }}>
      {pageStyle}
      {/* ── Page Header ── */}
      <div className="bg-[#091321] border-b border-[#1D3350] px-6 py-5">
        <div className="max-w-[1100px] mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 bg-[#0F2D2A] border border-[#1F7F68] text-[#00D6A0] text-[11px] font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FBBF24] inline-block" />
              Document Vault
            </span>
            <h1 className="text-2xl font-bold text-[#F4F8FC]">Document & Letter History</h1>
            <p className="text-sm text-[#7488A3] mt-0.5">
              Access, search, and download your Statements of Purpose, Recommendation Letters, and Visa Plans.
            </p>
          </div>
          <Link
            href="/sop-generator"
            className="self-start sm:self-auto bg-[#00D6A0] hover:brightness-110 text-[#03150F] text-sm font-bold px-5 py-2.5 rounded-full transition"
          >
            + Generate New Document
          </Link>
        </div>
      </div>

      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-6 md:py-8 space-y-4">
        {/* Filter bar */}
        {generations.length > 0 && (
          <div className="bg-[#0E1A2B] rounded-2xl border border-[#1D3350] p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'All Documents' },
                { id: 'sop', label: 'SOPs' },
                { id: 'lor_academic', label: 'Academic LOR' },
                { id: 'lor_professional', label: 'Professional LOR' },
                { id: 'motivation_letter', label: 'Motivation' },
                { id: 'visa_letter', label: 'Visa Plans' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterType(tab.id)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-bold transition border ${
                    filterType === tab.id
                      ? 'bg-gradient-to-r from-[#0E6B55] to-[#0B4A44] text-white border-[#1A8F73]'
                      : 'bg-[#12233A] text-[#A9B8CC] border-[#1D3350] hover:border-[#2A6B63]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="Search by university or program…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="text-xs bg-[#12233A] border border-[#1D3350] text-[#F4F8FC] placeholder-[#5E7391] rounded-lg px-3 py-2 w-full sm:w-64 focus:outline-none focus:border-[#2A6B63]"
            />
          </div>
        )}

        {/* Empty state */}
        {generations.length === 0 ? (
          <div className="rounded-2xl bg-[#0E1A2B] border border-[#1D3350] text-center py-24 px-6">
            <div className="w-16 h-16 rounded-full bg-[#0F2D2A] border border-[#1F7F68] flex items-center justify-center text-3xl mx-auto mb-4">
              📝
            </div>
            <h2 className="text-lg font-semibold text-[#F4F8FC] mb-2">No documents generated yet</h2>
            <p className="text-[#7488A3] text-sm mb-6">
              Generate Statements of Purpose, LORs, European Motivation Letters, or Visa Cover Letters.
            </p>
            <Link
              href="/sop-generator"
              className="inline-block bg-[#00D6A0] hover:brightness-110 text-[#03150F] text-sm font-bold px-5 py-2.5 rounded-full transition"
            >
              Generate First Document →
            </Link>
          </div>
        ) : filteredGens.length === 0 ? (
          <div className="rounded-2xl bg-[#0E1A2B] border border-[#1D3350] text-center py-16 px-6">
            <p className="text-[#A9B8CC] text-sm">No documents found matching the selected filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Left — list */}
            <div className="md:col-span-1 space-y-2 max-h-[75vh] overflow-y-auto pr-1">
              {filteredGens.map((gen) => {
                const typeInfo = TYPE_LABELS[gen.type] || {
                  label: gen.type.toUpperCase(),
                  badge: 'bg-[#12233A] text-[#A9B8CC] border-[#1D3350]',
                };
                const isSelected = selected?.id === gen.id;
                return (
                  <div
                    key={gen.id}
                    onClick={() => setSelected(gen)}
                    className={`cursor-pointer rounded-xl p-4 border transition ${
                      isSelected
                        ? 'bg-[#0F2D2A] border-[#1F7F68]'
                        : 'bg-[#0E1A2B] border-[#1D3350] hover:border-[#2A6B63]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${typeInfo.badge}`}>
                        {typeInfo.label}
                      </span>
                      <span className="text-[10px] text-[#7488A3]">
                        {new Date(gen.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <p className={`text-sm font-semibold truncate ${isSelected ? 'text-[#00D6A0]' : 'text-[#F4F8FC]'}`}>
                      {gen.title || gen.university}
                    </p>
                    <p className="text-[11px] text-[#7488A3] mt-1 line-clamp-2">
                      {gen.content.slice(0, 90)}…
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Right — viewer */}
            {selected && (
              <div className="md:col-span-2 rounded-2xl bg-[#0E1A2B] border border-[#1D3350] overflow-hidden flex flex-col">
                <div className="px-6 py-4 border-b border-[#1D3350] flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border mb-1 ${
                        TYPE_LABELS[selected.type]?.badge || 'bg-[#12233A] text-[#A9B8CC] border-[#1D3350]'
                      }`}
                    >
                      {TYPE_LABELS[selected.type]?.label || selected.type.toUpperCase()}
                    </span>
                    <h2 className="text-[#F4F8FC] font-bold text-base">{selected.title || selected.university}</h2>
                    <p className="text-[#7488A3] text-xs mt-0.5">
                      Generated on{' '}
                      {new Date(selected.createdAt).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      onClick={handleCopy}
                      className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#1D3350] text-[#A9B8CC] bg-[#12233A] hover:border-[#2A6B63] hover:text-[#F4F8FC] transition"
                    >
                      {copied ? '✅ Copied' : '📋 Copy'}
                    </button>
                    <button
                      onClick={handleDownloadTxt}
                      className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#1D3350] text-[#A9B8CC] bg-[#12233A] hover:border-[#2A6B63] hover:text-[#F4F8FC] transition"
                    >
                      💾 .txt
                    </button>
                    <button
                      onClick={handleDownloadDoc}
                      className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#00D6A0] hover:brightness-110 text-[#03150F] transition"
                    >
                      📄 .doc
                    </button>
                    {confirmingId === selected.id ? (
                      <>
                        <button
                          onClick={handleDelete}
                          disabled={deleting}
                          className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#FB7185] hover:brightness-110 text-[#2A0A10] transition disabled:opacity-60"
                        >
                          {deleting ? 'Deleting…' : 'Yes, delete'}
                        </button>
                        <button
                          onClick={() => { setConfirmingId(null); setDeleteError(''); }}
                          disabled={deleting}
                          className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#1D3350] text-[#A9B8CC] bg-[#12233A] hover:border-[#2A6B63] hover:text-[#F4F8FC] transition"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => { setConfirmingId(selected.id); setDeleteError(''); }}
                        className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#5B2230] text-[#FB7185] bg-[#12233A] hover:bg-[#2A1219] transition"
                      >
                        🗑️ Delete
                      </button>
                    )}
                  </div>
                </div>

                {(confirmingId === selected.id || deleteError) && (
                  <div role="alert" className={`mx-5 md:mx-6 mt-3 rounded-xl border px-4 py-2 text-xs font-semibold ${deleteError ? 'border-[#5B2230] bg-[#2A1219] text-[#FB7185]' : 'border-[#FBBF24]/30 bg-[#3A3016] text-[#FBBF24]'}`}>
                    {deleteError || 'Delete this document permanently? This cannot be undone.'}
                  </div>
                )}

                <div className="flex-1 p-5 md:p-6">
                  <div className="bg-[#12233A] border border-[#1D3350] rounded-xl p-5 overflow-y-auto max-h-[60vh]">
                    <p className="text-[#F4F8FC] text-sm leading-8 whitespace-pre-wrap font-sans">
                      {selected.content}
                    </p>
                  </div>
                  <p className="text-[11px] text-[#7488A3] mt-3 text-right">
                    Review and personalize specifics before final submission to institutions or embassies.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}