import { LogOut, User } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { useCallback, useRef, useState } from 'react';
import { ROLE_NAMES } from '@/config/accounts';
import { useDismiss } from '@/hooks/useDismiss';
import { useStores } from '@/hooks/useStores';
import { cn } from '@/utils/cn';

export const AccountMenu = observer(function AccountMenu() {
  const { auth, ui, uploads } = useStores();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const { user } = auth;
  if (!user) return null;
  const role = ROLE_NAMES[user.role];

  const signOut = () => {
    close();
    if (!uploads.hasActive) return void auth.signOut();
    ui.askConfirm({
      title: 'Sign out while a video is uploading?',
      description: 'The upload carries on as long as this tab stays open.',
      confirmLabel: 'Sign out',
      onConfirm: () => void auth.signOut(),
    });
  };

  return (
    <div ref={ref} className="relative ml-auto shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={`Account: ${user.name}, ${role}`}
        className={cn(
          'flex size-10 cursor-pointer items-center justify-center rounded-full border transition-colors',
          open ? 'border-brand bg-brand-soft text-brand' : 'border-rule bg-white text-[#404041] hover:border-[#404041]',
        )}
      >
        <User aria-hidden className="size-5" />
      </button>
      {open && (
        <div
          role="group"
          aria-label="Your account"
          className="absolute top-full right-0 z-30 mt-1.5 flex w-max max-w-[260px] flex-col rounded-lg border border-rule bg-white p-1.5 shadow-xl"
        >
          <div className="mb-1.5 flex flex-col gap-0.5 border-b border-rule-soft px-2.5 pt-2 pb-3">
            <span className="truncate text-sm font-semibold">{user.name}</span>
            <span className="text-xs text-ink-muted">{role}</span>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="flex h-9 cursor-pointer items-center gap-2.5 rounded-[5px] px-2.5 text-[13px] font-semibold text-[#b42318] hover:bg-brand-soft"
          >
            <LogOut aria-hidden className="size-4" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
});
