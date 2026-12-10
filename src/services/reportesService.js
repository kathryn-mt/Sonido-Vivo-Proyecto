import api from './api';

function obtenerMensajeError(error, mensajePredeterminado) {
    if (error.response?.status === 401) {
        return 'Tu sesión ya no es válida. Inicia sesión nuevamente.';
    }

    if (error.response?.status === 403) {
        return error.response.data?.mensaje ||
            'No tienes permisos para consultar los reportes administrativos.';
    }

    return error.response?.data?.mensaje ||
        error.message ||
        mensajePredeterminado;
}

async function consultarReporte(solicitud, mensajePredeterminado) {
    try {
        const respuesta = await solicitud();
        return respuesta.data;
    } catch (error) {
        throw new Error(obtenerMensajeError(error, mensajePredeterminado));
    }
}

export async function obtenerResumenAdministrativo() {
    return consultarReporte(
        () => api.get('/v1/reportes/resumen'),
        'No fue posible obtener el resumen administrativo.'
    );
}

export async function obtenerVentasPorPeriodo(fechaInicio, fechaFin, agrupacion) {
    return consultarReporte(
        () => api.get('/v1/reportes/ventas', {
            params: {
                fecha_inicio: fechaInicio,
                fecha_fin: fechaFin,
                agrupacion
            }
        }),
        'No fue posible obtener las ventas del período seleccionado.'
    );
}

export async function obtenerResumenPagos() {
    return consultarReporte(
        () => api.get('/v1/reportes/pagos'),
        'No fue posible obtener el resumen de pagos.'
    );
}

export async function obtenerProductosMasVendidos() {
    return consultarReporte(
        () => api.get('/v1/reportes/ventas/productos'),
        'No fue posible obtener los productos más vendidos.'
    );
}
