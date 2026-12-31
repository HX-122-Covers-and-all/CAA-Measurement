import { observer } from 'mobx-react-lite';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Dropzone } from '@/components/ui/Dropzone';
import { TextField } from '@/components/ui/TextField';
import { useStores } from '@/hooks/useStores';
import { formatBytes } from '@/utils/format';
import { VIDEO_ACCEPT, VIDEO_HINT } from '@/utils/videoFile';

export const NewProjectDialog = observer(function NewProjectDialog({ onSubmit }: { onSubmit: () => void }) {
  const { newProject: form } = useStores();

  return (
    <Dialog
      open={form.isOpen}
      title="New project"
      description="Name your project and choose a video of the object to create its 3D model."
      onClose={form.close}
      onSubmit={onSubmit}
      footer={
        <>
          <Button onClick={form.close} disabled={form.isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={form.isSubmitting} disabled={!form.canSubmit}>
            Create project
          </Button>
        </>
      }
    >
      <TextField
        label="Project name"
        placeholder="e.g. Bridge Pier A"
        value={form.name}
        onValueChange={form.setName}
        error={form.nameError}
        autoFocus
        required
      />

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-gray-700">Video</span>
        <Dropzone accept={VIDEO_ACCEPT} hint={VIDEO_HINT} onFile={form.setVideo} disabled={form.isSubmitting} />
        {form.video && (
          <p className="text-sm break-all text-gray-700">
            {form.video.name} <span className="text-gray-500">({formatBytes(form.video.size)})</span>
          </p>
        )}
        {form.videoError && (
          <p role="alert" className="text-sm text-red-700">
            {form.videoError}
          </p>
        )}
      </div>

      {form.submitError && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {form.submitError}
        </p>
      )}
    </Dialog>
  );
});
