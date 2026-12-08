// @vitest-environment jsdom

import {
  afterEach,
  describe,
  expect,
  it
} from 'vitest';

import {
  cleanup,
  render,
  screen
} from '@testing-library/react';

import '@testing-library/jest-dom/vitest';

import AlertaStock from './AlertaStock';

// ==========================================
// DATOS DE PRUEBA
// ==========================================

function crearProducto(overrides = {}) {
  return {
    id: 1,
    nombre: 'Guitarra eléctrica',
    stock: 3,
    ...overrides
  };
}

// ==========================================
// PRUEBAS DE ALERTAS DE INVENTARIO
// ==========================================

describe('Alertas de stock - Sonido Vivo', () => {

  afterEach(() => {
    cleanup();
  });

  // ----------------------------------------
  // PRODUCTO CON STOCK CRÍTICO
  // ----------------------------------------

  it('muestra una alerta cuando existe un producto crítico', () => {
    render(
      <AlertaStock
        productos={[
          crearProducto()
        ]}
      />
    );

    expect(
      screen.getByRole('alert')
    ).toBeInTheDocument();

    expect(
      screen.getByText('Atención: stock crítico')
    ).toBeInTheDocument();

    expect(
      screen.getByText('Hay 1 producto que necesita revisión.')
    ).toBeInTheDocument();

    expect(
      screen.getByText('Guitarra eléctrica: 3 unidades')
    ).toBeInTheDocument();
  });

  // ----------------------------------------
  // VARIOS PRODUCTOS CRÍTICOS
  // ----------------------------------------

  it('muestra correctamente varios productos críticos', () => {
    render(
      <AlertaStock
        productos={[
          crearProducto({
            id: 1,
            nombre: 'Guitarra',
            stock: 0
          }),
          crearProducto({
            id: 2,
            nombre: 'Bajo',
            stock: 2
          })
        ]}
      />
    );

    expect(
      screen.getByText('Hay 2 productos que necesitan revisión.')
    ).toBeInTheDocument();

    expect(
      screen.getByText('Guitarra: 0 unidades')
    ).toBeInTheDocument();

    expect(
      screen.getByText('Bajo: 2 unidades')
    ).toBeInTheDocument();
  });

  // ----------------------------------------
  // PRODUCTOS CON STOCK SUFICIENTE
  // ----------------------------------------

  it('no muestra alertas cuando todos los productos tienen stock suficiente', () => {
    render(
      <AlertaStock
        productos={[
          crearProducto({
            id: 1,
            stock: 15
          }),
          crearProducto({
            id: 2,
            stock: 20
          })
        ]}
      />
    );

    expect(
      screen.queryByRole('alert')
    ).not.toBeInTheDocument();
  });

  // ----------------------------------------
  // INVENTARIO VACÍO
  // ----------------------------------------

  it('no muestra alertas cuando no existen productos', () => {
    render(
      <AlertaStock productos={[]} />
    );

    expect(
      screen.queryByRole('alert')
    ).not.toBeInTheDocument();
  });

  // ----------------------------------------
  // DATOS INVÁLIDOS
  // ----------------------------------------

  it('no muestra alertas cuando recibe datos inválidos', () => {
    render(
      <AlertaStock productos={null} />
    );

    expect(
      screen.queryByRole('alert')
    ).not.toBeInTheDocument();
  });

});
