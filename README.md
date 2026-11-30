# Sonido Vivo

Proyecto académico para la asignatura **DSY1104 Desarrollo Fullstack II**.

## Descripción

Aplicación web frontend para una tienda de instrumentos musicales y equipos de audio, conectada a una API backend.

## Tecnologías

- React y JavaScript
- Vite
- Bootstrap y React Bootstrap
- React Router DOM
- Axios

## Repositorios

- Frontend: [Sonido Vivo - Frontend](https://github.com/kathryn-mt/Sonido-Vivo-Proyecto)
- Backend: [Sonido Vivo - Backend](https://github.com/kathryn-mt/sonido-vivo-backend)

## Requisitos

- Node.js 20.19 o superior, o 22.12 o superior
- npm
- API backend disponible

## Instalación y ejecución

```bash
git clone https://github.com/kathryn-mt/Sonido-Vivo-Proyecto.git
cd Sonido-Vivo-Proyecto
npm install
npm run dev
```

## Conexión con el backend

El frontend envía las solicitudes a `/api`. En desarrollo, Vite las redirige al backend configurado mediante `VITE_API_PROXY_TARGET`.

Para una API local, crea un archivo `.env.local` en la raíz del proyecto con:

```env
VITE_API_PROXY_TARGET=http://localhost:3000
```

Configura la dirección adecuada para tu entorno. No incluyas credenciales ni tokens en este archivo o en el repositorio.
