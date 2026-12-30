export type Role = 'admin' | 'specialist' | 'sales';

export interface Person {
  id: string;
  name: string;
  email: string;
  role: Role;
}
