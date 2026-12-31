import type { Person, Role } from '@/types/auth';

/**
 * Test accounts used until there is a backend to sign in to. Passwords are deliberately not here: each comes from an
 * environment variable set in `.env.local`. They still end up in the built JavaScript, so this is not real security.
 */
export const ACCOUNTS: readonly (Person & { password: string | undefined })[] = [
  {
    id: 'admin-1',
    name: 'Bhavya',
    email: 'bhavya@hexacoder.com',
    role: 'admin',
    password: import.meta.env.VITE_ADMIN_PASSWORD,
  },
  {
    id: 'sales-1',
    name: 'Krisha',
    email: 'krisha@hexacoder.com',
    role: 'sales',
    password: import.meta.env.VITE_SALES_PASSWORD,
  },
  {
    id: 'ajay',
    name: 'Ajay',
    email: 'ajay@hexacoder.com',
    role: 'sales',
    password: import.meta.env.VITE_AJAY_PASSWORD,
  },
  {
    id: 'specialist-1',
    name: 'Malhar',
    email: 'malhar@hexacoder.com',
    role: 'specialist',
    password: import.meta.env.VITE_SPECIALIST_PASSWORD,
  },
  {
    id: 'lavkush',
    name: 'Lavkush',
    email: 'lavkush@hexacoder.com',
    role: 'specialist',
    password: import.meta.env.VITE_LAVKUSH_PASSWORD,
  },
];

export const ROLE_NAMES: Record<Role, string> = {
  admin: 'Admin',
  specialist: 'Measurement Specialist',
  sales: 'Sales Rep',
};
