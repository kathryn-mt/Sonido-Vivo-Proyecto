// @vitest-environment jsdom

import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';

import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';

import '@testing-library/jest-dom/vitest';

const catalogoMocks = vi.hoisted(function () {
  return {
    useCatalogo: vi.fn(),
    crearProducto: vi.fn(),
    actualizarProducto: vi.fn(),
    eliminarProducto: vi.fn()
  };
});

vi.mock('../context/CatalogoContext', function () {
  return {
    useCatalogo: catalogoMocks.useCatalogo
  };
});

// Simular formulario para probar la lógica de administración.
vi.mock('../components/organisms/FormularioProducto', function () {
  return {
    default: function FormularioProductoMock(props) {
      return (
        <div>
          <h2>
            {props.producto ? 'Editar producto' : 'Agregar producto'}
          </h2>

          <button
            type="button"
            onClick={function () {
              props.onGuardar({
                codigo: 'GUIT-001',
                nombre: 'Guitarra eléctrica',
                marca: 'Fender',
                modelo: 'Stratocaster',
                categoria: 'Guitarras Eléctricas',
                precio: 450000,
                precioAnterior: null,
                stock: 10,
                descripcion: 'Guitarra eléctrica',
                imagen: '/assets/logo.jpg'
              });
            }}
          >
            Simular guardar producto
          </button>

          <button
            type="button"
            onClick={props.onCancelar}
          >
            Cancelar formulario
          </button>
        </div>
      );
    }
  };
});

// Simular tabla para comprobar las acciones de la página.
vi.mock('../components/organisms/TablaProductos', function () {
  return {
    default: function TablaProductosMock(props) {
      return (
        <div>
          {props.productos.map(function (producto) {
            return (
              <div key={producto.id}>
                <span>{producto.nombre}</span>

                <button
                  type="button"
                  onClick={function () {
                    props.onEditar(producto.id);
                  }}
                >
                  Editar {producto.nombre}
                </button>

                <button
                  type="button"
                  onClick={function () {
                    props.onEliminar(producto.id);
                  }}
                >
                  Solicitar eliminación {producto.nombre}
                </button>
              </div>
            );
          })}
        </div>
      );
    }
  };
});

import AdminProductos from './AdminProductos';

const productosIniciales = [
  {
    id: 1,
    codigo: 'GUIT-001',
    nombre: 'Guitarra',
    marca: 'Fender',
    modelo: 'Stratocaster',
    categoria: 'Guitarras Eléctricas',
    precio: 450000,
    precioAnterior: null,
    stock: 3,
    descripcion: 'Guitarra eléctrica',
    imagen: '/assets/logo.jpg'
  },
  {
    id: 2,
    codigo: 'MIC-001',
    nombre: 'Micrófono',
    marca: 'Shure',
    modelo: 'SM58',
    categoria: 'Micrófonos',
    precio: 120000,
    precioAnterior: null,
    stock: 20,
    descripcion: 'Micrófono dinámico',
    imagen: '/assets/logo.jpg'
  }
];

const datosFormulario = {
  codigo: 'GUIT-001',
  nombre: 'Guitarra eléctrica',
  marca: 'Fender',
  modelo: 'Stratocaster',
  categoria: 'Guitarras Eléctricas',
  precio: 450000,
  precioAnterior: null,
  stock: 10,
  descripcion: 'Guitarra eléctrica',
  imagen: '/assets/logo.jpg'
};

function renderizar() {
  return render(<AdminProductos />);
}

describe('Administración de productos - Katy', function () {

  beforeEach(function () {
    vi.resetAllMocks();

    catalogoMocks.useCatalogo.mockReturnValue({
      productos: productosIniciales,
      cargando: false,
      error: '',
      crearProducto: catalogoMocks.crearProducto,
      actualizarProducto: catalogoMocks.actualizarProducto,
      eliminarProducto: catalogoMocks.eliminarProducto
    });

    catalogoMocks.crearProducto.mockResolvedValue({});
    catalogoMocks.actualizarProducto.mockResolvedValue({});
    catalogoMocks.eliminarProducto.mockResolvedValue(true);
  });

  afterEach(function () {
    cleanup();
  });

  it('muestra el inventario de productos', function () {
    renderizar();

    expect(
      screen.getByRole('heading', {
        name: 'Administración de Productos'
      })
    ).toBeInTheDocument();

    expect(screen.getByText('Inventario (2 productos)'))
      .toBeInTheDocument();

    expect(screen.getByText('Guitarra')).toBeInTheDocument();
    expect(screen.getByText('Micrófono')).toBeInTheDocument();
  });

  it('permite crear un producto', async function () {
    renderizar();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Simular guardar producto'
      })
    );

    await waitFor(function () {
      expect(catalogoMocks.crearProducto)
        .toHaveBeenCalledWith(datosFormulario);
    });

    expect(
      await screen.findByText('Producto agregado correctamente.')
    ).toBeInTheDocument();
  });

  it('permite editar un producto', async function () {
    renderizar();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Editar Guitarra'
      })
    );

    expect(
      screen.getByRole('heading', { name: 'Editar producto' })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Simular guardar producto'
      })
    );

    await waitFor(function () {
      expect(catalogoMocks.actualizarProducto)
        .toHaveBeenCalledWith(1, datosFormulario);
    });

    expect(
      await screen.findByText('Producto actualizado correctamente.')
    ).toBeInTheDocument();
  });

  it('solicita confirmación antes de eliminar', function () {
    renderizar();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Solicitar eliminación Guitarra'
      })
    );

    expect(
      screen.getByText('¿Deseas eliminar Guitarra?')
    ).toBeInTheDocument();

    expect(catalogoMocks.eliminarProducto)
      .not.toHaveBeenCalled();
  });

  it('cancela la eliminación del producto', function () {
    renderizar();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Solicitar eliminación Guitarra'
      })
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Cancelar' })
    );

    expect(
      screen.queryByText('¿Deseas eliminar Guitarra?')
    ).not.toBeInTheDocument();

    expect(catalogoMocks.eliminarProducto)
      .not.toHaveBeenCalled();
  });

  it('elimina un producto después de confirmar', async function () {
    renderizar();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Solicitar eliminación Guitarra'
      })
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Sí, eliminar' })
    );

    await waitFor(function () {
      expect(catalogoMocks.eliminarProducto)
        .toHaveBeenCalledWith(1);
    });

    expect(
      await screen.findByText('Producto eliminado correctamente.')
    ).toBeInTheDocument();
  });

  it('muestra el error HTTP 403 al crear un producto', async function () {
    catalogoMocks.crearProducto.mockRejectedValue({
      response: { status: 403 }
    });

    renderizar();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Simular guardar producto'
      })
    );

    expect(
      await screen.findByText(
        'No tienes permisos para realizar esta operación.'
      )
    ).toBeInTheDocument();
  });

  it('muestra el error HTTP 400 enviado por el servidor', async function () {
    catalogoMocks.crearProducto.mockRejectedValue({
      response: {
        status: 400,
        data: { mensaje: 'El código ya existe.' }
      }
    });

    renderizar();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Simular guardar producto'
      })
    );

    expect(
      await screen.findByText('El código ya existe.')
    ).toBeInTheDocument();
  });

  it('muestra el conflicto HTTP 409 al eliminar', async function () {
    catalogoMocks.eliminarProducto.mockRejectedValue({
      response: {
        status: 409,
        data: { mensaje: 'El producto tiene pedidos asociados.' }
      }
    });

    renderizar();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Solicitar eliminación Guitarra'
      })
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Sí, eliminar' })
    );

    expect(
      await screen.findByText(
        'El producto tiene pedidos asociados.'
      )
    ).toBeInTheDocument();
  });

  it('muestra el error cuando falla la conexión', async function () {
    catalogoMocks.crearProducto.mockRejectedValue(
      new Error('Network Error')
    );

    renderizar();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Simular guardar producto'
      })
    );

    expect(
      await screen.findByText(
        'No fue posible conectar con el servidor.'
      )
    ).toBeInTheDocument();
  });

  it('muestra el indicador mientras carga el catálogo', function () {
    catalogoMocks.useCatalogo.mockReturnValue({
      productos: [],
      cargando: true,
      error: '',
      crearProducto: catalogoMocks.crearProducto,
      actualizarProducto: catalogoMocks.actualizarProducto,
      eliminarProducto: catalogoMocks.eliminarProducto
    });

    renderizar();

    expect(screen.getByText('Cargando productos...'))
      .toBeInTheDocument();
  });

  it('muestra el error cuando no se puede cargar el catálogo', function () {
    catalogoMocks.useCatalogo.mockReturnValue({
      productos: [],
      cargando: false,
      error: 'No fue posible cargar los productos.',
      crearProducto: catalogoMocks.crearProducto,
      actualizarProducto: catalogoMocks.actualizarProducto,
      eliminarProducto: catalogoMocks.eliminarProducto
    });

    renderizar();

    expect(
      screen.getByText('No fue posible cargar los productos.')
    ).toBeInTheDocument();
  });

  it('muestra las alertas de stock crítico', function () {
    renderizar();

    expect(
      screen.getByText('Atención: stock crítico')
    ).toBeInTheDocument();

    expect(
      screen.getByText('Guitarra: 3 unidades')
    ).toBeInTheDocument();
  });

});
