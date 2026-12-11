export type Role = 'ADMIN' | 'TEACHER' | 'MANAGER';

export const ROLES: { value: Role; label: string }[] = [
  { value: 'ADMIN', label: 'Administrateur' },
  { value: 'TEACHER', label: 'Professeur' },
  { value: 'MANAGER', label: 'Gestionnaire' },
];

export const roleLabel = (role: Role): string => ROLES.find((r) => r.value === role)?.label ?? role;

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface TeacherProfile {
  phone: string | null;
}

export interface UserDetail extends User {
  updatedAt: string;
  teacher: TeacherProfile | null;
}

export interface UserFilter {
  search: string;
  role: Role | '';
  active: '' | 'true' | 'false';
  page: number;
  pageSize: number;
}

export interface UsersPageData {
  elements: User[];
  total: number;
}

export interface CredentialsDeliveryResult {
  user: User;
  emailSent: boolean;
}

export interface UserInput {
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  teacher?: { phone?: string };
}
