// VALIDACIONES DE PRODUCTOS - KATY

const texto = (valor) => String(valor ?? '').trim();

export function validarProducto(datos, productos = [], idActual = null) {

  const errores = {};

  const codigo = texto(datos.codigo);
  const nombre = texto(datos.nombre);
  const marca = texto(datos.marca);
  const modelo = texto(datos.modelo);
  const categoria = texto(datos.categoria);
  const descripcion = texto(datos.descripcion);
  const imagen = texto(datos.imagen);

  // VALIDAR CODIGO

  if (!codigo) {

    errores.codigo = 'El código es obligatorio.';

  } else if (codigo.length > 50) {

    errores.codigo = 'El código admite máximo 50 caracteres.';

  } else {

    const duplicado = productos.some(function (producto) {

      return texto(producto.codigo).toLowerCase() === codigo.toLowerCase()
        && (idActual === null || Number(producto.id) !== Number(idActual));

    });

    if (duplicado) {
      errores.codigo = 'Este código ya está registrado.';
    }
  }

  // VALIDAR NOMBRE

  if (!nombre) {
    errores.nombre = 'El nombre es obligatorio.';
  } else if (nombre.length > 150) {
    errores.nombre = 'El nombre admite máximo 150 caracteres.';
  }

  // VALIDAR MARCA

  if (!marca) {
    errores.marca = 'La marca es obligatoria.';
  } else if (marca.length > 100) {
    errores.marca = 'La marca admite máximo 100 caracteres.';
  }

  // VALIDAR MODELO

  if (!modelo) {
    errores.modelo = 'El modelo es obligatorio.';
  } else if (modelo.length > 100) {
    errores.modelo = 'El modelo admite máximo 100 caracteres.';
  }

  // VALIDAR CATEGORIA

  if (!categoria) {
    errores.categoria = 'Selecciona una categoría.';
  }

  // VALIDAR PRECIO ACTUAL

  const precio = Number(datos.precio);

  if (
    texto(datos.precio) === '' ||
    !Number.isSafeInteger(precio) ||
    precio <= 0
  ) {
    errores.precio = 'El precio debe ser un entero mayor que cero.';
  }

  // VALIDAR PRECIO ANTERIOR

  const precioAnterior = Number(datos.precioAnterior);

  if (texto(datos.precioAnterior) !== '') {

    if (
      !Number.isSafeInteger(precioAnterior) ||
      precioAnterior <= precio ||
      precioAnterior <= 0
    ) {
      errores.precioAnterior =
        'El precio anterior debe ser mayor al precio actual.';
    }
  }

  // VALIDAR STOCK

  const stock = Number(datos.stock);

  if (
    texto(datos.stock) === '' ||
    !Number.isSafeInteger(stock) ||
    stock < 0
  ) {
    errores.stock = 'El stock debe ser un entero igual o mayor que cero.';
  } else if (stock > 2147483647) {
    errores.stock = 'El stock supera el máximo permitido.';
  }

  // VALIDAR DESCRIPCION

  if (!descripcion) {
    errores.descripcion = 'La descripción es obligatoria.';
  } else if (descripcion.length > 500) {
    errores.descripcion = 'La descripción admite máximo 500 caracteres.';
  }

  // VALIDAR IMAGEN

  if (imagen.length > 500) {
    errores.imagen = 'La imagen admite máximo 500 caracteres.';
  }

  return errores;
}
