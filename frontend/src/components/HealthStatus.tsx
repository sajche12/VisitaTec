import { useEffect, useState } from 'react';
import { fetchHealth, type HealthStatus } from '../lib/health';

const statusLabel: Record<HealthStatus, string> = {
  loading: 'Cargando…',
  connected: 'Conectado',
  error: 'Error de conexión',
};

const statusStyles: Record<HealthStatus, string> = {
  loading: 'bg-slate-100 text-slate-700',
  connected: 'bg-green-100 text-green-800',
  error: 'bg-red-100 text-red-800',
};

export function HealthStatusBanner() {
  const [status, setStatus] = useState<HealthStatus>('loading');

  useEffect(() => {
    const controller = new AbortController();

    fetchHealth(controller.signal)
      .then((ok) => {
        setStatus(ok ? 'connected' : 'error');
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus('error');
        }
      });

    return () => {
      controller.abort();
    };
  }, []);

  return (
    <p
      role="status"
      aria-live="polite"
      className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${statusStyles[status]}`}
    >
      Estado del backend: {statusLabel[status]}
    </p>
  );
}
