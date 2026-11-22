# Equipo Sonido Vivo

## Integrantes
- Noemi Pichiguen (no.pichiguen@duocuc.cl)
- Matias Pardo (ma.pardoo@duocuc.cl)
- Kathryn Mora (k.morat@duocuc.cl)

## Caso
Sonido Vivo

## Material Complementario
[github](https://github.com/kathryn-mt/Sonido-Vivo-Proyecto.git)
[Drive](https://drive.google.com/drive/folders/1sFsk6Zg9aGFcM1oPzwnw6sCtvf5S5A1P?usp=sharing)



## Descripción del caso
Sonido Vivo es un negocio dedicado a la venta y arriendo de equipos de audio, instrumentos musicales y accesorios para producción sonora. La aplicación permite a los clientes iniciar sesión, explorar el catálogo de productos, realizar cotizaciones o compras, y para el rol administrador, gestionar el inventario y los pedidos.


## Tecnologías
- React + Vite
- React Bootstrap

## Cómo ejecutar el proyecto
1. Clonar el repositorio: `git clone https://github.com/kathryn-mt/Sonido-Vivo-Proyecto.git`
2. Instalar dependencias: `npm install`
3. Iniciar servidor de desarrollo: `npm run dev`

## Material complementario
Carpeta de Drive con documentos del semestre:
[https://drive.google.com/drive/folders/1sFsk6Zg9aGFcM1oPzwnw6sCtvf5S5A1P?usp=sharing]

## Estructura del proyecto
```text
src/
├── components/
│   ├── atoms/        (Input.jsx, Boton.jsx)
│   ├── molecules/    (CampoConLabel.jsx)
│   ├── organisms/    (FormularioLogin.jsx)
│   └── templates/    (LayoutPrincipal.jsx)
└── pages/            (Login.jsx)
```

## Módulo de productos - Kathryn Mora

### Funcionalidades

- CRUD de productos conectado a PostgreSQL.
- Catálogo dinámico, búsqueda y filtros.
- Detalle de productos, ofertas y descuentos.
- Administración de productos e inventario.
- Panel del vendedor.
- Validaciones de formularios.
- Manejo de errores y estados de carga.
- Comunicación HTTP mediante Axios.
- Normalización mediante DTO y estado con Context API.

### Archivos principales

| Archivo | Responsabilidad |
|---|---|
| productoService.js | Comunicación con la API |
| producto.dto.js | Normalización de datos |
| CatalogoContext.jsx | Estado del catálogo |
| Catalogo.jsx | Visualización y filtros |
| AdminProductos.jsx | Administración |
| FormularioProducto.jsx | Registro y edición |
| TablaProductos.jsx | Inventario |
| validacionesProducto.js | Validaciones |

### Permisos por roles

| Operación | Público | Vendedor | Administrador |
|---|---|---|---|
| Consultar | Sí | Sí | Sí |
| Registrar | No | Sí | Sí |
| Modificar | No | Sí | Sí |
| Eliminar | No | No | Sí |

### Configuración del backend

Repositorio:
https://github.com/kathryn-mt/sonido-vivo-backend

Crear el archivo .env.local con la dirección del backend.

Ejemplo para ejecución local:

    VITE_API_PROXY_TARGET=http://localhost:3000

En EC2 utilizar la dirección privada del backend.

### Ejecución

    npm install
    npm run dev

### Pruebas automatizadas

    npx vitest run src/utils/validacionesProducto.test.js src/services/productoService.test.js

### Resultados

- Validaciones de productos: 22 de 22 aprobadas.
- Servicios Axios: 6 de 6 aprobadas.
- Backend de productos: 19 de 19 aprobadas.
- Backend general: 51 de 51 aprobadas.
- Swagger: 11 pruebas manuales aprobadas.
- Compilación de producción exitosa.

### Compilación

    npm run build

### Documentación

Los cinco endpoints de productos están documentados
en Swagger mediante OpenAPI 3 en el repositorio backend.
