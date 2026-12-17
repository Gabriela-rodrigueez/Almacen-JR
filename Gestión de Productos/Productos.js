document.addEventListener('DOMContentLoaded', () => {
    const formNuevoProducto = document.getElementById('form-nuevo-producto');
    const selectCategoria = document.getElementById('select-categoria');
    const selectProveedor = document.getElementById('select-proveedor');
    const tablaProductosBody = document.getElementById('tabla-productos-body');
    const contadorProductos = document.getElementById('contador-productos');
    const inputBuscarTabla = document.getElementById('input-buscar-producto-tabla');
    const formTitulo = document.getElementById('form-titulo');
    const formBotonSubmit = document.getElementById('form-boton-submit');
    const formBotonCancelar = document.getElementById('form-boton-cancelar');
    const inputEditId = document.getElementById('edit-producto-id');

    const API_URL = 'api_productos.php';
    let productosCache = [];

    async function cargarSelects() {
        try {
            const resCategorias = await fetch(`${API_URL}?accion=listar_categorias`);
            const datosCategorias = await resCategorias.json();
            if (datosCategorias.success) {
                selectCategoria.innerHTML = '<option value="" disabled selected>Seleccione categoría</option>'; 
                datosCategorias.data.forEach(cat => {
                    selectCategoria.innerHTML += `<option value="${cat.id_Categoria}">${cat.Nombre}</option>`;
                });
            }
            
            const resProveedores = await fetch(`${API_URL}?accion=listar_proveedores`);
            const datosProveedores = await resProveedores.json();
            if (datosProveedores.success) {
                selectProveedor.innerHTML = '<option value="" disabled selected>Seleccione proveedor</option>'; 
                datosProveedores.data.forEach(prov => {
                    selectProveedor.innerHTML += `<option value="${prov.id_Proveedor}">${prov.Nombre}</option>`;
                });
            }
        } catch (error) {
            console.error('Error cargando selects:', error);
        }
    }

    function renderTablaProductos(lista) {
        tablaProductosBody.innerHTML = '';

        if (contadorProductos) {
            contadorProductos.textContent = `${lista.length} ${lista.length === 1 ? 'producto registrado' : 'productos registrados'}`;
        }

        if (lista.length === 0) {
            tablaProductosBody.innerHTML = `
                <tr>
                    <td colspan="6" class="py-8 px-4 text-center text-gray-500">
                        No se encontraron productos.
                    </td>
                </tr>
            `;
            return;
        }

        lista.forEach(p => {
            const precioVentaEntero = Math.round(parseFloat(p.Precio_Venta));
            const stockLimpio = parseFloat(p.Stock_Actual);
            const descripcion = p.Descripcion && p.Descripcion.trim() !== ''
                ? p.Descripcion
                : '<span class="text-gray-400 italic">Sin descripción</span>';

            tablaProductosBody.innerHTML += `
                <tr class="hover:bg-gray-50/80 transition-colors">
                    <td class="px-4 py-3.5 text-[#111418] font-medium">${p.Nombre}</td>
                    <td class="px-4 py-3.5 text-[#617589] max-w-xs">${descripcion}</td>
                    <td class="px-4 py-3.5 text-[#617589]">${p.CategoriaNombre || 'N/A'}</td>
                    <td class="px-4 py-3.5 text-[#111418] font-semibold whitespace-nowrap">$ ${precioVentaEntero}</td>
                    <td class="px-4 py-3.5 text-[#111418] font-medium whitespace-nowrap">${stockLimpio}</td>
                    <td class="px-4 py-3.5 text-sm font-bold text-right whitespace-nowrap">
                        <a href="#" class="text-blue-600 hover:underline btn-editar" data-id="${p.id_Producto}">Editar</a>
                        <span class="text-gray-300 mx-1">|</span>
                        <a href="#" class="text-red-600 hover:underline btn-eliminar" data-id="${p.id_Producto}">Eliminar</a>
                    </td>
                </tr>
            `;
        });
    }

    async function cargarProductos() {
        try {
            const respuesta = await fetch(`${API_URL}?accion=listar_productos`);
            const datos = await respuesta.json();

            if (datos.success) {
                productosCache = datos.data;
                renderTablaProductos(productosCache);
                const params = new URLSearchParams(window.location.search);
                const editarId = params.get('editar_id');
                if (editarId) {
                    const linkEditar = document.querySelector(`.btn-editar[data-id="${editarId}"]`);
                    if (linkEditar) linkEditar.click();
                }   
            } else {
                mostrarNotificacion('Error al listar productos: ' + datos.error, 'error');
            }
        } catch (error) {
            console.error('Error de red:', error);
            mostrarNotificacion('Error de conexión con el servidor.', 'error');
        }
    }

    // Buscador en tiempo real
    if (inputBuscarTabla) {
        inputBuscarTabla.addEventListener('input', (e) => {
            const texto = e.target.value.toLowerCase().trim();
            const filtrados = productosCache.filter(p =>
                p.Nombre.toLowerCase().includes(texto) ||
                (p.CategoriaNombre && p.CategoriaNombre.toLowerCase().includes(texto)) ||
                (p.Descripcion && p.Descripcion.toLowerCase().includes(texto))
            );
            renderTablaProductos(filtrados);
        });
    }

    // --- Manejo del formulario (Añadir y Editar) ---
    formNuevoProducto.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(formNuevoProducto);
        const datosProducto = Object.fromEntries(formData.entries());

        const precioCompra = parseFloat(datosProducto.Precio_Compra);
        const precioVenta = Math.round(parseFloat(datosProducto.Precio_Venta));
        const stockActual = parseFloat(datosProducto.Stock_Actual);
        const stockMinimo = parseFloat(datosProducto.Stock_Minimo);

        if (isNaN(precioCompra) || precioCompra < 20) {
            mostrarNotificacion('El precio de compra debe ser de al menos $20.', 'error');
            return;
        }

        if (isNaN(precioVenta) || precioVenta < 50) {
            mostrarNotificacion('El precio de venta debe ser de al menos $50.', 'error');
            return;
        }

        if (stockActual < 0 || stockMinimo < 0) {
            mostrarNotificacion('El stock no puede ser negativo.', 'error');
            return;
        }

        datosProducto.Precio_Venta = precioVenta;

        const id = inputEditId.value;
        const accion = id ? 'actualizar_producto' : 'agregar_producto';
        datosProducto.accion = accion;

        try {
            const respuesta = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosProducto)
            });
            const datos = await respuesta.json();

            if (datos.success) {
                mostrarNotificacion(`Producto ${id ? 'actualizado' : 'registrado'} con éxito.`, 'success');
                resetForm();
                if (inputBuscarTabla) inputBuscarTabla.value = '';
                cargarProductos();
            } else {
                mostrarNotificacion('Error: ' + datos.error, 'error');
            }
        } catch (error) {
            mostrarNotificacion('Error de conexión con el servidor.', 'error');
        }
    });

    tablaProductosBody.addEventListener('click', async (e) => {
        e.preventDefault();
        const id = e.target.dataset.id;
        if (!id) return;

        if (e.target.classList.contains('btn-editar')) {
            try {
                const res = await fetch(`${API_URL}?accion=obtener_producto&id=${id}`);
                const datos = await res.json();
                if (datos.success && datos.data) {
                    const p = datos.data;
                    inputEditId.value = p.id_Producto;
                    formNuevoProducto.querySelector('[name="Nombre"]').value = p.Nombre;
                    formNuevoProducto.querySelector('[name="Descripcion"]').value = p.Descripcion || '';
                    formNuevoProducto.querySelector('[name="id_Categoria"]').value = p.id_Categoria;
                    formNuevoProducto.querySelector('[name="id_Proveedor"]').value = p.id_Proveedor;
                    formNuevoProducto.querySelector('[name="Tipo_Venta"]').value = p.Tipo_Venta;

                    formNuevoProducto.querySelector('[name="Precio_Compra"]').value = parseFloat(p.Precio_Compra);
                    formNuevoProducto.querySelector('[name="Precio_Venta"]').value = Math.round(parseFloat(p.Precio_Venta));
                    formNuevoProducto.querySelector('[name="Stock_Actual"]').value = parseFloat(p.Stock_Actual);
                    formNuevoProducto.querySelector('[name="Stock_Minimo"]').value = parseFloat(p.Stock_Minimo);
                    formNuevoProducto.querySelector('[name="Vencimiento"]').value = p.Vencimiento || '';
                    
                    formTitulo.textContent = 'Editar Producto';
                    formBotonSubmit.querySelector('span').textContent = 'Actualizar';
                    if (formBotonCancelar) {
                        formBotonCancelar.classList.remove('hidden');
                        formBotonCancelar.classList.add('flex');
                    }
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            } catch (error) {
                mostrarNotificacion('Error al cargar los datos del producto.', 'error');
            }
        } else if (e.target.classList.contains('btn-eliminar')) {
            const confirmado = await confirmarAccion('¿Estás seguro de que deseas eliminar este producto?', 'Eliminar');
            if (confirmado) {
                try {
                    const res = await fetch(`${API_URL}?accion=eliminar_producto&id=${id}`, {
                        method: 'DELETE'
                    });
                    const datos = await res.json();
                    if (datos.success) {
                        mostrarNotificacion('Producto eliminado con éxito.', 'success');
                        if (inputEditId.value == id) resetForm();
                        cargarProductos();
                    } else {
                        mostrarNotificacion('Error: ' + datos.error, 'error');
                    }
                } catch (error) {
                    mostrarNotificacion('Error al eliminar el producto.', 'error');
                }
            }
        }
    });

    if (formBotonCancelar) {
        formBotonCancelar.addEventListener('click', () => {
            resetForm();
        });
    }
    
    function resetForm() {
        formNuevoProducto.reset();
        inputEditId.value = '';
        formTitulo.textContent = 'Registrar Nuevo Producto';
        formBotonSubmit.querySelector('span').textContent = 'Registrar Producto';
        if (formBotonCancelar) {
            formBotonCancelar.classList.add('hidden');
            formBotonCancelar.classList.remove('flex');
        }
    }

    cargarSelects();
    cargarProductos();
});
