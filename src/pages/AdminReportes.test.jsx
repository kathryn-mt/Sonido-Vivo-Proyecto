// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor
} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';

const reportesServiceMocks = vi.hoisted(function() {
    return {
        obtenerResumenAdministrativo: vi.fn(),
        obtenerVentasPorPeriodo: vi.fn(),
        obtenerResumenPagos: vi.fn(),
        obtenerProductosMasVendidos: vi.fn()
    };
});

vi.mock('../services/reportesService.js', function() {
    return reportesServiceMocks;
});

import AdminReportes from './AdminReportes.jsx';

function renderizar() {
    return render(
        <MemoryRouter>
            <AdminReportes />
        </MemoryRouter>
    );
}

describe('Reportes administrativos', function() {
    beforeEach(function() {
        reportesServiceMocks.obtenerResumenAdministrativo.mockResolvedValue({
            resumen: {
                total_usuarios: 3,
                total_productos: 51,
                total_pedidos: 4,
                total_ventas_aprobadas_clp: '359970',
                pedidos_pagados: 2,
                pagos_pendientes: 2
            }
        });
        reportesServiceMocks.obtenerVentasPorPeriodo.mockResolvedValue({
            ventas: [
                {
                    periodo: '2026-12-05',
                    ventas_aprobadas_clp: '279980',
                    pedidos_pagados: 1
                },
                {
                    periodo: '2026-12-08',
                    ventas_aprobadas_clp: '79990',
                    pedidos_pagados: 1
                }
            ]
        });
        reportesServiceMocks.obtenerResumenPagos.mockResolvedValue({
            resumen: { aprobados: 2, en_proceso: 2, rechazados: 0 }
        });
        reportesServiceMocks.obtenerProductosMasVendidos.mockResolvedValue({
            productos: [
                {
                    nombre: 'Guitarra 3/4 Niños',
                    unidades_vendidas: 2,
                    ventas_aprobadas_clp: '159980'
                },
                {
                    nombre: 'Micrófono Condensador',
                    unidades_vendidas: 1,
                    ventas_aprobadas_clp: '199990'
                }
            ]
        });
    });

    afterEach(function() {
        cleanup();
        vi.clearAllMocks();
    });

    it('muestra indicadores, ventas, estados y productos recibidos de la API', async function() {
        renderizar();

        expect(await screen.findByText('Total de usuarios')).toBeInTheDocument();
        expect(screen.getByText('3')).toBeInTheDocument();
        expect(screen.getByText('51')).toBeInTheDocument();
        expect(screen.getAllByText('$359.970')).toHaveLength(2);
        expect(await screen.findAllByText('05-12-2026')).toHaveLength(2);
        expect(screen.getAllByText('$279.980')).toHaveLength(2);
        expect(screen.getAllByText('$79.990')).toHaveLength(2);
        const filaGuitarra = await screen.findByRole('row', {
            name: /Guitarra 3\/4 Niños/
        });
        const filaMicrofono = screen.getByRole('row', {
            name: /Micrófono Condensador/
        });
        expect(filaGuitarra).toHaveTextContent('2');
        expect(filaGuitarra).toHaveTextContent('$159.980');
        expect(filaMicrofono).toHaveTextContent('1');
        expect(filaMicrofono).toHaveTextContent('$199.990');
        expect(screen.getByText('En proceso')).toBeInTheDocument();
        expect(screen.getByText('Rechazados')).toBeInTheDocument();
        expect(reportesServiceMocks.obtenerResumenAdministrativo).toHaveBeenCalledOnce();
        expect(reportesServiceMocks.obtenerResumenPagos).toHaveBeenCalledOnce();
        expect(reportesServiceMocks.obtenerProductosMasVendidos).toHaveBeenCalledOnce();
    });

    it('envía fechas y agrupación seleccionadas al filtrar ventas', async function() {
        renderizar();
        await screen.findAllByText('05-12-2026');
        expect(reportesServiceMocks.obtenerVentasPorPeriodo).toHaveBeenLastCalledWith(
            expect.any(String),
            expect.any(String),
            'dia'
        );

        fireEvent.change(screen.getByLabelText('Desde'), {
            target: { value: '2026-12-01' }
        });
        fireEvent.change(screen.getByLabelText('Hasta'), {
            target: { value: '2026-12-10' }
        });
        fireEvent.change(screen.getByLabelText('Agrupar por'), {
            target: { value: 'mes' }
        });
        fireEvent.click(screen.getByRole('button', { name: 'Consultar ventas' }));

        await waitFor(function() {
            expect(reportesServiceMocks.obtenerVentasPorPeriodo).toHaveBeenLastCalledWith(
                '2026-12-01',
                '2026-12-10',
                'mes'
            );
        });
    });

    it('previene consultas con un rango de fechas invertido', async function() {
        renderizar();
        await screen.findAllByText('05-12-2026');
        const llamadasAntes = reportesServiceMocks.obtenerVentasPorPeriodo.mock.calls.length;

        fireEvent.change(screen.getByLabelText('Desde'), {
            target: { value: '2026-12-11' }
        });
        fireEvent.change(screen.getByLabelText('Hasta'), {
            target: { value: '2026-12-10' }
        });
        fireEvent.click(screen.getByRole('button', { name: 'Consultar ventas' }));

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'La fecha de inicio no puede ser posterior a la fecha de término.'
        );
        expect(reportesServiceMocks.obtenerVentasPorPeriodo).toHaveBeenCalledTimes(llamadasAntes);
    });

    it('mantiene compatibilidad con los nombres anteriores de monto y fecha', async function() {
        reportesServiceMocks.obtenerVentasPorPeriodo.mockResolvedValue({
            ventas: [{ fecha: '09/12/2026', total_ventas: '12000' }]
        });
        renderizar();

        expect(await screen.findAllByText('09-12-2026')).toHaveLength(2);
        expect(screen.getAllByText('$12.000')).toHaveLength(3);
    });

    it('muestra estado vacío con una lista nula y no falla con montos nulos', async function() {
        reportesServiceMocks.obtenerVentasPorPeriodo.mockResolvedValueOnce({
            ventas: null
        });
        renderizar();

        expect(await screen.findByText('No hay ventas para el período seleccionado.'))
            .toBeInTheDocument();

        reportesServiceMocks.obtenerVentasPorPeriodo.mockResolvedValue({
            ventas: [{ periodo: null, ventas_aprobadas_clp: null }]
        });
        fireEvent.change(screen.getByLabelText('Desde'), {
            target: { value: '2026-12-02' }
        });
        fireEvent.click(screen.getByRole('button', { name: 'Consultar ventas' }));

        expect(await screen.findAllByText('Sin período')).toHaveLength(2);
        expect(screen.queryByText('NaN')).not.toBeInTheDocument();
    });

    it.each([
        ['lista vacía', { productos: [] }],
        ['lista nula', { productos: null }],
        ['respuesta nula', null],
        ['arreglo vacío', []]
    ])('muestra estado vacío cuando productos llega como %s', async function(_caso, respuesta) {
        reportesServiceMocks.obtenerProductosMasVendidos.mockResolvedValue(respuesta);
        renderizar();

        expect(await screen.findByText('No hay productos vendidos para mostrar.'))
            .toBeInTheDocument();
    });

    it('mantiene los campos anteriores y muestra guiones en valores nulos', async function() {
        reportesServiceMocks.obtenerProductosMasVendidos.mockResolvedValue({
            productos: [
                {
                    nombre_producto: 'Producto anterior',
                    unidades_vendidas: null,
                    total_vendido: null
                },
                {
                    nombre_producto: 'Producto con campo antiguo',
                    unidades_vendidas: '3',
                    total_vendido: '45000'
                }
            ]
        });
        renderizar();

        const filaSinMontos = await screen.findByRole('row', {
            name: /Producto anterior/
        });
        const filaAnterior = screen.getByRole('row', {
            name: /Producto con campo antiguo/
        });
        expect(filaSinMontos).toHaveTextContent('—');
        expect(filaSinMontos).not.toHaveTextContent('NaN');
        expect(filaAnterior).toHaveTextContent('3');
        expect(filaAnterior).toHaveTextContent('$45.000');
    });

    it('muestra errores de la API sin ocultar el contenido principal', async function() {
        reportesServiceMocks.obtenerResumenPagos.mockRejectedValue(
            new Error('No tienes permisos para consultar los reportes administrativos.')
        );
        renderizar();

        expect(await screen.findByText(
            'No tienes permisos para consultar los reportes administrativos.'
        )).toBeInTheDocument();
        expect(await screen.findByText('Guitarra 3/4 Niños')).toBeInTheDocument();
    });
});
