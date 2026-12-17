const paginaActual = decodeURIComponent(window.location.pathname.split('/').pop());
const esLogin = paginaActual.toLowerCase() === 'login.html';

// Única fuente de verdad para todo el menú del sistema
const MENU_ITEMS = [
    { label: 'Productos',   archivo: 'Productos.html',           ruta: 'Gestión de Productos/Productos.html' },
    { label: 'Inventario',  archivo: 'Inventario_alerta.html',   ruta: 'Inventario y Alertas/Inventario_alerta.html' },
    { label: 'Proveedores', archivo: 'Proveedores.html',         ruta: 'Gestión de proveedores/Proveedores.html' },
    { label: 'Compras',     archivo: 'Compras_proveedores.html', ruta: 'Registro de compras/Compras_proveedores.html' },
    { label: 'Ventas',      archivo: 'Ventas.html',              ruta: 'Gestión de ventas/Ventas.html' },
    { label: 'Informes',    archivo: 'Reportes.html',            ruta: 'Reportes/Reportes.html' },
    { label: 'Usuarios',    archivo: 'Usuarios.html',            ruta: 'Gestión de usuarios/Usuarios.html' }
];

const PERMISOS_POR_ROL = {
    // 1: Propietario -> Todo
    1: {
        inicio: 'Reportes/Reportes.html',
        paginas: [
            'Productos.html',
            'Categoria.html',
            'Inventario_alerta.html',
            'Proveedores.html',
            'Compras_proveedores.html',
            'Ventas.html',
            'Reportes.html',
            'Usuarios.html'
        ]
    },
    // 2: Gerente -> Todo EXCEPTO Informes y Usuarios
    2: {
        inicio: 'Inventario y Alertas/Inventario_alerta.html',
        paginas: [
            'Productos.html',
            'Categoria.html',
            'Inventario_alerta.html',
            'Proveedores.html',
            'Compras_proveedores.html',
            'Ventas.html'
        ]
    },
    // 3: Vendedor Repositor -> Solo Productos, Categorías e Inventario
    3: {
        inicio: 'Inventario y Alertas/Inventario_alerta.html',
        paginas: [
            'Productos.html',
            'Categoria.html',
            'Inventario_alerta.html'
        ]
    },
    // 4: Vendedor -> Solo Ventas
    4: {
        inicio: 'Gestión de ventas/Ventas.html',
        paginas: [
            'Ventas.html'
        ]
    }
};

function obtenerRutaBase() {
    const path = decodeURIComponent(window.location.pathname);
    const partes = path.split('/');
    partes.pop(); // Quita el archivo .html
    partes.pop(); // Quita la subcarpeta del módulo
    return encodeURI(partes.join('/') + '/');
}

function renderizarHeader(base, config, nombreUsuario) {
    const headerEl = document.getElementById('app-header') || document.querySelector('header');
    if (!headerEl) return;

    const enlacesHTML = MENU_ITEMS
        .filter(item => config.paginas.includes(item.archivo))
        .map(item => {
            const esActiva = item.archivo === paginaActual ||
                             (item.archivo === 'Productos.html' && paginaActual === 'Categoria.html');
            const clases = esActiva
                ? 'text-[#1172d4] text-sm font-bold leading-normal'
                : 'text-[#111418] hover:text-[#1172d4] text-sm font-medium leading-normal transition-colors';
            return `<a class="${clases}" href="${base + encodeURI(item.ruta)}">${item.label}</a>`;
        })
        .join('');

    headerEl.className = 'fixed top-0 left-0 right-0 z-50 h-[60px] flex items-center justify-between gap-4 border-b border-solid border-b-[#e5e7eb] px-6 lg:px-10 bg-white';
    headerEl.innerHTML = `
        <div class="flex items-center gap-4 text-[#111418]">
            <div class="size-4">
                <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M44 4H30.6666V17.3334H17.3334V30.6666H4V44H44V4Z" fill="currentColor"></path>
                </svg>
            </div>
            <h2 class="text-[#111418] text-lg font-bold leading-tight tracking-[-0.015em]">Almacén JR</h2>
        </div>
        <div class="flex flex-1 justify-end">
            <div class="flex items-center gap-5 lg:gap-9">
                ${enlacesHTML}
                <button
                    id="btn-cerrar-sesion-global"
                    type="button"
                    title="Cerrar sesión (${nombreUsuario || ''})"
                    class="cursor-pointer text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 transition-colors"
                >
                    Salir
                </button>
            </div>
        </div>
    `;

    document.body.style.overflow = 'hidden';
    const layout = document.querySelector('.layout-container');
    if (layout) {
        layout.style.marginTop = '60px';
        layout.style.height = 'calc(100vh - 60px)';
        layout.style.overflowY = 'auto';
        layout.style.scrollbarGutter = 'stable';
    }

    const btnSalir = document.getElementById('btn-cerrar-sesion-global');
    if (btnSalir) {
        btnSalir.addEventListener('click', () => {
            btnSalir.disabled = true;
            btnSalir.textContent = 'Saliendo...';
            sessionStorage.clear();
            fetch(base + 'verificar_sesion.php?accion=logout', { keepalive: true })
                .finally(() => {
                    window.location.replace(base + 'Login/Login.html');
                });
        });
    }
}

(async function verificarAcceso() {
    if (esLogin) return;

    const base = obtenerRutaBase();
    // Conecta automáticamente el style.css global de la carpeta principal
        if (!document.getElementById('global-style-css')) {
            const linkCss = document.createElement('link');
            linkCss.id = 'global-style-css';
            linkCss.rel = 'stylesheet';
            linkCss.href = base + 'style.css'; 
            document.head.appendChild(linkCss);
        }

    const rutaLogin = base + 'Login/Login.html';

    // 1. PINTADO INSTANTÁNEO (sin esperar al servidor ni ocultar la pantalla)
    const rolGuardado = parseInt(sessionStorage.getItem('usuario_rol'), 10);
    const nombreGuardado = sessionStorage.getItem('usuario_nombre') || '';

    if (rolGuardado && PERMISOS_POR_ROL[rolGuardado]) {
        const configRapida = PERMISOS_POR_ROL[rolGuardado];
        if (paginaActual && !configRapida.paginas.includes(paginaActual)) {
            window.location.replace(base + encodeURI(configRapida.inicio));
            return;
        }
        const pintarAhora = () => renderizarHeader(base, configRapida, nombreGuardado);
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', pintarAhora);
        } else {
            pintarAhora();
        }
    }

    // 2. Verificación real con PHP en segundo plano (por seguridad)
    try {
        const res = await fetch(base + 'verificar_sesion.php', { cache: 'no-store' });
        if (!res.ok) {
            sessionStorage.clear();
            window.location.replace(rutaLogin);
            return;
        }

        const sesion = await res.json();
        if (!sesion.loggedIn) {
            sessionStorage.clear();
            window.location.replace(rutaLogin);
            return;
        }

        const rol = parseInt(sesion.id_rol, 10);
        const config = PERMISOS_POR_ROL[rol];
        if (!config) {
            sessionStorage.clear();
            window.location.replace(rutaLogin);
            return;
        }

        // Actualiza sessionStorage por si cambió el rol o el nombre
        sessionStorage.setItem('usuario_rol', rol);
        sessionStorage.setItem('usuario_nombre', sesion.nombre);

        if (paginaActual && !config.paginas.includes(paginaActual)) {
            window.location.replace(base + encodeURI(config.inicio));
            return;
        }

        // Solo vuelve a dibujar si no había datos cacheados o si cambió el rol
        if (!rolGuardado || rolGuardado !== rol) {
            const pintar = () => renderizarHeader(base, config, sesion.nombre);
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', pintar);
            } else {
                pintar();
            }
        }

    } catch (error) {
        console.error('Error verificando permisos:', error);
        sessionStorage.clear();
        window.location.replace(rutaLogin);
    }
})();


