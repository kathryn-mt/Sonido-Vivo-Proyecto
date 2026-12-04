
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./api', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn()
  }
}));

import api from './api';
import {
  crearPagoMercadoPago,
  consultarEstadoPago
} from './pagoService';

describe('Servicio Mercado Pago', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('crea un checkout para un pedido válido', async () => {
    api.post.mockResolvedValue({
      status: 201,
      data: {
        pago: {
          id: 'ORD123',
          checkout_url: 'https://www.mercadopago.cl/checkout',
          estado_pago: 'en_proceso'
        }
      }
    });

    const resultado = await crearPagoMercadoPago(5);

    expect(api.post).toHaveBeenCalledWith('/v1/pagos', {
      idPedido: 5
    });

    expect(resultado.pendiente).toBe(false);
    expect(resultado.id).toBe('ORD123');
    expect(resultado.estado_pago).toBe('en_proceso');
  });

  it('reconoce cuando el checkout está en preparación', async () => {
    api.post.mockResolvedValue({
      status: 202,
      data: {
        mensaje: 'La orden está siendo preparada'
      }
    });

    const resultado = await crearPagoMercadoPago(5);

    expect(resultado.pendiente).toBe(true);
  });

  it('rechaza un identificador de pedido inválido', async () => {
    await expect(
      crearPagoMercadoPago(0)
    ).rejects.toThrow('ID de pedido no válido');

    expect(api.post).not.toHaveBeenCalled();
  });

  it('rechaza una respuesta sin enlace de checkout', async () => {
    api.post.mockResolvedValue({
      status: 201,
      data: {
        pago: {
          id: 'ORD123'
        }
      }
    });

    await expect(
      crearPagoMercadoPago(5)
    ).rejects.toThrow(
      'Mercado Pago no devolvió un enlace de pago válido'
    );
  });

  it('consulta el estado de pago del pedido', async () => {
    api.get.mockResolvedValue({
      data: {
        idPedido: 5,
        estado_pago: 'aprobado',
        verificado: true
      }
    });

    const resultado = await consultarEstadoPago(5);

    expect(api.get).toHaveBeenCalledWith(
      '/v1/pagos/5/estado'
    );

    expect(resultado.estado_pago).toBe('aprobado');
    expect(resultado.verificado).toBe(true);
  });
});
