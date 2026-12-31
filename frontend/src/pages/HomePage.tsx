import { useAuth } from '../auth/auth-context';
import { ROLE_LABEL } from '../auth/routing';

interface HomePageProps {
  title: string;
  description: string;
}

export function HomePage({ title, description }: HomePageProps) {
  const { user } = useAuth();

  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-slate-700">{description}</p>
      {user !== null && (
        <p className="text-sm text-slate-600">
          Sesión iniciada como {user.fullName} ({ROLE_LABEL[user.role]}).
        </p>
      )}
    </section>
  );
}
