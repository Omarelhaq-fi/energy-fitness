export function DemoBadge() {
  return (
    <div className="pointer-events-none fixed bottom-4 start-4 z-50">
      <span className="pointer-events-auto inline-flex items-center gap-2 rounded-sm border border-primary/50 bg-background/90 px-3 py-1.5 text-[11px] font-black tracking-wide text-primary shadow-lg backdrop-blur">
        <span className="size-2 animate-pulse rounded-full bg-primary" />
        نسخة تجريبية · DEMO
      </span>
    </div>
  );
}
