
import {
  Navbar as BsNavbar,
  Nav,
  NavDropdown,
  Container
} from 'react-bootstrap';

import { useEffect, useState } from 'react';
import {
  Link,
  useNavigate,
  useLocation
} from 'react-router-dom';

import { useCarrito } from '../../context/CarritoContext';
import { useCatalogo } from '../../context/CatalogoContext';

import {
  cerrarSesion,
  estaAutenticado,
  obtenerUsuario
} from '../../services/authService';

import {
  SESSION_EXPIRED_EVENT,
  SESSION_UPDATED_EVENT
} from '../../services/authSession';

function Navbar() {
  const carrito = useCarrito();
  const catalogo = useCatalogo();
  const navigate = useNavigate();
  const location = useLocation();

  // ==========================================
  // ESTADOS DE LOS MENUS
  // ==========================================

  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
  const [menuCuentaAbierto, setMenuCuentaAbierto] = useState(false);

  // ==========================================
  // ESTADO DE SESION
  // ==========================================

  const [sesion, setSesion] = useState(function () {
    return {
      autenticado: estaAutenticado(),
      usuario: obtenerUsuario()
    };
  });

  // ==========================================
  // CERRAR MENUS AL CAMBIAR DE PAGINA
  // ==========================================

  useEffect(() => {
    setMenuMovilAbierto(false);
    setMenuCuentaAbierto(false);
  }, [location.pathname, location.search]);

  // ==========================================
  // SINCRONIZAR SESION
  // ==========================================

  useEffect(() => {
    function manejarSesionExpirada() {
      setMenuCuentaAbierto(false);
      setMenuMovilAbierto(false);

      setSesion({
        autenticado: false,
        usuario: null
      });
    }

    function manejarSesionActualizada() {
      setSesion({
        autenticado: estaAutenticado(),
        usuario: obtenerUsuario()
      });
    }

    window.addEventListener(
      SESSION_EXPIRED_EVENT,
      manejarSesionExpirada
    );

    window.addEventListener(
      SESSION_UPDATED_EVENT,
      manejarSesionActualizada
    );

    return () => {
      window.removeEventListener(
        SESSION_EXPIRED_EVENT,
        manejarSesionExpirada
      );

      window.removeEventListener(
        SESSION_UPDATED_EVENT,
        manejarSesionActualizada
      );
    };
  }, []);

  // ==========================================
  // DATOS DEL USUARIO
  // ==========================================

  const usuarioActual = sesion.usuario || {};

  const nombreCompleto = [
    usuarioActual.nombre,
    usuarioActual.apellido
  ].filter(Boolean).join(' ');

  // ==========================================
  // CERRAR MENUS
  // ==========================================

  function cerrarMenuNavegacion() {
    setMenuMovilAbierto(false);
    setMenuCuentaAbierto(false);
  }

  // ==========================================
  // CERRAR SESION
  // ==========================================

  function manejarCerrarSesion() {
    cerrarSesion();

    window.dispatchEvent(
      new Event(SESSION_EXPIRED_EVENT)
    );

    cerrarMenuNavegacion();

    setSesion({
      autenticado: false,
      usuario: null
    });

    navigate('/login', { replace: true });
  }

  // ==========================================
  // OBTENER CATEGORIAS DEL CATALOGO
  // ==========================================

  const categorias = Array.from(
    new Set(
      catalogo.productos
        .map(function (producto) {
          return producto.categoria;
        })
        .filter(Boolean)
    )
  ).sort(function (a, b) {
    return a.localeCompare(b, 'es');
  });

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <BsNavbar
      bg="light"
      expand="lg"
      sticky="top"
      className="shadow-sm"
      expanded={menuMovilAbierto}
      onToggle={setMenuMovilAbierto}
    >
      <Container>

        {/* LOGO */}
        <BsNavbar.Brand
          as={Link}
          to="/"
          onClick={cerrarMenuNavegacion}
        >
          <img
            src="/assets/logo-sonido-vivo-navbar.png"
            alt="Sonido Vivo - Instrumentos y Audio"
            className="logo-navbar"
          />
        </BsNavbar.Brand>

        {/* BOTON HAMBURGUESA */}
        <BsNavbar.Toggle
          aria-controls="menu-principal"
        />

        {/* MENU PRINCIPAL */}
        <BsNavbar.Collapse id="menu-principal">
          <Nav
            className="ms-auto"
            onClick={(event) => {
              const enlace = event.target.closest('a');

              // No cerrar cuando se abre un desplegable.
              if (
                enlace &&
                enlace.getAttribute('href') !== '#' &&
                enlace.getAttribute('role') !== 'button'
              ) {
                cerrarMenuNavegacion();
              }
            }}
          >

            {/* INICIO */}
            <Nav.Link as={Link} to="/">
              Inicio
            </Nav.Link>

            {/* CONTACTO */}
            <Nav.Link as={Link} to="/contacto">
              Contacto
            </Nav.Link>

            {/* NOSOTROS */}
            <Nav.Link as={Link} to="/nosotros">
              Nosotros
            </Nav.Link>

            {/* BLOG */}
            <Nav.Link as={Link} to="/blog">
              Blog
            </Nav.Link>

            {/* MIS PEDIDOS */}
            <Nav.Link as={Link} to="/mis-pedidos">
              Mis pedidos
            </Nav.Link>

            {/* CATEGORIAS */}
            <NavDropdown
              title="Categorías"
              id="menu-categorias"
            >
              <NavDropdown.Item
                as={Link}
                to="/catalogo"
                onClick={cerrarMenuNavegacion}
              >
                Mostrar todos los productos
              </NavDropdown.Item>

              <NavDropdown.Divider />

              {categorias.map(function (categoria) {
                return (
                  <NavDropdown.Item
                    as={Link}
                    key={categoria}
                    to={`/catalogo?cat=${encodeURIComponent(categoria)}`}
                    onClick={cerrarMenuNavegacion}
                  >
                    {categoria}
                  </NavDropdown.Item>
                );
              })}
            </NavDropdown>

            {/* OFERTAS */}
            <Nav.Link as={Link} to="/ofertas">
              Ofertas
            </Nav.Link>

            {/* CARRITO */}
            <Nav.Link as={Link} to="/carrito">
              Carrito ({carrito.cantidadTotal})
            </Nav.Link>

            {/* USUARIO AUTENTICADO */}
            {sesion.autenticado ? (
              <NavDropdown
                title={(
                  <>
                    <svg
                      aria-hidden="true"
                      focusable="false"
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="currentColor"
                      className="me-1"
                    >
                      <path
                        d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 1c-2.67 0-5 1.34-5 3v1h10v-1c0-1.66-2.33-3-5-3Z"
                      />
                    </svg>
                    Mi cuenta
                  </>
                )}
                id="menu-mi-cuenta"
                show={menuCuentaAbierto}
                onToggle={setMenuCuentaAbierto}
                onMouseEnter={() => {
                  if (
                    window.matchMedia?.(
                      '(hover: hover)'
                    ).matches
                  ) {
                    setMenuCuentaAbierto(true);
                  }
                }}
                onMouseLeave={() => {
                  setMenuCuentaAbierto(false);
                }}
                onSelect={() => {
                  setMenuCuentaAbierto(false);
                }}
              >

                {/* DATOS DEL USUARIO */}
                <NavDropdown.Header>
                  <span className="d-block">
                    {nombreCompleto || 'Usuario'}
                  </span>
                  <small>{usuarioActual.rol}</small>
                </NavDropdown.Header>

                {/* PERFIL */}
                <NavDropdown.Item
                  as={Link}
                  to="/mi-cuenta"
                  onClick={cerrarMenuNavegacion}
                >
                  Ver y editar mis datos
                </NavDropdown.Item>

                {/* CAMBIAR CONTRASEÑA */}
                <NavDropdown.Item
                  as={Link}
                  to="/cambiar-password"
                  onClick={cerrarMenuNavegacion}
                >
                  Cambiar contraseña
                </NavDropdown.Item>

                {/* PANEL ADMINISTRADOR O VENDEDOR */}
                {(usuarioActual.rol === 'ADMINISTRADOR' ||
                  usuarioActual.rol === 'VENDEDOR') && (
                  <NavDropdown.Item
                    as={Link}
                    to={
                      usuarioActual.rol === 'ADMINISTRADOR'
                        ? '/admin'
                        : '/vendedor'
                    }
                    onClick={cerrarMenuNavegacion}
                  >
                    Mi panel
                  </NavDropdown.Item>
                )}

                <NavDropdown.Divider />

                {/* CERRAR SESION */}
                <NavDropdown.Item
                  as="button"
                  type="button"
                  onClick={manejarCerrarSesion}
                >
                  Cerrar sesión
                </NavDropdown.Item>
              </NavDropdown>
            ) : (
              <Nav.Link as={Link} to="/login">
                Ingresar
              </Nav.Link>
            )}

          </Nav>
        </BsNavbar.Collapse>
      </Container>
    </BsNavbar>
  );
}

export default Navbar;
