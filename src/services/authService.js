import api from './api';
import { crearUsuarioDTO } from '../dto/usuario.dto';
import {
    limpiarSesion,
    SESSION_UPDATED_EVENT,
    TOKEN_KEY,
    USER_KEY
} from './authSession';

function normalizarRUN(run) {

    const runSinFormato = String(run || '')
        .replace(/\./g, '')
        .replace(/\s/g, '')
        .replace(/-/g, '')
        .toUpperCase();

    return runSinFormato;
}

function guardarSesion(datos) {

    if (!datos.token || !datos.usuario) {
        throw new Error(
            'La respuesta del servidor no contiene los datos de autenticación'
        );
    }

    const usuario = crearUsuarioDTO(datos.usuario);

    sessionStorage.setItem(
        TOKEN_KEY,
        datos.token
    );

    sessionStorage.setItem(
        USER_KEY,
        JSON.stringify(usuario)
    );
    window.dispatchEvent(new Event(SESSION_UPDATED_EVENT));

    return {
        mensaje: datos.mensaje,
        usuario: usuario
    };
}

// ==========================================
// INICIAR SESIÓN
// ==========================================

export async function iniciarSesion(datosCredenciales) {

    try {

        const respuesta = await api.post(
            '/v1/auth/login',
            {
                email: datosCredenciales.email.trim(),
                password: datosCredenciales.password
            }
        );

        const datos = respuesta.data;

        return guardarSesion(datos);

    } catch (error) {

        const mensaje =
            error.response?.data?.mensaje ||
            error.message ||
            'No fue posible iniciar sesión';

        throw new Error(mensaje);
    }
}

export async function iniciarSesionPersonal(datosCredenciales) {

    try {

        const respuesta = await api.post(
            '/v1/auth/login-personal',
            {
                run: normalizarRUN(datosCredenciales.run),
                password: datosCredenciales.password
            }
        );

        const datos = respuesta.data;

        return guardarSesion(datos);

    } catch (error) {

        const mensaje =
            error.response?.data?.mensaje ||
            error.message ||
            'No fue posible iniciar sesión';

        throw new Error(mensaje);
    }
}

export async function cambiarPassword(passwordActual, passwordNueva) {

    try {

        const respuesta = await api.patch(
            '/v1/auth/cambiar-password',
            {
                passwordActual: passwordActual,
                passwordNueva: passwordNueva
            }
        );

        return respuesta.data.mensaje;

    } catch (error) {

        const mensaje =
            error.response?.data?.mensaje ||
            error.message ||
            'No fue posible cambiar la contraseña';

        throw new Error(mensaje);
    }
}

export async function verificarPerfilSesion() {
    const respuesta = await api.get('/v1/auth/perfil');
    const usuario = respuesta.data?.usuario;

    if (
        !usuario ||
        typeof usuario !== 'object' ||
        Array.isArray(usuario) ||
        usuario.id === undefined ||
        usuario.id === null ||
        (typeof usuario.id !== 'string' && typeof usuario.id !== 'number') ||
        typeof usuario.rol !== 'string' ||
        !usuario.rol.trim()
    ) {
        throw new Error('La respuesta del servidor no contiene un perfil válido.');
    }

    return usuario;
}

// ==========================================
// OBTENER TOKEN
// ==========================================

export function obtenerToken() {

    return sessionStorage.getItem(TOKEN_KEY);
}

// ==========================================
// OBTENER USUARIO AUTENTICADO
// ==========================================

export function obtenerUsuario() {

    const usuario = sessionStorage.getItem(USER_KEY);

    if (!usuario) {
        return null;
    }

    try {
        return JSON.parse(usuario);
    } catch {
        return null;
    }
}

// ==========================================
// COMPROBAR SESIÓN
// ==========================================

export function estaAutenticado() {

    const token = obtenerToken();

    if (!token || !tokenTieneExpiracionValida(token)) {
        if (token) cerrarSesion();
        return false;
    }

    return true;
}

export function obtenerExpiracionToken(token = obtenerToken()) {
    if (!token) {
        return null;
    }

    const segmentos = token.split('.');

    if (
        segmentos.length !== 3 ||
        segmentos.some(segmento => !segmento || segmento.length % 4 === 1)
    ) {
        return null;
    }

    const encabezado = decodificarSegmentoJWT(segmentos[0]);
    const declaraciones = decodificarSegmentoJWT(segmentos[1]);

    if (
        !encabezado ||
        typeof encabezado !== 'object' ||
        Array.isArray(encabezado) ||
        !declaraciones ||
        typeof declaraciones !== 'object' ||
        Array.isArray(declaraciones) ||
        typeof declaraciones.exp !== 'number' ||
        !Number.isFinite(declaraciones.exp)
    ) {
        return null;
    }

    const expiracion = declaraciones.exp * 1000;

    return Number.isFinite(expiracion) ? expiracion : null;
}

function decodificarSegmentoJWT(segmento) {
    if (!/^[A-Za-z0-9_-]+$/.test(segmento)) {
        return null;
    }

    const base64 = segmento
        .replace(/-/g, '+')
        .replace(/_/g, '/')
        .padEnd(Math.ceil(segmento.length / 4) * 4, '=');

    try {
        return JSON.parse(atob(base64));
    } catch {
        return null;
    }
}

function tokenTieneExpiracionValida(token) {
    const expiracion = obtenerExpiracionToken(token);
    return expiracion !== null && expiracion > Date.now();
}

// ==========================================
// CERRAR SESIÓN
// ==========================================

export function cerrarSesion() {

    limpiarSesion();
}