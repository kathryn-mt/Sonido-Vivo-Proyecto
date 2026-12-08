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
  screen,
  waitFor
} from '@testing-library/react';

import '@testing-library/jest-dom/vitest';

// ==========================================
// 1. SIMULACIONES DE SERVICIOS Y CONTEXTO
// ==========================================

const mocks = vi.hoisted(() => ({
  listarCategorias: vi.fn(),
  crearCategoria: vi.fn(),
  actualizarCategoria: vi.fn(),
  eliminarCategoria: vi.fn(),
  refrescarProductos: vi.fn()
}));

vi.mock('../services/categoriaService', () => ({
  listarCategorias: mocks.listarCategorias,
  crearCategoria: mocks.crearCategoria,
  actualizarCategoria: mocks.actualizarCategoria,
  eliminarCategoria: mocks.eliminarCategoria
}));

vi.mock('../context/CatalogoContext', () => ({
  useCatalogo: () => ({
    refrescarProductos: mocks.refrescarProductos
  })
}));

import AdminCategorias from './AdminCategorias';

// ==========================================
// 2. DATOS DE PRUEBA
// ==========================================

const categoriaEjemplo = {
  id_categoria: 1,
  nombre: 'Guitarras',
  descripcion: 'Instrumentos de cuerda'
};

function renderizarPagina() {
  return render(<AdminCategorias />);
}

// ==========================================
// 3. CONFIGURACION
// ==========================================

describe('Administración de categorías - Katy', () => {
  beforeEach(() => {
    mocks.listarCategorias.mockResolvedValue([
      categoriaEjemplo
    ]);

    mocks.crearCategoria.mockResolvedValue({
      id_categoria: 2,
      nombre: 'Micrófonos',
      descripcion: 'Audio'
    });

    mocks.actualizarCategoria.mockResolvedValue({
      ...categoriaEjemplo,
      nombre: 'Guitarras eléctricas'
    });

    mocks.eliminarCategoria.mockResolvedValue(true);
    mocks.refrescarProductos.mockResolvedValue([]);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  // ==========================================
  // TEST 1. LISTAR CATEGORIAS
  // ==========================================

  it('muestra las categorías registradas', async () => {
    renderizarPagina();

    expect(
      await screen.findByRole('cell', { name: 'Guitarras' })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('cell', {
        name: 'Instrumentos de cuerda'
      })
    ).toBeInTheDocument();

    expect(mocks.listarCategorias).toHaveBeenCalledTimes(1);
  });

  // ==========================================
  // TEST 2. CREAR CATEGORIA
  // ==========================================

  it('permite crear una categoría', async () => {
    renderizarPagina();

    await screen.findByRole('cell', { name: 'Guitarras' });

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: '  Micrófonos  ' }
    });

    fireEvent.change(screen.getByLabelText('Descripción'), {
      target: { value: 'Audio' }
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Crear categoría' })
    );

    await waitFor(() => {
      expect(mocks.crearCategoria).toHaveBeenCalledWith({
        nombre: 'Micrófonos',
        descripcion: 'Audio'
      });
    });

    expect(
      await screen.findByText('Categoría creada correctamente.')
    ).toBeInTheDocument();

    expect(mocks.refrescarProductos).toHaveBeenCalled();
  });

  // ==========================================
  // TEST 3. EDITAR CATEGORIA
  // ==========================================

  it('permite editar una categoría', async () => {
    renderizarPagina();

    await screen.findByRole('cell', { name: 'Guitarras' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Editar' })
    );

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Guitarras eléctricas' }
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Guardar cambios' })
    );

    await waitFor(() => {
      expect(mocks.actualizarCategoria).toHaveBeenCalledWith(
        1,
        {
          nombre: 'Guitarras eléctricas',
          descripcion: 'Instrumentos de cuerda'
        }
      );
    });

    expect(
      await screen.findByText('Categoría actualizada correctamente.')
    ).toBeInTheDocument();
  });

  // ==========================================
  // TEST 4. CANCELAR ELIMINACION
  // ==========================================

  it('no elimina si el administrador cancela', async () => {
    vi.stubGlobal('confirm', vi.fn(() => false));

    renderizarPagina();

    await screen.findByRole('cell', { name: 'Guitarras' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Eliminar' })
    );

    expect(window.confirm).toHaveBeenCalled();
    expect(mocks.eliminarCategoria).not.toHaveBeenCalled();
  });

  // ==========================================
  // TEST 5. ELIMINAR CATEGORIA
  // ==========================================

  it('elimina una categoría con confirmación', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true));

    renderizarPagina();

    await screen.findByRole('cell', { name: 'Guitarras' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Eliminar' })
    );

    await waitFor(() => {
      expect(mocks.eliminarCategoria).toHaveBeenCalledWith(1);
    });

    expect(
      await screen.findByText('Categoría eliminada correctamente.')
    ).toBeInTheDocument();
  });

  // ==========================================
  // TEST 6. RESTRICCION POR PRODUCTOS
  // ==========================================

  it('muestra el error cuando una categoría tiene productos', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true));

    mocks.eliminarCategoria.mockRejectedValue({
      response: {
        status: 409,
        data: {
          mensaje: 'La categoría tiene productos asociados.'
        }
      }
    });

    renderizarPagina();

    await screen.findByRole('cell', { name: 'Guitarras' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Eliminar' })
    );

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent(
      'La categoría tiene productos asociados.'
    );

    expect(mocks.listarCategorias).toHaveBeenCalledTimes(1);
  });
});
