import { observer } from 'mobx-react-lite';
import { Link } from 'react-router';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { SELECTION_ENABLED } from '@/config/features';
import { useStores } from '@/hooks/useStores';
import { CalibrationPanel } from '@/features/calibration/CalibrationPanel';
import { MeasurementPanel } from '@/features/measurements/MeasurementPanel';
import { MeasurementToolRail } from '@/features/measurements/MeasurementToolRail';
import { cn } from '@/utils/cn';
import { SceneCanvas } from '@/features/scene/SceneCanvas';
import { useWorkspacePage } from './hooks/useWorkspacePage';
import { SetupTopBar } from './SetupTopBar';
import { TopBar } from './TopBar';
import { SelectionMenu } from './SelectionControls';
import { UploadPanel } from './UploadPanel';
import { VideoPreview } from './VideoPreview';
import { ViewportControls } from './ViewportControls';

export const WorkspacePage = observer(function WorkspacePage() {
  const { project, workspace, projectsPath } = useStores();
  useWorkspacePage();

  if (project.openError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-lg font-semibold">Couldn't open this project</h1>
        <p className="max-w-sm text-sm text-gray-600">{project.openError}</p>
        <Link to={projectsPath} className={buttonClasses('secondary')}>
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col">
      {workspace.step === 'measure' || project.isViewOnly ? <TopBar /> : <SetupTopBar />}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <main className="relative min-h-[50dvh] min-w-0 flex-1 bg-canvas">
          <SceneCanvas />
          {workspace.step === 'upload' ? (
            <UploadPanel />
          ) : (
            <>
              <ViewportControls>
                <VideoPreview />
              </ViewportControls>
              {workspace.step === 'measure' && !project.isViewOnly && <MeasurementToolRail />}
              {SELECTION_ENABLED && <SelectionMenu />}
            </>
          )}
        </main>
        {workspace.step !== 'upload' && (
          <aside
            className={cn(
              'flex max-h-[50dvh] shrink-0 flex-col border-t border-gray-200 bg-white lg:max-h-none lg:border-t-0 lg:border-l',
              workspace.step === 'calibrate' ? 'lg:w-[360px]' : 'lg:w-[340px]',
            )}
          >
            {workspace.step === 'calibrate' ? <CalibrationPanel /> : <MeasurementPanel />}
          </aside>
        )}
      </div>
    </div>
  );
});
