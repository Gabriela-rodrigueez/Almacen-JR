document.addEventListener('DOMContentLoaded', function() {
    const formAnadirUsuario = document.getElementById('form-anadir-usuario');
    const tablaBody = document.getElementById('tabla-usuarios-body');
    const selectRoles = document.getElementById('id_Roles'); 
    const contadorUsuarios = document.getElementById('contador-usuarios');
    const inputBuscarUsuario = document.getElementById('input-buscar-usuario');
    
    const formTitulo = document.getElementById('form-titulo');
    const formBotonSubmit = document.getElementById('form-boton-submit');
    const formBotonCancelar = document.getElementById('form-boton-cancelar');
    const inputEditId = document.getElementById('edit-id');

    const inputNombre = document.getElementById('nombre');
    const inputApellido = document.getElementById('apellido');
    const inputEmail = document.getElementById('email');
    const inputContrasena = document.getElementById('contrasena');

    let usuariosCache = [];

    // Cargar roles en el formulario
    async function cargarRoles() {
        try {
            const response = await fetch('api_usuarios.php?accion=obtener_roles');
            if (!response.ok) throw new Error('No se pudieron cargar los roles.');
            const roles = await response.json();
            selectRoles.innerHTML = '<option value="" disabled selected>Seleccione un rol</option>';
            roles.forEach(rol => {
                const option = document.createElement('option');
                option.value = rol.id_Roles; 
                option.textContent = rol.Nombre_Rol; 
                selectRoles.appendChild(option);
            });
        } catch (error) {
            console.error('Error al cargar roles:', error);
            selectRoles.innerHTML = '<option value="" disabled>Error al cargar roles</option>';
        }
    }

    // Dibujar tabla de usuarios
    function renderTablaUsuarios(lista) {
        tablaBody.innerHTML = '';

        if (contadorUsuarios) {
            const activos = lista.filter(u => u.Estado == 1).length;
            contadorUsuarios.textContent = `${lista.length} ${lista.length === 1 ? 'usuario' : 'usuarios'} (${activos} ${activos === 1 ? 'activo' : 'activos'})`;
        }

        if (lista.length === 0) {
            tablaBody.innerHTML = '<tr><td colspan="7" class="text-center py-8 px-4 text-gray-500">No se encontraron usuarios.</td></tr>';
            return;
        }

        lista.forEach(usuario => {
            const estaActivo = usuario.Estado == 1;
            const tr = document.createElement('tr');
            tr.className = estaActivo
                ? 'hover:bg-gray-50/80 transition-colors'
                : 'bg-gray-50/70 opacity-75 hover:opacity-100 transition-all';

            const fecha = new Date(usuario.Fecha_Registro).toLocaleDateString('es-AR');
            const estadoTexto = estaActivo ? 'Activo' : 'Inactivo';
            const estadoClase = estaActivo 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800';

            const accionEstadoHtml = estaActivo
                ? `<a href="#" class="cursor-pointer text-amber-600 hover:underline btn-estado" data-id="${usuario.id_Usuario}" data-estado="1" data-nombre="${usuario.Nombre} ${usuario.Apellido}">Desactivar</a>`
                : `<a href="#" class="cursor-pointer text-green-600 hover:underline btn-estado" data-id="${usuario.id_Usuario}" data-estado="0" data-nombre="${usuario.Nombre} ${usuario.Apellido}">Activar</a>`;

            tr.innerHTML = `
                <td class="px-4 py-3.5 font-medium text-[#111418] whitespace-nowrap">${usuario.Nombre}</td>
                <td class="px-4 py-3.5 text-[#111418] whitespace-nowrap">${usuario.Apellido}</td>
                <td class="px-4 py-3.5 text-[#617589]">${usuario.Email}</td>
                <td class="px-4 py-3.5 text-[#111418] whitespace-nowrap">${usuario.Nombre_Rol}</td>
                <td class="px-4 py-3.5 whitespace-nowrap">
                    <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${estadoClase}">${estadoTexto}</span>
                </td>
                <td class="px-4 py-3.5 text-[#617589] whitespace-nowrap">${fecha}</td>
                <td class="px-4 py-3.5 text-right font-bold whitespace-nowrap">
                    <a href="#" class="cursor-pointer text-blue-600 hover:underline btn-editar" data-id="${usuario.id_Usuario}">Editar</a>
                    <span class="text-gray-300 mx-1">|</span>
                    ${accionEstadoHtml}
                </td>
            `;
            tablaBody.appendChild(tr);
        });
    }

    // Cargar usuarios desde API
    async function cargarUsuarios() {
        try {
            const response = await fetch('api_usuarios.php?accion=obtener_usuarios');
            if (!response.ok) throw new Error('La respuesta de la red no fue correcta.');
            usuariosCache = await response.json();
            renderTablaUsuarios(usuariosCache);
        } catch (error) {
            console.error('Error al cargar usuarios:', error);
            tablaBody.innerHTML = '<tr><td colspan="7" class="text-center py-8 px-4 text-red-500">Error al cargar los datos.</td></tr>';
        }
    }

    // Filtro en tiempo real
    if (inputBuscarUsuario) {
        inputBuscarUsuario.addEventListener('input', (e) => {
            const texto = e.target.value.toLowerCase().trim();
            const filtrados = usuariosCache.filter(u =>
                u.Nombre.toLowerCase().includes(texto) ||
                u.Apellido.toLowerCase().includes(texto) ||
                u.Email.toLowerCase().includes(texto) ||
                (u.Nombre_Rol && u.Nombre_Rol.toLowerCase().includes(texto))
            );
            renderTablaUsuarios(filtrados);
        });
    }

    // Iniciar edición
    async function iniciarEdicion(id) {
        try {
            const response = await fetch(`api_usuarios.php?id=${id}`);
            if (!response.ok) throw new Error('No se pudieron obtener los datos del usuario.');
            const usuario = await response.json();

            inputNombre.value = usuario.Nombre;
            inputApellido.value = usuario.Apellido;
            inputEmail.value = usuario.Email;
            selectRoles.value = usuario.id_Roles;
            inputEditId.value = usuario.id_Usuario;
            inputContrasena.value = '';
            inputContrasena.required = false;
            inputContrasena.placeholder = 'Dejar vacío para no cambiar';
            
            formTitulo.textContent = 'Editar Usuario';
            formBotonSubmit.querySelector('span').textContent = 'Guardar Cambios';
            if (formBotonCancelar) {
                formBotonCancelar.classList.remove('hidden');
                formBotonCancelar.classList.add('flex');
            }

            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (error) {
            console.error('Error al iniciar edición:', error);
            mostrarNotificacion(`Error: ${error.message}`, 'error');
        }
    }

    // Resetear formulario
    function resetFormulario() {
        formAnadirUsuario.reset();
        inputEditId.value = '';
        formTitulo.textContent = 'Añadir Nuevo Usuario';
        formBotonSubmit.querySelector('span').textContent = 'Añadir Usuario';
        inputContrasena.required = true;
        inputContrasena.placeholder = 'Ingrese contraseña';
        if (formBotonCancelar) {
            formBotonCancelar.classList.add('hidden');
            formBotonCancelar.classList.remove('flex');
        }
    }

    if (formBotonCancelar) {
        formBotonCancelar.addEventListener('click', () => {
            resetFormulario();
        });
    }

    // Manejar acciones de la tabla (Editar / Activar / Desactivar)
    async function manejarAccionesTabla(event) {
        event.preventDefault(); 
        const elemento = event.target.closest('a');
        if (!elemento) return;

        if (elemento.classList.contains('btn-estado')) {
            const id = elemento.dataset.id;
            const estadoActual = parseInt(elemento.dataset.estado, 10);
            const nombre = elemento.dataset.nombre;

            const pregunta = estadoActual === 1
                ? `¿Deseás desactivar a ${nombre}? No podrá iniciar sesión hasta que vuelva a activarse.`
                : `¿Deseás volver a activar a ${nombre}?`;
            const textoBoton = estadoActual === 1 ? 'Desactivar' : 'Activar';

            const confirmado = await confirmarAccion(pregunta, textoBoton);
            if (confirmado) {
                cambiarEstadoUsuario(id);
            }
        }

        if (elemento.classList.contains('btn-editar')) {
            const id = elemento.dataset.id;
            iniciarEdicion(id); 
        }
    }

    // Activar o Desactivar usuario
    async function cambiarEstadoUsuario(id) {
        try {
            const response = await fetch(`api_usuarios.php?id=${id}`, {
                method: 'DELETE'
            });
            const resultado = await response.json();
            if (response.ok) {
                mostrarNotificacion(resultado.mensaje, 'success');
                if (inputEditId.value == id) resetFormulario();
                cargarUsuarios(); 
            } else {
                throw new Error(resultado.error || 'Ocurrió un error al cambiar el estado');
            }
        } catch (error) {
            console.error('Error al cambiar estado:', error);
            mostrarNotificacion(`Error: ${error.message}`, 'error');
        }
    }

    // Añadir o editar usuario
    async function manejarEnvioFormulario(event) {
        event.preventDefault(); 

        const formData = new FormData(formAnadirUsuario);
        const datosUsuario = Object.fromEntries(formData.entries());
        const id = inputEditId.value; 

        let url = 'api_usuarios.php';
        let method = 'POST'; 

        if (id) {
            url = `api_usuarios.php?id=${id}`;
            method = 'PUT';
        }

        try {
            const response = await fetch(url, { 
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosUsuario) 
            });

            const resultado = await response.json();
            
            if (response.ok) {
                mostrarNotificacion(resultado.mensaje, 'success');
                resetFormulario();
                if (inputBuscarUsuario) inputBuscarUsuario.value = '';
                cargarUsuarios();
            } else {
                throw new Error(resultado.error || 'Ocurrió un error.');
            }
        } catch (error) {
            console.error('Error al enviar formulario:', error);
            mostrarNotificacion(`Error: ${error.message}`, 'error');
        }
    }

    async function init() {
        await cargarRoles();
        cargarUsuarios();
    }

    formAnadirUsuario.addEventListener('submit', manejarEnvioFormulario); 
    tablaBody.addEventListener('click', manejarAccionesTabla); 
    
    init();
});
