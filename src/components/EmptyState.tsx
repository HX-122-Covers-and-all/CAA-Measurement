import type { ReactNode } from 'react';

/** Stands in for a list that has nothing to show. */
export function EmptyState({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
      <p className="text-[15px] font-semibold">{title}</p>
      {text && <p className="max-w-md text-sm text-ink-muted">{text}</p>}
      {children}
    </div>
  );
}
