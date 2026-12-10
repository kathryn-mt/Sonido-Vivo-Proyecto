
import { Row, Col, Card, Button, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';

import { useTituloPagina } from '../hooks/useTituloPagina';

function PanelAdministracion() {
  useTituloPagina('Panel de Administración');

  const opciones = [
    {
      id: 5,
      titulo: 'Administrar categorías',
      descripcion:
        'Permite crear, editar y eliminar categorías del catálogo.',
      ruta: '/admin/categorias',
      boton: 'Gestionar categorías'
    },

    {
      id: 1,
      titulo: 'Administrar productos',
      descripcion:
        'Permite agregar, editar y eliminar productos del catálogo, además de gestionar precios y stock.',
      ruta: '/admin/productos',
      boton: 'Gestionar productos'
    },
    {
      id: 2,
      titulo: 'Administrar pedidos',
      descripcion:
        'Permite consultar los pedidos realizados por los clientes y actualizar su estado.',
      ruta: '/admin/pedidos',
      boton: 'Gestionar pedidos'
    },
    {
      id: 3,
      titulo: 'Registrar vendedor',
      descripcion:
        'Crea una cuenta de vendedor para que pueda acceder a las herramientas de gestión.',
      ruta: '/admin/vendedores/nuevo',
      boton: 'Registrar vendedor'
    },
    {
      id: 4,
      titulo: 'Gestionar usuarios',
      descripcion:
        'Consulta, edita y desactiva las cuentas registradas en Sonido Vivo.',
      ruta: '/admin/usuarios',
      boton: 'Gestionar usuarios'
    },
    {
      id: 6,
      titulo: 'Reportes administrativos',
      descripcion:
        'Consulta indicadores generales, ventas por período, estados de pago y productos más vendidos.',
      ruta: '/admin/reportes',
      boton: 'Ver reportes'
    }
  ];

  return (
    <section className="py-5">

      <h1 className="fw-bold mb-3">
        Panel de Administración
      </h1>

      <p className="text-muted mb-4">
        Bienvenido al panel de gestión de Sonido Vivo.
        Selecciona la opción que deseas administrar.
      </p>

      <Row xs={1} md={2} className="g-4">

        {opciones.map((opcion) => (

          <Col key={opcion.id}>

            <Card className="h-100 shadow-sm">

              <Card.Body className="d-flex flex-column p-4">

                <Card.Title className="h4 mb-3">
                  {opcion.titulo}
                </Card.Title>

                <Card.Text className="text-muted">
                  {opcion.descripcion}
                </Card.Text>

                <Button
                  as={Link}
                  to={opcion.ruta}
                  variant="primary"
                  className="mt-auto"
                >
                  {opcion.boton}
                </Button>

              </Card.Body>

            </Card>

          </Col>

        ))}

      </Row>

      <Alert variant="info" className="mt-4">
        El acceso a estas herramientas está restringido a administradores
        autenticados. Las acciones disponibles dependen de los permisos de cada
        módulo.
      </Alert>

    </section>
  );
}

export default PanelAdministracion;
