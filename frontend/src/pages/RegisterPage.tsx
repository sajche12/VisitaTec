import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { homePathFor } from '../auth/routing';
import { validateRegister, type FormErrors, type RegisterFormValues } from '../auth/validation';
import { TextField } from '../components/TextField';
import { ApiError } from '../lib/api';

const EMPTY_VALUES: RegisterFormValues = {
  fullName: '',
  email: '',
  universityId: '',
  password: '',
};

export function RegisterPage() {
  const { status, registerStudent } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState<RegisterFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FormErrors<RegisterFormValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (status === 'authenticated') {
    return <Navigate to="/" replace />;
  }

  function update(field: keyof RegisterFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateRegister(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const user = await registerStudent({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        universityId: values.universityId.trim(),
        password: values.password,
      });
      navigate(homePathFor(user.role), { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        const nextServerErrors: FormErrors<RegisterFormValues> = {};
        for (const detail of error.details) {
          if (
            detail.field === 'fullName' ||
            detail.field === 'email' ||
            detail.field === 'universityId' ||
            detail.field === 'password'
          ) {
            nextServerErrors[detail.field] = detail.message;
          }
        }
        setErrors(nextServerErrors);
        if (Object.keys(nextServerErrors).length === 0) {
          setFormError('Revisa los datos ingresados.');
        }
      } else if (error instanceof ApiError && error.status === 409) {
        setFormError(error.message);
      } else {
        setFormError('No se pudo crear la cuenta. Intenta de nuevo.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 p-6 text-slate-900">
      <div className="w-full max-w-sm">
        <h1 className="mb-1 text-2xl font-semibold">Registro de estudiante</h1>
        <p className="mb-6 text-sm text-slate-600">Crea tu cuenta para inscribirte a visitas.</p>

        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
        >
          {formError !== null && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
              {formError}
            </p>
          )}

          <TextField
            id="fullName"
            label="Nombre completo"
            type="text"
            name="name"
            autoComplete="name"
            required
            value={values.fullName}
            error={errors.fullName}
            onChange={(event) => update('fullName', event.target.value)}
          />

          <TextField
            id="email"
            label="Correo electrónico"
            type="email"
            name="email"
            autoComplete="username"
            spellCheck={false}
            required
            value={values.email}
            error={errors.email}
            onChange={(event) => update('email', event.target.value)}
          />

          <TextField
            id="universityId"
            label="Carnet universitario"
            type="text"
            name="universityId"
            autoComplete="off"
            spellCheck={false}
            required
            value={values.universityId}
            error={errors.universityId}
            onChange={(event) => update('universityId', event.target.value)}
          />

          <div className="flex flex-col gap-1">
            <TextField
              id="password"
              label="Contraseña"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={values.password}
              error={errors.password}
              onChange={(event) => update('password', event.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              className="self-start text-xs font-medium text-sky-700 underline underline-offset-2 hover:text-sky-900"
              aria-pressed={showPassword}
            >
              {showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            </button>
            <p className="text-xs text-slate-600">Mínimo 8 caracteres.</p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:opacity-60"
          >
            {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
        </form>

        <p className="mt-4 text-sm text-slate-700">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-medium text-sky-700 underline underline-offset-2">
            Inicia sesión
          </Link>
        </p>
      </div>
    </main>
  );
}
