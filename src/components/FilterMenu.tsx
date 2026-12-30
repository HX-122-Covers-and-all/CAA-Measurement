import { Check, ChevronDown } from 'lucide-react';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { useDismiss } from '@/hooks/useDismiss';
import { cn } from '@/utils/cn';

interface FilterMenuProps<T extends string> {
  /** What is being filtered, for screen readers. */
  name: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  /** Shown on the button instead of the chosen option's label. */
  label?: string;
  /** Extra controls under the options. */
  children?: ReactNode;
  className?: string;
}

/** A dropdown that narrows a list. `all` counts as "not filtering"; anything else highlights the button. */
export function FilterMenu<T extends string>({ name, value, options, onChange, label, children, className }: FilterMenuProps<T>) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const text = label ?? options.find((o) => o.value === value)?.label ?? '';
  const isFiltering = value !== 'all';

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`${name}: ${text}`}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-3 text-sm whitespace-nowrap transition-colors',
          isFiltering
            ? 'border-brand bg-brand-soft font-semibold text-brand'
            : 'border-rule bg-white font-medium text-ink hover:border-[#404041]',
        )}
      >
        <span className="truncate">{text}</span>
        <ChevronDown aria-hidden className="size-3.5 shrink-0" />
      </button>
      {open && (
        <div
          className={cn(
            'absolute top-full right-0 z-30 mt-1.5 flex flex-col rounded-lg border border-rule bg-white p-1.5 shadow-xl',
            children ? 'w-[280px]' : 'max-h-[232px] w-[190px] overflow-y-auto',
          )}
        >
          <div role="radiogroup" aria-label={name} className="flex flex-col">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={option.value === value}
                onClick={() => {
                  close();
                  onChange(option.value);
                }}
                className={cn(
                  'flex min-h-9 shrink-0 cursor-pointer items-center justify-between gap-2.5 rounded-[5px] px-2.5 text-left text-[13px] hover:bg-brand-soft',
                  option.value === value && 'bg-brand-soft',
                )}
              >
                {option.label}
                {option.value === value && <Check aria-hidden strokeWidth={2.5} className="size-3.5 shrink-0 text-brand" />}
              </button>
            ))}
          </div>
          {children}
        </div>
      )}
    </div>
  );
}
