export interface MyProfile {
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  createdAt: string;
  teacher: { phone: string | null } | null;
}

export const LIBELLES_ROLE: Record<string, string> = {
  ADMIN: 'Administrateur',
  MANAGER: 'Gestionnaire',
  TEACHER: 'Professeur',
};
