
import { useState } from 'react';
import {
  Row,
  Col,
  Card,
  Form,
  Button,
  Alert,
  Table,
  Spinner
} from 'react-bootstrap';

import { useTituloPagina } from '../hooks/useTituloPagina';

import {
  listarPedidos,
  obtenerPedidoPorId
} from '../services/pedidoService';

import {
  crearPagoMercadoPago,
  consultarEstadoPago
} from '../services/pagoService';

// ==========================================
// MIS PEDIDOS - SONIDO VIVO
// ==========================================

function MisPedidos() {
  useTituloPagina('Mis pedidos');

  const [numeroPedido, setNumeroPedido] = useState('');
  const [pedido, setPedido] = useState(null);
  const [error, setError] = useState('');
  const [consultando, setConsultando] = useState(false);

  // ==========================================
  // MERCADO PAGO
  // ==========================================

  const [procesandoPago, setProcesandoPago] = useState(false);
  const [errorPago, setErrorPago] = useState('');
  const [mensajePago, setMensajePago] = useState('');
  const [pagoAprobado, setPagoAprobado] = useState(false);

  // ==========================================
  // FORMATEAR PRECIOS
  // ==========================================

  function formatearPrecio(valor) {
    return '$' + Number(valor).toLocaleString('es-CL');
  }

  // ==========================================
  // CONSULTAR PEDIDO DEL CLIENTE
  // ==========================================

  async function buscarPedido(e) {
    e.preventDefault();

    if (consultando || procesandoPago) return;

    const codigoBuscado = numeroPedido.trim().toUpperCase();

    setError('');
    setPedido(null);
    setErrorPago('');
    setMensajePago('');
    setPagoAprobado(false);

    if (!codigoBuscado) {
      setError('Ingresa el número de tu pedido.');
      return;
    }

    setConsultando(true);

    try {
      const pedidos = await listarPedidos();

      const encontrado = pedidos.find(item =>
        String(item.codigo_pedido).trim().toUpperCase() ===
        codigoBuscado
      );

      if (!encontrado) {
        setError('No encontramos ese pedido en tu cuenta.');
        return;
      }

      const detalle = await obtenerPedidoPorId(
        encontrado.id_pedido
      );

      setPedido(detalle);

    } catch (errorConsulta) {
      setError(
        errorConsulta.message ||
        'No fue posible consultar los pedidos.'
      );
    } finally {
      setConsultando(false);
    }
  }

  // ==========================================
  // VALIDAR ENLACE DE MERCADO PAGO
  // ==========================================

  function validarEnlaceMercadoPago(url) {
    const enlace = new URL(url);

    const dominio = enlace.hostname.toLowerCase();

    const dominiosPermitidos = [
      'mercadopago.cl',
      'mercadopago.com',
      'mercadopago.com.ar'
    ];

    const permitido = dominiosPermitidos.some(base =>
      dominio === base ||
      dominio.endsWith(`.${base}`)
    );

    if (enlace.protocol !== 'https:' || !permitido) {
      throw new Error(
        'El enlace recibido no pertenece a un dominio autorizado.'
      );
    }

    return enlace.href;
  }

  // ==========================================
  // PAGAR PEDIDO PENDIENTE
  // ==========================================

  async function pagarPedidoPendiente() {
    if (procesandoPago || !pedido) {
      return;
    }

    setProcesandoPago(true);
    setErrorPago('');
    setMensajePago('');

    try {
      const idPedido = pedido.id ?? pedido.id_pedido;

      if (
        !Number.isSafeInteger(Number(idPedido)) ||
        Number(idPedido) <= 0
      ) {
        throw new Error(
          'No se encontró un identificador válido del pedido.'
        );
      }

      // Consultar primero el estado actual del pago.
      let estadoPago = null;

      try {
        estadoPago = await consultarEstadoPago(idPedido);
      } catch (errorConsulta) {
        // Si todavía no existe un pago, podemos crear el checkout.
        // Otros errores deben detener la operación.
        if (
          errorConsulta.message !==
          'Este pedido no tiene un pago registrado'
        ) {
          throw errorConsulta;
        }
      }

      if (
        estadoPago?.estado_pago === 'aprobado' &&
        estadoPago?.verificado === true
      ) {
        setPagoAprobado(true);
        setMensajePago(
          'Este pedido ya tiene un pago aprobado.'
        );
        return;
      }

      if (
        ['rechazado', 'cancelado', 'error'].includes(
          estadoPago?.estado_pago
        )
      ) {
        throw new Error(
          'Este pago requiere revisión antes de reintentarlo.'
        );
      }

      // Solicitar un checkout nuevo o recuperar el existente.
      const resultado = await crearPagoMercadoPago(idPedido);

      if (resultado.pendiente) {
        setMensajePago(
          'La orden está siendo preparada. ' +
          'Intenta nuevamente dentro de unos momentos.'
        );
        return;
      }

      // Redirigir al checkout de Mercado Pago.
      const urlSegura = validarEnlaceMercadoPago(
        resultado.checkout_url
      );

      window.location.assign(urlSegura);

    } catch (errorOperacion) {
      setErrorPago(
        errorOperacion.message ||
        'No fue posible iniciar el pago.'
      );
    } finally {
      setProcesandoPago(false);
    }
  }

  // ==========================================
  // VALIDAR SI EL PEDIDO ESTÁ PENDIENTE
  // ==========================================

  const pedidoPendiente =
    pedido &&
    String(pedido.estado).trim().toLowerCase() ===
    'pendiente';

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <section className="py-5">

      <h1 className="fw-bold mb-3">
        Consultar mis pedidos
      </h1>

      <p className="text-muted mb-4">
        Ingresa el número de pedido para consultar su estado.
        Debes iniciar sesión con tu cuenta de cliente.
      </p>

      <Row className="justify-content-center">
        <Col lg={9}>

          {/* ==================================
              BUSCADOR DE PEDIDOS
          ================================== */}

          <Card className="shadow-sm mb-4">
            <Card.Body className="p-4">

              <Form onSubmit={buscarPedido}>

                <Form.Group className="mb-3">
                  <Form.Label>
                    Número de pedido
                  </Form.Label>

                  <Form.Control
                    type="text"
                    placeholder="Ejemplo: SV-..."
                    value={numeroPedido}
                    onChange={e => {
                      setNumeroPedido(e.target.value);
                      setError('');
                      setPedido(null);
                      setErrorPago('');
                      setMensajePago('');
                      setPagoAprobado(false);
                    }}
                  />
                </Form.Group>

                <Button
                  type="submit"
                  disabled={consultando || procesandoPago}
                >
                  {consultando ? (
                    <>
                      <Spinner
                        size="sm"
                        className="me-2"
                      />
                      Consultando...
                    </>
                  ) : (
                    'Buscar pedido'
                  )}
                </Button>

              </Form>
            </Card.Body>
          </Card>

          {/* ERRORES DE CONSULTA */}
          {error && (
            <Alert variant="warning" role="alert">
              {error}
            </Alert>
          )}

          {/* ==================================
              DETALLE DEL PEDIDO
          ================================== */}

          {pedido && (
            <Card className="shadow-sm">

              <Card.Body className="p-4">

                <h2 className="h4 mb-3">
                  Detalles del pedido
                </h2>

                <p>
                  <strong>Número:</strong>{' '}
                  {pedido.codigo_pedido}
                </p>

                <p>
                  <strong>Fecha:</strong>{' '}
                  {new Date(pedido.fecha).toLocaleString('es-CL')}
                </p>

                <p>
                  <strong>Estado:</strong>{' '}
                  {pedido.estado}
                </p>

                {/* HISTORIAL DE ESTADOS DEL PEDIDO */}

                <h3 className="h5 mt-4">
                  Historial del pedido
                </h3>

                {Array.isArray(pedido.historial) &&
                pedido.historial.length > 0 ? (
                  <ol className="list-group list-group-numbered mb-4">
                    {pedido.historial.map(registro => (
                      <li
                        key={registro.id}
                        className="list-group-item"
                      >
                        <div className="fw-bold">
                          {registro.estadoNuevo}
                        </div>

                        <small className="text-muted">
                          {registro.estadoAnterior
                            ? `Cambio desde ${registro.estadoAnterior}`
                            : 'Estado inicial'}
                        </small>

                        <div>
                          <small className="text-muted">
                            {registro.fechaCambio
                              ? new Date(
                                  registro.fechaCambio
                                ).toLocaleString('es-CL')
                              : 'Fecha no disponible'}
                          </small>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <Alert variant="light" className="mb-4">
                    Todavía no hay movimientos registrados
                    para este pedido.
                  </Alert>
                )}

                <p>
                  <strong>Tipo de entrega:</strong>{' '}
                  {pedido.entrega?.tipo === 'retiro'
                    ? 'Retiro en tienda'
                    : 'Despacho a domicilio'}
                </p>

                {/* PRODUCTOS */}

                <h3 className="h5 mt-4">
                  Productos comprados
                </h3>

                <Table striped bordered hover responsive>
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Cantidad</th>
                      <th>Subtotal</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(pedido.productos || []).map(producto => (
                      <tr key={producto.id}>
                        <td>{producto.nombre}</td>
                        <td>{producto.cantidad}</td>
                        <td>
                          {formatearPrecio(producto.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>

                <h3 className="h5 text-end mt-3">
                  Total:{' '}
                  {formatearPrecio(pedido.totalProductos)}
                </h3>

                {/* ==================================
                    MERCADO PAGO
                ================================== */}

                {errorPago && (
                  <Alert variant="danger" role="alert">
                    {errorPago}
                  </Alert>
                )}

                {mensajePago && (
                  <Alert variant="info" role="status">
                    {mensajePago}
                  </Alert>
                )}

                {pedidoPendiente && !pagoAprobado && (
                  <div className="mt-4">

                    <p className="text-muted">
                      Este pedido está pendiente.
                      Puedes continuar con el pago
                      mediante Mercado Pago.
                    </p>

                    <Button
                      type="button"
                      variant="primary"
                      size="lg"
                      className="w-100"
                      onClick={pagarPedidoPendiente}
                      disabled={procesandoPago}
                    >
                      {procesandoPago
                        ? 'Consultando pago...'
                        : 'Pagar pedido pendiente con Mercado Pago'}
                    </Button>

                  </div>
                )}

              </Card.Body>
            </Card>
          )}

        </Col>
      </Row>

    </section>
  );
}

export default MisPedidos;
