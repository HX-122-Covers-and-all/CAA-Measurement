/** Outline of a product, on the 64 x 48 grid of `SHAPES`. */
export function ProductShape({ path, className }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 48" fill="none" strokeLinejoin="round" strokeLinecap="round" aria-hidden className={className}>
      <path d={path} fill="#ffffff" stroke="#404041" strokeWidth="1.6" />
      <path d="M12 44H52M12 42v4M52 42v4" stroke="#3569c4" strokeWidth="1.4" />
    </svg>
  );
}
