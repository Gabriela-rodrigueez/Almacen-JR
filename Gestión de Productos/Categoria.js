document.addEventListener('DOMContentLoaded', () => {
    const formCategoria = document.getElementById('form-categoria');
    const inputCategoria = document.getElementById('input-nueva-categoria');
    const inputCategoriaDesc = document.getElementById('input-nueva-categoria-desc');
    const listaCategoriasUI = document.getElementById('lista-categorias-existentes');
    const contadorCategorias = document.getElementById('contador-categorias');
    const inputBuscar = document.getElementById('input-buscar-categoria');
    
    const inputEditId = document.getElementById('edit-categoria-id');
    const formTitulo = document.getElementById('form-categoria-titulo');
    const formBoton = document.getElementById('form-categoria-btn');
    const btnCancel = document.getElementById('btn-cancelar-edicion');

    const API_URL = 'api_productos.php';
    let categoriasCache = [];

    function renderTabla(lista) {
        listaCategoriasUI.innerHTML = '';

        if (contadorCategorias) {
            contadorCategorias.textContent = `${lista.length} ${lista.length === 1 ? 'categoría registrada' : 'categorías registradas'}`;
        }

        if (lista.length === 0) {
            listaCategoriasUI.innerHTML = `
                <tr>
                    <td colspan="3" class="py-8 px-5 text-center text-gray-500">
                        No se encontraron categorías.
                    </td>
                </tr>
            `;
            return;
        }

        lista.forEach(categoria => {
            const descripcion = categoria.Descripcion && categoria.Descripcion.trim() !== ''
                ? categoria.Descripcion
                : '<span class="text-gray-400 italic">Sin descripción</span>';

            listaCategoriasUI.innerHTML += `
                <tr class="hover:bg-gray-50/80 transition-colors">
                    <td class="px-5 py-3.5 font-medium text-[#111418] whitespace-nowrap">${categoria.Nombre}</td>
                    <td class="px-5 py-3.5 text-[#617589]">${descripcion}</td>
                    <td class="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                            type="button"
                            class="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 font-semibold text-sm cursor-pointer btn-editar-categoria"
                            data-id="${categoria.id_Categoria}"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 256 256" style="pointer-events: none;">
                                <path d="M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z"></path>
                            </svg>
                            Editar
                        </button>
                    </td>
                </tr>
            `;
        });
    }

    async function cargarCategorias() {
        if (!listaCategoriasUI) return;

        try {
            const respuesta = await fetch(`${API_URL}?accion=listar_categorias`);
            const datos = await respuesta.json();

            if (datos.success) {
                categoriasCache = datos.data;
                renderTabla(categoriasCache);
            } else {
                mostrarNotificacion('Error al listar categorías: ' + datos.error, 'error');
            }
        } catch (error) {
            console.error('Error de red:', error);
            mostrarNotificacion('Error de conexión con el servidor.', 'error');
        }
    }

    // Filtro en tiempo real
    if (inputBuscar) {
        inputBuscar.addEventListener('input', (e) => {
            const texto = e.target.value.toLowerCase().trim();
            const filtradas = categoriasCache.filter(c =>
                c.Nombre.toLowerCase().includes(texto) ||
                (c.Descripcion && c.Descripcion.toLowerCase().includes(texto))
            );
            renderTabla(filtradas);
        });
    }

    function resetForm() {
        formCategoria.reset();
        inputEditId.value = '';
        formTitulo.textContent = 'Nueva Categoría';
        formBoton.querySelector('span').textContent = 'Añadir Categoría';
        btnCancel.classList.add('hidden');
        btnCancel.classList.remove('flex');
    }

    async function iniciarEdicion(id) {
        try {
            const respuesta = await fetch(`${API_URL}?accion=obtener_categoria&id=${id}`);
            const datos = await respuesta.json();

            if (datos.success && datos.data) {
                const cat = datos.data;
                inputCategoria.value = cat.Nombre;
                inputCategoriaDesc.value = cat.Descripcion || '';
                inputEditId.value = cat.id_Categoria;

                formTitulo.textContent = 'Editar Categoría';
                formBoton.querySelector('span').textContent = 'Guardar Cambios';
                btnCancel.classList.remove('hidden');
                btnCancel.classList.add('flex');
                inputCategoria.focus();
                window.scrollTo({ top: 0, behavior: 'smooth' }); 
            } else {
                mostrarNotificacion('Error al cargar la categoría: ' + datos.error, 'error');
            }
        } catch (error) {
            console.error('Error de red:', error);
            mostrarNotificacion('Error de conexión al cargar la categoría.', 'error');
        }
    }

    formCategoria.addEventListener('submit', async (e) => {
        e.preventDefault(); 
        
        const id = inputEditId.value; 
        const nombre = inputCategoria.value.trim();
        const descripcion = inputCategoriaDesc.value.trim();

        if (nombre === '') {
            mostrarNotificacion('Por favor, ingrese un nombre para la categoría.', 'error');
            return;
        }
        
        const accion = id ? 'actualizar_categoria' : 'agregar_categoria';
        const datosEnviar = {
            accion: accion,             
            nombre: nombre,
            descripcion: descripcion,
            id_Categoria: id 
        };

        try {
            const respuesta = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosEnviar)
            });
            const datos = await respuesta.json();

            if (datos.success) {
                mostrarNotificacion(id ? 'Categoría actualizada con éxito.' : 'Categoría agregada con éxito.', 'success');
                resetForm();
                if (inputBuscar) inputBuscar.value = '';
                cargarCategorias();
            } else {
                mostrarNotificacion('Error: ' + datos.error, 'error');
            }
        } catch (error) {
            console.error('Error de red:', error);
            mostrarNotificacion('Error de conexión con el servidor.', 'error');
        }
    });

    listaCategoriasUI.addEventListener('click', (e) => {
        const botonEditar = e.target.closest('.btn-editar-categoria');
        if (botonEditar) {
            const id = botonEditar.dataset.id;
            iniciarEdicion(id);
        }
    });

    btnCancel.addEventListener('click', () => {
        resetForm();
    });

    cargarCategorias();
});
