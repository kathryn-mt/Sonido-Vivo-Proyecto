import { useEffect, useState } from 'react';
import {
    Alert,
    Button,
    Card,
    Col,
    Form,
    Row,
    Spinner,
    Table
} from 'react-bootstrap';

import { useTituloPagina } from '../hooks/useTituloPagina';
import {
    obtenerProductosMasVendidos,
    obtenerResumenAdministrativo,
    obtenerResumenPagos,
    obtenerVentasPorPeriodo
} from '../services/reportesService';
import '../styles/reportes.css';

const INDICADORES = [
    { etiqueta: 'Total de usuarios', claves: ['total_usuarios', 'usuarios'] },
    { etiqueta: 'Total de productos', claves: ['total_productos', 'productos'] },
    { etiqueta: 'Total de pedidos', claves: ['total_pedidos', 'pedidos'] },
    {
        etiqueta: 'Ventas aprobadas',
        claves: [
            'total_ventas_aprobadas_clp',
            'ventas_aprobadas',
            'total_ventas_aprobadas',
            'ventas',
            'total_ventas'
        ],
        moneda: true
    },
    { etiqueta: 'Pedidos pagados', claves: ['pedidos_pagados', 'total_pedidos_pagados'] },
    { etiqueta: 'Pagos pendientes', claves: ['pagos_pendientes', 'total_pagos_pendientes'] }
];

const ESTADOS_PAGO = [
    {
        etiqueta: 'Aprobados',
        claves: ['aprobado', 'aprobados', 'approved', 'pagado', 'pagados', 'pagos_aprobados']
    },
    {
        etiqueta: 'En proceso',
        claves: [
            'en_proceso', 'en proceso', 'pendiente', 'pendientes', 'in_process',
            'pagos_en_proceso'
        ]
    },
    {
        etiqueta: 'Rechazados',
        claves: ['rechazado', 'rechazados', 'rejected', 'pagos_rechazados']
    },
    {
        etiqueta: 'Cancelados',
        claves: ['cancelado', 'cancelados', 'cancelled', 'canceled', 'pagos_cancelados']
    },
    {
        etiqueta: 'Con error',
        claves: ['error', 'con_error', 'fallido', 'fallidos', 'pagos_con_error']
    }
];

function fechaLocal(fecha) {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
}

function normalizarClave(valor) {
    return String(valor)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
        .toLowerCase()
        .replace(/[\s-]+/g, '_');
}

function encontrarValor(objeto, claves) {
    if (!objeto || typeof objeto !== 'object' || Array.isArray(objeto)) {
        return undefined;
    }

    const clavesNormalizadas = new Set(claves.map(normalizarClave));
    const clave = Object.keys(objeto).find((nombre) =>
        clavesNormalizadas.has(normalizarClave(nombre))
    );

    return clave === undefined ? undefined : objeto[clave];
}

function desempaquetarObjeto(respuesta, clave) {
    if (!respuesta || typeof respuesta !== 'object' || Array.isArray(respuesta)) {
        throw new Error('La respuesta del servidor no contiene un resumen válido.');
    }

    const contenido = respuesta[clave];
    return contenido && typeof contenido === 'object' && !Array.isArray(contenido)
        ? contenido
        : respuesta;
}

function desempaquetarLista(respuesta, claves) {
    if (respuesta === null || respuesta === undefined) {
        return [];
    }

    if (Array.isArray(respuesta)) {
        return respuesta;
    }

    if (respuesta && typeof respuesta === 'object') {
        for (const clave of claves) {
            if (Array.isArray(respuesta[clave])) {
                return respuesta[clave];
            }
            if (
                Object.hasOwn(respuesta, clave) &&
                (respuesta[clave] === null || respuesta[clave] === undefined)
            ) {
                return [];
            }
        }
    }

    throw new Error('La respuesta del servidor no contiene una lista de resultados válida.');
}

function obtenerConteoPagos(resumen, claves) {
    const valor = encontrarValor(resumen, claves);
    if (valor !== undefined && Number.isFinite(Number(valor))) {
        return Number(valor);
    }

    const pagos = Array.isArray(resumen)
        ? resumen
        : Array.isArray(resumen?.pagos)
            ? resumen.pagos
            : Array.isArray(resumen?.resumen)
                ? resumen.resumen
                : [];
    const coincidencia = pagos.find((pago) => {
        const estado = normalizarClave(
            pago.estado || pago.estado_pago || pago.status || ''
        );
        return claves.some((clave) => normalizarClave(clave) === estado);
    });

    const conteo = coincidencia?.cantidad ?? coincidencia?.total ?? coincidencia?.count;
    return conteo !== undefined && Number.isFinite(Number(conteo))
        ? Number(conteo)
        : undefined;
}

function formatearMoneda(valor) {
    const numero = Number(valor);
    return Number.isFinite(numero)
        ? new Intl.NumberFormat('es-CL', {
            style: 'currency',
            currency: 'CLP',
            maximumFractionDigits: 0
        }).format(numero)
        : '—';
}

function formatearNumero(valor) {
    const numero = Number(valor);
    return Number.isFinite(numero)
        ? new Intl.NumberFormat('es-CL').format(numero)
        : '—';
}

function convertirNumero(valor) {
    if (valor === null || valor === undefined || valor === '') {
        return null;
    }

    const numero = Number(valor);
    return Number.isFinite(numero) ? numero : null;
}

function formatearPeriodo(periodo) {
    const valor = String(periodo ?? '');
    const fechaIso = valor.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (fechaIso) {
        return `${fechaIso[3]}-${fechaIso[2]}-${fechaIso[1]}`;
    }

    const fechaLocal = valor.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (fechaLocal) {
        return `${fechaLocal[1]}-${fechaLocal[2]}-${fechaLocal[3]}`;
    }

    return valor;
}

function extraerVentas(respuesta) {
    if (respuesta === null || respuesta === undefined) {
        return [];
    }

    const claveLista = ['ventas', 'resultados', 'datos'].find((clave) =>
        Object.hasOwn(respuesta, clave)
    );
    const registros = Array.isArray(respuesta)
        ? respuesta
        : claveLista ? respuesta[claveLista] : undefined;

    if (registros === null || registros === undefined) {
        return [];
    }

    if (!Array.isArray(registros)) {
        throw new Error('La respuesta del servidor no contiene una lista de ventas válida.');
    }

    return registros.map((registro) => ({
        etiqueta: encontrarValor(registro, [
            'periodo', 'fecha', 'dia', 'mes', 'fecha_venta', 'agrupacion'
        ]) ?? '',
        total: convertirNumero(encontrarValor(registro, [
            'ventas_aprobadas_clp', 'ventas_aprobadas', 'total_ventas',
            'monto_total', 'total_clp', 'monto', 'total'
        ]))
    }));
}

function extraerProductos(respuesta) {
    const registros = desempaquetarLista(respuesta, [
        'productos', 'productos_mas_vendidos', 'resultados', 'datos'
    ]);

    return registros.map((producto) => {
        const datoNombre = encontrarValor(producto, [
            'nombre', 'nombre_producto', 'producto'
        ]);
        const nombre = typeof datoNombre === 'string' || typeof datoNombre === 'number'
            ? String(datoNombre)
            : encontrarValor(datoNombre, ['nombre', 'nombre_producto']) || '';

        return {
            nombre,
            unidades: convertirNumero(encontrarValor(producto, [
                'unidades_vendidas', 'cantidad_vendida', 'cantidad', 'unidades', 'total_unidades'
            ])),
            total: convertirNumero(encontrarValor(producto, [
                'ventas_aprobadas_clp', 'total_vendido', 'ventas_totales',
                'monto_total', 'total_clp', 'total'
            ]))
        };
    });
}

function extraerEstadosPago(resumen) {
    const estados = [];

    ESTADOS_PAGO.forEach((estado) => {
        const cantidad = obtenerConteoPagos(resumen, estado.claves);
        if (cantidad !== undefined) {
            estados.push({ etiqueta: estado.etiqueta, cantidad });
        }
    });

    if (estados.length === 0 && Array.isArray(resumen)) {
        resumen.forEach((pago) => {
            const etiqueta = pago.estado || pago.estado_pago || pago.status;
            const cantidad = pago.cantidad ?? pago.total ?? pago.count;
            if (etiqueta && cantidad !== undefined && Number.isFinite(Number(cantidad))) {
                estados.push({ etiqueta: String(etiqueta), cantidad: Number(cantidad) });
            }
        });
    }

    return estados;
}

function obtenerResumenContenido(respuesta) {
    return desempaquetarObjeto(respuesta, 'resumen');
}

function Indicador(props) {
    return (
        <Card className="h-100 shadow-sm reportes-indicador">
            <Card.Body>
                <Card.Text className="text-muted mb-2">{props.etiqueta}</Card.Text>
                <p className="h3 fw-bold mb-0">
                    {props.moneda
                        ? formatearMoneda(props.valor)
                        : formatearNumero(props.valor)}
                </p>
            </Card.Body>
        </Card>
    );
}

function AdminReportes() {
    useTituloPagina('Reportes administrativos');

    const hoy = fechaLocal(new Date());
    const primerDiaMes = fechaLocal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    const [resumen, setResumen] = useState(null);
    const [pagos, setPagos] = useState(null);
    const [productos, setProductos] = useState(null);
    const [ventas, setVentas] = useState(null);
    const [filtros, setFiltros] = useState({
        fechaInicio: primerDiaMes,
        fechaFin: hoy,
        agrupacion: 'dia'
    });
    const [consultaVentas, setConsultaVentas] = useState({
        fechaInicio: primerDiaMes,
        fechaFin: hoy,
        agrupacion: 'dia'
    });
    const [cargas, setCargas] = useState({
        resumen: true,
        pagos: true,
        productos: true,
        ventas: true
    });
    const [errores, setErrores] = useState({});

    useEffect(() => {
        let activo = true;

        const cargar = async (clave, solicitud, guardar, transformar = (valor) => valor) => {
            try {
                const resultado = await solicitud();
                const datos = transformar(resultado);
                if (activo) {
                    guardar(datos);
                }
            } catch (error) {
                if (activo) {
                    setErrores((actuales) => ({ ...actuales, [clave]: error.message }));
                }
            } finally {
                if (activo) {
                    setCargas((actuales) => ({ ...actuales, [clave]: false }));
                }
            }
        };

        cargar('resumen', obtenerResumenAdministrativo, setResumen, obtenerResumenContenido);
        cargar('pagos', obtenerResumenPagos, setPagos, obtenerResumenContenido);
        cargar('productos', obtenerProductosMasVendidos, setProductos, extraerProductos);

        return () => {
            activo = false;
        };
    }, []);

    useEffect(() => {
        let activo = true;

        obtenerVentasPorPeriodo(
            consultaVentas.fechaInicio,
            consultaVentas.fechaFin,
            consultaVentas.agrupacion
        )
            .then((respuesta) => {
                const datos = extraerVentas(respuesta);
                if (activo) {
                    setVentas(datos);
                }
            })
            .catch((error) => {
                if (activo) {
                    setErrores((actuales) => ({ ...actuales, ventas: error.message }));
                }
            })
            .finally(() => {
                if (activo) {
                    setCargas((actuales) => ({ ...actuales, ventas: false }));
                }
            });

        return () => {
            activo = false;
        };
    }, [consultaVentas]);

    function cambiarFiltro(evento) {
        setFiltros((actuales) => ({
            ...actuales,
            [evento.target.name]: evento.target.value
        }));
    }

    function consultarVentas(evento) {
        evento.preventDefault();
        setErrores((actuales) => ({ ...actuales, filtros: '' }));

        if (filtros.fechaInicio > filtros.fechaFin) {
            setErrores((actuales) => ({
                ...actuales,
                filtros: 'La fecha de inicio no puede ser posterior a la fecha de término.'
            }));
            return;
        }

        setCargas((actuales) => ({ ...actuales, ventas: true }));
        setErrores((actuales) => ({ ...actuales, ventas: '' }));
        setVentas(null);
        setConsultaVentas({ ...filtros });
    }

    const resumenSeguro = resumen || {};
    const registrosVentas = ventas || [];
    const montosValidos = registrosVentas
        .map((registro) => registro.total)
        .filter(Number.isFinite);
    const maximoVenta = Math.max(0, ...montosValidos);
    const totalVentas = montosValidos.length === registrosVentas.length
        ? montosValidos.reduce((total, monto) => total + monto, 0)
        : null;
    const estadosPago = pagos ? extraerEstadosPago(pagos) : [];

    return (
        <section className="py-5">
            <h1 className="fw-bold mb-3">Reportes administrativos</h1>
            <p className="text-muted mb-4">
                Indicadores de actividad, ventas, pagos y productos más vendidos.
            </p>

            <h2 className="h4 mb-3">Indicadores generales</h2>
            {errores.resumen && <Alert variant="danger" role="alert">{errores.resumen}</Alert>}
            {cargas.resumen ? (
                <div className="mb-3" role="status">
                    <Spinner size="sm" className="me-2" />
                    Cargando indicadores...
                </div>
            ) : resumen ? (
                <Row xs={1} sm={2} lg={3} className="g-3 mb-5">
                    {INDICADORES.map((indicador) => {
                        const valor = encontrarValor(resumenSeguro, indicador.claves);
                        return valor === undefined ? null : (
                            <Col key={indicador.etiqueta}>
                                <Indicador
                                    etiqueta={indicador.etiqueta}
                                    valor={valor}
                                    moneda={indicador.moneda}
                                />
                            </Col>
                        );
                    })}
                    {!INDICADORES.some((indicador) =>
                        encontrarValor(resumenSeguro, indicador.claves) !== undefined
                    ) && (
                        <Col>
                            <Alert variant="info">El resumen no contiene indicadores disponibles.</Alert>
                        </Col>
                    )}
                </Row>
            ) : null}

            <Card className="shadow-sm mb-5">
                <Card.Body className="p-3 p-md-4">
                    <h2 className="h4 mb-3">Ventas por período</h2>
                    <Form onSubmit={consultarVentas} className="mb-4">
                        <Row className="g-3 align-items-end">
                            <Form.Group as={Col} xs={12} sm={6} lg={3} controlId="fechaInicioReporte">
                                <Form.Label>Desde</Form.Label>
                                <Form.Control
                                    type="date"
                                    name="fechaInicio"
                                    value={filtros.fechaInicio}
                                    onChange={cambiarFiltro}
                                    required
                                />
                            </Form.Group>
                            <Form.Group as={Col} xs={12} sm={6} lg={3} controlId="fechaFinReporte">
                                <Form.Label>Hasta</Form.Label>
                                <Form.Control
                                    type="date"
                                    name="fechaFin"
                                    value={filtros.fechaFin}
                                    onChange={cambiarFiltro}
                                    required
                                />
                            </Form.Group>
                            <Form.Group as={Col} xs={12} sm={6} lg={3} controlId="agrupacionReporte">
                                <Form.Label>Agrupar por</Form.Label>
                                <Form.Select
                                    name="agrupacion"
                                    value={filtros.agrupacion}
                                    onChange={cambiarFiltro}
                                >
                                    <option value="dia">Día</option>
                                    <option value="mes">Mes</option>
                                </Form.Select>
                            </Form.Group>
                            <Col xs={12} sm={6} lg={3}>
                                <Button type="submit" className="w-100" disabled={cargas.ventas}>
                                    {cargas.ventas ? 'Consultando...' : 'Consultar ventas'}
                                </Button>
                            </Col>
                        </Row>
                    </Form>
                    {errores.filtros && <Alert variant="warning" role="alert">{errores.filtros}</Alert>}
                    {errores.ventas && <Alert variant="danger" role="alert">{errores.ventas}</Alert>}
                    {cargas.ventas ? (
                        <div className="mb-3" role="status">
                            <Spinner size="sm" className="me-2" />
                            Cargando ventas...
                        </div>
                    ) : registrosVentas.length === 0 ? (
                        <Alert variant="info">No hay ventas para el período seleccionado.</Alert>
                    ) : (
                        <>
                            <Table striped bordered responsive className="align-middle mb-4">
                                <thead>
                                    <tr>
                                        <th>Fecha</th>
                                        <th className="text-end">Ventas aprobadas</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {registrosVentas.map((registro, indice) => (
                                        <tr key={`${registro.etiqueta}-${indice}`}>
                                            <td>{formatearPeriodo(registro.etiqueta) || 'Sin período'}</td>
                                            <td className="text-end">{formatearMoneda(registro.total)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <th scope="row">Total</th>
                                        <th className="text-end">{formatearMoneda(totalVentas)}</th>
                                    </tr>
                                </tfoot>
                            </Table>
                            <div className="reportes-grafico" aria-label="Gráfico de ventas">
                                {registrosVentas.map((registro, indice) => (
                                    <div className="reportes-barra-fila" key={`${registro.etiqueta}-${indice}`}>
                                        <span className="reportes-barra-etiqueta">
                                            {formatearPeriodo(registro.etiqueta) || 'Sin período'}
                                        </span>
                                        <div className="reportes-barra-fondo">
                                            <div
                                                className="reportes-barra"
                                                style={{
                                                    width: `${maximoVenta > 0 && Number.isFinite(registro.total)
                                                        ? Math.max(2, (registro.total / maximoVenta) * 100)
                                                        : 0}%`
                                                }}
                                            />
                                        </div>
                                        <span className="reportes-barra-valor">
                                            {formatearMoneda(registro.total)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </Card.Body>
            </Card>

            <Row className="g-4 mb-4">
                <Col xs={12} lg={5}>
                    <Card className="h-100 shadow-sm">
                        <Card.Body className="p-3 p-md-4">
                            <h2 className="h4 mb-3">Estado de pagos</h2>
                            {errores.pagos && <Alert variant="danger" role="alert">{errores.pagos}</Alert>}
                            {cargas.pagos ? (
                                <div className="mb-3" role="status">
                                    <Spinner size="sm" className="me-2" />
                                    Cargando pagos...
                                </div>
                            ) : estadosPago.length === 0 ? (
                                <Alert variant="info">No hay estados de pago disponibles.</Alert>
                            ) : (
                                <Table responsive className="align-middle mb-0">
                                    <thead>
                                        <tr><th>Estado</th><th className="text-end">Cantidad</th></tr>
                                    </thead>
                                    <tbody>
                                        {estadosPago.map((estado) => (
                                            <tr key={estado.etiqueta}>
                                                <td>{estado.etiqueta}</td>
                                                <td className="text-end">{formatearNumero(estado.cantidad)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
                <Col xs={12} lg={7}>
                    <Card className="h-100 shadow-sm">
                        <Card.Body className="p-3 p-md-4">
                            <h2 className="h4 mb-3">Productos más vendidos</h2>
                            {errores.productos && <Alert variant="danger" role="alert">{errores.productos}</Alert>}
                            {cargas.productos ? (
                                <div className="mb-3" role="status">
                                    <Spinner size="sm" className="me-2" />
                                    Cargando productos...
                                </div>
                            ) : !productos || productos.length === 0 ? (
                                <Alert variant="info">No hay productos vendidos para mostrar.</Alert>
                            ) : (
                                <Table striped bordered responsive className="align-middle mb-0">
                                    <thead>
                                        <tr>
                                            <th>Producto</th>
                                            <th className="text-end">Unidades</th>
                                            <th className="text-end">Total vendido</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {productos.map((producto, indice) => (
                                            <tr key={`${producto.nombre}-${indice}`}>
                                                <td>{producto.nombre || 'Producto sin nombre'}</td>
                                                <td className="text-end">
                                                    {Number.isFinite(producto.unidades)
                                                        ? formatearNumero(producto.unidades)
                                                        : '—'}
                                                </td>
                                                <td className="text-end">
                                                    {Number.isFinite(producto.total)
                                                        ? formatearMoneda(producto.total)
                                                        : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </section>
    );
}

export default AdminReportes;
