import { Link } from 'react-router-dom';
import Boton from '../atoms/Boton';

// TARJETA DE PRODUCTOS - KATY

function TarjetaProducto(props) {

  const producto = props.producto;

  const id = producto.id;
  const nombre = producto.nombre;
  const precio = Number(producto.precio);
  const precioAnterior = Number(producto.precioAnterior);
  const imagen = producto.imagen;
  const marca = producto.marca;

  // COMPROBAR SI EL PRODUCTO ESTA EN OFERTA

  const tieneOferta = precioAnterior > precio;

  const descuento = tieneOferta
    ? Math.round((1 - precio / precioAnterior) * 100)
    : 0;

  return (

    <div className="card h-100 shadow-sm position-relative">

      {/* DESCUENTO */}

      {tieneOferta && (

        <span className="badge bg-danger position-absolute top-0 start-0 m-3">
          -{descuento}%
        </span>

      )}

      {/* IMAGEN */}

      <img
        src={imagen}
        className="card-img-top imagen-tarjeta-producto"
        alt={nombre}
      />

      <div className="card-body d-flex flex-column">

        <h5 className="card-title">
          {nombre}
        </h5>

        <p className="card-text text-muted">
          {marca}
        </p>

        {/* PRECIO ANTERIOR */}

        {tieneOferta && (

          <p className="text-muted text-decoration-line-through mb-1">
            Antes: ${precioAnterior.toLocaleString('es-CL')}
          </p>

        )}

        {/* PRECIO ACTUAL */}

        <p className={
          tieneOferta
            ? 'card-text fw-bold fs-5 text-danger'
            : 'card-text fw-bold fs-5'
        }>
          ${precio.toLocaleString('es-CL')}
        </p>

        {/* VER DETALLE */}

        <div className="mt-auto">

          <Link
            to={`/detalle/${id}`}
            className="text-decoration-none"
          >

            <Boton
              texto="Ver detalle"
              variante="outline-primary"
            />

          </Link>

        </div>

      </div>

    </div>
  );
}

export default TarjetaProducto;
