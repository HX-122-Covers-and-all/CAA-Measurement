import { ACCOUNTS } from '@/config/accounts';
import type { Person } from '@/types/auth';
import { readText, writeText } from './browserStorage';

export interface AuthApi {
  /** The person signed in before the page was loaded, if any. */
  restore(): Person | null;
  /** Rejects with a message for the user when the details are wrong. */
  signIn(email: string, password: string): Promise<Person>;
  signOut(): Promise<void>;
  /** Everyone a project can be assigned to. */
  listPeople(): Promise<Person[]>;
}

export const SESSION_KEY = 'caa.session.v1';

const toPerson = ({ id, name, email, role }: Person): Person => ({ id, name, email, role });

/** Checks the test accounts in the browser. Replace with a version that calls the backend once there is one. */
export const browserAuthApi: AuthApi = {
  restore() {
    const id = readText(SESSION_KEY);
    const account = ACCOUNTS.find((a) => a.id === id);
    return account ? toPerson(account) : null;
  },

  async signIn(email, password) {
    if (!ACCOUNTS.some((a) => a.password)) {
      throw new Error('Sign-in is not set up on this build. Add the account passwords to .env.local and restart.');
    }
    const key = email.trim().toLowerCase();
    const account = ACCOUNTS.find((a) => a.email === key);
    if (!account?.password || account.password !== password) {
      throw new Error('That email and password don’t match. Try again.');
    }
    writeText(SESSION_KEY, account.id);
    return toPerson(account);
  },

  async signOut() {
    writeText(SESSION_KEY, null);
  },

  async listPeople() {
    return ACCOUNTS.map(toPerson);
  },
};

/** The one place to switch sign-in to a real backend. */
export const authApi: AuthApi = browserAuthApi;
