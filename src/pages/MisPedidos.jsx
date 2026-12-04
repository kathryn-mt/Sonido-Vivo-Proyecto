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

// ==========================================
// MIS PEDIDOS
// ==========================================

function MisPedidos() {
  useTituloPagina('Mis pedidos');

  const [numeroPedido, setNumeroPedido] = useState('');
  const [pedido, setPedido] = useState(null);
  const [error, setError] = useState('');
  const [consultando, setConsultando] = useState(false);

  function formatearPrecio(valor) {
    return '$' + Number(valor).toLocaleString('es-CL');
  }

  // ==========================================
  // CONSULTAR PEDIDO DEL CLIENTE
  // ==========================================

  async function buscarPedido(e) {
    e.preventDefault();

    if (consultando) return;

    const codigoBuscado = numeroPedido.trim().toUpperCase();

    setError('');
    setPedido(null);

    if (!codigoBuscado) {
      setError('Ingresa el número de tu pedido.');
      return;
    }

    setConsultando(true);

    try {
      const pedidos = await listarPedidos();

      const encontrado = pedidos.find(item =>
        String(item.codigo_pedido).trim().toUpperCase() === codigoBuscado
      );

      if (!encontrado) {
        setError('No encontramos ese pedido en tu cuenta.');
        return;
      }

      const detalle = await obtenerPedidoPorId(encontrado.id_pedido);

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
          <Card className="shadow-sm mb-4">
            <Card.Body className="p-4">
              <Form onSubmit={buscarPedido}>
                <Form.Group className="mb-3">
                  <Form.Label>Número de pedido</Form.Label>

                  <Form.Control
                    type="text"
                    placeholder="Ejemplo: SV-..."
                    value={numeroPedido}
                    onChange={e => {
                      setNumeroPedido(e.target.value);
                      setError('');
                      setPedido(null);
                    }}
                  />
                </Form.Group>

                <Button type="submit" disabled={consultando}>
                  {consultando ? (
                    <>
                      <Spinner size="sm" className="me-2" />
                      Consultando...
                    </>
                  ) : (
                    'Buscar pedido'
                  )}
                </Button>
              </Form>
            </Card.Body>
          </Card>

          {error && (
            <Alert variant="warning" role="alert">
              {error}
            </Alert>
          )}

          {pedido && (
            <Card className="shadow-sm">
              <Card.Body className="p-4">
                <h2 className="h4 mb-3">Detalles del pedido</h2>

                <p>
                  <strong>Número:</strong> {pedido.codigo_pedido}
                </p>

                <p>
                  <strong>Fecha:</strong>{' '}
                  {new Date(pedido.fecha).toLocaleString('es-CL')}
                </p>

                <p>
                  <strong>Estado:</strong> {pedido.estado}
                </p>

                <p>
                  <strong>Tipo de entrega:</strong>{' '}
                  {pedido.entrega?.tipo === 'retiro'
                    ? 'Retiro en tienda'
                    : 'Despacho a domicilio'}
                </p>

                <h3 className="h5 mt-4">Productos comprados</h3>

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
                        <td>{formatearPrecio(producto.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>

                <h3 className="h5 text-end mt-3">
                  Total: {formatearPrecio(pedido.totalProductos)}
                </h3>
              </Card.Body>
            </Card>
          )}
        </Col>
      </Row>
    </section>
  );
}

export default MisPedidos;
