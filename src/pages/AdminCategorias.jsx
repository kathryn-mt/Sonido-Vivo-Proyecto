import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Form,
  Spinner,
  Table
} from 'react-bootstrap';
import { useTituloPagina } from '../hooks/useTituloPagina';
import { useCatalogo } from '../context/CatalogoContext';
import {
  listarCategorias,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria
} from '../services/categoriaService';

function AdminCategorias() {
  useTituloPagina('Administración de categorías');

  const catalogo = useCatalogo();

  const [categorias, setCategorias] = useState([]);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [idEdicion, setIdEdicion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  const cargarCategorias = useCallback(async () => {
    setCargando(true);

    try {
      const resultado = await listarCategorias();
      setCategorias(resultado);
      setError('');
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
        'No fue posible cargar las categorías.'
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarCategorias();
  }, [cargarCategorias]);

  function limpiarFormulario() {
    setIdEdicion(null);
    setNombre('');
    setDescripcion('');
  }

  function editarCategoria(categoria) {
    setIdEdicion(categoria.id_categoria);
    setNombre(categoria.nombre);
    setDescripcion(categoria.descripcion || '');
    setMensaje('');
    setError('');
  }

  async function guardarCategoria(evento) {
    evento.preventDefault();

    if (procesando) return;

    const datos = {
      nombre: nombre.trim(),
      descripcion: descripcion.trim()
    };

    if (!datos.nombre || datos.nombre.length > 100) {
      setError('Ingresa un nombre de máximo 100 caracteres.');
      return;
    }

    if (datos.descripcion.length > 1000) {
      setError('La descripción no puede superar 1000 caracteres.');
      return;
    }

    setProcesando(true);
    setMensaje('');
    setError('');

    try {
      if (idEdicion === null) {
        await crearCategoria(datos);
        setMensaje('Categoría creada correctamente.');
      } else {
        await actualizarCategoria(idEdicion, datos);
        setMensaje('Categoría actualizada correctamente.');
      }

      limpiarFormulario();
      await cargarCategorias();

      if (catalogo.refrescarProductos) {
        await catalogo.refrescarProductos();
      }
    } catch (err) {
      setMensaje('');
      setError(
        err.response?.data?.mensaje ||
        err.message ||
        'No fue posible guardar la categoría.'
      );
    } finally {
      setProcesando(false);
    }
  }

  async function quitarCategoria(categoria) {
    if (procesando) return;

    const confirmado = window.confirm(
      `¿Eliminar la categoría "${categoria.nombre}"?`
    );

    if (!confirmado) return;

    setProcesando(true);
    setMensaje('');
    setError('');

    try {
      await eliminarCategoria(categoria.id_categoria);

      if (idEdicion === categoria.id_categoria) {
        limpiarFormulario();
      }

      setMensaje('Categoría eliminada correctamente.');
      await cargarCategorias();
    } catch (err) {
      setMensaje('');
      setError(
        err.response?.data?.mensaje ||
        'No fue posible eliminar la categoría.'
      );
    } finally {
      setProcesando(false);
    }
  }

  return (
    <section className="py-5">
      <h1 className="fw-bold mb-3">
        Administración de categorías
      </h1>

      <p className="text-muted">
        Crea y modifica las categorías del catálogo de Sonido Vivo.
        No se pueden eliminar categorías asociadas a productos.
      </p>

      {mensaje && <Alert variant="success">{mensaje}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}

      <Card className="mb-4">
        <Card.Body>
          <h2 className="h5">
            {idEdicion === null
              ? 'Agregar categoría'
              : 'Editar categoría'}
          </h2>

          <Form onSubmit={guardarCategoria}>
            <Form.Group className="mb-3" controlId="categoria-nombre">
              <Form.Label>Nombre</Form.Label>
              <Form.Control
                type="text"
                value={nombre}
                onChange={evento => setNombre(evento.target.value)}
                maxLength={100}
                required
                disabled={procesando}
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="categoria-descripcion">
              <Form.Label>Descripción</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={descripcion}
                onChange={evento => setDescripcion(evento.target.value)}
                maxLength={1000}
                disabled={procesando}
              />
            </Form.Group>

            <Button type="submit" disabled={procesando}>
              {procesando
                ? 'Guardando...'
                : idEdicion === null
                  ? 'Crear categoría'
                  : 'Guardar cambios'}
            </Button>

            {idEdicion !== null && (
              <Button
                type="button"
                variant="secondary"
                className="ms-2"
                onClick={limpiarFormulario}
                disabled={procesando}
              >
                Cancelar
              </Button>
            )}
          </Form>
        </Card.Body>
      </Card>

      <h2 className="h5">Categorías registradas</h2>

      {cargando ? (
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Cargando...</span>
        </Spinner>
      ) : (
        <Table striped bordered responsive>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Descripción</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            {categorias.length === 0 ? (
              <tr>
                <td colSpan={3}>No hay categorías registradas.</td>
              </tr>
            ) : (
              categorias.map(categoria => (
                <tr key={categoria.id_categoria}>
                  <td>{categoria.nombre}</td>
                  <td>{categoria.descripcion || 'Sin descripción'}</td>
                  <td>
                    <Button
                      size="sm"
                      variant="outline-primary"
                      className="me-2"
                      disabled={procesando}
                      onClick={() => editarCategoria(categoria)}
                    >
                      Editar
                    </Button>

                    <Button
                      size="sm"
                      variant="outline-danger"
                      disabled={procesando}
                      onClick={() => quitarCategoria(categoria)}
                    >
                      Eliminar
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      )}
    </section>
  );
}

export default AdminCategorias;
