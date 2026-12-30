import { useEffect, useState } from 'react';

function agoText(savedAt: string): string {
  const minutes = Math.floor((Date.now() - Date.parse(savedAt)) / 60_000);
  if (minutes < 1) return 'Saved just now';
  if (minutes < 60) return `Saved ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Saved ${hours} h ago`;
  return `Saved ${new Date(savedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
}

export function SavedAgo({ savedAt }: { savedAt: string }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 30_000);
    return () => clearInterval(timer);
  }, []);
  return <span className="hidden text-xs text-slate-muted sm:inline">{agoText(savedAt)}</span>;
}
