// @vitest-environment jsdom

import {
  describe,
  it,
  expect,
  vi,
  beforeEach
} from 'vitest';

import api from './api';

import {
  registrarPedidoConStock,
  listarPedidos,
  obtenerPedidoPorId,
  actualizarEstadoPedido
} from './pedidoService';

// Simular Axios sin conectarse a la API real
vi.mock('./api', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    patch: vi.fn()
  }
}));

describe('Servicio de pedidos', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('registra un pedido mediante la API', async () => {
    const datos = {
      productos: [
        { id: 1, nombre: 'Guitarra', precio: 10000, cantidad: 2 }
      ],
      entrega: { tipo: 'retiro' }
    };

    const pedido = {
      id: 10,
      codigo_pedido: 'SV-001',
      estado: 'Pendiente',
      totalProductos: 20000
    };

    api.post.mockResolvedValue({
      data: { pedido }
    });

    const resultado = await registrarPedidoConStock(datos);

    expect(api.post).toHaveBeenCalledWith(
      '/v1/pedidos',
      {
        productos: [{ id: 1, cantidad: 2 }],
        entrega: { tipo: 'retiro' }
      }
    );

    expect(resultado).toEqual(pedido);
  });

  it('informa cuando el stock es insuficiente', async () => {
    api.post.mockRejectedValue({
      response: {
        status: 409,
        data: {
          mensaje: 'Stock insuficiente'
        }
      }
    });

    await expect(
      registrarPedidoConStock({
        productos: [{ id: 1, cantidad: 5 }],
        entrega: { tipo: 'retiro' }
      })
    ).rejects.toThrow('Stock insuficiente');
  });

  it('consulta los pedidos mediante la API', async () => {
    const pedidos = [
      { id_pedido: 10, estado: 'Pendiente' }
    ];

    api.get.mockResolvedValue({
      data: pedidos
    });

    const resultado = await listarPedidos();

    expect(api.get).toHaveBeenCalledWith('/v1/pedidos');
    expect(resultado).toEqual(pedidos);
  });

  it('consulta el detalle de un pedido', async () => {
    const pedido = {
      id: 10,
      codigo_pedido: 'SV-001'
    };

    api.get.mockResolvedValue({
      data: pedido
    });

    const resultado = await obtenerPedidoPorId(10);

    expect(api.get).toHaveBeenCalledWith('/v1/pedidos/10');
    expect(resultado).toEqual(pedido);
  });

  it('actualiza el estado mediante la API', async () => {
    api.patch.mockResolvedValue({
      data: {
        id: 10,
        estado: 'Enviado'
      }
    });

    const resultado = await actualizarEstadoPedido(
      10,
      'Enviado'
    );

    expect(api.patch).toHaveBeenCalledWith(
      '/v1/pedidos/10/estado',
      { estado: 'Enviado' }
    );

    expect(resultado.estado).toBe('Enviado');
  });
});
