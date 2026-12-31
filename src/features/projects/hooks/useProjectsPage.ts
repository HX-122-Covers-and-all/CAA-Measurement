import { reaction } from 'mobx';
import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useStores } from '@/hooks/useStores';
import { projectPath } from '@/app/routes';
import type { RunSummary } from '@/types/api';

const CHECK_INTERVAL_MS = 1000;

/** Loads the project list on mount and returns the actions that create a project (and open it) and delete one. */
export function useProjectsPage() {
  const { projects, newProject, uploads, ui, projectsPath } = useStores();
  const navigate = useNavigate();

  useEffect(() => {
    // Returning to the page: keep showing the cached rows and refresh them in the background.
    void projects.load(projects.hasLoaded ? undefined : 0, projects.hasLoaded);
  }, [projects]);

  // Keep processing rows fresh, and refetch when the tab regains focus.
  useEffect(() => {
    let lastRefresh = Date.now();
    const refresh = () => {
      // Returning to the tab fires two events: refresh once.
      if (document.visibilityState !== 'visible' || projects.isLoading || Date.now() - lastRefresh < 500) return;
      lastRefresh = Date.now();
      void projects.load(undefined, true);
    };
    const timer = setInterval(() => {
      const { refreshDelay } = projects;
      if (refreshDelay !== null && Date.now() - lastRefresh >= refreshDelay) refresh();
    }, CHECK_INTERVAL_MS);
    // A finished upload changes the status on the server.
    const stopWatching = reaction(
      () => projects.items.filter((run) => uploads.isSending(run.run_id)).length,
      (count, previous) => count < previous && refresh(),
    );
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      stopWatching();
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [projects, uploads]);

  const createProject = async () => {
    const runId = await newProject.submit();
    if (runId) navigate(projectPath(runId, projectsPath));
  };

  const deleteProject = (run: RunSummary) =>
    ui.askConfirm({
      title: `Delete "${run.project_name}"?`,
      description: 'The project disappears from this list for everyone.',
      confirmLabel: 'Delete project',
      tone: 'danger',
      onConfirm: () => void projects.remove(run),
    });

  return { createProject, deleteProject };
}
