import { observer } from 'mobx-react-lite';
import { PageDialog } from '@/components/ui/PageDialog';
import { pageButton } from '@/components/ui/pageStyles';
import { SelectField } from '@/components/ui/SelectField';
import { Spinner } from '@/components/ui/Spinner';
import { CATEGORIES, CATEGORY_SHAPES, COVER_STYLES } from '@/config/products';
import { useStores } from '@/hooks/useStores';
import { cn } from '@/utils/cn';
import { CaptureNotice } from './CaptureNotice';
import { VideoField } from './VideoField';

export const NewProjectDialog = observer(function NewProjectDialog() {
  const { newProject: form } = useStores();
  const styles = form.category ? COVER_STYLES[form.category] : [];

  return (
    <PageDialog
      open={form.isOpen}
      title="New project"
      onClose={form.close}
      onSubmit={form.submit}
      footer={
        <>
          <button type="button" onClick={form.close} disabled={form.isSubmitting} className={pageButton('plain')}>
            Cancel
          </button>
          <button type="submit" disabled={!form.canSubmit} className={pageButton('fill')}>
            {form.isSubmitting && <Spinner className="size-4" />}
            Create project
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="new-project-name" className="text-[13px] font-semibold">
          Customer name
        </label>
        <input
          id="new-project-name"
          type="text"
          autoFocus
          maxLength={40}
          autoComplete="off"
          placeholder="e.g. Sarah Miller"
          value={form.name}
          onChange={(event) => form.setName(event.target.value)}
          className="h-10 rounded-md border border-rule bg-white px-3 text-sm outline-none placeholder:text-[#6d6e71] focus:border-brand focus:ring-3 focus:ring-brand/15"
        />
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-[13px] font-semibold">Product category</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CATEGORIES.map(({ id, label }) => {
            const isChosen = form.category === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isChosen}
                onClick={() => form.setCategory(id)}
                className={cn(
                  'flex min-h-[84px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border px-1 py-2.5 text-center text-xs font-semibold transition-colors',
                  isChosen ? 'border-brand bg-brand-soft' : 'border-rule bg-white hover:border-[#404041]',
                )}
              >
                <svg width="44" height="33" viewBox="0 0 64 48" fill="#e9eaeb" stroke="#404041" strokeWidth="2" strokeLinejoin="round" aria-hidden>
                  <path d={CATEGORY_SHAPES[id]} />
                </svg>
                {label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <SelectField
        label="Cover style"
        value={form.style}
        placeholder={form.category ? 'Select cover style' : 'Select a category first'}
        disabled={!form.category}
        options={styles.map((style) => ({ value: style, label: style }))}
        onChange={form.setStyle}
      />

      <VideoField label="Project video" video={form.video} error={form.videoError} onChange={form.setVideo} />
      <CaptureNotice />

      {(form.submitError ?? form.nameError) && (
        <p role="alert" className="text-[13px] text-[#b42318]">
          {form.submitError ?? form.nameError}
        </p>
      )}
    </PageDialog>
  );
});
