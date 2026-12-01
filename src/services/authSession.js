export const TOKEN_KEY = 'sonido_vivo_token';
export const USER_KEY = 'sonido_vivo_usuario';
export const SESSION_EXPIRED_EVENT = 'sonido-vivo:session-expired';

export function limpiarSesion() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

export function expirarSesion() {
  limpiarSesion();
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

export const SESSION_UPDATED_EVENT = 'sonido-vivo:session-updated';

export function actualizarUsuarioSesion(usuarioActualizado) {
  const datosGuardados = sessionStorage.getItem(USER_KEY);

  if (!datosGuardados || !usuarioActualizado) {
    return;
  }

  let usuarioActual;

  try {
    usuarioActual = JSON.parse(datosGuardados);
  } catch {
    return;
  }

  if (String(usuarioActual.id) !== String(usuarioActualizado.id)) {
    return;
  }

  const nuevosDatos = Object.assign({}, usuarioActual, usuarioActualizado);

  sessionStorage.setItem(USER_KEY, JSON.stringify(nuevosDatos));

  window.dispatchEvent(new Event(SESSION_UPDATED_EVENT));
}

export function sincronizarPerfilAutenticado(perfilAutorizado) {
  const datosGuardados = sessionStorage.getItem(USER_KEY);
  let usuarioGuardado = null;

  if (datosGuardados) {
    try {
      usuarioGuardado = JSON.parse(datosGuardados);
    } catch {
      usuarioGuardado = null;
    }
  }

  const mismoUsuario =
    usuarioGuardado &&
    typeof usuarioGuardado === 'object' &&
    !Array.isArray(usuarioGuardado) &&
    String(usuarioGuardado.id) === String(perfilAutorizado.id);
  const usuarioActualizado = mismoUsuario
    ? Object.assign({}, usuarioGuardado, perfilAutorizado)
    : perfilAutorizado;

  sessionStorage.setItem(USER_KEY, JSON.stringify(usuarioActualizado));
  window.dispatchEvent(new Event(SESSION_UPDATED_EVENT));
}
