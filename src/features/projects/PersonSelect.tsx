import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '@/utils/cn';

export interface PersonOption {
  /** Empty for "Unassigned". */
  value: string;
  label: string;
  /** How many projects the person has; left out for "Unassigned". */
  projects?: number;
}

interface PersonSelectProps {
  label: string;
  value: string;
  options: readonly PersonOption[];
  onChange: (value: string) => void;
}

/** A dropdown of people with their number of projects, which a native `select` cannot line up. */
export function PersonSelect({ label, value, options, onChange }: PersonSelectProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const valueId = useId();
  const chosen = options.find((o) => o.value === value);

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!open) return;
    if (event.key === 'Escape') {
      // Closes the list only, not the dialog around it.
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const items = [...(list.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
      const next = items.indexOf(document.activeElement as HTMLElement) + (event.key === 'ArrowDown' ? 1 : -1);
      items[Math.max(0, Math.min(next, items.length - 1))]?.focus();
    }
  };

  return (
    <div
      className="flex flex-col gap-1.5"
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <span id={labelId} className="text-[13px] font-semibold">
        {label}
      </span>
      <div className="relative">
        <button
          ref={button}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby={`${labelId} ${valueId}`}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-rule bg-white px-3 text-sm font-medium outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/15',
            open && 'border-brand ring-3 ring-brand/15',
          )}
        >
          <span id={valueId} className="truncate font-semibold">
            {chosen?.label}
          </span>
          <ChevronDown aria-hidden className="size-3.5 shrink-0" />
        </button>
        {open && (
          // Focusable so that a click on the heading or the scrollbar does not close the list.
          <div tabIndex={-1} className="absolute top-full right-0 left-0 z-30 mt-1.5 rounded-lg border border-rule bg-white p-1.5 shadow-xl outline-none">
            <div aria-hidden className="flex justify-between px-2.5 py-1 text-xs font-semibold text-ink-muted">
              <span>Name</span>
              <span>Projects</span>
            </div>
            <div ref={list} role="listbox" aria-labelledby={labelId} className="flex max-h-[min(352px,38vh)] flex-col overflow-y-auto">
              {options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={option.value === value}
                  onClick={() => {
                    onChange(option.value);
                    close();
                  }}
                  className={cn(
                    'flex h-8 shrink-0 cursor-pointer items-center justify-between gap-2.5 rounded-[5px] px-2.5 text-left text-[13px] font-medium text-ink outline-none hover:bg-brand-soft focus-visible:bg-brand-soft',
                    option.value === value && 'bg-brand-soft',
                  )}
                >
                  <span className="truncate font-semibold">{option.label}</span>
                  <span className="text-ink-muted tabular-nums">{option.projects}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
