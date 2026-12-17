/**
 * Formatea un número como moneda local (ej: $ 8.000,00)
 */
function formatMoneda(numero) {
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(numero)
      .replace('ARS', '$'); 
}

const ALIAS_MERCADO_PAGO = 'almacen.jr.mp';

document.addEventListener('DOMContentLoaded', () => {
    const inputBuscar = document.getElementById('input-buscar-producto');
    const searchResults = document.getElementById('search-results');
    const cartBody = document.getElementById('cart-body');
    const cartTotal = document.getElementById('cart-total');
    const metodoPago = document.getElementById('metodo-pago');
    const btnRegistrarVenta = document.getElementById('btn-registrar-venta');
    const tablaVentasBody = document.getElementById('tabla-ventas-body');
    
    const panelQrMp = document.getElementById('panel-qr-mp');
    const imgQrMp = document.getElementById('img-qr-mp');
    const qrMontoTexto = document.getElementById('qr-monto-texto');
    const btnCopiarAlias = document.getElementById('btn-copiar-alias');

    const contadorVentas = document.getElementById('contador-ventas');
    const inputBuscarVenta = document.getElementById('input-buscar-venta');
    const tabCompletadas = document.getElementById('tab-completadas');
    const tabAnuladas = document.getElementById('tab-anuladas');
    const badgeCompletadas = document.getElementById('badge-completadas');
    const badgeAnuladas = document.getElementById('badge-anuladas');

    const API_URL = '../Gestión de Productos/api_productos.php';

    let carrito = [];
    let productosCache = new Map();
    let ventasCache = [];
    let vistaActual = 'completadas'; // 'completadas' | 'anuladas'

    // --- QR Dinámico de Mercado Pago ---
    function actualizarPanelQR() {
        if (!metodoPago || !panelQrMp) return;

        if (metodoPago.value !== 'Mercado Pago') {
            panelQrMp.classList.add('hidden');
            return;
        }

        panelQrMp.classList.remove('hidden');
        const totalActual = carrito.reduce((acc, item) => acc + item.subtotal, 0);
        const montoFormateado = formatMoneda(totalActual);

        qrMontoTexto.textContent = montoFormateado;
        const payloadQR = `MERCADOPAGO|COMERCIO:Almacen JR|ALIAS:${ALIAS_MERCADO_PAGO}|MONTO:${totalActual.toFixed(2)}`;
        imgQrMp.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&color=009ee3&bgcolor=ffffff&data=${encodeURIComponent(payloadQR)}`;
    }

    metodoPago.addEventListener('change', actualizarPanelQR);

    if (btnCopiarAlias) {
        btnCopiarAlias.addEventListener('click', () => {
            navigator.clipboard.writeText(ALIAS_MERCADO_PAGO);
            mostrarNotificacion(`Alias copiado: ${ALIAS_MERCADO_PAGO}`, 'success');
        });
    }

    // --- Lógica de Búsqueda de Productos ---
    inputBuscar.addEventListener('keyup', async (e) => {
        const termino = e.target.value.trim();
        if (termino.length < 3) {
            searchResults.innerHTML = '';
            return;
        }

        try {
            const res = await fetch(`${API_URL}?accion=buscar_producto&term=${encodeURIComponent(termino)}`);
            const datos = await res.json();
            
            searchResults.innerHTML = '';
            if (datos.success && datos.data.length > 0) {
                datos.data.forEach(p => {
                    productosCache.set(p.id_Producto.toString(), p); 
                    searchResults.innerHTML += `
                        <div class="p-3 border-b cursor-pointer" data-id="${p.id_Producto}">
                            <p class="font-bold text-sm text-[#111418]">${p.Nombre}</p>
                            <p class="text-xs text-gray-600">Stock: ${parseFloat(p.Stock_Actual)} | Precio: ${formatMoneda(p.Precio_Venta)}</p>
                        </div>
                    `;
                });
            } else {
                searchResults.innerHTML = '<div class="p-3 text-sm text-gray-500">No se encontraron productos.</div>';
            }
        } catch (error) {
            console.error('Error buscando producto:', error);
        }
    });

    // --- Lógica de Carrito ---
    searchResults.addEventListener('click', (e) => {
        const itemDiv = e.target.closest('div[data-id]');
        if (!itemDiv) return;

        const id = itemDiv.dataset.id;
        const producto = productosCache.get(id);
        
        searchResults.innerHTML = '';
        inputBuscar.value = '';

        agregarAlCarrito(producto);
    });

    function pedirCantidadModal(producto) {
        return new Promise((resolve) => {
            const modal = document.getElementById('modal-cantidad');
            const titulo = document.getElementById('modal-titulo');
            const subtitulo = document.getElementById('modal-subtitulo');
            const input = document.getElementById('modal-input-cantidad');
            const errorMsg = document.getElementById('modal-error');
            const btnAceptar = document.getElementById('modal-btn-aceptar');
            const btnCancelar = document.getElementById('modal-btn-cancelar');

            const esPeso = producto.Tipo_Venta === 'peso';

            titulo.textContent = producto.Nombre;
            subtitulo.textContent = esPeso
                ? `Producto por peso (Stock disponible: ${parseFloat(producto.Stock_Actual)} Kg)`
                : `Producto por unidad (Stock disponible: ${parseFloat(producto.Stock_Actual)})`;

            input.step = esPeso ? '0.001' : '1';
            input.min = esPeso ? '0.001' : '1';
            input.value = esPeso ? '' : '1';
            input.placeholder = esPeso ? 'Ej: 0.750' : 'Ej: 1';
            errorMsg.classList.add('hidden');

            modal.classList.remove('hidden');
            modal.classList.add('flex');
            input.focus();
            input.select();

            const cerrar = (valor) => {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
                btnAceptar.removeEventListener('click', onAceptar);
                btnCancelar.removeEventListener('click', onCancelar);
                input.removeEventListener('keydown', onKeyDown);
                resolve(valor);
            };

            const onAceptar = () => {
                const valor = esPeso ? parseFloat(input.value) : parseInt(input.value, 10);

                if (isNaN(valor) || valor <= 0) {
                    errorMsg.textContent = 'Ingrese un valor válido mayor a 0.';
                    errorMsg.classList.remove('hidden');
                    return;
                }
                if (valor > parseFloat(producto.Stock_Actual)) {
                    errorMsg.textContent = `Stock insuficiente. Solo quedan ${parseFloat(producto.Stock_Actual)} disponibles.`;
                    errorMsg.classList.remove('hidden');
                    return;
                }
                cerrar(valor);
            };

            const onCancelar = () => cerrar(null);

            const onKeyDown = (e) => {
                if (e.key === 'Enter') onAceptar();
                if (e.key === 'Escape') onCancelar();
            };

            btnAceptar.addEventListener('click', onAceptar);
            btnCancelar.addEventListener('click', onCancelar);
            input.addEventListener('keydown', onKeyDown);
        });
    }

    async function agregarAlCarrito(producto) {
        const cantidad = await pedirCantidadModal(producto);
        if (cantidad === null) return;
        
        const item = {
            id_Producto: producto.id_Producto,
            nombre: producto.Nombre,
            cantidad: cantidad,
            precio: parseFloat(producto.Precio_Venta),
            subtotal: cantidad * parseFloat(producto.Precio_Venta)
        };
        carrito.push(item);
        renderCarrito();
    }

    function renderCarrito() {
        cartBody.innerHTML = '';
        let total = 0;

        if (carrito.length === 0) {
            cartBody.innerHTML = '<tr><td colspan="5" class="py-6 px-4 text-center text-gray-400">El carrito está vacío</td></tr>';
        } else {
            carrito.forEach((item, index) => {
                total += item.subtotal;
                cartBody.innerHTML += `
                    <tr class="hover:bg-gray-50/70">
                        <td class="px-3 py-2.5 font-medium text-[#111418]">${item.nombre}</td>
                        <td class="px-3 py-2.5 whitespace-nowrap">${item.cantidad}</td>
                        <td class="px-3 py-2.5 text-right text-gray-600 whitespace-nowrap">${formatMoneda(item.precio)}</td>
                        <td class="px-3 py-2.5 text-right font-semibold text-[#111418] whitespace-nowrap">${formatMoneda(item.subtotal)}</td>
                        <td class="px-2 py-2.5 text-center">
                            <button type="button" class="text-red-600 hover:text-red-800 font-bold px-2 py-0.5 rounded hover:bg-red-50 cursor-pointer btn-quitar-item" data-index="${index}">✕</button>
                        </td>
                    </tr>
                `;
            });
        }
        cartTotal.textContent = formatMoneda(total);
        actualizarPanelQR();
    }

    cartBody.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-quitar-item');
        if (btn) {
            const index = parseInt(btn.dataset.index, 10);
            carrito.splice(index, 1);
            renderCarrito();
        }
    });

    // --- Registrar Venta ---
    btnRegistrarVenta.addEventListener('click', async () => {
        if (carrito.length === 0) {
            mostrarNotificacion('El carrito está vacío.', 'error');
            return;
        }

        const datosVenta = {
            accion: 'registrar_venta',
            metodo_pago: metodoPago.value,
            total: carrito.reduce((acc, item) => acc + item.subtotal, 0),
            productos: carrito
        };

        try {
            const res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosVenta)
            });
            const datos = await res.json();
            
            if (datos.success) {
                mostrarNotificacion(`Venta registrada con éxito. ID: #${datos.id_Venta}`, 'success');
                carrito = [];
                metodoPago.value = 'Efectivo';
                renderCarrito();
                cambiarVista('completadas');
                cargarHistorialVentas();
            } else {
                mostrarNotificacion('Error al registrar la venta: ' + datos.error, 'error');
            }
        } catch (error) {
            console.error('Error al registrar venta:', error);
            mostrarNotificacion('Error de conexión con el servidor.', 'error');
        }
    });

    // --- Renderizar Historial según Pestaña (Completadas o Anuladas) ---
    function renderTablaVentas() {
        const textoFiltro = inputBuscarVenta ? inputBuscarVenta.value.toLowerCase().trim() : '';

        const completadas = ventasCache.filter(v => v.Anulada == 0);
        const anuladas = ventasCache.filter(v => v.Anulada == 1);

        if (badgeCompletadas) badgeCompletadas.textContent = completadas.length;
        if (badgeAnuladas) badgeAnuladas.textContent = anuladas.length;

        const baseLista = vistaActual === 'completadas' ? completadas : anuladas;

        const filtradas = baseLista.filter(v =>
            String(v.id_Venta).includes(textoFiltro.replace('#', '')) ||
            (v.Usuario && v.Usuario.toLowerCase().includes(textoFiltro)) ||
            (v.Metodo_Pago && v.Metodo_Pago.toLowerCase().includes(textoFiltro)) ||
            (v.Fecha && v.Fecha.includes(textoFiltro))
        );

        if (contadorVentas) {
            contadorVentas.textContent = vistaActual === 'completadas'
                ? `${filtradas.length} ${filtradas.length === 1 ? 'venta completada' : 'ventas completadas'}`
                : `${filtradas.length} ${filtradas.length === 1 ? 'venta anulada' : 'ventas anuladas'}`;
        }

        tablaVentasBody.innerHTML = '';
        if (filtradas.length === 0) {
            const mensajeVacio = vistaActual === 'completadas'
                ? 'No hay ventas completadas registradas.'
                : 'No hay ventas anuladas.';
            tablaVentasBody.innerHTML = `<tr><td colspan="7" class="py-8 px-4 text-center text-gray-500">${mensajeVacio}</td></tr>`;
            return;
        }

        filtradas.forEach(venta => {
            const esAnulada = venta.Anulada == 1;
            const badgeEstado = esAnulada
                ? '<span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">Anulada</span>'
                : '<span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">Completada</span>';

            const accionColumna = !esAnulada
                ? `<button type="button" class="text-red-600 hover:text-red-800 font-bold hover:underline cursor-pointer btn-anular" data-id="${venta.id_Venta}">Anular</button>`
                : '<span class="text-gray-400 text-xs">Stock devuelto</span>';

            tablaVentasBody.innerHTML += `
                <tr class="hover:bg-gray-50/80 transition-colors">
                    <td class="px-4 py-3.5 font-bold text-[#111418] whitespace-nowrap">#${venta.id_Venta}</td>
                    <td class="px-4 py-3.5 text-[#111418] whitespace-nowrap">${venta.Usuario}</td>
                    <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${venta.Fecha}</td>
                    <td class="px-4 py-3.5 font-semibold text-[#111418] whitespace-nowrap">${formatMoneda(venta.Total)}</td>
                    <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${venta.Metodo_Pago}</td>
                    <td class="px-4 py-3.5 whitespace-nowrap">${badgeEstado}</td>
                    <td class="px-4 py-3.5 text-right whitespace-nowrap">${accionColumna}</td>
                </tr>
            `;
        });
    }

    function cambiarVista(nuevaVista) {
        vistaActual = nuevaVista;
        if (vistaActual === 'completadas') {
            tabCompletadas.className = 'cursor-pointer px-4 py-2 rounded-lg text-sm font-bold bg-[#1172d4] text-white transition-colors';
            tabAnuladas.className = 'cursor-pointer px-4 py-2 rounded-lg text-sm font-bold bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors';
        } else {
            tabAnuladas.className = 'cursor-pointer px-4 py-2 rounded-lg text-sm font-bold bg-red-600 text-white transition-colors';
            tabCompletadas.className = 'cursor-pointer px-4 py-2 rounded-lg text-sm font-bold bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors';
        }
        renderTablaVentas();
    }

    if (tabCompletadas) {
        tabCompletadas.addEventListener('click', () => cambiarVista('completadas'));
    }
    if (tabAnuladas) {
        tabAnuladas.addEventListener('click', () => cambiarVista('anuladas'));
    }
    if (inputBuscarVenta) {
        inputBuscarVenta.addEventListener('input', () => renderTablaVentas());
    }

    // --- Cargar Historial desde API ---
    async function cargarHistorialVentas() {
        try {
            const res = await fetch(`${API_URL}?accion=listar_ventas`);
            const datos = await res.json();

            if (datos.success) {
                ventasCache = datos.data;
                renderTablaVentas();
            } else {
                mostrarNotificacion('Error al cargar historial: ' + datos.error, 'error');
            }
        } catch (error) {
            console.error('Error cargando historial:', error);
            mostrarNotificacion('Error de conexión con el servidor.', 'error');
        }
    }

    // --- Anular Venta ---
    tablaVentasBody.addEventListener('click', async (e) => {
        const btnAnular = e.target.closest('.btn-anular');
        if (!btnAnular) return;

        const idVenta = btnAnular.dataset.id;
        const confirmado = await confirmarAccion(
            `¿Estás seguro de que deseas anular la Venta #${idVenta}? Esta acción devolverá los productos al stock.`,
            'Anular'
        );
        if (!confirmado) return;

        try {
            const res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    accion: 'anular_venta',
                    id_Venta: idVenta
                })
            });
            const datos = await res.json();
            
            if (datos.success) {
                mostrarNotificacion(`Venta #${idVenta} anulada con éxito. Stock revertido.`, 'success');
                cargarHistorialVentas();
            } else {
                mostrarNotificacion('Error al anular la venta: ' + datos.error, 'error');
            }
        } catch (error) {
            console.error('Error al anular:', error);
            mostrarNotificacion('Error de conexión al anular la venta.', 'error');
        }
    });

    actualizarPanelQR();
    cargarHistorialVentas();
});

