export interface LoginFormValues {
  email: string;
  password: string;
}

export interface RegisterFormValues {
  fullName: string;
  email: string;
  universityId: string;
  password: string;
}

export type FormErrors<T> = Partial<Record<keyof T, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailError(email: string): string | undefined {
  const value = email.trim();
  if (value === '') {
    return 'Ingresa tu correo electrónico.';
  }
  if (!EMAIL_PATTERN.test(value)) {
    return 'Ingresa un correo electrónico válido.';
  }
  return undefined;
}

export function validateLogin(values: LoginFormValues): FormErrors<LoginFormValues> {
  const errors: FormErrors<LoginFormValues> = {};
  const email = emailError(values.email);
  if (email !== undefined) {
    errors.email = email;
  }
  if (values.password === '') {
    errors.password = 'Ingresa tu contraseña.';
  }
  return errors;
}

export function validateRegister(values: RegisterFormValues): FormErrors<RegisterFormValues> {
  const errors: FormErrors<RegisterFormValues> = {};

  if (values.fullName.trim() === '') {
    errors.fullName = 'Ingresa tu nombre completo.';
  } else if (values.fullName.trim().length > 150) {
    errors.fullName = 'El nombre no puede superar 150 caracteres.';
  }

  const email = emailError(values.email);
  if (email !== undefined) {
    errors.email = email;
  }

  if (values.universityId.trim() === '') {
    errors.universityId = 'Ingresa tu carnet.';
  } else if (values.universityId.trim().length > 20) {
    errors.universityId = 'El carnet no puede superar 20 caracteres.';
  }

  if (values.password === '') {
    errors.password = 'Ingresa una contraseña.';
  } else if (values.password.length < 8) {
    errors.password = 'La contraseña debe tener al menos 8 caracteres.';
  }

  return errors;
}
