import { observer } from 'mobx-react-lite';
import { Button } from '@/components/ui/Button';
import { Dropzone } from '@/components/ui/Dropzone';
import { useStores } from '@/hooks/useStores';
import { VIDEO_ACCEPT } from '@/utils/videoFile';

/** An upload that stopped halfway: continue it, or start again with another video. */
export const PausedUpload = observer(function PausedUpload() {
  const { project } = useStores();

  return (
    <>
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">Upload not finished</h2>
        <p className="text-sm text-gray-600">
          {project.canRetryUpload ? (
            'The parts already sent are kept. Continue where it stopped.'
          ) : (
            <>
              To continue where it stopped, choose the same file again:{' '}
              <span className="font-medium break-all text-gray-900">{project.attempt?.filename}</span>
            </>
          )}
        </p>
      </div>
      {project.canRetryUpload ? (
        <Button variant="primary" disabled={!project.canUploadVideo} onClick={project.retryUpload}>
          Continue upload
        </Button>
      ) : (
        <Dropzone
          accept={VIDEO_ACCEPT}
          onFile={project.continueUpload}
          hint="Only the missing parts are sent"
          disabled={!project.canUploadVideo}
        />
      )}
      <Button loading={project.isChangingVideo} disabled={!project.canUploadVideo} onClick={project.cancelVideo}>
        Cancel and choose another video
      </Button>
    </>
  );
});
