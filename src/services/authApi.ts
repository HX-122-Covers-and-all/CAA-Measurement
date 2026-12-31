import { ACCOUNTS } from '@/config/accounts';
import type { Person } from '@/types/auth';
import { readJson, writeText } from './browserStorage';

export interface AuthApi {
  restore(): Person | null;
  expiresAt(): number | null;
  /** Rejects with a message for the user when the details are wrong. */
  signIn(email: string, password: string): Promise<Person>;
  signOut(): Promise<void>;
  /** Everyone a project can be assigned to. */
  listPeople(): Promise<Person[]>;
}

export const SESSION_KEY = 'caa.session.v1';
export const SESSION_WEEKS = 1;
const SESSION_MS = SESSION_WEEKS * 7 * 24 * 60 * 60 * 1000;

interface Session {
  id: string;
  expiresAt: number;
}

function readSession(): Session | null {
  const saved = readJson(SESSION_KEY) as Partial<Session> | null;
  if (typeof saved?.id !== 'string' || typeof saved.expiresAt !== 'number') return null;
  // Not possible unless the clock was changed
  if (saved.expiresAt > Date.now() + SESSION_MS) return null;
  return { id: saved.id, expiresAt: saved.expiresAt };
}

const toPerson = ({ id, name, email, role }: Person): Person => ({ id, name, email, role });

/** Checks the test accounts in the browser. Replace with a version that calls the backend once there is one. */
export const browserAuthApi: AuthApi = {
  restore() {
    const session = readSession();
    if (!session || session.expiresAt <= Date.now()) return null;
    const account = ACCOUNTS.find((a) => a.id === session.id);
    return account ? toPerson(account) : null;
  },

  expiresAt() {
    return readSession()?.expiresAt ?? null;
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
    writeText(SESSION_KEY, JSON.stringify({ id: account.id, expiresAt: Date.now() + SESSION_MS } satisfies Session));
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
