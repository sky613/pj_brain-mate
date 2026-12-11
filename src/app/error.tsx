"use client";

export default function ErrorScreen({ reset }: { reset: () => void }) {
  return (
    <div className="space-y-3">
      <p role="alert">화면을 불러오지 못했어요.</p>
      <button type="button" onClick={reset} className="min-h-11 rounded-xl bg-primary px-4 text-primary-foreground">다시 시도</button>
    </div>
  );
}
