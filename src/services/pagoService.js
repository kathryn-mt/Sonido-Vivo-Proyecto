'use strict';

import api from './api';

// ==========================================
// VALIDAR IDENTIFICADOR DEL PEDIDO
// ==========================================

function validarIdPedido(idPedido) {
    const id = Number(idPedido);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new Error('ID de pedido no válido');
    }

    return id;
}

// ==========================================
// CREAR O RECUPERAR CHECKOUT
// ==========================================

export async function crearPagoMercadoPago(idPedido) {
    const id = validarIdPedido(idPedido);

    try {
        const respuesta = await api.post('/v1/pagos', {
            idPedido: id
        });

        if (respuesta.status === 202) {
            return {
                pendiente: true,
                mensaje: respuesta.data.mensaje
            };
        }

        const pago = respuesta.data?.pago;

        if (
            !pago ||
            typeof pago.checkout_url !== 'string' ||
            !pago.checkout_url.startsWith('https://')
        ) {
            throw new Error(
                'Mercado Pago no devolvió un enlace de pago válido'
            );
        }

        return {
            pendiente: false,
            id: pago.id,
            checkout_url: pago.checkout_url,
            estado_pago: pago.estado_pago
        };

    } catch (error) {
        throw new Error(
            error.response?.data?.mensaje ||
            error.message ||
            'No fue posible iniciar el pago'
        );
    }
}

// ==========================================
// CONSULTAR ESTADO DEL PAGO
// ==========================================

export async function consultarEstadoPago(idPedido) {
    const id = validarIdPedido(idPedido);

    try {
        const respuesta = await api.get(
            `/v1/pagos/${id}/estado`
        );

        return respuesta.data;

    } catch (error) {
        throw new Error(
            error.response?.data?.mensaje ||
            error.message ||
            'No fue posible consultar el estado del pago'
        );
    }
}
