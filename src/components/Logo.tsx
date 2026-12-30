import logo from '@/assets/logo.png';
import { cn } from '@/utils/cn';

/** The small round "C", for places too tight for the full logo. */
export function LogoMark() {
  return <img src="/favicon.ico?v=2" alt="" className="size-7 shrink-0 object-contain" />;
}

/** The Covers & All logo. Set its height; the width follows. */
export function Logo({ className }: { className?: string }) {
  return <img src={logo} alt="Covers & All" width={336} height={66} className={cn('h-6 w-auto shrink-0', className)} />;
}
