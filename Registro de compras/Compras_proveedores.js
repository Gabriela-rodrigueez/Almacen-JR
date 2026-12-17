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

document.addEventListener('DOMContentLoaded', () => {
    const formNuevaCompra = document.getElementById('form-nueva-compra');
    const selectProveedor = document.getElementById('select-proveedor');
    const inputFecha = document.getElementById('input-fecha');
    const formAgregarProducto = document.getElementById('form-agregar-producto');
    const tituloFormCompra = document.getElementById('titulo-form-compra');
    
    const labelCantidad = document.getElementById('label-cantidad');
    const inputCantidad = document.getElementById('input-cantidad');
    const campoPeso = document.getElementById('campo-peso');
    const inputPesoUnitario = document.getElementById('input-peso-unitario');
    
    const selectProducto = document.getElementById('select-producto');
    const inputPrecio = document.getElementById('input-precio');
    const tablaProductosAnadidosBody = document.getElementById('tabla-productos-anadidos-body');
    const textoTotal = document.getElementById('texto-total');
    const btnRegistrarCompra = document.getElementById('btn-registrar-compra');
    const btnCancelarEdicion = document.getElementById('btn-cancelar-edicion');
    const tablaComprasBody = document.getElementById('tabla-compras-body');
    const contadorCompras = document.getElementById('contador-compras');
    const inputBuscarCompra = document.getElementById('input-buscar-compra');
    
    let idPedidoEditando = null;
    const API_URL = '../Gestión de Productos/api_productos.php';
    let carrito = [];
    let productos = []; 
    let comprasCache = [];

    // --- Cargar Proveedores ---
    async function cargarSelects() {
        try {
            const resProv = await fetch(`${API_URL}?accion=listar_proveedores`);
            const datosProv = await resProv.json();
            if (datosProv.success) {
                selectProveedor.innerHTML = '<option value="" disabled selected>Seleccione proveedor</option>';
                datosProv.data.forEach(p => {
                    selectProveedor.innerHTML += `<option value="${p.id_Proveedor}">${p.Nombre}</option>`;
                });
            }
            selectProducto.innerHTML = '<option value="" disabled selected>Seleccione un proveedor primero</option>';
            selectProducto.disabled = true;
        } catch (error) {
            console.error('Error cargando selects:', error);
            selectProveedor.innerHTML = '<option value="">Error al cargar</option>';
        }
    }

    // --- Cargar Productos del Proveedor ---
    async function cargarProductosPorProveedor(idProveedor) {
        if (!idProveedor) {
            selectProducto.innerHTML = '<option value="" disabled selected>Seleccione un proveedor primero</option>';
            selectProducto.disabled = true;
            productos = [];
            return;
        }
        try {
            selectProducto.innerHTML = '<option value="">Cargando productos...</option>';
            selectProducto.disabled = true;
            const resProd = await fetch(`${API_URL}?accion=listar_productos_para_compra&id=${idProveedor}`);
            const datosProd = await resProd.json();
            if (datosProd.success) {
                productos = datosProd.data; 
                selectProducto.innerHTML = '<option value="" disabled selected>Seleccione producto</option>';
                if (productos.length === 0) {
                    selectProducto.innerHTML = '<option value="" disabled>Este proveedor no tiene productos</option>';
                } else {
                    datosProd.data.forEach(p => {
                        selectProducto.innerHTML += `<option value="${p.id_Producto}">${p.Nombre}</option>`;
                    });
                }
                selectProducto.disabled = false;
            }
        } catch (error) {
            console.error('Error cargando productos:', error);
        }
    }

    // --- Dibujar tabla de Productos Añadidos ---
    function renderCarrito() {
        tablaProductosAnadidosBody.innerHTML = '';
        let total = 0;

        if (carrito.length === 0) {
            tablaProductosAnadidosBody.innerHTML = '<tr><td colspan="4" class="py-5 px-4 text-center text-sm text-gray-400">Aún no hay productos</td></tr>';
            textoTotal.textContent = 'Total: $ 0,00';
            return;
        }

        carrito.forEach((item, index) => {
            const subtotal = item.cantidad * item.precio;
            total += subtotal;
            const unidadTexto = item.tipoVenta === 'peso' ? 'Kg' : 'U.';
            
            tablaProductosAnadidosBody.innerHTML += `
                <tr class="text-sm hover:bg-gray-50/70">
                    <td class="px-3 py-2.5 text-[#111418] font-medium">${item.nombre}</td>
                    <td class="px-3 py-2.5 text-gray-700 whitespace-nowrap">${item.cantidad} ${unidadTexto}</td>
                    <td class="px-3 py-2.5 text-right text-[#111418] font-medium whitespace-nowrap">${formatMoneda(subtotal)}</td>
                    <td class="px-2 py-2.5 text-center">
                        <button type="button" class="text-red-600 hover:text-red-800 font-bold px-2 py-0.5 rounded hover:bg-red-50 cursor-pointer btn-eliminar-item" data-index="${index}" title="Quitar producto">
                            ✕
                        </button>
                    </td>
                </tr>
            `;
        });
        textoTotal.textContent = `Total: ${formatMoneda(total)}`;
    }

    // --- Renderizar Tabla de Historial ---
    function renderTablaCompras(lista) {
        tablaComprasBody.innerHTML = '';

        if (contadorCompras) {
            contadorCompras.textContent = `${lista.length} ${lista.length === 1 ? 'registro de compra' : 'registros de compras'}`;
        }

        if (lista.length === 0) {
            tablaComprasBody.innerHTML = '<tr><td colspan="8" class="py-8 px-4 text-center text-gray-500">No se encontraron compras.</td></tr>';
            return;
        }

        lista.forEach(compra => {
            const unidadTexto = compra.Tipo_Venta === 'peso' ? 'Kg' : 'U.';
            const cantidad = parseFloat(compra.Cantidad);
            const precio = parseFloat(compra.Precio_Compra);
            const montoTotal = parseFloat(compra.MontoTotal); 

            tablaComprasBody.innerHTML += `
                <tr class="hover:bg-gray-50/80 transition-colors">
                    <td class="px-4 py-3.5 font-bold text-[#111418] whitespace-nowrap">#${compra.id_PedidoStock}</td>
                    <td class="px-4 py-3.5 text-[#111418]">${compra.ProveedorNombre}</td>
                    <td class="px-4 py-3.5 text-[#617589]">${compra.ProductoNombre}</td>
                    <td class="px-4 py-3.5 text-[#111418] whitespace-nowrap">${cantidad} ${unidadTexto}</td>
                    <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${formatMoneda(precio)}</td>
                    <td class="px-4 py-3.5 font-semibold text-[#111418] whitespace-nowrap">${formatMoneda(montoTotal)}</td>
                    <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${compra.Fecha}</td>
                    <td class="px-4 py-3.5 font-bold text-right whitespace-nowrap">
                        <a href="#" class="text-blue-600 hover:underline btn-editar-compra" data-id="${compra.id_PedidoStock}">Editar</a>
                        <span class="text-gray-300 mx-1">|</span>
                        <a href="#" class="text-red-600 hover:underline btn-eliminar-compra" data-id="${compra.id_PedidoStock}">Eliminar</a>
                    </td>
                </tr>
            `;
        });
    }

    // --- Cargar Historial desde API ---
    async function cargarHistorialCompras() {
        try {
            const res = await fetch(`${API_URL}?accion=listar_compras`);
            const datos = await res.json();
            if (datos.success) {
                comprasCache = datos.data;
                renderTablaCompras(comprasCache);
            } else {
                mostrarNotificacion('Error al cargar el historial: ' + datos.error, 'error');
            }
        } catch (error) {
            console.error('Error cargando historial:', error);
            mostrarNotificacion('Error de conexión con el servidor.', 'error');
        }
    }

    // Filtro en tiempo real
    if (inputBuscarCompra) {
        inputBuscarCompra.addEventListener('input', (e) => {
            const texto = e.target.value.toLowerCase().trim();
            const filtradas = comprasCache.filter(c =>
                c.ProveedorNombre.toLowerCase().includes(texto) ||
                c.ProductoNombre.toLowerCase().includes(texto) ||
                String(c.id_PedidoStock).includes(texto.replace('#', '')) ||
                c.Fecha.includes(texto)
            );
            renderTablaCompras(filtradas);
        });
    }

    // --- Limpiar Formulario ---
    function resetFormularioPrincipal() {
        formNuevaCompra.reset();
        formAgregarProducto.reset();
        carrito = [];
        renderCarrito();
        idPedidoEditando = null;
        if (tituloFormCompra) tituloFormCompra.textContent = 'Registrar Nueva Compra';
        btnRegistrarCompra.querySelector('span').textContent = 'Registrar Compra';
        if (btnCancelarEdicion) {
            btnCancelarEdicion.classList.add('hidden');
            btnCancelarEdicion.classList.remove('flex');
        }
        selectProducto.innerHTML = '<option value="" disabled selected>Seleccione un proveedor primero</option>';
        selectProducto.disabled = true;
        
        if (campoPeso) campoPeso.classList.add('hidden');
        if (inputPesoUnitario) inputPesoUnitario.value = '';
        if (labelCantidad) labelCantidad.textContent = 'Cantidad (Unidades)';
    }

    // --- Eventos ---
    selectProveedor.addEventListener('change', () => {
        cargarProductosPorProveedor(selectProveedor.value);
    });

    selectProducto.addEventListener('change', () => {
        const idSeleccionado = selectProducto.value;
        const producto = productos.find(p => p.id_Producto == idSeleccionado);
        
        if (inputCantidad) inputCantidad.value = '';
        if (inputPesoUnitario) inputPesoUnitario.value = '';

        if (producto && labelCantidad && campoPeso) {
            if (producto.Tipo_Venta === 'peso') {
                labelCantidad.textContent = 'Cantidad (Piezas)';
                inputCantidad.placeholder = 'Ej: 2';
                inputCantidad.step = '1';
                campoPeso.classList.remove('hidden'); 
            } else {
                labelCantidad.textContent = 'Cantidad (Unidades)';
                inputCantidad.placeholder = 'Ej: 10';
                inputCantidad.step = '1';
                campoPeso.classList.add('hidden'); 
            }
        }
    });

    // Añadir producto al carrito de compra
    formAgregarProducto.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = selectProducto.value;

        if (!id) {
            mostrarNotificacion('Seleccione un producto antes de añadir.', 'error');
            return;
        }

        const producto = productos.find(p => p.id_Producto == id);
        if (!producto) {
            mostrarNotificacion('El producto seleccionado no es válido.', 'error');
            return;
        }
        
        const precioString = inputPrecio.value.replace(/\./g, '');
        const precioLimpio = precioString.replace(',', '.');
        const precio = parseFloat(precioLimpio);

        const cantidadPiezas = parseInt(inputCantidad.value, 10);
        if (isNaN(cantidadPiezas) || cantidadPiezas <= 0) {
            mostrarNotificacion('Ingrese una cantidad válida mayor a 0.', 'error');
            return;
        }

        let cantidadTotal;
        if (producto.Tipo_Venta === 'peso') {
            const pesoUnitario = parseFloat(inputPesoUnitario.value);
            if (isNaN(pesoUnitario) || pesoUnitario <= 0) {
                mostrarNotificacion('Ingrese un peso por pieza válido mayor a 0.', 'error');
                return;
            }
            cantidadTotal = cantidadPiezas * pesoUnitario;
        } else {
            cantidadTotal = cantidadPiezas;
        }
        
        if (isNaN(precio) || precio < 1) {
            mostrarNotificacion('Ingrese un precio unitario válido (mínimo $1).', 'error');
            return;
        }

        const itemExistente = carrito.find(item => item.id_Producto == id);
        
        if (itemExistente) {
            itemExistente.cantidad += cantidadTotal;
            itemExistente.precio = precio;
        } else {
            carrito.push({
                id_Producto: id,
                nombre: producto.Nombre,
                cantidad: cantidadTotal, 
                precio: precio, 
                tipoVenta: producto.Tipo_Venta 
            });
        }
        
        renderCarrito();
        formAgregarProducto.reset();
        labelCantidad.textContent = 'Cantidad (Unidades)';
        if (campoPeso) campoPeso.classList.add('hidden');
    });

    // Quitar ítem del cuadro de Productos Añadidos
    tablaProductosAnadidosBody.addEventListener('click', (e) => {
        const btnQuitar = e.target.closest('.btn-eliminar-item');
        if (btnQuitar) {
            const index = parseInt(btnQuitar.dataset.index, 10);
            carrito.splice(index, 1); 
            renderCarrito();
        }
    });

    if (btnCancelarEdicion) {
        btnCancelarEdicion.addEventListener('click', () => {
            resetFormularioPrincipal();
        });
    }

    // Registrar o Actualizar Compra
    btnRegistrarCompra.addEventListener('click', async () => {
        const formData = new FormData(formNuevaCompra);
        const id_Proveedor = formData.get('id_Proveedor');
        const fecha = formData.get('Fecha');

        if (!id_Proveedor || !fecha) {
            mostrarNotificacion('Debe seleccionar un proveedor y una fecha.', 'error');
            return;
        }
        if (carrito.length === 0) {
            mostrarNotificacion('Debe añadir al menos un producto a la compra.', 'error');
            return;
        }

        const esEdicion = idPedidoEditando !== null;
        const accion = esEdicion ? 'actualizar_compra' : 'registrar_compra';
        const datosCompra = {
            accion: accion,
            id_Proveedor: id_Proveedor,
            Fecha: fecha,
            productos: carrito,
            id_PedidoStock: idPedidoEditando
        };

        try {
            const res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosCompra)
            });
            const datos = await res.json();
            if (datos.success) {
                mostrarNotificacion(esEdicion ? '¡Compra actualizada con éxito!' : '¡Compra registrada con éxito!', 'success');
                resetFormularioPrincipal();
                if (inputBuscarCompra) inputBuscarCompra.value = '';
                cargarHistorialCompras(); 
            } else {
                mostrarNotificacion('Error: ' + datos.error, 'error');
            }
        } catch (error) {
            console.error('Error de red:', error);
            mostrarNotificacion('Error de conexión con el servidor.', 'error');
        }
    });

    // Editar o Eliminar del Historial
    tablaComprasBody.addEventListener('click', async (e) => {
        e.preventDefault();
        const btnEliminar = e.target.closest('.btn-eliminar-compra');
        const btnEditar = e.target.closest('.btn-editar-compra');

        if (btnEliminar) {
            const id = btnEliminar.dataset.id;
            const confirmado = await confirmarAccion(`¿Estás seguro de que deseas eliminar el Pedido #${id}?`, 'Eliminar');
            if (confirmado) {
                try {
                    const res = await fetch(`${API_URL}?accion=eliminar_compra&id=${id}`, { method: 'DELETE' });
                    const datos = await res.json();
                    if (datos.success) {
                        mostrarNotificacion('Pedido eliminado con éxito.', 'success');
                        if (idPedidoEditando == id) resetFormularioPrincipal();
                        cargarHistorialCompras();
                    } else {
                        mostrarNotificacion('Error: ' + datos.error, 'error');
                    }
                } catch (error) {
                    console.error('Error al eliminar:', error);
                    mostrarNotificacion('Error de red al eliminar el pedido.', 'error');
                }
            }
        }

        if (btnEditar) {
            const id = btnEditar.dataset.id;
            try {
                const res = await fetch(`${API_URL}?accion=obtener_detalle_compra&id=${id}`);
                const datos = await res.json();
                if (datos.success) {
                    const pedido = datos.data;
                    selectProveedor.value = pedido.id_Proveedor;
                    inputFecha.value = pedido.Fecha;

                    await cargarProductosPorProveedor(pedido.id_Proveedor);

                    carrito = pedido.productos.map(p => ({
                        id_Producto: p.id_Producto,
                        nombre: p.Nombre,
                        cantidad: parseFloat(p.cantidad),
                        precio: parseFloat(p.precio),
                        tipoVenta: p.tipoVenta
                    }));
                    renderCarrito();

                    if (pedido.productos.length === 1) {
                        const prodUnico = pedido.productos[0];
                        selectProducto.value = prodUnico.id_Producto;
                        selectProducto.dispatchEvent(new Event('change'));
                        if (prodUnico.tipoVenta !== 'peso') {
                            inputCantidad.value = parseFloat(prodUnico.cantidad);
                        }
                        inputPrecio.value = parseFloat(prodUnico.precio);
                    }

                    idPedidoEditando = id;
                    if (tituloFormCompra) tituloFormCompra.textContent = `Editar Compra #${id}`;
                    btnRegistrarCompra.querySelector('span').textContent = 'Actualizar Compra';
                    if (btnCancelarEdicion) {
                        btnCancelarEdicion.classList.remove('hidden');
                        btnCancelarEdicion.classList.add('flex');
                    }
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                    mostrarNotificacion('Error al cargar el pedido: ' + datos.error, 'error');
                }
            } catch (error) {
                console.error('Error al obtener detalle:', error);
                mostrarNotificacion('Error al obtener el detalle del pedido.', 'error');
            }
        }
    });

    // --- Carga Inicial ---
    cargarSelects();
    cargarHistorialCompras();
});

