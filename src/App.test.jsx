// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

const contextoMocks = vi.hoisted(function() {
  return {
    useCarrito: vi.fn(),
    useCatalogo: vi.fn()
  };
});

const usuarioServiceMocks = vi.hoisted(function() {
  return {
    comprobarSesionUsuario: vi.fn().mockResolvedValue({}),
    obtenerPerfilUsuario: vi.fn(),
    actualizarPerfilUsuario: vi.fn(),
    registrarVendedor: vi.fn(),
    listarUsuarios: vi.fn(),
    actualizarUsuario: vi.fn(),
    desactivarUsuario: vi.fn()
  };
});

const authServiceMocks = vi.hoisted(function() {
  return {
    verificarPerfilSesion: vi.fn()
  };
});

const reportesServiceMocks = vi.hoisted(function() {
  return {
    obtenerResumenAdministrativo: vi.fn(),
    obtenerVentasPorPeriodo: vi.fn(),
    obtenerResumenPagos: vi.fn(),
    obtenerProductosMasVendidos: vi.fn()
  };
});

vi.mock('./context/CarritoContext', function() {
  return {
    useCarrito: contextoMocks.useCarrito
  };
});

vi.mock('./context/CatalogoContext', function() {
  return {
    useCatalogo: contextoMocks.useCatalogo
  };
});

vi.mock('./services/usuarioService', function() {
  return {
    comprobarSesionUsuario: usuarioServiceMocks.comprobarSesionUsuario,
    obtenerPerfilUsuario: usuarioServiceMocks.obtenerPerfilUsuario,
    actualizarPerfilUsuario: usuarioServiceMocks.actualizarPerfilUsuario,
    registrarVendedor: usuarioServiceMocks.registrarVendedor,
    listarUsuarios: usuarioServiceMocks.listarUsuarios,
    actualizarUsuario: usuarioServiceMocks.actualizarUsuario,
    desactivarUsuario: usuarioServiceMocks.desactivarUsuario
  };
});

vi.mock('./services/authService', async function(importOriginal) {
  const serviciosOriginales = await importOriginal();

  return {
    ...serviciosOriginales,
    verificarPerfilSesion: authServiceMocks.verificarPerfilSesion
  };
});

vi.mock('./services/reportesService.js', function() {
  return reportesServiceMocks;
});

import App from './App.jsx';
import api from './services/api.js';

const adaptadorApiOriginal = api.defaults.adapter;

function configurarPerfilRemotoPredeterminado() {
  authServiceMocks.verificarPerfilSesion.mockReset().mockImplementation(
    function() {
      const usuario = JSON.parse(
        sessionStorage.getItem('sonido_vivo_usuario') || 'null'
      );
      return Promise.resolve({
        id: usuario?.id,
        rol: usuario?.rol
      });
    }
  );
}

function configurarReportesPredeterminados() {
  reportesServiceMocks.obtenerResumenAdministrativo.mockResolvedValue({
    resumen: {
      total_usuarios: 0,
      total_productos: 0,
      total_pedidos: 0,
      ventas_aprobadas: 0,
      pedidos_pagados: 0,
      pagos_pendientes: 0
    }
  });
  reportesServiceMocks.obtenerVentasPorPeriodo.mockResolvedValue({ ventas: [] });
  reportesServiceMocks.obtenerResumenPagos.mockResolvedValue({ resumen: {} });
  reportesServiceMocks.obtenerProductosMasVendidos.mockResolvedValue({ productos: [] });
}

function crearTokenPrueba(
  expiracion = Math.floor(Date.now() / 1000) + 3600
) {
  function codificar(valor) {
    return btoa(JSON.stringify(valor))
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  }

  return [
    codificar({ alg: 'HS256', typ: 'JWT' }),
    codificar({ exp: expiracion }),
    'firma-de-prueba'
  ].join('.');
}

function renderizarRutaProtegida(ruta, rol, expiracion) {
  contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
  contextoMocks.useCatalogo.mockReturnValue({ productos: [] });

  if (rol) {
    sessionStorage.setItem('sonido_vivo_token', crearTokenPrueba(expiracion));
    sessionStorage.setItem(
      'sonido_vivo_usuario',
      JSON.stringify({ id: 42, nombre: 'Usuario', apellido: 'Prueba', rol })
    );
  }

  window.history.replaceState({}, '', ruta);
  return render(<App />);
}

async function avanzarTiempo(ms) {
  await act(async function() {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe('Protección del panel de administración', function() {
  beforeEach(function() {
    configurarPerfilRemotoPredeterminado();
    configurarReportesPredeterminados();
  });

  afterEach(function() {
    cleanup();
    sessionStorage.clear();
    api.defaults.adapter = adaptadorApiOriginal;
    window.history.replaceState({}, '', '/');
    vi.useRealTimers();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    usuarioServiceMocks.comprobarSesionUsuario
      .mockReset()
      .mockResolvedValue({});
    configurarPerfilRemotoPredeterminado();
  });

  it('redirige al login y protege /admin después del cierre de sesión', async function() {
    sessionStorage.setItem('sonido_vivo_token', crearTokenPrueba());
    sessionStorage.setItem(
      'sonido_vivo_usuario',
      JSON.stringify({
        id: 42,
        nombre: 'Admin',
        apellido: 'Prueba',
        rol: 'ADMINISTRADOR'
      })
    );
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    window.history.replaceState({}, '', '/admin');

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Panel de Administración' })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Mi cuenta/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(window.location.pathname).toBe('/login');
    expect(screen.getByText('Inicia sesión para continuar')).toBeInTheDocument();

    cleanup();
    window.history.replaceState({}, '', '/admin');
    render(<App />);

    await waitFor(function() {
      expect(window.location.pathname).toBe('/login');
    });
    expect(
      screen.queryByRole('heading', { name: 'Panel de Administración' })
    ).not.toBeInTheDocument();
    expect(screen.getByText('Inicia sesión para continuar')).toBeInTheDocument();
  });

  it('permite que un administrador consulte los reportes', async function() {
    renderizarRutaProtegida('/admin/reportes', 'ADMINISTRADOR');

    expect(
      await screen.findByRole('heading', { name: 'Reportes administrativos' })
    ).toBeInTheDocument();
    expect(reportesServiceMocks.obtenerResumenAdministrativo).toHaveBeenCalledOnce();
  });

  it.each(['VENDEDOR', 'CLIENTE'])(
    'impide que un %s acceda a reportes administrativos',
    async function(rol) {
      renderizarRutaProtegida('/admin/reportes', rol);

      await waitFor(function() {
        expect(window.location.pathname).toBe('/');
      });
      expect(
        screen.queryByRole('heading', { name: 'Reportes administrativos' })
      ).not.toBeInTheDocument();
      expect(reportesServiceMocks.obtenerResumenAdministrativo).not.toHaveBeenCalled();
    }
  );

  it('redirige al login al acceder a reportes sin token', async function() {
    renderizarRutaProtegida('/admin/reportes');

    await waitFor(function() {
      expect(window.location.pathname).toBe('/login');
    });
    expect(
      screen.queryByRole('heading', { name: 'Reportes administrativos' })
    ).not.toBeInTheDocument();
    expect(reportesServiceMocks.obtenerResumenAdministrativo).not.toHaveBeenCalled();
  });

  it('redirige al login al intentar cambiar contraseña sin sesión', async function() {
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    window.history.replaceState({}, '', '/cambiar-password');

    render(<App />);

    await waitFor(function() {
      expect(window.location.pathname).toBe('/login');
    });
    expect(screen.getByText('Inicia sesión para continuar')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Cambiar contraseña' }))
      .not.toBeInTheDocument();
  });

  it('redirige al login al intentar acceder a Mi cuenta sin sesión', async function() {
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    window.history.replaceState({}, '', '/mi-cuenta');

    render(<App />);

    await waitFor(function() {
      expect(window.location.pathname).toBe('/login');
    });
    expect(screen.getByText('Inicia sesión para continuar')).toBeInTheDocument();
  });

  it('permite que un cliente autenticado consulte su perfil desde Mi cuenta', async function() {
    sessionStorage.setItem('sonido_vivo_token', crearTokenPrueba());
    sessionStorage.setItem(
      'sonido_vivo_usuario',
      JSON.stringify({
        id: 42,
        nombre: 'Ana',
        apellido: 'Pérez',
        email: 'ana@example.cl',
        rol: 'CLIENTE'
      })
    );
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    usuarioServiceMocks.obtenerPerfilUsuario.mockResolvedValue({
      id: 42,
      nombre: 'Ana',
      apellido: 'Pérez',
      email: 'ana@example.cl',
      rol: 'CLIENTE',
      run: '12345678K',
      region: 'metropolitana',
      comuna: 'Santiago',
      direccion: 'Avenida Central 123'
    });
    window.history.replaceState({}, '', '/mi-cuenta');

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Mi cuenta' })
    ).toBeInTheDocument();
    expect(await screen.findByLabelText('RUN')).toHaveValue('12345678K');
    expect(usuarioServiceMocks.obtenerPerfilUsuario).toHaveBeenCalledWith(42);
  });

  it('redirige al login al acceder al registro de vendedor sin sesión', async function() {
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    window.history.replaceState({}, '', '/admin/vendedores/nuevo');

    render(<App />);

    await waitFor(function() {
      expect(window.location.pathname).toBe('/login');
    });
    expect(screen.getByText('Inicia sesión para continuar')).toBeInTheDocument();
  });

  it('permite al administrador abrir el registro desde el panel', async function() {
    sessionStorage.setItem('sonido_vivo_token', crearTokenPrueba());
    sessionStorage.setItem(
      'sonido_vivo_usuario',
      JSON.stringify({
        id: 42,
        nombre: 'Admin',
        apellido: 'Prueba',
        rol: 'ADMINISTRADOR'
      })
    );
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    window.history.replaceState({}, '', '/admin');

    render(<App />);

    await screen.findByRole('heading', { name: 'Panel de Administración' });
    fireEvent.click(
      screen.getByRole('button', { name: 'Registrar vendedor' })
    );

    expect(
      await screen.findByRole('heading', { name: 'Registrar vendedor' })
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/admin/vendedores/nuevo');
  });

  it('limpia una sesión inválida y redirige al login desde el Navbar', async function() {
    sessionStorage.setItem('sonido_vivo_token', crearTokenPrueba());
    sessionStorage.setItem(
      'sonido_vivo_usuario',
      JSON.stringify({
        id: 42,
        nombre: 'Admin',
        apellido: 'Prueba',
        rol: 'ADMINISTRADOR'
      })
    );
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    api.defaults.adapter = async function(config) {
      const error = new Error('Sesión inválida');
      error.config = config;
      error.response = {
        status: 401,
        data: { mensaje: 'Token expirado' },
        config
      };

      throw error;
    };
    window.history.replaceState({}, '', '/admin');

    render(<App />);
    expect(
      await screen.findByRole('button', { name: /Mi cuenta/ })
    ).toBeInTheDocument();

    await expect(api.get('/v1/recurso-protegido')).rejects.toThrow('Sesión inválida');

    await waitFor(function() {
      expect(window.location.pathname).toBe('/login');
    });
    expect(sessionStorage.getItem('sonido_vivo_token')).toBeNull();
    expect(sessionStorage.getItem('sonido_vivo_usuario')).toBeNull();
    expect(await screen.findByRole('link', { name: 'Ingresar' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Mi cuenta/ })).not.toBeInTheDocument();
  });

  it('mantiene el formulario visible ante credenciales incorrectas', async function() {
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    api.defaults.adapter = async function(config) {
      const error = new Error('Credenciales incorrectas');
      error.config = config;
      error.response = {
        status: 401,
        data: { mensaje: 'Credenciales incorrectas' },
        config
      };

      throw error;
    };
    window.history.replaceState({}, '', '/login');

    render(<App />);

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'prueba@example.cl' }
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'clave-de-prueba' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Credenciales incorrectas'
    );
    expect(window.location.pathname).toBe('/login');
    expect(sessionStorage.getItem('sonido_vivo_token')).toBeNull();
  });

  it.each([
    ['CLIENTE', '/admin'],
    ['CLIENTE', '/admin/usuarios'],
    ['CLIENTE', '/admin/vendedores/nuevo'],
    ['CLIENTE', '/vendedor'],
    ['CLIENTE', '/vendedor/productos'],
    ['VENDEDOR', '/admin'],
    ['VENDEDOR', '/admin/usuarios'],
    ['VENDEDOR', '/admin/productos'],
    ['ADMINISTRADOR', '/vendedor'],
    ['ADMINISTRADOR', '/vendedor/productos']
  ])('redirige a %s desde la ruta no autorizada %s sin cerrar sesión', async function(rol, ruta) {
    renderizarRutaProtegida(ruta, rol);

    await waitFor(function() {
      expect(window.location.pathname).toBe('/');
    });

    expect(sessionStorage.getItem('sonido_vivo_token')).not.toBeNull();
    expect(JSON.parse(sessionStorage.getItem('sonido_vivo_usuario')).rol).toBe(rol);
    expect(
      screen.queryByRole('heading', { name: /Panel de Administración|Panel del Vendedor/ })
    ).not.toBeInTheDocument();
  });

  it.each([
    '/admin',
    '/admin/usuarios',
    '/admin/vendedores/nuevo',
    '/vendedor',
    '/vendedor/productos'
  ])('redirige a login sin sesión al abrir %s', async function(ruta) {
    renderizarRutaProtegida(ruta, null);

    await waitFor(function() {
      expect(window.location.pathname).toBe('/login');
    });

    expect(screen.getByText('Inicia sesión para continuar')).toBeInTheDocument();
  });

  it('limpia un JWT vencido y redirige al login desde una ruta protegida', async function() {
    renderizarRutaProtegida(
      '/admin',
      'ADMINISTRADOR',
      Math.floor(Date.now() / 1000) - 1
    );

    await waitFor(function() {
      expect(window.location.pathname).toBe('/login');
    });

    expect(sessionStorage.getItem('sonido_vivo_token')).toBeNull();
    expect(sessionStorage.getItem('sonido_vivo_usuario')).toBeNull();
  });

  it('limpia un JWT vencido y redirige al login desde Gestión de usuarios', async function() {
    renderizarRutaProtegida(
      '/admin/usuarios',
      'ADMINISTRADOR',
      Math.floor(Date.now() / 1000) - 1
    );

    await waitFor(function() {
      expect(window.location.pathname).toBe('/login');
    });

    expect(sessionStorage.getItem('sonido_vivo_token')).toBeNull();
    expect(sessionStorage.getItem('sonido_vivo_usuario')).toBeNull();
    expect(usuarioServiceMocks.listarUsuarios).not.toHaveBeenCalled();
  });

  it('comprueba la sesión al iniciar, recuperar el foco y cada 60 segundos', async function() {
    vi.useFakeTimers();
    sessionStorage.setItem('sonido_vivo_token', crearTokenPrueba());
    sessionStorage.setItem(
      'sonido_vivo_usuario',
      JSON.stringify({ id: 42, rol: 'CLIENTE' })
    );
    authServiceMocks.verificarPerfilSesion.mockResolvedValue({
      id: 42,
      rol: 'CLIENTE'
    });
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    window.history.replaceState({}, '', '/');

    await act(async function() {
      render(<App />);
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(authServiceMocks.verificarPerfilSesion).toHaveBeenCalledTimes(1);

    await act(async function() {
      window.dispatchEvent(new Event('focus'));
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(authServiceMocks.verificarPerfilSesion).toHaveBeenCalledTimes(2);

    await act(async function() {
      await vi.advanceTimersByTimeAsync(60 * 1000);
    });
    expect(authServiceMocks.verificarPerfilSesion).toHaveBeenCalledTimes(3);
  });

  it('bloquea una ruta protegida hasta confirmar el perfil remoto', async function() {
    let confirmarPerfil;
    authServiceMocks.verificarPerfilSesion.mockReturnValue(
      new Promise(function(resolve) {
        confirmarPerfil = resolve;
      })
    );
    renderizarRutaProtegida('/admin', 'ADMINISTRADOR');

    await act(async function() {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByRole('status')).toHaveTextContent('Validando la sesión');
    expect(
      screen.queryByRole('heading', { name: 'Panel de Administración' })
    ).not.toBeInTheDocument();
    expect(authServiceMocks.verificarPerfilSesion).toHaveBeenCalledTimes(1);

    await act(async function() {
      confirmarPerfil({ id: 42, rol: 'ADMINISTRADOR' });
    });

    expect(
      await screen.findByRole('heading', { name: 'Panel de Administración' })
    ).toBeInTheDocument();
  });

  it('restaura los datos mínimos de rol cuando falta el usuario local', async function() {
    sessionStorage.setItem('sonido_vivo_token', crearTokenPrueba());
    authServiceMocks.verificarPerfilSesion.mockResolvedValue({
      id: 42,
      rol: 'ADMINISTRADOR'
    });
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    window.history.replaceState({}, '', '/admin');

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Panel de Administración' })
    ).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem('sonido_vivo_usuario'))).toEqual({
      id: 42,
      rol: 'ADMINISTRADOR'
    });
  });

  it('usa el rol confirmado por el servidor en lugar del rol local obsoleto', async function() {
    authServiceMocks.verificarPerfilSesion.mockResolvedValue({
      id: 42,
      rol: 'CLIENTE'
    });
    renderizarRutaProtegida('/admin', 'ADMINISTRADOR');

    await waitFor(function() {
      expect(window.location.pathname).toBe('/');
    });

    expect(JSON.parse(sessionStorage.getItem('sonido_vivo_usuario')).rol)
      .toBe('CLIENTE');
    expect(sessionStorage.getItem('sonido_vivo_token')).not.toBeNull();
    expect(
      screen.queryByRole('heading', { name: 'Panel de Administración' })
    ).not.toBeInTheDocument();
  });

  it.each([
    ['error de red', function() {
      return new Error('Network Error');
    }],
    ['HTTP 500', function() {
      const error = new Error('Error interno');
      error.response = { status: 500 };
      return error;
    }]
  ])('preserva la sesión y bloquea rutas protegidas ante %s', async function(
    _nombreError,
    crearError
  ) {
    authServiceMocks.verificarPerfilSesion.mockRejectedValue(crearError());
    renderizarRutaProtegida('/admin', 'ADMINISTRADOR');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No fue posible validar tu sesión'
    );
    expect(window.location.pathname).toBe('/admin');
    expect(sessionStorage.getItem('sonido_vivo_token')).not.toBeNull();
    expect(
      screen.queryByRole('heading', { name: 'Panel de Administración' })
    ).not.toBeInTheDocument();

    authServiceMocks.verificarPerfilSesion.mockResolvedValue({
      id: 42,
      rol: 'ADMINISTRADOR'
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('heading', { name: 'Panel de Administración' })
    ).toBeInTheDocument();
    expect(authServiceMocks.verificarPerfilSesion).toHaveBeenCalledTimes(2);
  });

  it('cierra la sesión al alcanzar la expiración automática del JWT', async function() {
    vi.useFakeTimers();
    const expiracion = Math.floor(Date.now() / 1000) + 2;
    sessionStorage.setItem('sonido_vivo_token', crearTokenPrueba(expiracion));
    sessionStorage.setItem(
      'sonido_vivo_usuario',
      JSON.stringify({ id: 42, rol: 'CLIENTE' })
    );
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    window.history.replaceState({}, '', '/');

    await act(async function() {
      render(<App />);
      await vi.advanceTimersByTimeAsync(2500);
    });

    expect(window.location.pathname).toBe('/login');
    expect(sessionStorage.getItem('sonido_vivo_token')).toBeNull();
    expect(sessionStorage.getItem('sonido_vivo_usuario')).toBeNull();
  });

  it('limpia y redirige una sesión expirada al cargar una ruta pública', async function() {
    sessionStorage.setItem(
      'sonido_vivo_token',
      crearTokenPrueba(Math.floor(Date.now() / 1000) - 1)
    );
    sessionStorage.setItem(
      'sonido_vivo_usuario',
      JSON.stringify({ id: 42, rol: 'CLIENTE' })
    );
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    window.history.replaceState({}, '', '/');

    render(<App />);

    await waitFor(function() {
      expect(window.location.pathname).toBe('/login');
    });

    expect(sessionStorage.getItem('sonido_vivo_token')).toBeNull();
    expect(sessionStorage.getItem('sonido_vivo_usuario')).toBeNull();
  });

  it('cierra la sesión si la comprobación de perfil recibe HTTP 401', async function() {
    sessionStorage.setItem('sonido_vivo_token', crearTokenPrueba());
    sessionStorage.setItem(
      'sonido_vivo_usuario',
      JSON.stringify({ id: 42, rol: 'CLIENTE' })
    );
    authServiceMocks.verificarPerfilSesion.mockImplementation(function() {
      return api.get('/v1/auth/perfil').then(respuesta => respuesta.data.usuario);
    });
    api.defaults.adapter = async function(config) {
      const error = new Error('Sesión inválida');
      error.config = config;
      error.response = {
        status: 401,
        data: { mensaje: 'Usuario desactivado' },
        config
      };

      throw error;
    };
    contextoMocks.useCarrito.mockReturnValue({ cantidadTotal: 0 });
    contextoMocks.useCatalogo.mockReturnValue({ productos: [] });
    window.history.replaceState({}, '', '/');

    render(<App />);

    await waitFor(function() {
      expect(window.location.pathname).toBe('/login');
    });

    expect(sessionStorage.getItem('sonido_vivo_token')).toBeNull();
    expect(sessionStorage.getItem('sonido_vivo_usuario')).toBeNull();
  });

  it('reinicia el plazo si el usuario interactúa antes de los 12 minutos', async function() {
    vi.useFakeTimers();
    renderizarRutaProtegida('/', 'CLIENTE');

    await avanzarTiempo(11 * 60 * 1000);
    fireEvent.pointerDown(document.body);
    await avanzarTiempo(11 * 60 * 1000 + 59 * 1000);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await avanzarTiempo(1000);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('sincroniza la actividad entre pestañas de la misma cuenta', async function() {
    vi.useFakeTimers();
    const canales = [];
    class CanalActividadFalso {
      constructor(nombre) {
        this.nombre = nombre;
        this.onmessage = null;
        this.cerrado = false;
        canales.push(this);
      }

      postMessage() {}

      close() {
        this.cerrado = true;
      }
    }

    vi.stubGlobal('BroadcastChannel', CanalActividadFalso);
    renderizarRutaProtegida('/', 'CLIENTE');
    await avanzarTiempo(11 * 60 * 1000 + 59 * 1000);

    canales[0].onmessage({
      data: { type: 'activity', userId: '42' }
    });
    await avanzarTiempo(1000);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(canales[0].cerrado).toBe(false);
  });

  it('muestra la advertencia y la cuenta regresiva al minuto 12', async function() {
    vi.useFakeTimers();
    renderizarRutaProtegida('/', 'CLIENTE');

    await avanzarTiempo(12 * 60 * 1000);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '¿Sigues ahí?' })).toBeInTheDocument();
    expect(
      screen.getByText(/Tu sesión está a punto de cerrarse por inactividad/)
    ).toBeInTheDocument();
    expect(screen.getByText('02:00')).toBeInTheDocument();
  });

  it('continúa solo tras validar el JWT y el perfil, y reinicia el plazo', async function() {
    vi.useFakeTimers();
    authServiceMocks.verificarPerfilSesion.mockResolvedValue({
      id: 42,
      rol: 'CLIENTE'
    });
    renderizarRutaProtegida('/', 'CLIENTE');

    await avanzarTiempo(12 * 60 * 1000);
    const comprobacionesAntesDeContinuar =
      authServiceMocks.verificarPerfilSesion.mock.calls.length;
    fireEvent.click(
      screen.getByRole('button', { name: 'Sí, continuar en Sonido Vivo' })
    );

    await act(async function() {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(sessionStorage.getItem('sonido_vivo_token')).not.toBeNull();
    expect(authServiceMocks.verificarPerfilSesion.mock.calls.length)
      .toBeGreaterThan(comprobacionesAntesDeContinuar);
    await avanzarTiempo(500);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(authServiceMocks.verificarPerfilSesion).toHaveBeenCalled();

    await avanzarTiempo(11 * 60 * 1000 + 59 * 1000);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await avanzarTiempo(1000);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('cierra automáticamente la sesión al completar los 14 minutos', async function() {
    vi.useFakeTimers();
    renderizarRutaProtegida('/', 'CLIENTE');

    await avanzarTiempo(14 * 60 * 1000);

    expect(sessionStorage.getItem('sonido_vivo_token')).toBeNull();
    expect(sessionStorage.getItem('sonido_vivo_usuario')).toBeNull();
    expect(window.location.pathname).toBe('/login');
  });

  it('permite cerrar la sesión manualmente desde la advertencia', async function() {
    vi.useFakeTimers();
    renderizarRutaProtegida('/', 'CLIENTE');

    await avanzarTiempo(12 * 60 * 1000);
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(sessionStorage.getItem('sonido_vivo_token')).toBeNull();
    expect(sessionStorage.getItem('sonido_vivo_usuario')).toBeNull();
    expect(window.location.pathname).toBe('/login');
    await avanzarTiempo(500);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('prioriza la expiración del JWT si vence antes de los 14 minutos', async function() {
    vi.useFakeTimers();
    const expiracion = Math.floor(Date.now() / 1000) + 13 * 60;
    renderizarRutaProtegida('/', 'CLIENTE', expiracion);

    await avanzarTiempo(13 * 60 * 1000);

    expect(sessionStorage.getItem('sonido_vivo_token')).toBeNull();
    expect(sessionStorage.getItem('sonido_vivo_usuario')).toBeNull();
    expect(window.location.pathname).toBe('/login');
  });

  it('cierra la sesión durante la cuenta regresiva cuando el backend responde 401', async function() {
    vi.useFakeTimers();
    let usuarioDesactivado = false;
    authServiceMocks.verificarPerfilSesion.mockImplementation(function() {
      return api.get('/v1/auth/perfil').then(function(respuesta) {
        return respuesta.data.usuario;
      });
    });
    api.defaults.adapter = async function(config) {
      if (usuarioDesactivado) {
        const error = new Error('Usuario desactivado');
        error.config = config;
        error.response = {
          status: 401,
          data: { mensaje: 'Usuario desactivado' },
          config
        };
        throw error;
      }

      return {
        status: 200,
        data: { usuario: { id: 42, rol: 'CLIENTE' } },
        headers: {},
        config
      };
    };
    renderizarRutaProtegida('/', 'CLIENTE');
    await avanzarTiempo(12 * 60 * 1000);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    usuarioDesactivado = true;
    window.dispatchEvent(new Event('focus'));
    await act(async function() {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(sessionStorage.getItem('sonido_vivo_token')).toBeNull();
    expect(sessionStorage.getItem('sonido_vivo_usuario')).toBeNull();
    expect(window.location.pathname).toBe('/login');
    await avanzarTiempo(500);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('detiene los temporizadores de inactividad al cerrar sesión', async function() {
    vi.useFakeTimers();
    const canales = [];
    class CanalActividadFalso {
      constructor() {
        this.onmessage = null;
        this.cerrado = false;
        canales.push(this);
      }

      postMessage() {}

      close() {
        this.cerrado = true;
      }
    }

    vi.stubGlobal('BroadcastChannel', CanalActividadFalso);
    renderizarRutaProtegida('/admin', 'ADMINISTRADOR');

    await act(async function() {
      await Promise.resolve();
      await Promise.resolve();
    });
    screen.getByRole('button', { name: /Mi cuenta/ });
    fireEvent.click(screen.getByRole('button', { name: /Mi cuenta/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(canales[0].cerrado).toBe(true);
    await avanzarTiempo(14 * 60 * 1000);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(sessionStorage.getItem('sonido_vivo_token')).toBeNull();
  });

  it.each([
    ['ADMINISTRADOR', '/admin'],
    ['VENDEDOR', '/vendedor'],
    ['CLIENTE', '/']
  ])('muestra la advertencia para el rol %s', async function(rol, ruta) {
    vi.useFakeTimers();
    renderizarRutaProtegida(ruta, rol);

    await avanzarTiempo(12 * 60 * 1000);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Sí, continuar en Sonido Vivo' })
    ).toBeInTheDocument();
  });

  it('permite que un vendedor autenticado acceda a su panel', async function() {
    renderizarRutaProtegida('/vendedor', 'VENDEDOR');

    expect(
      await screen.findByRole('heading', { name: 'Panel del Vendedor' })
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/vendedor');
  });

  it.each([
    '/vendedor/hola',
    '/admin/cualquier-cosa',
    '/catalogo/admin',
    '/ruta-inexistente'
  ])('redirige la URL no definida %s al inicio', async function(ruta) {
    renderizarRutaProtegida(ruta, null);

    await waitFor(function() {
      expect(window.location.pathname).toBe('/');
    });

    expect(
      screen.getByRole('heading', { name: 'Tu sueño de músico comienza aquí' })
    ).toBeInTheDocument();
    expect(screen.queryByText('Inicia sesión para continuar')).not.toBeInTheDocument();
  });
});
