
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Row,
  Col,
  Card,
  Button,
  Form,
  Alert
} from 'react-bootstrap';

import { useTituloPagina } from '../hooks/useTituloPagina';
import { useCarrito } from '../context/CarritoContext';
import { useCatalogo } from '../context/CatalogoContext';
import { validarCheckout } from '../utils/validacionesCheckout';
import { registrarPedidoConStock } from '../services/pedidoService';
import { crearPagoMercadoPago } from '../services/pagoService';

// ==========================================
// CHECKOUT - SONIDO VIVO
// ==========================================

function Checkout() {
  useTituloPagina('Checkout');

  const contextoCatalogo = useCatalogo();
  const refrescarProductos = contextoCatalogo.refrescarProductos;

  const contextoCarrito = useCarrito();
  const carrito = contextoCarrito.carrito;
  const total = contextoCarrito.total;
  const cantidadTotal = contextoCarrito.cantidadTotal;
  const vaciarCarrito = contextoCarrito.vaciarCarrito;

  // ==========================================
  // DATOS DEL CLIENTE
  // ==========================================

  const [datos, setDatos] = useState({
    nombre: '',
    correo: '',
    telefono: '',
    direccion: '',
    comuna: ''
  });

  const [entrega, setEntrega] = useState('retiro');
  const [errores, setErrores] = useState({});
  const [mensajeError, setMensajeError] = useState('');

  // ==========================================
  // PEDIDOS
  // ==========================================

  const [pedidoConfirmado, setPedidoConfirmado] = useState(null);
  const [procesandoPedido, setProcesandoPedido] = useState(false);

  // ==========================================
  // MERCADO PAGO
  // ==========================================

  const [procesandoPago, setProcesandoPago] = useState(false);
  const [errorPago, setErrorPago] = useState('');
  const [mensajePago, setMensajePago] = useState('');

  // ==========================================
  // FORMATEAR PRECIOS
  // ==========================================

  function formatearPrecio(valor) {
    return '$' + Number(valor).toLocaleString('es-CL');
  }

  // ==========================================
  // ACTUALIZAR FORMULARIO
  // ==========================================

  function manejarCambio(e) {
    const { name, value } = e.target;

    setDatos(actual => ({
      ...actual,
      [name]: value
    }));

    setErrores(actual => ({
      ...actual,
      [name]: ''
    }));
  }

  // ==========================================
  // CONFIRMAR PEDIDO
  // ==========================================

  async function confirmarPedido(e) {
    e.preventDefault();

    if (procesandoPedido || pedidoConfirmado) {
      return;
    }

    if (carrito.length === 0) {
      setMensajeError('Tu carrito está vacío.');
      return;
    }

    const erroresFormulario = validarCheckout(datos, entrega);

    setErrores(erroresFormulario);
    setMensajeError('');

    if (Object.keys(erroresFormulario).length > 0) {
      return;
    }

    setProcesandoPedido(true);

    try {
      const nuevoPedido = await registrarPedidoConStock({
        cliente: {
          nombre: datos.nombre.trim(),
          correo: datos.correo.trim(),
          telefono: datos.telefono.trim()
        },
        entrega: {
          tipo: entrega,
          direccion: entrega === 'despacho'
            ? datos.direccion.trim()
            : '',
          comuna: entrega === 'despacho'
            ? datos.comuna.trim()
            : ''
        },
        productos: carrito.map(producto => ({
          id: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          cantidad: producto.cantidad
        })),
        cantidadTotal,
        totalProductos: total
      });

      setPedidoConfirmado(nuevoPedido);

      // El pedido ya fue registrado.
      // El pago se realizará en el paso siguiente.
      vaciarCarrito();
      await refrescarProductos();

    } catch (error) {
      setMensajeError(
        error.message ||
        'No se pudo guardar el pedido. Intenta nuevamente.'
      );
    } finally {
      setProcesandoPedido(false);
    }
  }

  // ==========================================
  // INICIAR PAGO CON MERCADO PAGO
  // ==========================================

  async function pagarConMercadoPago() {
    if (procesandoPago || !pedidoConfirmado) {
      return;
    }

    setProcesandoPago(true);
    setErrorPago('');
    setMensajePago('');

    try {
      // Utilizamos el pedido registrado en PostgreSQL.
      const idPedido =
        pedidoConfirmado.id ??
        pedidoConfirmado.id_pedido;

      if (
        !Number.isSafeInteger(Number(idPedido)) ||
        Number(idPedido) <= 0
      ) {
        throw new Error(
          'No se encontró un identificador válido del pedido.'
        );
      }

      const resultado = await crearPagoMercadoPago(idPedido);

      // La orden todavía está siendo preparada.
      if (resultado.pendiente) {
        setMensajePago(
          'Mercado Pago está preparando la orden. ' +
          'Puedes volver a intentar el pago de este pedido.'
        );
        return;
      }

      // ======================================
      // VALIDAR URL DEL CHECKOUT
      // ======================================

      const enlace = new URL(resultado.checkout_url);

      const dominio = enlace.hostname.toLowerCase();

      const permitido = [
        'mercadopago.cl',
        'mercadopago.com',
        'mercadopago.com.ar'
      ].some(base =>
        dominio === base ||
        dominio.endsWith(`.${base}`)
      );

      if (enlace.protocol !== 'https:' || !permitido) {
        throw new Error(
          'El enlace recibido no pertenece a un dominio autorizado.'
        );
      }

      // ======================================
      // REDIRIGIR A MERCADO PAGO
      // ======================================

      window.location.assign(enlace.href);

    } catch (error) {
      setErrorPago(
        error.message || 'No fue posible iniciar el pago.'
      );
    } finally {
      setProcesandoPago(false);
    }
  }

  // ==========================================
  // PANTALLA: PEDIDO REGISTRADO
  // ==========================================

  if (pedidoConfirmado) {
    return (
      <section className="py-5">

        <Alert variant="success" role="status">
          <h1 className="h3">
            ¡Pedido registrado correctamente!
          </h1>

          <p>
            Tu número de pedido es:
            <strong>
              {' '}{pedidoConfirmado.codigo_pedido}
            </strong>
          </p>

          <p>
            Estado: {pedidoConfirmado.estado}
          </p>

          <p>
            Total de la compra:
            <strong>
              {' '}
              {formatearPrecio(
                pedidoConfirmado.totalProductos ??
                pedidoConfirmado.total_clp
              )}
            </strong>
          </p>

          <p className="mb-0">
            Tu pedido fue registrado correctamente.
            Todavía no se ha confirmado ningún pago.
            Puedes pagar mediante Mercado Pago o
            consultar tu pedido en Mis pedidos.
          </p>
        </Alert>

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

        <Button
          type="button"
          variant="primary"
          size="lg"
          className="w-100 mb-3"
          onClick={pagarConMercadoPago}
          disabled={procesandoPago}
        >
          {procesandoPago
            ? 'Preparando pago...'
            : 'Pagar con Mercado Pago'}
        </Button>

        <Button
          as={Link}
          to="/mis-pedidos"
          variant="outline-primary"
          className="me-2"
        >
          Ver mis pedidos
        </Button>

        <Button
          as={Link}
          to="/catalogo"
          variant="outline-secondary"
        >
          Volver al catálogo
        </Button>

      </section>
    );
  }

  // ==========================================
  // CARRITO VACÍO
  // ==========================================

  if (carrito.length === 0) {
    return (
      <section className="py-5 text-center">

        <h1 className="h3">
          Tu carrito está vacío
        </h1>

        <p className="text-muted">
          Agrega productos antes de confirmar un pedido.
        </p>

        <Button as={Link} to="/catalogo">
          Ir al catálogo
        </Button>

      </section>
    );
  }

  // ==========================================
  // FORMULARIO DE CHECKOUT
  // ==========================================

  return (
    <section className="py-5">

      <h1 className="fw-bold mb-2">
        Confirmar pedido
      </h1>

      <p className="text-muted mb-4">
        Completa tus datos y selecciona cómo deseas
        recibir tus productos.
      </p>

      <Row className="g-4">

        {/* FORMULARIO DEL CLIENTE */}
        <Col lg={7}>
          <Card className="shadow-sm">
            <Card.Body className="p-4">

              <h2 className="h4 mb-4">
                Datos del cliente
              </h2>

              <Form
                noValidate
                onSubmit={confirmarPedido}
              >

                {/* NOMBRE */}
                <Form.Group
                  className="mb-3"
                  controlId="nombre"
                >
                  <Form.Label>
                    Nombre completo
                  </Form.Label>

                  <Form.Control
                    type="text"
                    name="nombre"
                    value={datos.nombre}
                    onChange={manejarCambio}
                    isInvalid={Boolean(errores.nombre)}
                  />

                  <Form.Control.Feedback type="invalid">
                    {errores.nombre}
                  </Form.Control.Feedback>
                </Form.Group>

                {/* CORREO */}
                <Form.Group
                  className="mb-3"
                  controlId="correo"
                >
                  <Form.Label>
                    Correo electrónico
                  </Form.Label>

                  <Form.Control
                    type="email"
                    name="correo"
                    value={datos.correo}
                    onChange={manejarCambio}
                    isInvalid={Boolean(errores.correo)}
                  />

                  <Form.Control.Feedback type="invalid">
                    {errores.correo}
                  </Form.Control.Feedback>
                </Form.Group>

                {/* TELÉFONO */}
                <Form.Group
                  className="mb-4"
                  controlId="telefono"
                >
                  <Form.Label>
                    Teléfono
                  </Form.Label>

                  <Form.Control
                    type="tel"
                    name="telefono"
                    placeholder="+56 9 1234 5678"
                    value={datos.telefono}
                    onChange={manejarCambio}
                    isInvalid={Boolean(errores.telefono)}
                  />

                  <Form.Control.Feedback type="invalid">
                    {errores.telefono}
                  </Form.Control.Feedback>
                </Form.Group>

                {/* MÉTODO DE ENTREGA */}
                <h2 className="h4 mb-3">
                  Método de entrega
                </h2>

                <Form.Check
                  type="radio"
                  name="entrega"
                  id="retiro"
                  label="Retiro en tienda (Viña del Mar)"
                  checked={entrega === 'retiro'}
                  onChange={() => setEntrega('retiro')}
                  className="mb-3"
                />

                <Form.Check
                  type="radio"
                  name="entrega"
                  id="despacho"
                  label="Despacho a domicilio"
                  checked={entrega === 'despacho'}
                  onChange={() => setEntrega('despacho')}
                  className="mb-3"
                />

                {entrega === 'despacho' && (
                  <>

                    {/* DIRECCIÓN */}
                    <Form.Group
                      className="mb-3"
                      controlId="direccion"
                    >
                      <Form.Label>
                        Dirección
                      </Form.Label>

                      <Form.Control
                        type="text"
                        name="direccion"
                        value={datos.direccion}
                        onChange={manejarCambio}
                        isInvalid={Boolean(errores.direccion)}
                      />

                      <Form.Control.Feedback type="invalid">
                        {errores.direccion}
                      </Form.Control.Feedback>
                    </Form.Group>

                    {/* COMUNA */}
                    <Form.Group
                      className="mb-3"
                      controlId="comuna"
                    >
                      <Form.Label>
                        Comuna
                      </Form.Label>

                      <Form.Control
                        type="text"
                        name="comuna"
                        value={datos.comuna}
                        onChange={manejarCambio}
                        isInvalid={Boolean(errores.comuna)}
                      />

                      <Form.Control.Feedback type="invalid">
                        {errores.comuna}
                      </Form.Control.Feedback>
                    </Form.Group>

                    <p className="text-muted small">
                      El costo de despacho se definirá
                      en una etapa posterior del proyecto.
                    </p>

                  </>
                )}

                {/* ERRORES */}
                {mensajeError && (
                  <Alert variant="danger" role="alert">
                    {mensajeError}
                  </Alert>
                )}

                {/* CONFIRMAR PEDIDO */}
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-100 mt-3"
                  disabled={procesandoPedido}
                >
                  {procesandoPedido
                    ? 'Procesando pedido...'
                    : 'Confirmar pedido'}
                </Button>

              </Form>

            </Card.Body>
          </Card>
        </Col>

        {/* ==================================
            RESUMEN DEL CARRITO
        ================================== */}

        <Col lg={5}>
          <Card className="shadow-sm">
            <Card.Body className="p-4">

              <h2 className="h4 mb-4">
                Resumen de compra
              </h2>

              {carrito.map(producto => (
                <div
                  key={producto.id}
                  className="d-flex justify-content-between gap-3 mb-3"
                >
                  <span>
                    {producto.nombre}
                    {' '}x{producto.cantidad}
                  </span>

                  <strong>
                    {formatearPrecio(
                      producto.precio * producto.cantidad
                    )}
                  </strong>
                </div>
              ))}

              <hr />

              <p>
                Unidades: {cantidadTotal}
              </p>

              <h3 className="h5">
                Total de productos: {formatearPrecio(total)}
              </h3>

              <p className="text-muted small mt-3">
                No incluye posibles costos de despacho.
                Podrás pagar mediante Mercado Pago
                después de registrar tu pedido.
              </p>

              <Button
                as={Link}
                to="/carrito"
                variant="outline-secondary"
                className="w-100 mt-2"
              >
                Volver al carrito
              </Button>

            </Card.Body>
          </Card>
        </Col>

      </Row>
    </section>
  );
}

export default Checkout;
