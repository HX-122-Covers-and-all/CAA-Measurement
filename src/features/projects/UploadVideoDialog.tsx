import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { PageDialog } from '@/components/ui/PageDialog';
import { pageButton } from '@/components/ui/pageStyles';
import { useStores } from '@/hooks/useStores';
import type { ProjectRow } from '@/stores/ProjectsListStore';
import { videoFileError } from '@/utils/videoFile';
import { CaptureNotice } from './CaptureNotice';
import { VideoField } from './VideoField';

/** Mounted while a replacement video is being chosen. */
export const UploadVideoDialog = observer(function UploadVideoDialog({ row, onClose }: { row: ProjectRow; onClose: () => void }) {
  const { project, projects, uploads } = useStores();
  const [video, setVideo] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The list does not carry the reason the last video failed.
  useEffect(() => void projects.loadDetail(row.runId), [projects, row.runId]);
  const reason = row.uploadError ?? projects.details[row.runId]?.error;

  const choose = (file: File | null) => {
    const problem = file && videoFileError(file);
    setError(problem);
    setVideo(problem ? null : file);
  };

  const submit = () => {
    if (!video) return;
    void uploads.start(row.runId, video);
    onClose();
  };

  return (
    <PageDialog
      open
      title="Upload a new video"
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <button type="button" onClick={onClose} className={pageButton('plain')}>
            Cancel
          </button>
          <button type="submit" disabled={!video || !project.captureAvailable} className={pageButton('fill')}>
            Upload video
          </button>
        </>
      }
    >
      <p className="-mt-3 text-[13px] leading-relaxed text-ink-muted">
        The last video for {row.name} couldn’t be used. Ask the customer for one that goes slowly all the way around the
        product, in good light.
      </p>
      {reason && <p className="rounded-md bg-red-50 px-3 py-2 text-[13px] text-[#b42318]">{reason}</p>}
      <VideoField label="New video" video={video} error={error} onChange={choose} />
      <CaptureNotice />
    </PageDialog>
  );
});
