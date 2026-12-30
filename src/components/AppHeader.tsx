import { observer } from 'mobx-react-lite';
import { NavLink } from 'react-router';
import { JOBS_PATH, PROJECTS_PATH } from '@/app/routes';
import { useStores } from '@/hooks/useStores';
import { cn } from '@/utils/cn';
import { AccountMenu } from './AccountMenu';
import { Logo } from './Logo';

const LINKS = [
  { to: PROJECTS_PATH, label: 'Projects' },
  { to: JOBS_PATH, label: 'Jobs' },
];

/** Header of the pages outside the workspace. */
export const AppHeader = observer(function AppHeader() {
  const { auth } = useStores();

  return (
    <header className="flex h-[54px] shrink-0 items-center gap-6 border-b border-rule bg-white px-4 sm:gap-11 sm:px-10">
      <Logo />
      {auth.canSeeJobs && (
        <nav aria-label="Main" className="flex h-full gap-5 sm:gap-7">
          {LINKS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'inline-flex h-full items-center border-b-2 pt-0.5 text-sm font-semibold transition-colors',
                  isActive ? 'border-brand text-brand' : 'border-transparent text-[#404041] hover:text-ink',
                )
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      )}
      <AccountMenu />
    </header>
  );
});
