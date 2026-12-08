// @vitest-environment jsdom

import {afterEach,describe,expect,it,vi} from 'vitest';

import {cleanup,fireEvent,render,screen} from '@testing-library/react';

import '@testing-library/jest-dom/vitest';

import FormularioProducto from './FormularioProducto';

const datosValidos = {
  codigo: 'AUD-001',
  nombre: 'Parlante Bluetooth',
  marca: 'JBL',
  modelo: 'Flip 6',
  categoria: 'Audio',
  precio: '89990',
  precioAnterior: '',
  stock: '10',
  descripcion: 'Parlante portátil Bluetooth',
  imagen: ''
};

function renderizarFormulario(props = {}) {
  const onGuardar = props.onGuardar || vi.fn();
  const onCancelar = props.onCancelar || vi.fn();

  render(
    <FormularioProducto
      producto={props.producto || null}
      productos={props.productos || []}
      onGuardar={onGuardar}
      onCancelar={onCancelar}
    />
  );

  return { onGuardar, onCancelar };
}

function completarFormulario(cambios = {}) {
  const datos = {
    ...datosValidos,
    ...cambios
  };

  const campos = [
    ['Código', datos.codigo],
    ['Nombre', datos.nombre],
    ['Marca', datos.marca],
    ['Modelo', datos.modelo],
    ['Precio actual', datos.precio],
    ['Precio anterior (opcional)', datos.precioAnterior],
    ['Stock', datos.stock],
    ['Descripción', datos.descripcion],
    ['Ruta de imagen (opcional)', datos.imagen]
  ];

  campos.forEach(function ([nombre, valor]) {
    fireEvent.change(screen.getByLabelText(nombre), {
      target: { value: valor }
    });
  });

  fireEvent.change(screen.getByLabelText('Categoría'), {
    target: { value: datos.categoria }
  });
}

describe('Formulario de productos - Katy', function () {

  afterEach(function () {
    cleanup();
  });

  it('muestra el formulario para agregar productos', function () {
    renderizarFormulario();

    expect(
      screen.getByRole('heading', { name: 'Agregar producto' })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: 'Agregar producto' })
    ).toBeInTheDocument();
  });

  it('carga los datos de un producto al editarlo', function () {
    const producto = {
      id: 1,
      ...datosValidos,
      precio: 89990,
      precioAnterior: null,
      stock: 10
    };

    renderizarFormulario({ producto });

    expect(screen.getByLabelText('Código')).toHaveValue('AUD-001');
    expect(screen.getByLabelText('Nombre')).toHaveValue('Parlante Bluetooth');

    expect(
      screen.getByRole('heading', { name: 'Editar producto' })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: 'Guardar cambios' })
    ).toBeInTheDocument();
  });

  it('rechaza el envío cuando faltan campos obligatorios', function () {
    const { onGuardar } = renderizarFormulario();

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar producto' })
    );

    expect(screen.getByText('El código es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La marca es obligatoria.')).toBeInTheDocument();
    expect(screen.getByText('El modelo es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('Selecciona una categoría.')).toBeInTheDocument();
    expect(screen.getByText('La descripción es obligatoria.')).toBeInTheDocument();

    expect(onGuardar).not.toHaveBeenCalled();
  });

  it('rechaza códigos de productos duplicados', function () {
    const { onGuardar } = renderizarFormulario({
      productos: [
        { id: 1, codigo: 'AUD-001' }
      ]
    });

    completarFormulario();

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar producto' })
    );

    expect(
      screen.getByText('Este código ya está registrado.')
    ).toBeInTheDocument();

    expect(onGuardar).not.toHaveBeenCalled();
  });

  it('rechaza precios negativos', function () {
    const { onGuardar } = renderizarFormulario();

    completarFormulario({ precio: '-100' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar producto' })
    );

    expect(
      screen.getByText('El precio debe ser un entero mayor que cero.')
    ).toBeInTheDocument();

    expect(onGuardar).not.toHaveBeenCalled();
  });

  it('rechaza cantidades de stock negativas', function () {
    const { onGuardar } = renderizarFormulario();

    completarFormulario({ stock: '-5' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar producto' })
    );

    expect(
      screen.getByText('El stock debe ser un entero igual o mayor que cero.')
    ).toBeInTheDocument();

    expect(onGuardar).not.toHaveBeenCalled();
  });

  it('permite guardar un producto válido', function () {
    const { onGuardar } = renderizarFormulario();

    completarFormulario({
      precioAnterior: '120000'
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar producto' })
    );

    expect(onGuardar).toHaveBeenCalledTimes(1);

    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({
        codigo: 'AUD-001',
        nombre: 'Parlante Bluetooth',
        marca: 'JBL',
        categoria: 'Audio',
        precio: 89990,
        precioAnterior: 120000,
        stock: 10
      })
    );
  });

  it('permite guardar productos sin precio anterior', function () {
    const { onGuardar } = renderizarFormulario();

    completarFormulario();

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar producto' })
    );

    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({
        precioAnterior: null
      })
    );
  });

  it('ejecuta la acción de cancelar', function () {
    const { onCancelar } = renderizarFormulario();

    fireEvent.click(
      screen.getByRole('button', { name: 'Cancelar' })
    );

    expect(onCancelar).toHaveBeenCalledTimes(1);
  });

  it('normaliza los datos antes de enviarlos', function () {
    const { onGuardar } = renderizarFormulario();

    completarFormulario({
      codigo: ' mic-009 ',
      nombre: ' Micrófono dinámico ',
      marca: ' Shure ',
      modelo: ' SM58 ',
      descripcion: ' Micrófono profesional '
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar producto' })
    );

    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({
        codigo: 'MIC-009',
        nombre: 'Micrófono dinámico',
        marca: 'Shure',
        modelo: 'SM58',
        descripcion: 'Micrófono profesional'
      })
    );
  });

});
