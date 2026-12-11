// @vitest-environment jsdom

import {
  describe,
  it,
  expect,
  vi,
  afterEach
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  cleanup
} from '@testing-library/react';

import '@testing-library/jest-dom/vitest';

import MisPedidos from './MisPedidos.jsx';

import {
  listarPedidos,
  obtenerPedidoPorId
} from '../services/pedidoService';

// Simular las consultas al backend
vi.mock('../services/pedidoService', () => ({
  listarPedidos: vi.fn(),
  obtenerPedidoPorId: vi.fn()
}));

describe('Consulta de pedidos', () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('encuentra un pedido del cliente autenticado', async () => {
    listarPedidos.mockResolvedValue([
      {
        id_pedido: 10,
        codigo_pedido: 'SV-123',
        estado: 'Pendiente'
      }
    ]);

    obtenerPedidoPorId.mockResolvedValue({
      id: 10,
      codigo_pedido: 'SV-123',
      fecha: '2026-10-20T18:00:00.000Z',
      estado: 'Pendiente',
      entrega: {
        tipo: 'retiro'
      },
      productos: [
        {
          id: 1,
          nombre: 'Guitarra Yamaha',
          cantidad: 1,
          subtotal: 10000
        }
      ],
      totalProductos: 10000,
      historial: [
        {
          id: 1,
          estadoAnterior: null,
          estadoNuevo: 'Pendiente',
          idUsuarioResponsable: 7,
          fechaCambio: '2026-12-10T12:00:00.000Z'
        }
      ]
    });

    render(<MisPedidos />);

    fireEvent.change(
      screen.getByPlaceholderText('Ejemplo: SV-...'),
      {
        target: { value: 'SV-123' }
      }
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Buscar pedido'
      })
    );

    expect(
      await screen.findByText('Detalles del pedido')
    ).toBeInTheDocument();

    expect(listarPedidos).toHaveBeenCalledTimes(1);
    expect(obtenerPedidoPorId).toHaveBeenCalledWith(10);

    expect(
      screen.getByText('Guitarra Yamaha')
    ).toBeInTheDocument();

    expect(
      screen.getByText('Historial del pedido')
    ).toBeInTheDocument();

    expect(
      screen.getByText('Estado inicial')
    ).toBeInTheDocument();
  });

  it('informa cuando el pedido no pertenece a la cuenta', async () => {
    listarPedidos.mockResolvedValue([]);

    render(<MisPedidos />);

    fireEvent.change(
      screen.getByPlaceholderText('Ejemplo: SV-...'),
      {
        target: { value: 'SV-999' }
      }
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Buscar pedido'
      })
    );

    expect(
      await screen.findByText(
        'No encontramos ese pedido en tu cuenta.'
      )
    ).toBeInTheDocument();

    expect(obtenerPedidoPorId).not.toHaveBeenCalled();
  });
});
