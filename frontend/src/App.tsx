import { HealthStatusBanner } from './components/HealthStatus';

export function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-slate-900">
      <h1 className="text-2xl font-semibold">VisitaTec</h1>
      <HealthStatusBanner />
    </main>
  );
}
