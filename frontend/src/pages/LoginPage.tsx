import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { homePathFor } from '../auth/routing';
import { validateLogin, type FormErrors, type LoginFormValues } from '../auth/validation';
import { TextField } from '../components/TextField';
import { HealthStatusBanner } from '../components/HealthStatus';
import { ApiError } from '../lib/api';

const EMPTY_VALUES: LoginFormValues = { email: '', password: '' };

export function LoginPage() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState<LoginFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FormErrors<LoginFormValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (status === 'authenticated') {
    return <Navigate to="/" replace />;
  }

  function update(field: keyof LoginFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateLogin(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const user = await login({ email: values.email.trim(), password: values.password });
      navigate(homePathFor(user.role), { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setFormError('Correo o contraseña incorrectos.');
      } else if (error instanceof ApiError && error.status === 429) {
        setFormError('Demasiados intentos. Espera un momento antes de intentarlo de nuevo.');
      } else {
        setFormError('No se pudo iniciar sesión. Intenta de nuevo.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 p-6 text-slate-900">
      <div className="w-full max-w-sm">
        <h1 className="mb-1 text-2xl font-semibold">Iniciar sesión</h1>
        <p className="mb-6 text-sm text-slate-600">Accede a VisitaTec con tu cuenta.</p>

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

          <div className="flex flex-col gap-1">
            <TextField
              id="password"
              label="Contraseña"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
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
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:opacity-60"
          >
            {submitting ? 'Iniciando sesión…' : 'Iniciar sesión'}
          </button>
        </form>

        <p className="mt-4 text-sm text-slate-700">
          ¿No tienes cuenta?{' '}
          <Link to="/register" className="font-medium text-sky-700 underline underline-offset-2">
            Regístrate como estudiante
          </Link>
        </p>
      </div>
      <HealthStatusBanner />
    </main>
  );
}
