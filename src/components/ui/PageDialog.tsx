import { X } from 'lucide-react';
import { useId, type FormEvent, type ReactNode } from 'react';
import { useModalDialog } from '@/hooks/useModalDialog';
import { cn } from '@/utils/cn';

interface PageDialogProps {
  open: boolean;
  title: string;
  /** Small line under the title. */
  subtitle?: string;
  onClose: () => void;
  onSubmit: () => void;
  footer: ReactNode;
  children: ReactNode;
  className?: string;
}

/** The form dialogs of the dashboard. */
export function PageDialog({ open, title, subtitle, onClose, onSubmit, footer, children, className }: PageDialogProps) {
  const ref = useModalDialog(open);
  const titleId = useId();

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // A cancelled file picker sends its own "cancel", which must not close the dialog.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      className={cn(
        'm-auto w-[calc(100%-2rem)] max-w-[500px] rounded-[10px] bg-white p-6 text-ink shadow-2xl backdrop:bg-[#2e2e2f]/55',
        className,
      )}
    >
      {open && (
        <form
          noValidate
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            onSubmit();
          }}
          className="flex flex-col gap-[18px]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-bold">
                {title}
              </h2>
              {subtitle && <p className="text-[13px] text-ink-muted">{subtitle}</p>}
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-surface"
            >
              <X aria-hidden className="size-[18px]" />
            </button>
          </div>
          {children}
          <div className="flex justify-end gap-2.5 pt-1">{footer}</div>
        </form>
      )}
    </dialog>
  );
}
