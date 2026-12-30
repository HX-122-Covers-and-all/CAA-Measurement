import { PROJECTS_PATH } from '@/app/routes';
import { authApi } from '@/services/authApi';
import { projectMetaApi } from '@/services/projectMetaApi';
import { runsApi, type RunsApi } from '@/services/runsApi';
import { AuthStore } from './AuthStore';
import { CalibrationStore } from './CalibrationStore';
import { HistoryStore } from './HistoryStore';
import { JobsStore } from './JobsStore';
import { MeasurementStore } from './MeasurementStore';
import { ModelStore } from './ModelStore';
import { NewProjectFormStore } from './NewProjectFormStore';
import { ProjectMetaStore } from './ProjectMetaStore';
import { ProjectsListStore } from './ProjectsListStore';
import { ProjectStore } from './ProjectStore';
import { SelectionStore } from './SelectionStore';
import { TestProjectsStore } from './TestProjectsStore';
import { UIStore } from './UIStore';
import { UploadsStore } from './UploadsStore';
import { ViewerStore } from './ViewerStore';
import { WorkspaceStore } from './WorkspaceStore';

export interface RootStoreOptions {
  api?: RunsApi;
  /** Route the project list lives at; projects open underneath it. */
  projectsPath?: string;
  /** Static data: projects cannot be created. */
  isTestData?: boolean;
}

export class RootStore {
  readonly api: RunsApi;
  readonly projectsPath: string;
  readonly isTestData: boolean;

  constructor({ api = runsApi, projectsPath = PROJECTS_PATH, isTestData = false }: RootStoreOptions = {}) {
    this.api = api;
    this.projectsPath = projectsPath;
    this.isTestData = isTestData;
  }

  readonly ui = new UIStore();
  readonly history = new HistoryStore();
  readonly auth = new AuthStore(authApi);
  readonly meta = new ProjectMetaStore(projectMetaApi);
  readonly uploads = new UploadsStore(this);
  readonly projects = new ProjectsListStore(this);
  readonly jobs = new JobsStore(this);
  readonly testProjects = new TestProjectsStore(this);
  readonly newProject = new NewProjectFormStore(this);
  readonly project = new ProjectStore(this);
  readonly model = new ModelStore();
  readonly workspace = new WorkspaceStore(this);
  readonly calibration = new CalibrationStore(this);
  readonly measurements = new MeasurementStore(this);
  readonly viewer = new ViewerStore(this);
  readonly selection = new SelectionStore(this);
}
