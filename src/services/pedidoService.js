import api from './api';

// ==========================================
// LISTAR PEDIDOS
// ==========================================

export async function listarPedidos() {
  try {
    const respuesta = await api.get('/v1/pedidos');

    return respuesta.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.mensaje ||
      error.message ||
      'No fue posible consultar los pedidos.'
    );
  }
}

// ==========================================
// ACTUALIZAR ESTADO DE PEDIDO
// ==========================================

export async function actualizarEstadoPedido(id, nuevoEstado) {
  try {
    const respuesta = await api.patch(
      `/v1/pedidos/${id}/estado`,
      {
        estado: nuevoEstado
      }
    );

    return respuesta.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.mensaje ||
      error.message ||
      'No fue posible actualizar el estado del pedido.'
    );
  }
}

export async function registrarPedidoConStock(datos) {
  try {
    const respuesta = await api.post('/v1/pedidos', {
      productos: datos.productos.map(producto => ({
        id: producto.id,
        cantidad: producto.cantidad
      })),
      entrega: datos.entrega
    });

    return respuesta.data.pedido;

  } catch (error) {
    throw new Error(
      error.response?.data?.mensaje ||
      error.message ||
      'No fue posible registrar el pedido.'
    );
  }
}

// ==========================================
// CONSULTAR PEDIDO POR ID
// ==========================================

export async function obtenerPedidoPorId(id) {
  try {
    const respuesta = await api.get(`/v1/pedidos/${id}`);

    return respuesta.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.mensaje ||
      error.message ||
      'No fue posible consultar el pedido.'
    );
  }
}
