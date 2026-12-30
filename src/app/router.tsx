import { createBrowserRouter, Navigate } from 'react-router';
import { LoginPage } from '@/features/auth/LoginPage';
import { RequireAuth } from '@/features/auth/RequireAuth';
import { JobsPage } from '@/features/jobs/JobsPage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { TestProjectsPage } from '@/features/testUpload/TestProjectsPage';
import { AppLayout } from './AppLayout';
import { JOBS_PATH, LOGIN_PATH, PROJECTS_PATH, TEST_UPLOAD_NEW_PATH, TEST_UPLOAD_PATH } from './routes';
import { TestDataLayout } from './TestDataLayout';

// The workspace pulls in three.js; load it only when a project is opened.
const lazyWorkspace = async () => ({ Component: (await import('@/features/workspace/WorkspacePage')).WorkspacePage });
const lazyProjectWorkspace = async () => ({
  Component: (await import('@/features/workspace/ProjectWorkspacePage')).ProjectWorkspacePage,
});

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: LOGIN_PATH, element: <LoginPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: PROJECTS_PATH, element: <ProjectsPage /> },
          { path: `${PROJECTS_PATH}/:runId`, lazy: lazyProjectWorkspace },
          { path: JOBS_PATH, element: <JobsPage /> },
        ],
      },
      {
        element: <TestDataLayout />,
        children: [
          { path: TEST_UPLOAD_PATH, element: <TestProjectsPage /> },
          {
            path: TEST_UPLOAD_NEW_PATH,
            lazy: async () => ({ Component: (await import('@/features/testUpload/TestUploadPage')).TestUploadPage }),
          },
          { path: `${TEST_UPLOAD_PATH}/:runId`, lazy: lazyWorkspace },
        ],
      },
      { path: '*', element: <Navigate to={PROJECTS_PATH} replace /> },
    ],
  },
]);
