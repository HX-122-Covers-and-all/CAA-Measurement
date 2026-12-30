import { Link } from 'react-router';
import { PROJECTS_PATH } from '@/app/routes';

/** Shown in place of a page the signed-in person may not open. */
export function AccessGate({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex min-h-full items-center justify-center bg-surface p-4">
      <section className="flex w-full max-w-[400px] flex-col items-start gap-3 rounded-[10px] border border-rule-soft bg-white p-8 shadow-lg">
        <h1 className="text-lg font-bold text-ink">{title}</h1>
        <p className="text-sm leading-normal text-ink-muted">{text}</p>
        <Link
          to={PROJECTS_PATH}
          className="mt-2 inline-flex h-10 items-center rounded-md bg-brand px-5 text-[13px] font-semibold text-white hover:bg-brand-dark"
        >
          Back to projects
        </Link>
      </section>
    </div>
  );
}
