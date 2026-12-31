import type { UserRole } from '../lib/api';

export const HOME_PATH_BY_ROLE: Record<UserRole, string> = {
  student: '/estudiante',
  coordinator: '/coordinador',
  admin: '/admin',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  student: 'Estudiante',
  coordinator: 'Coordinador',
  admin: 'Administrador',
};

export function homePathFor(role: UserRole): string {
  return HOME_PATH_BY_ROLE[role];
}
