import { cn } from '@/utils/cn';

const BASE =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md text-[13px] font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed';

const VARIANTS = {
  fill: 'bg-brand text-white hover:bg-brand-dark disabled:bg-rule-soft disabled:text-[#6d6e71]',
  line: 'border border-rule bg-white text-brand hover:border-brand hover:bg-brand-soft',
  plain: 'border border-rule bg-white text-ink hover:bg-surface',
} as const;

/** Buttons and links on the dashboard and jobs pages and in their dialogs. */
export function pageButton(variant: keyof typeof VARIANTS, className?: string) {
  return cn(BASE, VARIANTS[variant], 'h-[38px] px-[18px]', className);
}
