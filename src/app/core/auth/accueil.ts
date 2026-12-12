import { LoggedInUser } from './auth.model';

/** Première page d'un utilisateur connecté : le professeur arrive sur le scan, les autres sur le tableau de bord. */
export function homeRoute(user: Pick<LoggedInUser, 'role' | 'mustChangePassword'>): string {
  if (user.mustChangePassword) return '/changer-mot-de-passe';
  return user.role === 'TEACHER' ? '/prof/scanner' : '/dashboard';
}
