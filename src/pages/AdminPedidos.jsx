import { useCallback, useEffect, useState } from 'react';
import {
  Table,
  Button,
  Form,
  Alert,
  Spinner
} from 'react-bootstrap';

import { useTituloPagina } from '../hooks/useTituloPagina';
import {
  listarPedidos,
  obtenerPedidoPorId,
  actualizarEstadoPedido
} from '../services/pedidoService';

// ==========================================
// TRANSICIONES PERMITIDAS POR EL BACKEND
// ==========================================

const TRANSICIONES_PERMITIDAS = {
  'Pendiente': ['Cancelado'],
  'Confirmado': ['En preparación', 'Cancelado'],
  'En preparación': ['Enviado', 'Cancelado'],
  'Enviado': ['Entregado'],
  'Entregado': [],
  'Cancelado': []
};

function obtenerEstadosDisponibles(estadoActual) {
  return [
    estadoActual,
    ...(TRANSICIONES_PERMITIDAS[estadoActual] || [])
  ];
}

// ==========================================
// ADMINISTRACIÓN DE PEDIDOS
// ==========================================

function AdminPedidos() {
  useTituloPagina('Administración de pedidos');

  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [actualizandoId, setActualizandoId] = useState(null);
  const [consultandoId, setConsultandoId] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');

  // ==========================================
  // FORMATO DE DATOS
  // ==========================================

  function formatearPrecio(valor) {
    return '$' + Number(valor).toLocaleString('es-CL');
  }

  function formatearFecha(valor) {
    return new Date(valor).toLocaleDateString('es-CL');
  }

  // ==========================================
  // CONSULTAR PEDIDOS
  // ==========================================

  const cargarPedidos = useCallback(async () => {
    setCargando(true);
    setError('');
    setAviso('');

    try {
      const resultado = await listarPedidos();
      setPedidos(resultado);
    } catch (errorConsulta) {
      setError(errorConsulta.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarPedidos();
  }, [cargarPedidos]);

  // ==========================================
  // ACTUALIZAR ESTADO
  // ==========================================

  async function cambiarEstado(id, nuevoEstado) {
    setMensaje('');
    setAviso('');
    setError('');
    setActualizandoId(id);

    try {
      await actualizarEstadoPedido(id, nuevoEstado);

      setPedidos(pedidosActuales => pedidosActuales.map(pedido =>
        pedido.id_pedido === id
          ? { ...pedido, estado: nuevoEstado }
          : pedido
      ));

      setMensaje(
        `El pedido ${id} se actualizó correctamente.`
      );

      try {
        const pedidosActualizados = await listarPedidos();
        setPedidos(pedidosActualizados);
      } catch (errorRecarga) {
        setAviso(
          `El cambio del pedido ${id} se guardó, pero no se pudo actualizar ` +
          `la lista: ${errorRecarga.message} El nuevo estado se mantiene ` +
          'visible para este pedido; pulsa "Actualizar pedidos" para sincronizar.'
        );
        return;
      }

      if (String(detalle?.id) === String(id)) {
        setDetalle(null);
      }
    } catch (errorActualizacion) {
      setError(errorActualizacion.message);
    } finally {
      setActualizandoId(null);
    }
  }

  // ==========================================
  // CONSULTAR DETALLE
  // ==========================================

  async function verDetalle(id) {
    if (detalle?.id === id) {
      setDetalle(null);
      return;
    }

    setError('');
    setConsultandoId(id);
    setDetalle(null);

    try {
      const resultado = await obtenerPedidoPorId(id);
      setDetalle(resultado);
    } catch (errorConsulta) {
      setError(errorConsulta.message);
    } finally {
      setConsultandoId(null);
    }
  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <section className="py-5">
      <h1 className="fw-bold mb-3">
        Administración de pedidos
      </h1>

      <p className="text-muted mb-4">
        Consulta los pedidos registrados y administra sus estados.
      </p>

      <Button
        variant="outline-primary"
        onClick={cargarPedidos}
        disabled={cargando || actualizandoId !== null}
        className="mb-4"
      >
        Actualizar pedidos
      </Button>

      {mensaje && (
        <Alert variant="success" role="status">
          {mensaje}
        </Alert>
      )}

      {aviso && (
        <Alert variant="warning" role="alert">
          {aviso}
        </Alert>
      )}

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {cargando ? (
        <div className="mb-3" role="status">
          <Spinner size="sm" className="me-2" />
          Cargando pedidos...
        </div>
      ) : pedidos.length === 0 ? (
        <Alert variant="info">
          No hay pedidos registrados.
        </Alert>
      ) : (
        <Table
          striped
          bordered
          hover
          responsive
          className="align-middle"
        >
          <thead>
            <tr>
              <th>Número</th>
              <th>Cliente (ID)</th>
              <th>Fecha</th>
              <th>Total</th>
              <th>Estado</th>
              <th>Detalle</th>
            </tr>
          </thead>

          <tbody>
            {pedidos.map(pedido => (
              <tr key={pedido.id_pedido}>
                <td>{pedido.codigo_pedido}</td>
                <td>{pedido.id_usuario}</td>
                <td>{formatearFecha(pedido.fecha_pedido)}</td>
                <td>{formatearPrecio(pedido.total_clp)}</td>

                <td>
                  <Form.Select
                    size="sm"
                    aria-label={
                      `Estado del pedido ${pedido.codigo_pedido}`
                    }
                    value={pedido.estado}
                    disabled={actualizandoId !== null || cargando}
                    onChange={e =>
                      cambiarEstado(
                        pedido.id_pedido,
                        e.target.value
                      )
                    }
                  >
                    {obtenerEstadosDisponibles(pedido.estado).map(estado => (
                      <option key={estado} value={estado}>
                        {estado}
                      </option>
                    ))}
                  </Form.Select>
                  {pedido.estado === 'Pendiente' && (
                    <small className="d-block mt-1 text-muted">
                      El pago debe aprobarse primero; entonces el pedido pasará
                      automáticamente a Confirmado.
                    </small>
                  )}
                </td>

                <td>
                  <Button
                    size="sm"
                    variant="outline-secondary"
                    disabled={consultandoId !== null}
                    onClick={() => verDetalle(pedido.id_pedido)}
                  >
                    {consultandoId === pedido.id_pedido
                      ? 'Consultando...'
                      : 'Ver productos'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      {detalle && (
        <div className="mt-4">
          <h2 className="h5">
            Productos del pedido {detalle.codigo_pedido}
          </h2>

          <Table striped bordered responsive>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Cantidad</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {(detalle.productos || []).map(producto => (
                <tr key={producto.id}>
                  <td>{producto.nombre}</td>
                  <td>{producto.cantidad}</td>
                  <td>{formatearPrecio(producto.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </section>
  );
}

export default AdminPedidos;
