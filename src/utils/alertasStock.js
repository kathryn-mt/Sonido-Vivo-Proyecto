
// ==========================================
// ALERTAS DE STOCK - SONIDO VIVO
// ==========================================

// Umbral configurable del inventario.
export const UMBRAL_STOCK_CRITICO = 5;

// ==========================================
// CLASIFICAR STOCK
// ==========================================

export function obtenerEstadoStock(stock) {
  const cantidad =
    typeof stock === 'number'
      ? stock
      : typeof stock === 'string' && stock.trim() !== ''
        ? Number(stock)
        : NaN;

  // Validar valores incorrectos.
  if (
    !Number.isFinite(cantidad) ||
    !Number.isInteger(cantidad) ||
    cantidad < 0
  ) {
    return {
      texto: 'Stock no disponible',
      variante: 'secondary',
      critico: false
    };
  }

  // Producto sin unidades.
  if (cantidad === 0) {
    return {
      texto: 'Agotado',
      variante: 'danger',
      critico: true
    };
  }

  // Producto con pocas unidades.
  if (cantidad <= UMBRAL_STOCK_CRITICO) {
    return {
      texto: 'Stock crítico',
      variante: 'warning',
      critico: true
    };
  }

  // Stock suficiente.
  return {
    texto: 'Disponible',
    variante: 'success',
    critico: false
  };
}

// ==========================================
// OBTENER PRODUCTOS CON STOCK CRÍTICO
// ==========================================

export function obtenerProductosStockCritico(productos) {
  if (!Array.isArray(productos)) {
    return [];
  }

  return productos.filter(function (producto) {
    return obtenerEstadoStock(producto.stock).critico;
  });
}
