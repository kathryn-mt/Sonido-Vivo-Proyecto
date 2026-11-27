
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate
} from 'react-router-dom';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Alert, Button, Modal } from 'react-bootstrap';
import {
  estaAutenticado,
  cerrarSesion,
  obtenerExpiracionToken,
  obtenerToken,
  obtenerUsuario
} from './services/authService';
import {
  expirarSesion,
  SESSION_EXPIRED_EVENT,
  SESSION_UPDATED_EVENT,
  actualizarUsuarioSesion
} from './services/authSession';
import { comprobarSesionUsuario } from './services/usuarioService';

import LayoutPrincipal from './components/templates/LayoutPrincipal';

const INACTIVIDAD_AVISO_MS = 12 * 60 * 1000;
const INACTIVIDAD_CIERRE_MS = 2 * 60 * 1000;
const INACTIVIDAD_CANAL = 'sonido-vivo:session-inactivity';

// Páginas principales
import Inicio from './pages/Inicio';
import Catalogo from './pages/Catalogo';
import Categorias from './pages/Categorias';
import Ofertas from './pages/Ofertas';
import DetalleProducto from './pages/DetalleProducto';

// Páginas de usuario
import Login from './pages/Login';
import Registro from './pages/Registro';
import Carrito from './pages/Carrito';
import Checkout from './pages/Checkout';

// Páginas informativas y de pedidos
import Contacto from './pages/Contacto';
import Nosotros from './pages/Nosotros';
import Blog from './pages/Blog';
import MisPedidos from './pages/MisPedidos';

// Páginas administrativas
import AdminProductos from './pages/AdminProductos';
import AdminPedidos from './pages/AdminPedidos';
import AdminUsuarios from './pages/AdminUsuarios';
import PanelAdministracion from './pages/PanelAdministracion';
import PanelVendedor from './pages/PanelVendedor';
import CambiarPassword from './pages/CambiarPassword';
import MiCuenta from './pages/MiCuenta';
import RegistroVendedor from './pages/RegistroVendedor';

function RutaProtegidaAdministrador(props) {

  const autenticado = estaAutenticado();
  const usuario = obtenerUsuario();

  if (!autenticado || !usuario) {
    return <Navigate to="/login" replace />;
  }

  if (usuario.rol !== 'ADMINISTRADOR') {
    return <Navigate to="/" replace />;
  }

  return props.children;

}

// PROTEGER RUTAS DEL VENDEDOR


function RutaProtegidaVendedor(props) {

  const autenticado = estaAutenticado();
  const usuario = obtenerUsuario();

  // Si no inició sesión, enviarlo al login
  if (!autenticado || !usuario) {

    return <Navigate to="/login" replace />;
  }

  // Si no es vendedor, impedir el acceso
  if (usuario.rol !== 'VENDEDOR') {

    return <Navigate to="/" replace />;
  }

  return props.children;
}

function RutaProtegidaUsuario(props) {

  const autenticado = estaAutenticado();
  const usuario = obtenerUsuario();

  if (!autenticado || !usuario) {
    return <Navigate to="/login" replace />;
  }

  if (
    usuario.rol !== 'CLIENTE' &&
    usuario.rol !== 'VENDEDOR' &&
    usuario.rol !== 'ADMINISTRADOR'
  ) {
    return <Navigate to="/" replace />;
  }

  return props.children;
}

function ManejadorSesionExpirada() {
  const navigate = useNavigate();
  const location = useLocation();
  const solicitudEnCurso = useRef(null);
  const [avisoInactividad, setAvisoInactividad] = useState(false);
  const [segundosRestantes, setSegundosRestantes] = useState(120);
  const [validandoContinuacion, setValidandoContinuacion] = useState(false);
  const [errorContinuacion, setErrorContinuacion] = useState('');
  const avisoInactividadRef = useRef(false);
  const plazoAvisoRef = useRef(null);
  const reiniciarInactividadRef = useRef(null);
  const tokenAlRenderizar = obtenerToken();
  const expiracionAlRenderizar = tokenAlRenderizar
    ? obtenerExpiracionToken(tokenAlRenderizar)
    : null;

  function verificarTokenVigente() {
    const token = obtenerToken();

    if (!token) {
      return null;
    }

    const expiracion = obtenerExpiracionToken(token);

    if (expiracion === null || expiracion <= Date.now()) {
      expirarSesion();
      return null;
    }

    return { token, expiracion };
  }

  function verificarSesionRemota(confirmarRecientemente = false) {
    const sesion = verificarTokenVigente();

    if (!sesion) {
      return Promise.resolve(false);
    }

    if (solicitudEnCurso.current) {
      if (confirmarRecientemente) {
        return solicitudEnCurso.current.then(function(sesionActiva) {
          return sesionActiva ? verificarSesionRemota() : false;
        });
      }

      return solicitudEnCurso.current;
    }

    const usuario = obtenerUsuario();

    if (usuario?.id === undefined || usuario?.id === null || usuario.id === '') {
      console.error('No se pudo validar la sesión: falta el identificador del usuario.');
      return Promise.resolve(false);
    }

    const promesa = Promise.resolve()
      .then(() => comprobarSesionUsuario(usuario.id))
      .then(function(usuarioActualizado) {
        if (obtenerToken() !== sesion.token) {
          return false;
        }
        actualizarUsuarioSesion(usuarioActualizado);
        return true;
      })
      .catch(function(error) {
        if (error.response?.status !== 401) {
          console.error('No se pudo comprobar la sesión con el servidor.', error);
        }
        return false;
      })
      .finally(function() {
        if (solicitudEnCurso.current === promesa) {
          solicitudEnCurso.current = null;
        }
      });

    solicitudEnCurso.current = promesa;
    return promesa;
  }

  useLayoutEffect(function() {
    function redirigirAlLogin() {
      if (location.pathname !== '/login') {
        navigate('/login', { replace: true });
      }
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, redirigirAlLogin);

    if (
      tokenAlRenderizar &&
      (expiracionAlRenderizar === null || expiracionAlRenderizar <= Date.now())
    ) {
      expirarSesion();
    }

    return function() {
      window.removeEventListener(SESSION_EXPIRED_EVENT, redirigirAlLogin);
    };
  }, [expiracionAlRenderizar, location.pathname, navigate, tokenAlRenderizar]);

  useEffect(function() {
    let temporizadorExpiracion;
    const maximoTemporizador = 2147483647;

    function programarExpiracion() {
      window.clearTimeout(temporizadorExpiracion);

      const sesion = verificarTokenVigente();

      if (!sesion) {
        return;
      }

      const demora = Math.min(
        Math.max(0, sesion.expiracion - Date.now()),
        maximoTemporizador
      );

      temporizadorExpiracion = window.setTimeout(function() {
        const tokenActual = obtenerToken();

        if (tokenActual !== sesion.token) {
          programarExpiracion();
          return;
        }

        const expiracionActual = obtenerExpiracionToken(tokenActual);

        if (expiracionActual === null || expiracionActual <= Date.now()) {
          expirarSesion();
          return;
        }

        programarExpiracion();
      }, demora);
    }

    function validarAlRecuperarFoco() {
      if (verificarTokenVigente()) {
        void verificarSesionRemota();
      }

      programarExpiracion();
    }

    function manejarSesionActualizada() {
      programarExpiracion();
      void verificarSesionRemota();
    }

    programarExpiracion();
    void verificarSesionRemota();
    window.addEventListener('focus', validarAlRecuperarFoco);
    window.addEventListener(SESSION_UPDATED_EVENT, manejarSesionActualizada);

    const intervalo = window.setInterval(
      validarAlRecuperarFoco,
      60 * 1000
    );

    return function() {
      window.clearTimeout(temporizadorExpiracion);
      window.clearInterval(intervalo);
      window.removeEventListener('focus', validarAlRecuperarFoco);
      window.removeEventListener(SESSION_UPDATED_EVENT, manejarSesionActualizada);
    };
  }, []);

  useEffect(function() {
    let temporizadorAviso;
    let temporizadorCierre;
    let intervaloCuentaRegresiva;
    let canalActividad;
    let tokenSeguimiento = null;
    let idUsuarioSeguimiento = null;
    let actividadEscuchada = false;
    let ultimaActividad = Date.now();
    let ultimoMovimientoMouse = 0;
    let ultimoScroll = 0;
    let ultimaTecla = 0;
    let ignorarDifusionCierre = false;

    function limpiarTemporizadoresInactividad() {
      window.clearTimeout(temporizadorAviso);
      window.clearTimeout(temporizadorCierre);
      window.clearInterval(intervaloCuentaRegresiva);
      temporizadorAviso = null;
      temporizadorCierre = null;
      intervaloCuentaRegresiva = null;
      plazoAvisoRef.current = null;
    }

    function cerrarCanalActividad() {
      if (canalActividad) {
        canalActividad.onmessage = null;
        canalActividad.close();
        canalActividad = null;
      }
    }

    function retirarListenersActividad() {
      if (!actividadEscuchada) {
        return;
      }

      window.removeEventListener('click', manejarActividad);
      window.removeEventListener('keydown', manejarActividad);
      window.removeEventListener('pointerdown', manejarActividad);
      window.removeEventListener('scroll', manejarActividad);
      window.removeEventListener('mousemove', manejarActividad);
      window.removeEventListener('focus', revisarInactividadAlRecuperarFoco);
      actividadEscuchada = false;
    }

    function ocultarAviso() {
      if (!avisoInactividadRef.current) {
        return;
      }

      avisoInactividadRef.current = false;
      setAvisoInactividad(false);
      setValidandoContinuacion(false);
      setErrorContinuacion('');
    }

    function detenerSeguimiento() {
      limpiarTemporizadoresInactividad();
      retirarListenersActividad();
      cerrarCanalActividad();
      tokenSeguimiento = null;
      idUsuarioSeguimiento = null;
      ocultarAviso();
    }

    function cerrarSesionInactiva() {
      if (!verificarTokenVigente()) {
        return;
      }

      cerrarSesion();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }

    function programarAvisoInactividad() {
      window.clearTimeout(temporizadorAviso);
      const demora = Math.max(
        0,
        ultimaActividad + INACTIVIDAD_AVISO_MS - Date.now()
      );
      temporizadorAviso = window.setTimeout(
        mostrarAvisoInactividad,
        demora
      );
    }

    function mostrarAvisoInactividad() {
      const sesion = verificarTokenVigente();

      if (
        !sesion ||
        sesion.token !== tokenSeguimiento
      ) {
        detenerSeguimiento();
        return;
      }

      const inactividadActual = Date.now() - ultimaActividad;

      if (inactividadActual < INACTIVIDAD_AVISO_MS) {
        programarAvisoInactividad();
        return;
      }

      plazoAvisoRef.current = ultimaActividad + INACTIVIDAD_AVISO_MS +
        INACTIVIDAD_CIERRE_MS;
      const demoraCierre = plazoAvisoRef.current - Date.now();

      if (demoraCierre <= 0) {
        cerrarSesionInactiva();
        return;
      }

      avisoInactividadRef.current = true;
      setSegundosRestantes(Math.ceil(demoraCierre / 1000));
      setErrorContinuacion('');
      setAvisoInactividad(true);
      void verificarSesionRemota();

      function actualizarCuentaRegresiva() {
        const segundos = Math.max(
          0,
          Math.ceil((plazoAvisoRef.current - Date.now()) / 1000)
        );
        setSegundosRestantes(segundos);
      }

      function cerrarAlVencerCuentaRegresiva() {
        const restante = plazoAvisoRef.current - Date.now();

        if (restante > 0) {
          temporizadorCierre = window.setTimeout(
            cerrarAlVencerCuentaRegresiva,
            restante
          );
          return;
        }

        cerrarSesionInactiva();
      }

      intervaloCuentaRegresiva = window.setInterval(
        actualizarCuentaRegresiva,
        1000
      );
      temporizadorCierre = window.setTimeout(
        cerrarAlVencerCuentaRegresiva,
        demoraCierre
      );
    }

    function reiniciarTemporizadorInactividad(difundirActividad) {
      const sesion = verificarTokenVigente();

      if (!sesion || sesion.token !== tokenSeguimiento) {
        detenerSeguimiento();
        return;
      }

      if (Date.now() - ultimaActividad >=
        INACTIVIDAD_AVISO_MS + INACTIVIDAD_CIERRE_MS) {
        cerrarSesionInactiva();
        return;
      }

      ultimaActividad = Date.now();
      limpiarTemporizadoresInactividad();
      ocultarAviso();
      programarAvisoInactividad();

      if (difundirActividad && canalActividad && idUsuarioSeguimiento) {
        canalActividad.postMessage({
          type: 'activity',
          userId: idUsuarioSeguimiento
        });
      }
    }

    function manejarActividad(evento) {
      const elemento = evento.target;

      if (
        avisoInactividadRef.current &&
        elemento instanceof Element &&
        elemento.closest('[data-session-inactivity-dialog]')
      ) {
        return;
      }

      const ahora = Date.now();

      if (evento.type === 'mousemove') {
        if (ahora - ultimoMovimientoMouse < 1000) {
          return;
        }
        ultimoMovimientoMouse = ahora;
      } else if (evento.type === 'scroll') {
        if (ahora - ultimoScroll < 300) {
          return;
        }
        ultimoScroll = ahora;
      } else if (evento.type === 'keydown') {
        if (ahora - ultimaTecla < 250) {
          return;
        }
        ultimaTecla = ahora;
      }

      reiniciarTemporizadorInactividad(true);
    }

    function revisarInactividadAlRecuperarFoco() {
      const sesion = verificarTokenVigente();

      if (!sesion || sesion.token !== tokenSeguimiento) {
        detenerSeguimiento();
        return;
      }

      const inactividadActual = Date.now() - ultimaActividad;

      if (
        inactividadActual >=
        INACTIVIDAD_AVISO_MS + INACTIVIDAD_CIERRE_MS
      ) {
        cerrarSesionInactiva();
      } else if (inactividadActual >= INACTIVIDAD_AVISO_MS) {
        if (!avisoInactividadRef.current) {
          mostrarAvisoInactividad();
        } else {
          setSegundosRestantes(Math.ceil(
            (plazoAvisoRef.current - Date.now()) / 1000
          ));
        }
      } else {
        programarAvisoInactividad();
      }
    }

    function iniciarSeguimiento() {
      const sesion = verificarTokenVigente();
      const usuario = obtenerUsuario();

      if (
        !sesion ||
        usuario?.id === undefined ||
        usuario?.id === null ||
        usuario.id === ''
      ) {
        detenerSeguimiento();
        return;
      }

      if (tokenSeguimiento === sesion.token) {
        return;
      }

      detenerSeguimiento();
      tokenSeguimiento = sesion.token;
      idUsuarioSeguimiento = String(usuario.id);
      ultimaActividad = Date.now();

      if (typeof BroadcastChannel !== 'undefined') {
        canalActividad = new BroadcastChannel(INACTIVIDAD_CANAL);
        canalActividad.onmessage = function(mensaje) {
          const datos = mensaje.data;

          if (
            !datos ||
            datos.userId !== idUsuarioSeguimiento ||
            !obtenerToken()
          ) {
            return;
          }

          if (datos.type === 'activity') {
            reiniciarTemporizadorInactividad(false);
          } else if (datos.type === 'logout') {
            ignorarDifusionCierre = true;
            cerrarSesion();
            window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
            ignorarDifusionCierre = false;
          }
        };
      }

      window.addEventListener('click', manejarActividad);
      window.addEventListener('keydown', manejarActividad);
      window.addEventListener('pointerdown', manejarActividad);
      window.addEventListener('scroll', manejarActividad, { passive: true });
      window.addEventListener('mousemove', manejarActividad, { passive: true });
      window.addEventListener('focus', revisarInactividadAlRecuperarFoco);
      actividadEscuchada = true;
      reiniciarTemporizadorInactividad(false);
    }

    function manejarSesionActualizada() {
      if (!obtenerToken()) {
        detenerSeguimiento();
      } else if (obtenerToken() !== tokenSeguimiento) {
        iniciarSeguimiento();
      }
    }

    function manejarSesionExpirada() {
      if (
        !ignorarDifusionCierre &&
        canalActividad &&
        idUsuarioSeguimiento
      ) {
        canalActividad.postMessage({
          type: 'logout',
          userId: idUsuarioSeguimiento
        });
      }

      detenerSeguimiento();
    }

    reiniciarInactividadRef.current = reiniciarTemporizadorInactividad;
    iniciarSeguimiento();
    window.addEventListener(SESSION_UPDATED_EVENT, manejarSesionActualizada);
    window.addEventListener(SESSION_EXPIRED_EVENT, manejarSesionExpirada);

    return function() {
      window.removeEventListener(SESSION_UPDATED_EVENT, manejarSesionActualizada);
      window.removeEventListener(SESSION_EXPIRED_EVENT, manejarSesionExpirada);
      limpiarTemporizadoresInactividad();
      retirarListenersActividad();
      cerrarCanalActividad();
      reiniciarInactividadRef.current = null;
    };
  }, []);

  async function manejarContinuarSesion() {
    if (validandoContinuacion || !avisoInactividadRef.current) {
      return;
    }

    const sesionAntesDeValidar = verificarTokenVigente();

    if (
      !sesionAntesDeValidar ||
      sesionAntesDeValidar.token !== obtenerToken()
    ) {
      return;
    }

    const tokenAntesDeValidar = sesionAntesDeValidar.token;
    setValidandoContinuacion(true);
    setErrorContinuacion('');

    const sesionConfirmada = await verificarSesionRemota(true);
    const sesionDespuesDeValidar = verificarTokenVigente();

    if (
      sesionConfirmada &&
      sesionDespuesDeValidar?.token === tokenAntesDeValidar &&
      avisoInactividadRef.current &&
      plazoAvisoRef.current > Date.now()
    ) {
      setSegundosRestantes(INACTIVIDAD_CIERRE_MS / 1000);
      reiniciarInactividadRef.current?.(true);
      return;
    }

    if (obtenerToken() === tokenAntesDeValidar) {
      setErrorContinuacion(
        'No fue posible confirmar tu sesión. Inténtalo nuevamente antes de que termine la cuenta regresiva.'
      );
      setValidandoContinuacion(false);
    }
  }

  function manejarCerrarSesionPorInactividad() {
    if (obtenerToken()) {
      cerrarSesion();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
  }

  useEffect(function() {
    const rutaProtegida =
      location.pathname === '/mi-cuenta' ||
      location.pathname === '/cambiar-password' ||
      location.pathname.startsWith('/admin') ||
      location.pathname.startsWith('/vendedor');

    if (!rutaProtegida) {
      verificarTokenVigente();
      return;
    }

    void verificarSesionRemota();
  }, [location.pathname]);

  const minutosRestantes = String(
    Math.floor(segundosRestantes / 60)
  ).padStart(2, '0');
  const segundosRestantesFormato = String(segundosRestantes % 60).padStart(2, '0');

  return (
    <Modal
      show={avisoInactividad}
      centered
      backdrop="static"
      keyboard={false}
      aria-labelledby="aviso-inactividad-titulo"
      data-session-inactivity-dialog
    >
      <Modal.Header data-session-inactivity-dialog>
        <Modal.Title as="h2" id="aviso-inactividad-titulo">
          ¿Sigues ahí?
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p>
          Tu sesión está a punto de cerrarse por inactividad. ¿Deseas continuar
          utilizando Sonido Vivo?
        </p>
        <p
          role="timer"
          aria-label={`Cierre automático en ${minutosRestantes} minutos y ${segundosRestantesFormato} segundos`}
        >
          Se cerrará automáticamente en{' '}
          <strong>{minutosRestantes}:{segundosRestantesFormato}</strong>.
        </p>
        {errorContinuacion && (
          <Alert variant="danger" role="alert">
            {errorContinuacion}
          </Alert>
        )}
      </Modal.Body>
      <Modal.Footer data-session-inactivity-dialog>
        <Button
          type="button"
          variant="primary"
          onClick={manejarContinuarSesion}
          disabled={validandoContinuacion}
        >
          {validandoContinuacion
            ? 'Comprobando sesión...'
            : 'Sí, continuar en Sonido Vivo'}
        </Button>
        <Button
          type="button"
          variant="outline-secondary"
          onClick={manejarCerrarSesionPorInactividad}
        >
          Cerrar sesión
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ManejadorSesionExpirada />
      <Routes>

        {/* Inicio */}
        <Route
          path="/"
          element={
            <LayoutPrincipal>
              <Inicio />
            </LayoutPrincipal>
          }
        />

        {/* Catálogo */}
        <Route
          path="/catalogo"
          element={
            <LayoutPrincipal>
              <Catalogo />
            </LayoutPrincipal>
          }
        />

        {/* Categorías */}
        <Route
          path="/categorias"
          element={
            <LayoutPrincipal>
              <Categorias />
            </LayoutPrincipal>
          }
        />

        {/* Ofertas */}
        <Route
          path="/ofertas"
          element={
            <LayoutPrincipal>
              <Ofertas />
            </LayoutPrincipal>
          }
        />

        {/* Detalle del producto */}
        <Route
          path="/detalle/:id"
          element={
            <LayoutPrincipal>
              <DetalleProducto />
            </LayoutPrincipal>
          }
        />

        {/* Contacto */}
        <Route
          path="/contacto"
          element={
            <LayoutPrincipal>
              <Contacto />
            </LayoutPrincipal>
          }
        />

        {/* Nosotros */}
        <Route
          path="/nosotros"
          element={
            <LayoutPrincipal>
              <Nosotros />
            </LayoutPrincipal>
          }
        />

        {/* Blog */}
        <Route
          path="/blog"
          element={
            <LayoutPrincipal>
              <Blog />
            </LayoutPrincipal>
          }
        />

        {/* Mis pedidos */}
        <Route
          path="/mis-pedidos"
          element={
            <LayoutPrincipal>
              <MisPedidos />
            </LayoutPrincipal>
          }
        />

        {/* Login y registro */}
        <Route path="/login" element={<Login />} />

        <Route path="/registro" element={<Registro />} />

        <Route
          path="/cambiar-password"
          element={
            <RutaProtegidaUsuario>
              <LayoutPrincipal>
                <CambiarPassword />
              </LayoutPrincipal>
            </RutaProtegidaUsuario>
          }
        />

        <Route
          path="/mi-cuenta"
          element={
            <RutaProtegidaUsuario>
              <LayoutPrincipal>
                <MiCuenta />
              </LayoutPrincipal>
            </RutaProtegidaUsuario>
          }
        />

        {/* Carrito */}
        <Route
          path="/carrito"
          element={
            <LayoutPrincipal>
              <Carrito />
            </LayoutPrincipal>
          }
        />

        {/* Checkout */}
        <Route
          path="/checkout"
          element={
            <LayoutPrincipal>
              <Checkout />
            </LayoutPrincipal>
          }
        />

        {/* Administración de productos */}
        <Route
          path="/admin/productos"
          element={
            <RutaProtegidaAdministrador>
              <LayoutPrincipal>
                <AdminProductos />
              </LayoutPrincipal>
            </RutaProtegidaAdministrador>
          }
        />

        {/* Administración de pedidos */}
        <Route
          path="/admin/pedidos"
          element={
            <RutaProtegidaAdministrador>
              <LayoutPrincipal>
                <AdminPedidos />
              </LayoutPrincipal>
            </RutaProtegidaAdministrador>
          }
        />

                <Route
                  path="/admin/usuarios"
                  element={
                    <RutaProtegidaAdministrador>
                      <LayoutPrincipal>
                        <AdminUsuarios />
                      </LayoutPrincipal>
                    </RutaProtegidaAdministrador>
                  }
                />

                {/* PANEL DE ADMINISTRACIÓN */}

        <Route
          path="/admin"
          element={
            <RutaProtegidaAdministrador>
              <LayoutPrincipal>
                <PanelAdministracion />
              </LayoutPrincipal>
            </RutaProtegidaAdministrador>
          }
        />

        <Route
          path="/admin/vendedores/nuevo"
          element={
            <RutaProtegidaAdministrador>
              <LayoutPrincipal>
                <RegistroVendedor />
              </LayoutPrincipal>
            </RutaProtegidaAdministrador>
          }
        />

        {/* PANEL DEL VENDEDOR */}

        <Route
          path="/vendedor"
          element={
            <RutaProtegidaVendedor>
              <LayoutPrincipal>
                <PanelVendedor />
              </LayoutPrincipal>
            </RutaProtegidaVendedor>
          }
        />

        {/* PRODUCTOS DEL VENDEDOR */}

        <Route
          path="/vendedor/productos"
          element={
            <RutaProtegidaVendedor>
              <LayoutPrincipal>
                <AdminProductos />
              </LayoutPrincipal>
            </RutaProtegidaVendedor>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
