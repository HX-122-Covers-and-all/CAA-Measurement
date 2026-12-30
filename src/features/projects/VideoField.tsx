import { useId } from 'react';
import { pageButton } from '@/components/ui/pageStyles';
import { formatBytes } from '@/utils/format';
import { VIDEO_ACCEPT } from '@/utils/videoFile';

interface VideoFieldProps {
  label: string;
  video: File | null;
  error: string | null;
  onChange: (file: File | null) => void;
}

export function VideoField({ label, video, error, onChange }: VideoFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold">
        {label}
      </label>
      {video ? (
        <div className="flex items-center justify-between gap-3 rounded-md border border-rule-soft bg-[#f8f8f8] px-3.5 py-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[13px] font-semibold">{video.name}</span>
            <span className="text-xs text-ink-muted">{formatBytes(video.size)}</span>
          </div>
          <button type="button" onClick={() => onChange(null)} className={pageButton('plain', 'h-[30px] px-3 text-xs')}>
            Remove
          </button>
        </div>
      ) : (
        <input
          id={id}
          type="file"
          accept={VIDEO_ACCEPT}
          aria-invalid={!!error}
          aria-describedby={`${id}-hint`}
          onChange={(event) => onChange(event.target.files?.[0] ?? null)}
          className="w-full cursor-pointer rounded-md border border-dashed border-rule bg-[#f8f8f8] px-3 py-2 text-[13px] text-[#404041] file:mr-3 file:h-[30px] file:cursor-pointer file:rounded-md file:border-0 file:bg-[#404041] file:px-3.5 file:text-xs file:font-semibold file:text-white"
        />
      )}
      {!video && (
        <span id={`${id}-hint`} role={error ? 'alert' : undefined} className={error ? 'text-[13px] text-[#b42318]' : 'text-xs text-ink-muted'}>
          {error ?? 'MP4, MOV, AVI, WMV, MPG or MPEG, up to 5 GB'}
        </span>
      )}
    </div>
  );
}
