import {describe,it,expect} from 'vitest';

import {UMBRAL_STOCK_CRITICO,obtenerEstadoStock,obtenerProductosStockCritico} from './alertasStock';

// ==========================================
// PRUEBAS DE ALERTAS DE STOCK
// ==========================================

describe('Clasificación del inventario - Sonido Vivo', () => {

  it('identifica productos agotados', () => {
    const resultado = obtenerEstadoStock(0);

    expect(resultado.texto).toBe('Agotado');
    expect(resultado.variante).toBe('danger');
    expect(resultado.critico).toBe(true);
  });

  it('identifica productos con stock crítico', () => {
    const resultado = obtenerEstadoStock(3);

    expect(resultado.texto).toBe('Stock crítico');
    expect(resultado.variante).toBe('warning');
    expect(resultado.critico).toBe(true);
  });

  it('identifica el límite del stock crítico', () => {
    const resultado = obtenerEstadoStock(
      UMBRAL_STOCK_CRITICO
    );

    expect(resultado.texto).toBe('Stock crítico');
  });

  it('identifica productos disponibles', () => {
    const resultado = obtenerEstadoStock(10);

    expect(resultado.texto).toBe('Disponible');
    expect(resultado.variante).toBe('success');
    expect(resultado.critico).toBe(false);
  });

  it('acepta cantidades numéricas recibidas como texto', () => {
    expect(obtenerEstadoStock('5').texto)
      .toBe('Stock crítico');
  });

  it('rechaza valores inválidos', () => {
    const valores = [
      null,
      undefined,
      '',
      'abc',
      -1,
      2.5
    ];

    valores.forEach(function (valor) {
      expect(obtenerEstadoStock(valor).texto)
        .toBe('Stock no disponible');
    });
  });

  it('obtiene los productos agotados y críticos', () => {
    const productos = [
      { id: 1, nombre: 'Guitarra', stock: 0 },
      { id: 2, nombre: 'Bajo', stock: 3 },
      { id: 3, nombre: 'Teclado', stock: 20 }
    ];

    const resultado =
      obtenerProductosStockCritico(productos);

    expect(resultado).toHaveLength(2);
    expect(resultado.map(p => p.id)).toEqual([1, 2]);
  });

  it('devuelve una lista vacía cuando recibe datos inválidos', () => {
    expect(obtenerProductosStockCritico(null)).toEqual([]);
  });

});
