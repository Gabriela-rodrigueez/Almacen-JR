document.addEventListener('DOMContentLoaded', () => {
    const formNuevoProveedor = document.getElementById('form-nuevo-proveedor');
    const tablaProveedoresBody = document.getElementById('tabla-proveedores-body');
    const tablaProductosBody = document.getElementById('tabla-productos-suministrados-body');
    const inputEditId = document.getElementById('id_Proveedor_edit');
    const formTitulo = document.getElementById('form-proveedor-titulo');
    const formBotonSubmit = document.getElementById('form-proveedor-submit-btn');
    const formBotonCancelar = document.getElementById('form-proveedor-cancelar-btn');
    const contadorProveedores = document.getElementById('contador-proveedores');
    const inputBuscarProveedor = document.getElementById('input-buscar-proveedor');
    const subtituloProductos = document.getElementById('subtitulo-productos-proveedor');

    const API_URL = '../Gestión de Productos/api_productos.php';
    let proveedoresCache = [];
    let proveedorSeleccionadoId = null;

    function renderTablaProveedores(lista) {
        tablaProveedoresBody.innerHTML = '';

        if (contadorProveedores) {
            contadorProveedores.textContent = `${lista.length} ${lista.length === 1 ? 'proveedor registrado' : 'proveedores registrados'}`;
        }

        if (lista.length === 0) {
            tablaProveedoresBody.innerHTML = '<tr><td colspan="4" class="py-8 px-4 text-center text-[#617589]">No se encontraron proveedores.</td></tr>';
            return;
        }

        lista.forEach(proveedor => {
            const seleccionado = proveedorSeleccionadoId == proveedor.id_Proveedor;
            const filaClase = seleccionado ? 'bg-blue-50/70' : 'hover:bg-gray-50/80';
            const direccion = proveedor.Direccion && proveedor.Direccion.trim() !== ''
                ? proveedor.Direccion
                : '<span class="text-gray-400 italic">Sin dirección</span>';
            const contacto = proveedor.Contacto && proveedor.Contacto.trim() !== ''
                ? proveedor.Contacto
                : '<span class="text-gray-400 italic">Sin contacto</span>';

            tablaProveedoresBody.innerHTML += `
                <tr class="${filaClase} transition-colors">
                    <td class="px-4 py-3.5 text-[#111418]">
                        <a href="#" class="font-semibold text-blue-600 hover:underline btn-ver-productos" data-id="${proveedor.id_Proveedor}" data-nombre="${proveedor.Nombre}">
                            ${proveedor.Nombre}
                        </a>
                    </td>
                    <td class="px-4 py-3.5 text-[#617589]">${direccion}</td>
                    <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${contacto}</td>
                    <td class="px-4 py-3.5 text-right text-sm font-bold whitespace-nowrap">
                        <a href="#" class="text-blue-600 hover:underline btn-editar" data-id="${proveedor.id_Proveedor}">Editar</a>
                        <span class="text-gray-300 mx-1">|</span>
                        <a href="#" class="text-red-600 hover:underline btn-eliminar" data-id="${proveedor.id_Proveedor}">Eliminar</a>
                    </td>
                </tr>
            `;
        });
    }

    async function cargarProveedores() {
        try {
            const respuesta = await fetch(`${API_URL}?accion=listar_proveedores`);
            const datos = await respuesta.json();

            if (datos.success) {
                proveedoresCache = datos.data;
                renderTablaProveedores(proveedoresCache);
            } else {
                tablaProveedoresBody.innerHTML = '<tr><td colspan="4" class="py-8 px-4 text-center text-[#617589]">No hay proveedores registrados.</td></tr>';
            }
        } catch (error) {
            console.error('Error de red al cargar proveedores:', error);
            tablaProveedoresBody.innerHTML = '<tr><td colspan="4" class="py-8 px-4 text-center text-red-500">Error al cargar datos.</td></tr>';
        }
    }

    // Buscador en tiempo real
    if (inputBuscarProveedor) {
        inputBuscarProveedor.addEventListener('input', (e) => {
            const texto = e.target.value.toLowerCase().trim();
            const filtrados = proveedoresCache.filter(p =>
                p.Nombre.toLowerCase().includes(texto) ||
                (p.Direccion && p.Direccion.toLowerCase().includes(texto)) ||
                (p.Contacto && p.Contacto.toLowerCase().includes(texto))
            );
            renderTablaProveedores(filtrados);
        });
    }

    async function handleFormSubmit(e) {
        e.preventDefault(); 
        const formData = new FormData(formNuevoProveedor);
        const datosProveedor = Object.fromEntries(formData.entries());
        const id = inputEditId.value;
        
        datosProveedor.accion = id ? 'actualizar_proveedor' : 'agregar_proveedor';

        try {
            const respuesta = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosProveedor)
            });

            const datos = await respuesta.json();

            if (datos.success) {
                mostrarNotificacion(id ? 'Proveedor actualizado con éxito.' : 'Proveedor registrado con éxito.', 'success');
                resetForm();
                if (inputBuscarProveedor) inputBuscarProveedor.value = '';
                cargarProveedores(); 
            } else {
                mostrarNotificacion('Error: ' + datos.error, 'error');
            }
        } catch (error) {
            console.error('Error de red:', error);
            mostrarNotificacion('Error de conexión con el servidor.', 'error');
        }
    }

    function resetForm() {
        formNuevoProveedor.reset();
        inputEditId.value = '';
        if (formTitulo) formTitulo.textContent = 'Añadir Nuevo Proveedor';
        formBotonSubmit.querySelector('span').textContent = 'Añadir Proveedor';
        if (formBotonCancelar) {
            formBotonCancelar.classList.add('hidden');
            formBotonCancelar.classList.remove('flex');
        }
    }

    if (formBotonCancelar) {
        formBotonCancelar.addEventListener('click', () => {
            resetForm();
        });
    }

    async function iniciarEdicion(id) {
        try {
            const respuesta = await fetch(`${API_URL}?accion=obtener_proveedor&id=${id}`);
            const datos = await respuesta.json();

            if (datos.success && datos.data) {
                const proveedor = datos.data;
                inputEditId.value = proveedor.id_Proveedor;
                formNuevoProveedor.querySelector('[name="Nombre"]').value = proveedor.Nombre;
                formNuevoProveedor.querySelector('[name="Contacto"]').value = proveedor.Contacto || '';
                formNuevoProveedor.querySelector('[name="Direccion"]').value = proveedor.Direccion || '';
                if (formTitulo) formTitulo.textContent = 'Editar Proveedor';
                formBotonSubmit.querySelector('span').textContent = 'Guardar Cambios';
                if (formBotonCancelar) {
                    formBotonCancelar.classList.remove('hidden');
                    formBotonCancelar.classList.add('flex');
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                mostrarNotificacion('Error al cargar datos del proveedor: ' + (datos.error || 'No encontrado'), 'error');
            }
        } catch (error) {
            console.error('Error de red:', error);
        }
    }

    async function eliminarProveedor(id) {
        const confirmado = await confirmarAccion('¿Estás seguro de que deseas eliminar este proveedor?', 'Eliminar');
        if (!confirmado) return;

        try {
            const respuesta = await fetch(`${API_URL}?accion=eliminar_proveedor&id=${id}`, {
                method: 'DELETE'
            });
            const datos = await respuesta.json();

            if (datos.success) {
                mostrarNotificacion('Proveedor eliminado con éxito.', 'success');
                if (inputEditId.value == id) resetForm();
                if (proveedorSeleccionadoId == id) {
                    proveedorSeleccionadoId = null;
                    if (subtituloProductos) subtituloProductos.textContent = 'Hacé clic en el nombre de un proveedor para ver su catálogo';
                    tablaProductosBody.innerHTML = '<tr><td colspan="3" class="py-6 px-4 text-center text-[#617589]">Seleccione un proveedor de la lista superior para ver sus productos</td></tr>';
                }
                cargarProveedores();
            } else {
                mostrarNotificacion('Error al eliminar proveedor: ' + datos.error, 'error');
            }
        } catch (error) {
            console.error('Error de red:', error);
        }
    }
    
    async function cargarProductosSuministrados(id, nombreProveedor) {
        proveedorSeleccionadoId = id;
        renderTablaProveedores(proveedoresCache);

        if (subtituloProductos && nombreProveedor) {
            subtituloProductos.innerHTML = `Mostrando catálogo de <span class="font-semibold text-[#111418]">${nombreProveedor}</span>`;
        }

        tablaProductosBody.innerHTML = '<tr><td colspan="3" class="py-6 px-4 text-center text-[#617589]">Cargando productos...</td></tr>';
        try {
            const respuesta = await fetch(`${API_URL}?accion=listar_productos_por_proveedor&id=${id}`);
            const datos = await respuesta.json();

            if (datos.success) {
                tablaProductosBody.innerHTML = '';
                if (datos.data.length === 0) {
                    tablaProductosBody.innerHTML = '<tr><td colspan="3" class="py-6 px-4 text-center text-[#617589]">Este proveedor no tiene productos registrados.</td></tr>';
                    return;
                }
                
                datos.data.forEach(producto => {
                    const estadoClase = producto.Estado == 1 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
                    const estadoTexto = producto.Estado == 1 ? 'Activo' : 'Inactivo';
                    const stockLimpio = parseFloat(producto.Stock);

                    tablaProductosBody.innerHTML += `
                        <tr class="hover:bg-gray-50/80 transition-colors">
                            <td class="px-4 py-3 font-medium text-[#111418]">${producto.Nombre}</td>
                            <td class="px-4 py-3 text-[#617589] whitespace-nowrap">${stockLimpio}</td>
                            <td class="px-4 py-3 text-right whitespace-nowrap">
                                <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${estadoClase}">${estadoTexto}</span>
                            </td>
                        </tr>
                    `;
                });
            } else {
                console.error('Error al listar productos:', datos.error);
                tablaProductosBody.innerHTML = '<tr><td colspan="3" class="py-6 px-4 text-center text-red-500">Error al cargar productos.</td></tr>';
            }
        } catch (error) {
            console.error('Error de red:', error);
        }
    }

    tablaProveedoresBody.addEventListener('click', (e) => {
        e.preventDefault(); 
        const link = e.target.closest('a[data-id]');
        if (!link) return;
        const id = link.dataset.id;

        if (link.classList.contains('btn-editar')) {
            iniciarEdicion(id);
        } else if (link.classList.contains('btn-eliminar')) {
            eliminarProveedor(id);
        } else if (link.classList.contains('btn-ver-productos')) {
            cargarProductosSuministrados(id, link.dataset.nombre);
        }
    });

    formNuevoProveedor.addEventListener('submit', handleFormSubmit);
    cargarProveedores();
});
