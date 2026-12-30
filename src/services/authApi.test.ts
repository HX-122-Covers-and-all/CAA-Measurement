import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthApi } from './authApi';

const load = async (): Promise<AuthApi> => {
  vi.resetModules();
  return (await import('./authApi')).browserAuthApi;
};

describe('signing in with a test account', () => {
  beforeEach(() => vi.unstubAllEnvs());

  it('accepts the right details, ignoring case and spaces in the email', async () => {
    vi.stubEnv('VITE_ADMIN_PASSWORD', 'only-for-this-test');
    const api = await load();
    const user = await api.signIn('  Bhavya@HexaCoder.com ', 'only-for-this-test');
    expect(user.role).toBe('admin');
    expect(user).not.toHaveProperty('password');
    expect(api.restore()?.id).toBe(user.id);
    await api.signOut();
    expect(api.restore()).toBeNull();
  });

  it('refuses wrong details and accounts without a password', async () => {
    vi.stubEnv('VITE_ADMIN_PASSWORD', 'only-for-this-test');
    vi.stubEnv('VITE_SALES_PASSWORD', '');
    const api = await load();
    await expect(api.signIn('bhavya@hexacoder.com', 'wrong')).rejects.toThrow('don’t match');
    await expect(api.signIn('krisha@hexacoder.com', '')).rejects.toThrow('don’t match');
    await expect(api.signIn('someone@hexacoder.com', 'only-for-this-test')).rejects.toThrow('don’t match');
  });

  it('says so when no passwords are set up', async () => {
    for (const name of ['ADMIN', 'SALES', 'SPECIALIST']) vi.stubEnv(`VITE_${name}_PASSWORD`, '');
    const api = await load();
    await expect(api.signIn('bhavya@hexacoder.com', '')).rejects.toThrow('not set up');
  });
});
