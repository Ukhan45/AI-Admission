// components/AuthLoading.tsx
// Shown briefly while we check whether the visitor is already signed in.
export default function AuthLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen bg-[#060D19] flex items-center justify-center p-4"
    >
      <div className="flex flex-col items-center gap-3 text-[#A9B8CC]">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-[#1D3350] border-t-[#00D6A0]" />
        <span className="text-sm font-semibold">Loading…</span>
      </div>
    </div>
  );
}
