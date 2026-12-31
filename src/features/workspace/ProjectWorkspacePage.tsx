import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { useParams } from 'react-router';
import { Spinner } from '@/components/ui/Spinner';
import { AccessGate } from '@/features/auth/AccessGate';
import { useStores } from '@/hooks/useStores';
import { WorkspacePage } from './WorkspacePage';

/** The workspace for people who may calibrate and measure this project; everyone else gets the reason they can't. */
export const ProjectWorkspacePage = observer(function ProjectWorkspacePage() {
  const { runId } = useParams<{ runId: string }>();
  const { auth, meta } = useStores();

  useEffect(() => {
    if (runId) void meta.load(runId);
  }, [runId, meta]);

  if (!auth.canMeasure) {
    return (
      <AccessGate
        title="Calibration is done by the specialist"
        text="Sales Reps can follow a project’s progress in the project list."
      />
    );
  }
  if (runId && !meta.has(runId)) {
    const error = meta.loadErrors[runId];
    if (error) return <AccessGate title="Couldn’t open this project" text={error} />;
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner label="Opening project" />
      </div>
    );
  }
  if (!runId || !auth.canSeeProject(meta.get(runId))) {
    return <AccessGate title="This project isn’t assigned to you" text="Ask an Admin to assign it to you if you need it." />;
  }
  return <WorkspacePage />;
});
