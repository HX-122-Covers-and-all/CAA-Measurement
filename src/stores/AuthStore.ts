import { makeAutoObservable, runInAction } from 'mobx';
import type { AuthApi } from '@/services/authApi';
import { SESSION_KEY } from '@/services/authApi';
import { errorMessage } from '@/services/http';
import type { Person, Role } from '@/types/auth';
import type { ProjectMeta } from '@/types/projectMeta';

/** Who is signed in and what they may do. */
export class AuthStore {
  user: Person | null;
  people: Person[] = [];
  isSigningIn = false;
  error: string | null = null;

  private readonly api: AuthApi;

  constructor(api: AuthApi) {
    this.api = api;
    this.user = api.restore();
    makeAutoObservable<this, 'api'>(this, { api: false }, { autoBind: true });
    void this.loadPeople();
    // Signing in or out in another tab applies here too.
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        if (event.key === SESSION_KEY || event.key === null) runInAction(() => (this.user = api.restore()));
      });
    }
  }

  get role(): Role | null {
    return this.user?.role ?? null;
  }

  get canCreateProjects(): boolean {
    return this.role === 'admin' || this.role === 'sales';
  }

  get canAssign(): boolean {
    return this.role === 'admin';
  }

  get canSeeJobs(): boolean {
    return this.role === 'admin';
  }

  get canMeasure(): boolean {
    return this.role === 'admin' || this.role === 'specialist';
  }

  get isViewer(): boolean {
    return this.role === 'sales';
  }

  /** Admins see every project, everyone else only the ones assigned to them. */
  canSeeProject(meta: ProjectMeta): boolean {
    if (!this.user) return false;
    return this.role === 'admin' || meta.specialistId === this.user.id || meta.salesRepId === this.user.id;
  }

  peopleWithRole(role: Role): Person[] {
    return this.people.filter((p) => p.role === role);
  }

  personName(id: string | null): string | null {
    return this.people.find((p) => p.id === id)?.name ?? null;
  }

  /** Local storage is not cleared here, so other tabs don't lose unsaved work. */
  checkExpiry() {
    if (!this.user || (this.api.expiresAt() ?? 0) > Date.now()) return;
    this.user = null;
  }

  clearError() {
    this.error = null;
  }

  async signIn(email: string, password: string): Promise<boolean> {
    if (this.isSigningIn) return false;
    if (!email.trim() || !password) {
      this.error = 'Enter your email and password.';
      return false;
    }
    this.isSigningIn = true;
    this.error = null;
    try {
      const user = await this.api.signIn(email, password);
      runInAction(() => (this.user = user));
      return true;
    } catch (error) {
      runInAction(() => (this.error = errorMessage(error, 'Could not sign in.')));
      return false;
    } finally {
      runInAction(() => (this.isSigningIn = false));
    }
  }

  async signOut() {
    await this.api.signOut();
    runInAction(() => (this.user = null));
  }

  private async loadPeople() {
    const people = await this.api.listPeople();
    runInAction(() => (this.people = people));
  }
}
