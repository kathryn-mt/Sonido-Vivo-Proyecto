import { Alert } from 'react-bootstrap';

import {
  obtenerProductosStockCritico
} from '../../utils/alertasStock';

// ==========================================
// ALERTA DE INVENTARIO - ADMIN Y VENDEDOR
// ==========================================

function AlertaStock(props) {
  const productosCriticos = obtenerProductosStockCritico(
    props.productos
  );

  if (productosCriticos.length === 0) {
    return null;
  }

  return (
    <Alert variant="warning" role="alert" className="mb-3">
      <Alert.Heading className="h6">
        Atención: stock crítico
      </Alert.Heading>

      <p className="mb-2">
        {productosCriticos.length === 1
          ? 'Hay 1 producto que necesita revisión.'
          : `Hay ${productosCriticos.length} productos que necesitan revisión.`}
      </p>

      <ul className="mb-0">
        {productosCriticos.map(function (producto) {
          return (
            <li key={producto.id}>
              {producto.nombre}: {producto.stock} unidades
            </li>
          );
        })}
      </ul>
    </Alert>
  );
}

export default AlertaStock;
