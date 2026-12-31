import { makeAutoObservable, observableRef, runInAction } from 'mobx';
import { errorMessage } from '@/services/http';
import type { ProductCategory } from '@/types/projectMeta';
import { videoFileError } from '@/utils/videoFile';
import { LISTED_STATUSES } from './ProjectsListStore';
import type { RootStore } from './RootStore';

const MAX_NAME_LENGTH = 40;
const NAME_CHECK_LIMIT = 100;

/** The "New project" dialog. Creating a project starts its video upload, which carries on in the background. */
export class NewProjectFormStore {
  isOpen = false;
  name = '';
  category: ProductCategory | null = null;
  style = '';
  video: File | null = null;
  videoError: string | null = null;
  isSubmitting = false;
  submitError: string | null = null;

  private readonly root: RootStore;

  constructor(root: RootStore) {
    this.root = root;
    makeAutoObservable<this, 'root'>(this, { root: false, video: observableRef }, { autoBind: true });
  }

  get trimmedName(): string {
    return this.name.trim();
  }

  get nameError(): string | null {
    return this.trimmedName.length > MAX_NAME_LENGTH ? `Use ${MAX_NAME_LENGTH} characters or fewer.` : null;
  }

  get canSubmit(): boolean {
    return (
      this.trimmedName.length > 0 &&
      !this.nameError &&
      this.category !== null &&
      this.style !== '' &&
      this.video !== null &&
      this.root.project.captureAvailable &&
      !this.isSubmitting
    );
  }

  open() {
    this.reset();
    this.isOpen = true;
  }

  close() {
    if (this.isSubmitting) return;
    this.isOpen = false;
    this.reset();
  }

  setName(value: string) {
    this.name = value;
    this.submitError = null;
  }

  setCategory(value: ProductCategory) {
    if (value !== this.category) this.style = '';
    this.category = value;
  }

  setStyle(value: string) {
    this.style = value;
  }

  setVideo(file: File | null) {
    this.videoError = file && videoFileError(file);
    this.video = this.videoError ? null : file;
  }

  async submit() {
    const { category, style, video } = this;
    if (!this.canSubmit || !video || !category) return;
    const { api, auth, meta, uploads, projects } = this.root;
    this.isSubmitting = true;
    this.submitError = null;

    try {
      if (await this.isNameTaken(this.trimmedName)) {
        runInAction(() => {
          this.submitError =
            'There is already a project for this customer. Add the product to tell them apart, such as Sarah Miller, table.';
        });
        return;
      }
      const run = await api.create(this.trimmedName);
      const { user } = auth;
      await meta.setDetails(run.run_id, category, style);
      if (user?.role === 'sales') await meta.assign(run.run_id, { salesRepId: user.id }, user.id);
      void uploads.start(run.run_id, video);
      runInAction(() => {
        this.isSubmitting = false;
        this.close();
        projects.clearFilters();
      });
      void projects.load(true);
    } catch (error) {
      runInAction(() => {
        this.submitError = errorMessage(error, 'Could not create the project.');
      });
    } finally {
      runInAction(() => {
        this.isSubmitting = false;
      });
    }
  }

  /** Names are compared ignoring case and surrounding spaces. The API only lists runs per status. */
  private async isNameTaken(name: string): Promise<boolean> {
    const key = name.toLowerCase();
    const results = await Promise.all(
      LISTED_STATUSES.map((status) => this.root.api.list({ status, project_name: name, limit: NAME_CHECK_LIMIT })),
    );
    return results.some((result) => result.items.some((item) => item.project_name.trim().toLowerCase() === key));
  }

  private reset() {
    this.name = '';
    this.category = null;
    this.style = '';
    this.video = null;
    this.videoError = null;
    this.submitError = null;
  }
}
