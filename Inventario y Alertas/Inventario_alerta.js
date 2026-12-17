document.addEventListener('DOMContentLoaded', () => {
    const cardStockTotal = document.getElementById('card-stock-total');
    const cardStockCritico = document.getElementById('card-stock-critico');
    const cardStockVencimiento = document.getElementById('card-stock-vencimiento');
    const listaAlertas = document.getElementById('lista-alertas-prioritarias');
    const contadorAlertas = document.getElementById('contador-alertas');
    const tablaInventarioBody = document.getElementById('tabla-inventario-body');
    const inputBuscar = document.getElementById('input-buscar-inventario');

    // Modal de ajuste
    const modalAjuste = document.getElementById('modal-ajuste-stock');
    const formModalAjuste = document.getElementById('form-modal-ajuste');
    const modalTitulo = document.getElementById('modal-ajuste-titulo');
    const modalSubtitulo = document.getElementById('modal-ajuste-subtitulo');
    const modalBadge = document.getElementById('modal-ajuste-badge');
    const ajusteIdProducto = document.getElementById('ajuste-id-producto');
    const ajusteStockActual = document.getElementById('ajuste-stock-actual');
    const ajusteModo = document.getElementById('ajuste-modo');
    const ajusteLabelCantidad = document.getElementById('ajuste-label-cantidad');
    const ajusteInputCantidad = document.getElementById('ajuste-input-cantidad');
    const ajusteSelectMotivo = document.getElementById('ajuste-select-motivo');
    const btnCancelarAjuste = document.getElementById('modal-ajuste-cancelar');

    const API_URL = '../Gestión de Productos/api_productos.php';

    let inventarioCache = [];
    let vencimientosSet = new Set();
    let filtroEstadoActual = 'todos';

    async function cargarDashboard() {
        try {
            const respuesta = await fetch(`${API_URL}?accion=obtener_dashboard_inventario`);
            if (!respuesta.ok) throw new Error('Error en la respuesta de la API');
            const datos = await respuesta.json();

            if (datos.success) {
                cardStockTotal.textContent = datos.data.resumen_cards.totalStock || '0';
                cardStockCritico.textContent = datos.data.resumen_cards.criticos || '0';
                cardStockVencimiento.textContent = datos.data.resumen_cards.proximosVencer || '0';

                // Guardar IDs próximos a vencer para etiquetarlos en la tabla
                vencimientosSet = new Set(
                    (datos.data.alertas.proximosVencer || []).map(v => String(v.id_Producto))
                );

                renderAlertas(datos.data.alertas);
                inventarioCache = datos.data.tabla_inventario || [];
                renderTablaInventario();
            } else {
                throw new Error(datos.error || 'Error al obtener datos');
            }
        } catch (error) {
            console.error('Error al cargar el dashboard:', error);
            listaAlertas.innerHTML = `<p class="text-sm text-red-500">No se pudieron cargar los datos del inventario.</p>`;
            tablaInventarioBody.innerHTML = `<tr><td colspan="7" class="py-8 px-4 text-center text-red-500">Error al cargar inventario.</td></tr>`;
        }
    }

    function renderAlertas(alertas) {
        listaAlertas.innerHTML = '';
        let totalAlertas = 0;

        alertas.stockCritico.forEach(item => {
            totalAlertas++;
            const esCero = parseFloat(item.Stock_Actual) <= 0;
            const textoStock = esCero
                ? 'agotado (0 unidades disponibles)'
                : `con stock bajo (${parseFloat(item.Stock_Actual)} / mín. ${parseFloat(item.Stock_Minimo)})`;

            listaAlertas.innerHTML += `
                <div class="flex flex-wrap items-center gap-3 rounded-lg bg-red-50/60 p-3 border border-red-200">
                    <span class="material-symbols-outlined text-red-600 text-xl">warning</span>
                    <div class="flex flex-col flex-1 min-w-[200px]">
                        <p class="text-[#111418] text-sm font-bold">${esCero ? 'Stock Agotado' : 'Stock Bajo'}: ${item.Nombre}</p>
                        <p class="text-gray-600 text-xs">Producto ${textoStock}.</p>
                    </div>
                    <div class="flex items-center gap-2">
                        <button type="button" class="cursor-pointer rounded-lg h-8 px-3 bg-white border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-100 btn-ingreso-rapido" data-id="${item.id_Producto}">
                            + Ingreso Rápido
                        </button>
                        <button type="button" class="cursor-pointer rounded-lg h-8 px-3 bg-red-600 text-white text-xs font-bold hover:bg-red-700 btn-reabastecer">
                            Comprar
                        </button>
                    </div>
                </div>`;
        });

        alertas.proximosVencer.forEach(item => {
            totalAlertas++;
            const yaVencio = parseInt(item.diasRestantes, 10) < 0;
            const bgClase = yaVencio ? 'bg-red-50/70 border-red-300' : 'bg-amber-50/70 border-amber-200';
            const iconoClase = yaVencio ? 'text-red-600' : 'text-amber-600';
            const tituloAlerta = yaVencio ? 'Producto Vencido' : 'Próximo Vencimiento';
            const textoFecha = yaVencio
                ? `Venció el <strong>${item.Vencimiento}</strong> (hace ${Math.abs(item.diasRestantes)} días) — Stock: ${parseFloat(item.Stock_Actual)}.`
                : `Vence el <strong>${item.Vencimiento}</strong> — Stock actual: ${parseFloat(item.Stock_Actual)}.`;

            listaAlertas.innerHTML += `
                <div class="flex flex-wrap items-center gap-3 rounded-lg ${bgClase} p-3 border">
                    <span class="material-symbols-outlined ${iconoClase} text-xl">event_busy</span>
                    <div class="flex flex-col flex-1 min-w-[200px]">
                        <p class="text-[#111418] text-sm font-bold">${tituloAlerta}: ${item.Nombre}</p>
                        <p class="text-gray-600 text-xs">${textoFecha}</p>
                    </div>
                    <div class="flex items-center gap-2">
                        <button type="button" class="cursor-pointer rounded-lg h-8 px-3 bg-white border border-gray-300 text-gray-800 text-xs font-bold hover:bg-gray-100 btn-descartar-vencido" data-id="${item.id_Producto}">
                            Registrar Descarte
                        </button>
                        <button type="button" class="cursor-pointer rounded-lg h-8 px-3 bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 btn-ver-detalles" data-id="${item.id_Producto}">
                            Editar Fecha
                        </button>
                    </div>
                </div>`;
        });

        if (contadorAlertas) {
            contadorAlertas.textContent = totalAlertas > 0 ? `${totalAlertas} activas` : 'Sin alertas';
        }

        if (totalAlertas === 0) {
            listaAlertas.innerHTML = `
                <div class="flex items-center gap-3 rounded-lg bg-green-50/60 p-3 border border-green-200">
                    <span class="material-symbols-outlined text-green-600 text-xl">check_circle</span>
                    <div>
                        <p class="text-[#111418] text-sm font-bold">Todo en Orden</p>
                        <p class="text-gray-600 text-xs">No hay productos agotados, debajo del mínimo ni próximos a vencer.</p>
                    </div>
                </div>`;
        }
    }

    function renderTablaInventario() {
        const textoBusqueda = inputBuscar ? inputBuscar.value.toLowerCase().trim() : '';

        const filtrados = inventarioCache.filter(item => {
            const stock = parseFloat(item.Stock_Actual);
            const min = parseFloat(item.Stock_Minimo);
            const esCritico = stock <= 0 || stock < min;
            const porVencer = vencimientosSet.has(String(item.id_Producto));

            if (filtroEstadoActual === 'criticos' && !esCritico) return false;
            if (filtroEstadoActual === 'vencimiento' && !porVencer) return false;
            if (filtroEstadoActual === 'optimo' && (esCritico || porVencer)) return false;

            if (textoBusqueda) {
                const coincideNombre = item.Nombre.toLowerCase().includes(textoBusqueda);
                const coincideCat = item.Categoria && item.Categoria.toLowerCase().includes(textoBusqueda);
                return coincideNombre || coincideCat;
            }
            return true;
        });

        tablaInventarioBody.innerHTML = '';
        if (filtrados.length === 0) {
            tablaInventarioBody.innerHTML = '<tr><td colspan="7" class="py-8 px-4 text-center text-[#617589]">No se encontraron artículos para este filtro.</td></tr>';
            return;
        }

        filtrados.forEach(item => {
            const stock = parseFloat(item.Stock_Actual);
            const min = parseFloat(item.Stock_Minimo);
            const porVencer = vencimientosSet.has(String(item.id_Producto));

            let estadoHTML = '';
            if (stock <= 0) {
                estadoHTML = `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">Agotado</span>`;
            } else if (stock < min) {
                estadoHTML = `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">Stock Bajo</span>`;
            } else if (stock === min) {
                estadoHTML = `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">En Mínimo</span>`;
            } else {
                estadoHTML = `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">En Stock</span>`;
            }

            const vencimientoTexto = item.Vencimiento
                ? `<span class="${porVencer ? 'text-amber-700 font-bold' : 'text-gray-600'}">${item.Vencimiento}</span>`
                : '<span class="text-gray-400">—</span>';

            tablaInventarioBody.innerHTML += `
                <tr class="hover:bg-gray-50/80 transition-colors">
                    <td class="px-4 py-3.5 font-medium text-[#111418]">${item.Nombre}</td>
                    <td class="px-4 py-3.5 text-[#617589]">${item.Categoria || 'Sin categoría'}</td>
                    <td class="px-4 py-3.5 text-[#111418] font-bold text-base whitespace-nowrap">${stock}</td>
                    <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${min}</td>
                    <td class="px-4 py-3.5 whitespace-nowrap">${vencimientoTexto}</td>
                    <td class="px-4 py-3.5 whitespace-nowrap">${estadoHTML}</td>
                    <td class="px-4 py-3.5 text-right whitespace-nowrap relative">
                        <button
                            type="button"
                            class="inline-flex items-center justify-center size-8 rounded-lg hover:bg-gray-100 text-gray-600 hover:text-[#111418] cursor-pointer btn-menu-acciones"
                            data-id="${item.id_Producto}"
                            title="Más opciones"
                        >
                            <span class="material-symbols-outlined text-xl pointer-events-none">more_vert</span>
                        </button>

                    <!-- Menú desplegable compacto y proporcionado -->
                        <div class="menu-dropdown hidden absolute right-4 mt-1 w-max min-w-[215px] rounded-lg bg-white shadow-lg border border-gray-200 py-1 z-30 text-left">
                            <button type="button" class="w-full px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 flex items-center gap-2 cursor-pointer accion-conteo" data-id="${item.id_Producto}">
                                <span class="material-symbols-outlined text-base text-blue-600">fact_check</span>
                                Ajuste físico / Conteo
                            </button>
                            <button type="button" class="w-full px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 flex items-center gap-2 cursor-pointer accion-sumar" data-id="${item.id_Producto}">
                                <span class="material-symbols-outlined text-base text-green-600">add_circle</span>
                                Ingreso rápido de stock
                            </button>
                            <button type="button" class="w-full px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 flex items-center gap-2 cursor-pointer accion-merma" data-id="${item.id_Producto}">
                                <span class="material-symbols-outlined text-base text-amber-600">remove_circle</span>
                                Registrar merma / vencido
                            </button>
                            <div class="border-t border-gray-100 my-1"></div>
                            <button type="button" class="w-full px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 flex items-center gap-2 cursor-pointer accion-editar-prod" data-id="${item.id_Producto}">
                                <span class="material-symbols-outlined text-base text-gray-500">edit</span>
                                Editar mín. / vencimiento
                            </button>
                            <button type="button" class="w-full px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 flex items-center gap-2 cursor-pointer accion-comprar-prod">
                                <span class="material-symbols-outlined text-base">shopping_cart</span>
                                Reabastecer (Compras)
                            </button>
                        </div>

                    </td>
                </tr>
            `;
        });
    }

    // Cambiar pestañas o hacer clic en las 3 tarjetas superiores
    function aplicarFiltro(nuevoFiltro) {
        filtroEstadoActual = nuevoFiltro;
        document.querySelectorAll('.btn-tab-filtro').forEach(btn => {
            if (btn.dataset.filtro === nuevoFiltro) {
                btn.className = 'btn-tab-filtro cursor-pointer px-3.5 py-1.5 rounded-lg text-sm font-bold bg-[#1172d4] text-white';
            } else {
                btn.className = 'btn-tab-filtro cursor-pointer px-3.5 py-1.5 rounded-lg text-sm font-bold bg-gray-100 text-gray-600 hover:bg-gray-200';
            }
        });
        renderTablaInventario();
    }

    document.querySelectorAll('.btn-tab-filtro, .card-filtro').forEach(el => {
        el.addEventListener('click', () => {
            aplicarFiltro(el.dataset.filtro);
        });
    });

    if (inputBuscar) {
        inputBuscar.addEventListener('input', () => renderTablaInventario());
    }

    // --- Modal de Ajuste Operativo ---
    function abrirModalAjuste(idProducto, modo) {
        const item = inventarioCache.find(p => String(p.id_Producto) === String(idProducto));
        if (!item) return;

        ajusteIdProducto.value = item.id_Producto;
        ajusteStockActual.value = item.Stock_Actual;
        ajusteModo.value = modo;
        modalSubtitulo.textContent = item.Nombre;
        modalBadge.textContent = `Stock actual: ${parseFloat(item.Stock_Actual)}`;

        if (modo === 'sumar') {
            modalTitulo.textContent = 'Ingreso Rápido de Stock';
            ajusteLabelCantidad.textContent = 'Cantidad a SUMAR al stock actual';
            ajusteInputCantidad.value = '';
            ajusteInputCantidad.min = '1';
            ajusteSelectMotivo.value = 'Ingreso manual / corrección';
        } else if (modo === 'merma') {
            modalTitulo.textContent = 'Registrar Merma o Vencido';
            ajusteLabelCantidad.textContent = 'Cantidad a DESCONTAR por pérdida/vencimiento';
            ajusteInputCantidad.value = '';
            ajusteInputCantidad.min = '1';
            ajusteSelectMotivo.value = 'Mercadería vencida / descarte';
        } else {
            modalTitulo.textContent = 'Ajuste Físico de Inventario';
            ajusteLabelCantidad.textContent = 'Nueva Cantidad Física Total';
            ajusteInputCantidad.value = parseFloat(item.Stock_Actual);
            ajusteInputCantidad.min = '0';
            ajusteSelectMotivo.value = 'Conteo físico de inventario';
        }

        modalAjuste.classList.remove('hidden');
        modalAjuste.classList.add('flex');
        ajusteInputCantidad.focus();
    }

    function cerrarModalAjuste() {
        modalAjuste.classList.add('hidden');
        modalAjuste.classList.remove('flex');
    }

    if (btnCancelarAjuste) {
        btnCancelarAjuste.addEventListener('click', cerrarModalAjuste);
    }

    formModalAjuste.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = ajusteIdProducto.value;
        const stockAntiguo = parseFloat(ajusteStockActual.value);
        const valorIngresado = parseFloat(ajusteInputCantidad.value);
        const modo = ajusteModo.value;
        const motivo = ajusteSelectMotivo.value;

        if (isNaN(valorIngresado) || valorIngresado < 0) {
            mostrarNotificacion('Ingrese una cantidad válida.', 'error');
            return;
        }

        let nuevaCantidad = valorIngresado;
        if (modo === 'sumar') {
            nuevaCantidad = stockAntiguo + valorIngresado;
        } else if (modo === 'merma') {
            nuevaCantidad = Math.max(0, stockAntiguo - valorIngresado);
        }

        try {
            const respuesta = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    accion: 'ajustar_inventario',
                    id_Producto: id,
                    nuevaCantidad: nuevaCantidad,
                    stockAntiguo: stockAntiguo,
                    motivo: motivo
                })
            });
            const datos = await respuesta.json();
            if (datos.success) {
                mostrarNotificacion('Inventario actualizado con éxito.', 'success');
                cerrarModalAjuste();
                cargarDashboard();
            } else {
                mostrarNotificacion('Error: ' + datos.error, 'error');
            }
        } catch (error) {
            mostrarNotificacion('Error de conexión con el servidor.', 'error');
        }
    });

    // --- Manejo del menú desplegable de los 3 puntitos ---
    function cerrarTodosLosMenus() {
        document.querySelectorAll('.menu-dropdown').forEach(m => m.classList.add('hidden'));
    }

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.btn-menu-acciones') && !e.target.closest('.menu-dropdown')) {
            cerrarTodosLosMenus();
        }
    });

    tablaInventarioBody.addEventListener('click', (e) => {
        const btnMenu = e.target.closest('.btn-menu-acciones');
        if (btnMenu) {
            e.stopPropagation();
            const dropdown = btnMenu.parentElement.querySelector('.menu-dropdown');
            const estabaOculto = dropdown.classList.contains('hidden');
            cerrarTodosLosMenus();
            if (estabaOculto) dropdown.classList.remove('hidden');
            return;
        }

        const btnConteo = e.target.closest('.accion-conteo');
        if (btnConteo) {
            cerrarTodosLosMenus();
            abrirModalAjuste(btnConteo.dataset.id, 'conteo');
            return;
        }

        const btnSumar = e.target.closest('.accion-sumar');
        if (btnSumar) {
            cerrarTodosLosMenus();
            abrirModalAjuste(btnSumar.dataset.id, 'sumar');
            return;
        }

        const btnMerma = e.target.closest('.accion-merma');
        if (btnMerma) {
            cerrarTodosLosMenus();
            abrirModalAjuste(btnMerma.dataset.id, 'merma');
            return;
        }

        const btnEditarProd = e.target.closest('.accion-editar-prod');
        if (btnEditarProd) {
            window.location.href = `../Gestión de Productos/Productos.html?editar_id=${btnEditarProd.dataset.id}`;
            return;
        }

        if (e.target.closest('.accion-comprar-prod')) {
            window.location.href = '../Registro de compras/Compras_proveedores.html';
        }
    });

    // Acciones desde el panel de Alertas Prioritarias
    listaAlertas.addEventListener('click', (e) => {
        if (e.target.closest('.btn-reabastecer')) {
            window.location.href = '../Registro de compras/Compras_proveedores.html';
        }
        const btnVer = e.target.closest('.btn-ver-detalles');
        if (btnVer) {
            window.location.href = `../Gestión de Productos/Productos.html?editar_id=${btnVer.dataset.id}`;
        }
        const btnIngreso = e.target.closest('.btn-ingreso-rapido');
        if (btnIngreso) {
            abrirModalAjuste(btnIngreso.dataset.id, 'sumar');
        }
        const btnDescartar = e.target.closest('.btn-descartar-vencido');
        if (btnDescartar) {
            abrirModalAjuste(btnDescartar.dataset.id, 'merma');
        }
    });

    cargarDashboard();
});
