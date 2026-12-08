import api from './api';

export async function listarCategorias() {
  const respuesta = await api.get('/v1/categorias');

  if (!Array.isArray(respuesta.data)) {
    throw new Error('El servidor no devolvió una lista de categorías.');
  }

  return respuesta.data;
}

export async function crearCategoria(datos) {
  const respuesta = await api.post('/v1/categorias', datos);
  return respuesta.data;
}

export async function actualizarCategoria(id, datos) {
  const respuesta = await api.put(`/v1/categorias/${id}`, datos);
  return respuesta.data;
}

export async function eliminarCategoria(id) {
  await api.delete(`/v1/categorias/${id}`);
  return true;
}
