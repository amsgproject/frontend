export type UserRole = 'ADMIN' | 'TEACHER' | 'MANAGER';

export interface LoggedInUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  mustChangePassword: boolean;
  /** Règles CASL au format JSON, calculées par l'API. */
  permissions: string;
}

export interface LoginResult {
  accessToken: string;
  expiresIn: number;
  user: LoggedInUser;
}

export interface ProfileInput {
  firstName?: string;
  lastName?: string;
  email?: string;
  currentPassword?: string;
}
