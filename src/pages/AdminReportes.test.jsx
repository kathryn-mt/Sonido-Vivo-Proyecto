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
                ventas_aprobadas: 359970,
                pedidos_pagados: 2,
                pagos_pendientes: 2
            }
        });
        reportesServiceMocks.obtenerVentasPorPeriodo.mockResolvedValue({
            ventas: [
                { fecha: '05/12/2026', total_ventas: 279980 },
                { fecha: '08/12/2026', total_ventas: 79990 }
            ]
        });
        reportesServiceMocks.obtenerResumenPagos.mockResolvedValue({
            resumen: { aprobados: 2, en_proceso: 2, rechazados: 0 }
        });
        reportesServiceMocks.obtenerProductosMasVendidos.mockResolvedValue({
            productos: [
                {
                    nombre_producto: 'Guitarra 3/4 Niños',
                    unidades_vendidas: 2,
                    total_vendido: 159980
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
        expect(screen.getByText('$359.970')).toBeInTheDocument();
        expect(await screen.findByText('05/12/2026')).toBeInTheDocument();
        expect(await screen.findByText('Guitarra 3/4 Niños')).toBeInTheDocument();
        expect(screen.getByText('En proceso')).toBeInTheDocument();
        expect(screen.getByText('Rechazados')).toBeInTheDocument();
        expect(reportesServiceMocks.obtenerResumenAdministrativo).toHaveBeenCalledOnce();
        expect(reportesServiceMocks.obtenerResumenPagos).toHaveBeenCalledOnce();
        expect(reportesServiceMocks.obtenerProductosMasVendidos).toHaveBeenCalledOnce();
    });

    it('envía fechas y agrupación seleccionadas al filtrar ventas', async function() {
        renderizar();
        await screen.findByText('05/12/2026');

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
        await screen.findByText('05/12/2026');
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
