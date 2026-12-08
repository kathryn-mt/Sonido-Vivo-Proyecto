import {
  describe,
  it,
  expect,
  vi,
  beforeEach
} from 'vitest';

import api from './api';

import {
  listarCategorias,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria
} from './categoriaService';

// ==========================================
// SIMULACION DE AXIOS
// ==========================================

vi.mock('./api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}));

// ==========================================
// PRUEBAS DEL SERVICIO DE CATEGORIAS
// ==========================================

describe('Servicio de categorías - Katy', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('lista categorías desde la API', async () => {
    const categorias = [
      {
        id_categoria: 1,
        nombre: 'Guitarras',
        descripcion: 'Instrumentos de cuerda'
      }
    ];

    api.get.mockResolvedValue({
      data: categorias
    });

    const resultado = await listarCategorias();

    expect(api.get).toHaveBeenCalledWith('/v1/categorias');
    expect(resultado).toEqual(categorias);
  });

  it('rechaza una respuesta que no sea una lista', async () => {
    api.get.mockResolvedValue({
      data: {}
    });

    await expect(
      listarCategorias()
    ).rejects.toThrow(
      'El servidor no devolvió una lista de categorías.'
    );
  });

  it('crea una categoría mediante POST', async () => {
    const datos = {
      nombre: 'Micrófonos',
      descripcion: 'Micrófonos profesionales'
    };

    api.post.mockResolvedValue({
      data: {
        id_categoria: 2,
        ...datos
      }
    });

    const resultado = await crearCategoria(datos);

    expect(api.post).toHaveBeenCalledWith(
      '/v1/categorias',
      datos
    );

    expect(resultado.nombre).toBe('Micrófonos');
  });

  it('actualiza una categoría mediante PUT', async () => {
    const datos = {
      nombre: 'Guitarras eléctricas',
      descripcion: 'Instrumentos eléctricos'
    };

    api.put.mockResolvedValue({
      data: {
        id_categoria: 1,
        ...datos
      }
    });

    const resultado = await actualizarCategoria(1, datos);

    expect(api.put).toHaveBeenCalledWith(
      '/v1/categorias/1',
      datos
    );

    expect(resultado.nombre).toBe('Guitarras eléctricas');
  });

  it('elimina una categoría mediante DELETE', async () => {
    api.delete.mockResolvedValue({
      data: {
        mensaje: 'Categoría eliminada'
      }
    });

    const resultado = await eliminarCategoria(1);

    expect(api.delete).toHaveBeenCalledWith(
      '/v1/categorias/1'
    );

    expect(resultado).toBe(true);
  });

  it('propaga el error cuando una categoría tiene productos', async () => {
    api.delete.mockRejectedValue({
      response: {
        status: 409,
        data: {
          mensaje: 'La categoría tiene productos asociados.'
        }
      }
    });

    await expect(
      eliminarCategoria(1)
    ).rejects.toMatchObject({
      response: {
        status: 409
      }
    });
  });
});
