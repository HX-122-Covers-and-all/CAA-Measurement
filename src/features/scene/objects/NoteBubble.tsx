import { cn } from '@/utils/cn';

/** The slanted tail of a speech bubble, its tip at the bottom left (or, flipped, the top left). */
export function BubbleTail({ up = false }: { up?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 22 14"
      className={cn('absolute left-2 h-3.5 w-[22px] fill-blue-700', up ? 'bottom-full -mb-px -scale-y-100' : 'top-full -mt-px')}
    >
      <path d="M5 0C4.4 4.5 2.4 8 .7 11.6C0 13.3 1 14.2 2.6 13.8C10.5 12 17.5 6.5 22 0Z" />
    </svg>
  );
}

interface NoteBubbleProps {
  text: string;
  /** Which way the tail points: down to a pinned point (the default), or up to the value above it. */
  tail?: 'down' | 'up';
  className?: string;
}

/** A note as shown in the 3D view: a blue speech bubble with white text, wrapped when it is long. */
export function NoteBubble({ text, tail = 'down', className }: NoteBubbleProps) {
  return (
    // The shadow is a filter, so it follows the tail too.
    <span className={cn('relative block w-max max-w-60 min-w-16 drop-shadow-md', className)}>
      <span className="block rounded-xl bg-blue-700 px-3.5 py-2 text-center text-[13px] leading-snug font-bold break-words whitespace-pre-wrap text-white">
        {text}
      </span>
      <BubbleTail up={tail === 'up'} />
    </span>
  );
}
