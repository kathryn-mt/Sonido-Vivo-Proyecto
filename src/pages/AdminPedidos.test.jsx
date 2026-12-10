// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within
} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';

const pedidoServiceMocks = vi.hoisted(function() {
  return {
    listarPedidos: vi.fn(),
    obtenerPedidoPorId: vi.fn(),
    actualizarEstadoPedido: vi.fn()
  };
});

vi.mock('../services/pedidoService.js', function() {
  return pedidoServiceMocks;
});

import AdminPedidos from './AdminPedidos.jsx';

function crearPedido(estado) {
  return {
    id_pedido: 100,
    codigo_pedido: 'SV-TEST-001',
    id_usuario: 7,
    fecha_pedido: '2026-12-10T12:00:00Z',
    total_clp: 50000,
    estado
  };
}

function renderizar() {
  return render(
    <MemoryRouter>
      <AdminPedidos />
    </MemoryRouter>
  );
}

async function obtenerEstados() {
  const control = await screen.findByRole('combobox', {
    name: 'Estado del pedido SV-TEST-001'
  });
  return within(control).getAllByRole('option').map((opcion) => opcion.textContent);
}

describe('Administración de pedidos', function() {
  beforeEach(function() {
    pedidoServiceMocks.listarPedidos.mockResolvedValue([crearPedido('Pendiente')]);
    pedidoServiceMocks.obtenerPedidoPorId.mockResolvedValue({});
    pedidoServiceMocks.actualizarEstadoPedido.mockResolvedValue({});
  });

  afterEach(function() {
    cleanup();
    vi.clearAllMocks();
  });

  it.each([
    ['Pendiente', ['Pendiente', 'Cancelado']],
    ['Confirmado', ['Confirmado', 'En preparación', 'Cancelado']],
    ['En preparación', ['En preparación', 'Enviado', 'Cancelado']],
    ['Enviado', ['Enviado', 'Entregado']],
    ['Entregado', ['Entregado']],
    ['Cancelado', ['Cancelado']]
  ])('solo muestra las transiciones válidas desde %s', async function(estado, esperados) {
    pedidoServiceMocks.listarPedidos.mockResolvedValue([crearPedido(estado)]);
    renderizar();

    expect(await obtenerEstados()).toEqual(esperados);
  });

  it('explica que Pendiente espera la aprobación de pago antes de avanzar', async function() {
    renderizar();

    expect(await screen.findByText(
      'El pago debe aprobarse primero; entonces el pedido pasará automáticamente a Confirmado.'
    )).toBeInTheDocument();
  });

  it('permite continuar desde Confirmado a En preparación y recarga el estado', async function() {
    pedidoServiceMocks.listarPedidos
      .mockResolvedValueOnce([crearPedido('Confirmado')])
      .mockResolvedValueOnce([crearPedido('En preparación')]);
    renderizar();
    const control = await screen.findByRole('combobox', {
      name: 'Estado del pedido SV-TEST-001'
    });

    fireEvent.change(control, { target: { value: 'En preparación' } });

    expect(pedidoServiceMocks.actualizarEstadoPedido)
      .toHaveBeenCalledWith(100, 'En preparación');
    expect(await screen.findByRole('status')).toHaveTextContent(
      'El pedido 100 se actualizó correctamente.'
    );
    expect(await screen.findByRole('combobox', {
      name: 'Estado del pedido SV-TEST-001'
    })).toHaveValue('En preparación');
  });

  it('mantiene el estado guardado y avisa si falla la recarga de pedidos', async function() {
    pedidoServiceMocks.listarPedidos
      .mockResolvedValueOnce([crearPedido('Confirmado')])
      .mockRejectedValueOnce(new Error('Servicio temporalmente no disponible'));
    renderizar();
    const control = await screen.findByRole('combobox', {
      name: 'Estado del pedido SV-TEST-001'
    });

    fireEvent.change(control, { target: { value: 'En preparación' } });

    expect(await screen.findByRole('status')).toHaveTextContent(
      'El pedido 100 se actualizó correctamente.'
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El cambio del pedido 100 se guardó, pero no se pudo actualizar la lista: ' +
      'Servicio temporalmente no disponible'
    );
    expect(screen.getByRole('combobox', {
      name: 'Estado del pedido SV-TEST-001'
    })).toHaveValue('En preparación');
    expect(pedidoServiceMocks.actualizarEstadoPedido)
      .toHaveBeenCalledWith(100, 'En preparación');
  });

  it('muestra el conflicto que devuelve el backend sin ocultarlo', async function() {
    pedidoServiceMocks.actualizarEstadoPedido.mockRejectedValue(
      new Error('El pedido ya tiene ese estado')
    );
    renderizar();
    const control = await screen.findByRole('combobox', {
      name: 'Estado del pedido SV-TEST-001'
    });

    fireEvent.change(control, { target: { value: 'Cancelado' } });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El pedido ya tiene ese estado'
    );
    expect(pedidoServiceMocks.listarPedidos).toHaveBeenCalledOnce();
  });
});
