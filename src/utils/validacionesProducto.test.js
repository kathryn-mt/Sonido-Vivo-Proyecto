import {
  describe,
  it,
  expect
} from 'vitest';

import { validarProducto } from './validacionesProducto';


// PRUEBAS DE VALIDACIÓN DE PRODUCTOS - KATY


describe('Validaciones de productos - Katy', function () {

  // Producto válido utilizado en las pruebas
  function crearDatosValidos() {

    return {
      codigo: 'AUD-001',
      nombre: 'Parlante Bluetooth',
      marca: 'JBL',
      modelo: 'Flip 6',
      categoria: 'Audio',
      precio: 89990,
      stock: 10,
      descripcion: 'Parlante portátil Bluetooth'
    };
  }

 
  // PRODUCTO VÁLIDO


  it('acepta un producto con datos válidos', function () {

    const datos = crearDatosValidos();

    const errores = validarProducto(datos);

    expect(Object.keys(errores).length).toBe(0);
  });


  // CÓDIGO OBLIGATORIO


  it('rechaza un producto sin código', function () {

    const datos = crearDatosValidos();

    datos.codigo = '';

    const errores = validarProducto(datos);

    expect(errores.codigo).toBe('El código es obligatorio.');
  });

 
  // CÓDIGO DUPLICADO


  it('rechaza un código duplicado', function () {

    const datos = crearDatosValidos();

    const productosExistentes = [
      {
        id: 1,
        codigo: 'AUD-001'
      }
    ];

    const errores = validarProducto(
      datos,
      productosExistentes
    );

    expect(errores.codigo).toBe(
      'Este código ya está registrado.'
    );
  });

 
  // NOMBRE OBLIGATORIO


  it('rechaza un producto sin nombre', function () {

    const datos = crearDatosValidos();

    datos.nombre = '';

    const errores = validarProducto(datos);

    expect(errores.nombre).toBe('El nombre es obligatorio.');
  });

  // PRECIO NEGATIVO
 

  it('rechaza un precio negativo', function () {

    const datos = crearDatosValidos();

    datos.precio = -1000;

    const errores = validarProducto(datos);

    expect(errores.precio).toBe(
      'El precio debe ser un entero mayor que cero.'
    );
  });


  // PRECIO DECIMAL
 

  it('rechaza un precio decimal', function () {

    const datos = crearDatosValidos();

    datos.precio = 1500.50;

    const errores = validarProducto(datos);

    expect(errores.precio).toBeDefined();
  });


  // STOCK NEGATIVO


  it('rechaza un stock negativo', function () {

    const datos = crearDatosValidos();

    datos.stock = -5;

    const errores = validarProducto(datos);

    expect(errores.stock).toBe(
      'El stock debe ser un entero igual o mayor que cero.'
    );
  });


  // STOCK CERO
  

  it('permite registrar un producto con stock cero', function () {

    const datos = crearDatosValidos();

    datos.stock = 0;

    const errores = validarProducto(datos);

    expect(errores.stock).toBeUndefined();
  });

 
  // CATEGORÍA OBLIGATORIA
 

  it('rechaza un producto sin categoría', function () {

    const datos = crearDatosValidos();

    datos.categoria = '';

    const errores = validarProducto(datos);

    expect(errores.categoria).toBe(
      'Selecciona una categoría.'
    );
  });

 
  // DESCRIPCIÓN OBLIGATORIA
 

  it('rechaza un producto sin descripción', function () {

    const datos = crearDatosValidos();

    datos.descripcion = '';

    const errores = validarProducto(datos);

    expect(errores.descripcion).toBe(
      'La descripción es obligatoria.'
    );
  });


  // EDITAR SIN DUPLICAR SU PROPIO CÓDIGO


  it('permite editar un producto conservando su código', function () {

    const datos = crearDatosValidos();

    const productosExistentes = [
      {
        id: 1,
        codigo: 'AUD-001'
      }
    ];

    const errores = validarProducto(
      datos,
      productosExistentes,
      1
    );

    expect(errores.codigo).toBeUndefined();
  });

});

// PRUEBAS ADICIONALES DE VALIDACIONES - KATY

describe('Validaciones adicionales de productos', function () {

  function crearProductoValido() {
    return {
      codigo: 'MIC-001',
      nombre: 'Microfono dinamico',
      marca: 'Shure',
      modelo: 'SM58',
      categoria: 'Micrófonos',
      precio: 100000,
      precioAnterior: 150000,
      stock: 10,
      descripcion: 'Microfono para sonido en vivo',
      imagen: '/assets/microfono.jpg'
    };
  }

  it('acepta un producto en oferta', function () {
    const datos = crearProductoValido();
    expect(validarProducto(datos)).toEqual({});
  });

  it('acepta un producto sin oferta', function () {
    const datos = crearProductoValido();
    datos.precioAnterior = null;

    expect(validarProducto(datos)).toEqual({});
  });

  it('rechaza un precio anterior menor al actual', function () {
    const datos = crearProductoValido();
    datos.precioAnterior = 50000;

    expect(validarProducto(datos).precioAnterior).toBeDefined();
  });

  it('rechaza precios iguales en una oferta', function () {
    const datos = crearProductoValido();
    datos.precioAnterior = datos.precio;

    expect(validarProducto(datos).precioAnterior).toBeDefined();
  });

  it('rechaza un precio anterior decimal', function () {
    const datos = crearProductoValido();
    datos.precioAnterior = 150000.5;

    expect(validarProducto(datos).precioAnterior).toBeDefined();
  });

  it('rechaza un precio actual igual a cero', function () {
    const datos = crearProductoValido();
    datos.precio = 0;

    expect(validarProducto(datos).precio).toBeDefined();
  });

  it('rechaza una marca vacia', function () {
    const datos = crearProductoValido();
    datos.marca = '';

    expect(validarProducto(datos).marca).toBeDefined();
  });

  it('rechaza un modelo vacio', function () {
    const datos = crearProductoValido();
    datos.modelo = '';

    expect(validarProducto(datos).modelo).toBeDefined();
  });

  it('rechaza un codigo demasiado largo', function () {
    const datos = crearProductoValido();
    datos.codigo = 'A'.repeat(51);

    expect(validarProducto(datos).codigo).toBeDefined();
  });

  it('rechaza una imagen demasiado larga', function () {
    const datos = crearProductoValido();
    datos.imagen = 'A'.repeat(501);

    expect(validarProducto(datos).imagen).toBeDefined();
  });

  it('rechaza un stock superior al limite de PostgreSQL', function () {
    const datos = crearProductoValido();
    datos.stock = 2147483648;

    expect(validarProducto(datos).stock).toBeDefined();
  });

});
