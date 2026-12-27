export interface SeedUser {
  fullName: string;
  email: string;
  universityId?: string;
  role: 'admin' | 'coordinator' | 'student';
}

export interface SeedCompany {
  name: string;
  sector: string;
  address: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  createdByEmail: string;
}

/** Contraseña única para todas las cuentas ficticias del entorno local y la demo. */
export const SEED_PASSWORD = 'Password123!';

/**
 * Datos ficticios del seed (RNF-19). Nombres, correos `.test` y empresas son
 * inventados; no corresponden a personas ni organizaciones reales.
 */
export const SEED_USERS: readonly SeedUser[] = [
  { fullName: 'Ada Admin', email: 'admin@visitatec.test', role: 'admin' },
  {
    fullName: 'Carlos Coordinador',
    email: 'coordinador1@visitatec.test',
    role: 'coordinator',
  },
  {
    fullName: 'Diana Coordinadora',
    email: 'coordinador2@visitatec.test',
    role: 'coordinator',
  },
  {
    fullName: 'Elena Estudiante',
    email: 'estudiante1@visitatec.test',
    universityId: '20260001',
    role: 'student',
  },
  {
    fullName: 'Felipe Estudiante',
    email: 'estudiante2@visitatec.test',
    universityId: '20260002',
    role: 'student',
  },
  {
    fullName: 'Gabriela Estudiante',
    email: 'estudiante3@visitatec.test',
    universityId: '20260003',
    role: 'student',
  },
  {
    fullName: 'Héctor Estudiante',
    email: 'estudiante4@visitatec.test',
    universityId: '20260004',
    role: 'student',
  },
  {
    fullName: 'Irene Estudiante',
    email: 'estudiante5@visitatec.test',
    universityId: '20260005',
    role: 'student',
  },
];

export const SEED_COMPANIES: readonly SeedCompany[] = [
  {
    name: 'Tecnología Inventada S.A.',
    sector: 'Tecnología',
    address: 'Avenida Ficticia 100, Zona 1',
    contactName: 'Juan Contacto',
    contactEmail: 'contacto@tecnologiainventada.test',
    contactPhone: '+502 5555 0001',
    createdByEmail: 'coordinador1@visitatec.test',
  },
  {
    name: 'Manufacturas Ficticias Ltda.',
    sector: 'Industrial',
    address: 'Calle de Ejemplo 250, Zona 4',
    contactName: 'María Contacto',
    contactEmail: 'contacto@manufacturasficticias.test',
    contactPhone: '+502 5555 0002',
    createdByEmail: 'coordinador1@visitatec.test',
  },
  {
    name: 'Servicios Imaginarios',
    sector: 'Servicios',
    address: 'Boulevard Demo 50, Zona 10',
    contactName: 'Pedro Contacto',
    contactEmail: 'contacto@serviciosimaginarios.test',
    contactPhone: '+502 5555 0003',
    createdByEmail: 'coordinador2@visitatec.test',
  },
];
