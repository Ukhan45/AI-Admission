// components/AuthLoading.tsx
// Shown briefly while we check whether the visitor is already signed in.
export default function AuthLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen bg-[#FFFBF5] flex items-center justify-center p-4"
    >
      <div className="flex flex-col items-center gap-3 text-[#5F5E5A]">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-[#B6E8D4] border-t-[#1D9E75]" />
        <span className="text-sm font-semibold">Loading…</span>
      </div>
    </div>
  );
}
