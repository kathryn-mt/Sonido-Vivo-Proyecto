// @vitest-environment jsdom

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import {
  cleanup,
  fireEvent,
  render,
  screen
} from '@testing-library/react';

import '@testing-library/jest-dom/vitest';

import TablaProductos from './TablaProductos';

// ==========================================
// DATOS DE PRUEBA
// ==========================================

function crearProducto(overrides = {}) {
  return {
    id: 1,
    codigo: 'GTR-001',
    nombre: 'Guitarra eléctrica',
    precio: 150000,
    stock: 10,
    ...overrides
  };
}

// ==========================================
// RENDERIZAR COMPONENTE
// ==========================================

function renderizar(productos = [], callbacks = {}) {
  const onEditar = callbacks.onEditar || vi.fn();
  const onEliminar = callbacks.onEliminar || vi.fn();

  render(
    <TablaProductos
      productos={productos}
      onEditar={onEditar}
      onEliminar={onEliminar}
    />
  );

  return {
    onEditar,
    onEliminar
  };
}

// ==========================================
// PRUEBAS DE TABLA DE PRODUCTOS
// ==========================================

describe('Tabla de productos - Sonido Vivo', () => {

  beforeEach(() => {
    sessionStorage.clear();

    sessionStorage.setItem(
      'sonido_vivo_usuario',
      JSON.stringify({
        id: 1,
        nombre: 'Administrador',
        rol: 'ADMINISTRADOR'
      })
    );
  });

  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  // ----------------------------------------
  // PERMISOS DEL ADMINISTRADOR
  // ----------------------------------------

  it('permite al administrador editar y eliminar productos', () => {
    const callbacks = renderizar([
      crearProducto()
    ]);

    expect(
      screen.getByRole('button', { name: 'Editar' })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: 'Eliminar' })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Editar' })
    );

    expect(callbacks.onEditar).toHaveBeenCalledWith(1);

    fireEvent.click(
      screen.getByRole('button', { name: 'Eliminar' })
    );

    expect(callbacks.onEliminar).toHaveBeenCalledWith(1);
  });

  // ----------------------------------------
  // PERMISOS DEL VENDEDOR
  // ----------------------------------------

  it('permite al vendedor editar pero no eliminar productos', () => {
    sessionStorage.setItem(
      'sonido_vivo_usuario',
      JSON.stringify({
        id: 2,
        nombre: 'Vendedor',
        rol: 'VENDEDOR'
      })
    );

    const callbacks = renderizar([
      crearProducto()
    ]);

    expect(
      screen.getByRole('button', { name: 'Editar' })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: 'Eliminar' })
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Editar' })
    );

    expect(callbacks.onEditar).toHaveBeenCalledWith(1);

    expect(callbacks.onEliminar).not.toHaveBeenCalled();
  });

  // ----------------------------------------
  // INFORMACIÓN DE PRODUCTOS
  // ----------------------------------------

  it('muestra correctamente los datos de los productos', () => {
    renderizar([
      crearProducto()
    ]);

    expect(
      screen.getByRole('cell', { name: 'GTR-001' })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('cell', { name: 'Guitarra eléctrica' })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('cell', { name: '10' })
    ).toBeInTheDocument();
  });

  // ----------------------------------------
  // ESTADOS DEL INVENTARIO
  // ----------------------------------------

  it('muestra correctamente los estados del stock', () => {
    renderizar([
      crearProducto({
        id: 1,
        nombre: 'Guitarra',
        stock: 0
      }),
      crearProducto({
        id: 2,
        nombre: 'Bajo',
        stock: 3
      }),
      crearProducto({
        id: 3,
        nombre: 'Teclado',
        stock: 20
      })
    ]);

    expect(
      screen.getByText('Agotado')
    ).toBeInTheDocument();

    expect(
      screen.getByText('Stock crítico')
    ).toBeInTheDocument();

    expect(
      screen.getByText('Disponible')
    ).toBeInTheDocument();
  });

  // ----------------------------------------
  // INVENTARIO VACÍO
  // ----------------------------------------

  it('muestra un mensaje cuando no existen productos', () => {
    renderizar([]);

    expect(
      screen.getByText('No hay productos registrados.')
    ).toBeInTheDocument();
  });

});
