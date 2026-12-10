import { afterEach, describe, expect, it, vi } from 'vitest';

const apiMock = vi.hoisted(function() {
    return {
        get: vi.fn()
    };
});

vi.mock('./api.js', function() {
    return { default: apiMock };
});

import {
    obtenerProductosMasVendidos,
    obtenerResumenAdministrativo,
    obtenerResumenPagos,
    obtenerVentasPorPeriodo
} from './reportesService.js';

describe('Servicio de reportes', function() {
    afterEach(function() {
        vi.clearAllMocks();
    });

    it('consulta los cuatro endpoints de reportes existentes', async function() {
        const respuesta = { resumen: { total_usuarios: 3 } };
        apiMock.get.mockResolvedValue({ data: respuesta });

        await expect(obtenerResumenAdministrativo()).resolves.toEqual(respuesta);
        await expect(obtenerResumenPagos()).resolves.toEqual(respuesta);
        await expect(obtenerProductosMasVendidos()).resolves.toEqual(respuesta);

        expect(apiMock.get).toHaveBeenNthCalledWith(1, '/v1/reportes/resumen');
        expect(apiMock.get).toHaveBeenNthCalledWith(2, '/v1/reportes/pagos');
        expect(apiMock.get).toHaveBeenNthCalledWith(
            3,
            '/v1/reportes/ventas/productos'
        );
    });

    it('envía los filtros de ventas con los nombres de query requeridos', async function() {
        apiMock.get.mockResolvedValue({ data: { ventas: [] } });

        await obtenerVentasPorPeriodo('2026-12-01', '2026-12-10', 'dia');

        expect(apiMock.get).toHaveBeenCalledWith('/v1/reportes/ventas', {
            params: {
                fecha_inicio: '2026-12-01',
                fecha_fin: '2026-12-10',
                agrupacion: 'dia'
            }
        });
    });

    it.each([
        [401, 'Tu sesión ya no es válida. Inicia sesión nuevamente.'],
        [403, 'No tienes permisos para consultar los reportes administrativos.']
    ])('explica el error HTTP %s', async function(estado, mensaje) {
        apiMock.get.mockRejectedValue({
            response: { status: estado, data: {} }
        });

        await expect(obtenerResumenAdministrativo()).rejects.toThrow(mensaje);
    });

    it('conserva el mensaje de error entregado por la API', async function() {
        apiMock.get.mockRejectedValue({
            response: {
                status: 500,
                data: { mensaje: 'Reporte temporalmente no disponible' }
            }
        });

        await expect(obtenerResumenPagos()).rejects.toThrow(
            'Reporte temporalmente no disponible'
        );
    });
});
