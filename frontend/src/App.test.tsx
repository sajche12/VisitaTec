import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { AuthProvider } from './auth/AuthProvider';

const STUDENT = {
  id: '00000000-0000-4000-8000-000000000001',
  fullName: 'Elena Estudiante',
  email: 'estudiante1@visitatec.test',
  universityId: '20260001',
  role: 'student',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as Response;
}

function mockFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(handler(String(input), init)),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderApp(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('App routing and auth (HU-01, HU-02, HU-03)', () => {
  it('redirects an anonymous visitor from a protected route to the sign-in screen', async () => {
    mockFetch(() => jsonResponse({ status: 'ok' }));

    renderApp('/estudiante');

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('signs in and lands on the home screen for the user role', async () => {
    const fetchMock = mockFetch((url) => {
      if (url.endsWith('/health')) return jsonResponse({ status: 'ok' });
      if (url.endsWith('/auth/login')) {
        return jsonResponse({
          user: { ...STUDENT, role: 'coordinator', universityId: null },
          token: 'fake-token',
        });
      }
      return jsonResponse({ error: 'not found' }, 404);
    });

    renderApp('/login');

    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'coord@visitatec.test');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'Password123!');
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(
      await screen.findByRole('heading', { name: 'Panel de coordinador' }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('visitatec.token')).toBe('fake-token');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/auth/login'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('shows a generic error message when credentials are wrong', async () => {
    mockFetch((url) => {
      if (url.endsWith('/health')) return jsonResponse({ status: 'ok' });
      return jsonResponse({ error: 'Invalid email or password' }, 401);
    });

    renderApp('/login');

    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'x@visitatec.test');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'WrongPassword!');
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos.');
  });

  it('registers a student and lands on the student home screen', async () => {
    mockFetch((url) => {
      if (url.endsWith('/auth/register')) {
        return jsonResponse({ user: STUDENT, token: 'new-token' }, 201);
      }
      return jsonResponse({ status: 'ok' });
    });

    renderApp('/register');

    await userEvent.type(screen.getByLabelText('Nombre completo'), 'Elena Estudiante');
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'estudiante1@visitatec.test');
    await userEvent.type(screen.getByLabelText('Carnet universitario'), '20260001');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'Password123!');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByRole('heading', { name: 'Panel de estudiante' })).toBeInTheDocument();
    expect(window.localStorage.getItem('visitatec.token')).toBe('new-token');
  });

  it('validates the registration form before calling the API', async () => {
    const fetchMock = mockFetch(() => jsonResponse({ status: 'ok' }));

    renderApp('/register');

    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'no-es-correo');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'corta');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByText('Ingresa un correo electrónico válido.')).toBeInTheDocument();
    expect(screen.getByText('La contraseña debe tener al menos 8 caracteres.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining('/auth/register'),
      expect.anything(),
    );
  });

  it('restores the session from a stored token with /auth/me', async () => {
    window.localStorage.setItem('visitatec.token', 'stored-token');
    mockFetch((url, init) => {
      if (url.endsWith('/auth/me')) {
        expect(init?.headers).toMatchObject({ Authorization: 'Bearer stored-token' });
        return jsonResponse({ user: { ...STUDENT, role: 'admin', universityId: null } });
      }
      return jsonResponse({ status: 'ok' });
    });

    renderApp('/admin');

    expect(
      await screen.findByRole('heading', { name: 'Panel de administrador' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Administrador/).length).toBeGreaterThan(0);
  });

  it('sends a student trying to open the admin screen back to their own home', async () => {
    window.localStorage.setItem('visitatec.token', 'stored-token');
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return jsonResponse({ user: STUDENT });
      return jsonResponse({ status: 'ok' });
    });

    renderApp('/admin');

    expect(await screen.findByRole('heading', { name: 'Panel de estudiante' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Panel de administrador' }),
    ).not.toBeInTheDocument();
  });

  it('clears the session and returns to sign-in when signing out', async () => {
    window.localStorage.setItem('visitatec.token', 'stored-token');
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return jsonResponse({ user: STUDENT });
      if (url.endsWith('/auth/logout')) return jsonResponse({}, 204);
      return jsonResponse({ status: 'ok' });
    });

    renderApp('/estudiante');

    await userEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(window.localStorage.getItem('visitatec.token')).toBeNull();
  });

  it('drops an invalid stored token and shows the sign-in screen', async () => {
    window.localStorage.setItem('visitatec.token', 'expired-token');
    mockFetch((url) => {
      if (url.endsWith('/auth/me')) return jsonResponse({ error: 'Invalid or expired token' }, 401);
      return jsonResponse({ status: 'ok' });
    });

    renderApp('/estudiante');

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(window.localStorage.getItem('visitatec.token')).toBeNull();
  });
});
