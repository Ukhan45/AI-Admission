"use client";

import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, query, where, limit, getDocs, Timestamp } from "firebase/firestore";
import Link from "next/link";

interface Feedback {
  id: string;
  displayName: string;
  role: string;
  message: string;
  rating: number;
  createdAt: Timestamp | null;
}

const RATING_EMOJI: Record<number, string> = {
  1: "😞", 2: "😐", 3: "🙂", 4: "😄", 5: "🤩",
};

function StarRating({ rating }: { rating: number }) {
  return (
    <div style={{ display: "flex", gap: 2 }} aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} style={{ fontSize: 13, color: s <= rating ? "#FBBF24" : "#2A4666" }}>★</span>
      ))}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div style={{
      background: "#0E1A2B", border: "1px solid #1D3350", borderRadius: 20,
      padding: 28, display: "flex", flexDirection: "column", gap: 12,
    }}>
      {[44, 14, 14, 14, 14, 14].map((h, i) => (
        <div key={i} style={{
          height: h, width: i === 0 ? 44 : `${[60, 40, 80, 90, 70][i - 1]}%`,
          borderRadius: i === 0 ? "50%" : 8,
          background: "linear-gradient(90deg, #12233A 25%, #17304A 50%, #12233A 75%)",
          backgroundSize: "200% 100%",
          animation: "shimmer 1.5s infinite",
        }} />
      ))}
    </div>
  );
}

export default function ReviewsPage() {
  // Load the page fonts once
  useEffect(() => {
    const href = "https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Bricolage+Grotesque:wght@500;600;700&display=swap";
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    document.head.appendChild(link);
  }, []);

  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading]     = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [filter, setFilter]       = useState<number | null>(null);

  useEffect(() => {
    async function load() {
      try {
        // Only reviews whose author gave permission AND that our team approved.
        // No orderBy, so no composite index is needed; we sort in the browser.
        const q = query(
          collection(db, "feedbacks"),
          where("approved", "==", true),
          where("consentToPublish", "==", true),
          limit(100),
        );
        const snap = await getDocs(q);
        const real: Feedback[] = [];
        snap.forEach((d) => {
          const x = d.data();
          if (typeof x.message !== "string" || typeof x.rating !== "number" || x.rating < 1 || x.rating > 5) return;
          real.push({
            id: d.id,
            displayName: typeof x.displayName === "string" && x.displayName ? x.displayName : "UniQuest student",
            role: typeof x.role === "string" ? x.role : "",
            message: x.message,
            rating: x.rating,
            createdAt: x.createdAt ?? null,
          });
        });
        real.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setFeedbacks(real);
      } catch (e) {
        console.error("Could not load reviews:", e);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Every number on this page is calculated from the published reviews above.
  const stats = useMemo(() => {
    const n = feedbacks.length;
    const avg = n ? feedbacks.reduce((s, f) => s + f.rating, 0) / n : 0;
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    feedbacks.forEach((f) => { counts[f.rating] += 1; });
    return { n, avg: avg.toFixed(1), counts };
  }, [feedbacks]);

  const displayed = filter ? feedbacks.filter((f) => f.rating === filter) : feedbacks;

  return (
    <div className="rv-page" style={{
      minHeight: "100vh",
      background: "#060D19",
      color: "#F4F8FC",
      fontFamily: "'Nunito', sans-serif",
      padding: "48px 24px 80px",
    }}>
      <style>{`
        @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        .review-card { transition: transform 0.2s, box-shadow 0.2s; }
        .review-card:hover { transform: translateY(-4px); box-shadow: 0 8px 32px rgba(0,214,160,0.10) !important; }
        .filter-btn { transition: all 0.15s; }
        .filter-btn:hover { background: rgba(0,214,160,0.12) !important; }
        .rv-page a:focus-visible, .rv-page button:focus-visible { outline: 2px solid #00D6A0; outline-offset: 2px; }
        @media (max-width: 1023px) { html[data-sidebar="on"] .rv-page { padding-top: 104px !important; } }
        @media (prefers-reduced-motion: reduce) { .review-card { transition: none; } .review-card:hover { transform: none; } }
      `}</style>

      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        <Link href="/dashboard" style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          color: "#00D6A0", fontWeight: 700, fontSize: 14,
          textDecoration: "none", marginBottom: 32,
        }}>
          ← Back to Dashboard
        </Link>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{
            display: "inline-block",
            background: "#0F2D2A", color: "#00D6A0",
            border: "1px solid #1F7F68",
            borderRadius: 999, padding: "4px 16px",
            fontSize: 12, fontWeight: 800, letterSpacing: "0.07em",
            textTransform: "uppercase", marginBottom: 16,
          }}>
            Beta · Student Feedback
          </div>
          <h1 style={{
            fontSize: "clamp(28px, 5vw, 44px)", fontWeight: 900,
            color: "#F4F8FC", margin: "0 0 12px", lineHeight: 1.2,
          }}>
            Help us improve UniQuest AI
          </h1>
          <p style={{ color: "#A9B8CC", fontSize: 16, maxWidth: 560, margin: "0 auto", lineHeight: 1.6, fontWeight: 600 }}>
            We&apos;re currently inviting students to test our platform. Reviews appear here only
            when the author gave permission and our team has reviewed them.
          </p>
        </div>

        {/* Real statistics: only shown once real reviews exist */}
        {!loading && stats.n > 0 && (
          <div style={{ marginBottom: 36 }}>
            <div style={{
              display: "flex", justifyContent: "center", gap: 40, flexWrap: "wrap",
              background: "#0E1A2B", border: "1px solid #1D3350", borderRadius: 20,
              padding: "22px 40px",
              boxShadow: "none",
            }}>
              {[
                { num: String(stats.n), label: stats.n === 1 ? "Published review" : "Published reviews" },
                { num: `${stats.avg}★`, label: "Average of these reviews" },
              ].map((s) => (
                <div key={s.label} style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 26, fontWeight: 900, color: "#00D6A0" }}>{s.num}</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#7488A3", textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</div>
                </div>
              ))}
            </div>
            <p style={{ textAlign: "center", fontSize: 12, color: "#7488A3", fontWeight: 600, margin: "10px 0 0" }}>
              Early feedback from a small group of testers. These figures are calculated only from
              the reviews shown on this page.
            </p>
          </div>
        )}

        {/* Filter by stars: only when there is something to filter */}
        {!loading && stats.n > 0 && (
          <div style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap", marginBottom: 32 }}>
            {[null, 5, 4, 3, 2, 1].map((v) => (
              <button
                key={v ?? "all"}
                className="filter-btn"
                onClick={() => setFilter(v)}
                style={{
                  padding: "8px 18px", borderRadius: 999, fontSize: 13, fontWeight: 700,
                  cursor: "pointer", border: "1px solid", fontFamily: "inherit",
                  background: filter === v ? "linear-gradient(90deg, #0E6B55 0%, #0B4A44 100%)" : "#12233A",
                  color: filter === v ? "#fff" : "#A9B8CC",
                  borderColor: filter === v ? "#1A8F73" : "#1D3350",
                }}
              >
                {v === null ? `All reviews (${stats.n})` : `${"★".repeat(v)} (${stats.counts[v]})`}
              </button>
            ))}
          </div>
        )}

        {/* Cards */}
        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
            {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
          </div>
        ) : loadError ? (
          <div style={{ textAlign: "center", padding: "48px 24px", background: "#0E1A2B", border: "1px solid #1D3350", borderRadius: 20, marginBottom: 40, color: "#A9B8CC", fontWeight: 600 }}>
            Reviews could not be loaded right now. Please try again later.
          </div>
        ) : stats.n === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 24px", background: "#0E1A2B", border: "1px solid #1D3350", borderRadius: 20, marginBottom: 40 }}>
            <div style={{ fontSize: 40, marginBottom: 10 }}>🌱</div>
            <h2 style={{ fontSize: 20, fontWeight: 900, color: "#F4F8FC", margin: "0 0 8px" }}>
              No public reviews yet
            </h2>
            <p style={{ color: "#A9B8CC", fontWeight: 600, fontSize: 14, lineHeight: 1.7, maxWidth: 520, margin: "0 auto" }}>
              We are at an early beta stage and are inviting a small group of students to try
              UniQuest AI. When testers choose to share their feedback publicly and we have
              reviewed it, it will appear here. We never publish invented reviews.
            </p>
          </div>
        ) : displayed.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: "#7488A3", fontSize: 16, fontWeight: 600 }}>
            No reviews with this rating yet.
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20, marginBottom: 56 }}>
            {displayed.map((fb) => (
              <div
                key={fb.id}
                className="review-card"
                style={{
                  background: "#0E1A2B", border: "1px solid #1D3350",
                  borderRadius: 20, padding: 28,
                  display: "flex", flexDirection: "column", gap: 12,
                  boxShadow: "none",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: "50%",
                    background: "#8B7CF6",
                    color: "#fff", fontSize: 18, fontWeight: 800,
                    display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                  }}>
                    {fb.displayName.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "#F4F8FC" }}>{fb.displayName}</div>
                    {fb.role && <div style={{ fontSize: 12, color: "#7488A3", fontWeight: 600 }}>{fb.role}</div>}
                  </div>
                  <span style={{ fontSize: 22 }}>{RATING_EMOJI[fb.rating] ?? "🙂"}</span>
                </div>
                <StarRating rating={fb.rating} />
                <p style={{ fontSize: 14, color: "#A9B8CC", lineHeight: 1.65, margin: 0, fontStyle: "italic", overflowWrap: "anywhere" }}>
                  &ldquo;{fb.message}&rdquo;
                </p>
              </div>
            ))}
          </div>
        )}

        {/* CTA */}
        <div style={{
          textAlign: "center",
          background: "#0E1A2B", border: "1px dashed #1F7F68",
          borderRadius: 20, padding: "40px 24px",
        }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>✍️</div>
          <h3 style={{ fontSize: 20, fontWeight: 900, color: "#F4F8FC", margin: "0 0 8px" }}>
            Tested UniQuest AI? Tell us what you think
          </h3>
          <p style={{ color: "#A9B8CC", fontWeight: 600, fontSize: 14, margin: "0 0 24px" }}>
            Honest feedback, including what did not work, helps us fix the biggest problems first.
          </p>
          <Link href="/feedback" style={{
            display: "inline-block",
            background: "#00D6A0",
            color: "#03150F", textDecoration: "none",
            borderRadius: 999, padding: "14px 36px",
            fontSize: 16, fontWeight: 800,
          }}>
            Share feedback →
          </Link>
        </div>

      </div>
    </div>
  );
}
