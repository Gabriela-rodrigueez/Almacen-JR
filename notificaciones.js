(function () {
    // 1. Inyectar el HTML del Toast y los Modales al cargar el DOM
    function inicializarUI() {
        if (document.getElementById('toast-notificacion')) return;

        const contenedor = document.createElement('div');
        contenedor.innerHTML = `
            <!-- Notificación flotante abajo a la derecha (Toast) -->
            <div
                id="toast-notificacion"
                class="fixed bottom-5 right-5 z-50 hidden items-center gap-3 px-5 py-3.5 rounded-xl shadow-lg text-white font-medium text-sm transition-all duration-300"
            >
                <span id="toast-icono" class="text-lg font-bold"></span>
                <span id="toast-mensaje"></span>
            </div>

            <!-- Modal de Confirmación (reemplazo de confirm) -->
            <div id="modal-confirmar" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/50">
                <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 mx-4">
                    <h3 id="modal-confirmar-titulo" class="text-lg font-bold text-[#111418]">Confirmar acción</h3>
                    <p id="modal-confirmar-texto" class="text-sm text-gray-600 mt-2"></p>
                    <div class="flex justify-end gap-3 mt-6">
                        <button
                            id="btn-confirmar-cancelar"
                            type="button"
                            class="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-100 cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            id="btn-confirmar-aceptar"
                            type="button"
                            class="px-4 py-2 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 cursor-pointer"
                        >
                            Aceptar
                        </button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(contenedor);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', inicializarUI);
    } else {
        inicializarUI();
    }

    /**
     * Muestra un cartel flotante abajo a la derecha
     * @param {string} mensaje
     * @param {'success'|'error'|'warning'} tipo
     */
    window.mostrarNotificacion = function (mensaje, tipo = 'success') {
        inicializarUI();
        const toast = document.getElementById('toast-notificacion');
        const toastMensaje = document.getElementById('toast-mensaje');
        const toastIcono = document.getElementById('toast-icono');

        toastMensaje.textContent = mensaje;
        toast.classList.remove('hidden', 'bg-green-600', 'bg-red-600', 'bg-amber-600');
        toast.classList.add('flex');

        if (tipo === 'success') {
            toast.classList.add('bg-green-600');
            toastIcono.textContent = '✓';
        } else if (tipo === 'warning') {
            toast.classList.add('bg-amber-600');
            toastIcono.textContent = '!';
        } else {
            toast.classList.add('bg-red-600');
            toastIcono.textContent = '✕';
        }

        clearTimeout(toast._timeout);
        toast._timeout = setTimeout(() => {
            toast.classList.add('hidden');
            toast.classList.remove('flex');
        }, 3500);
    };

    /**
     * Abre un modal centrado de confirmación (reemplazo de confirm)
     * @param {string} mensaje
     * @param {string} textoBotonAceptar
     * @returns {Promise<boolean>}
     */
    window.confirmarAccion = function (mensaje, textoBotonAceptar = 'Confirmar') {
        inicializarUI();
        return new Promise((resolve) => {
            const modal = document.getElementById('modal-confirmar');
            const texto = document.getElementById('modal-confirmar-texto');
            const btnAceptar = document.getElementById('btn-confirmar-aceptar');
            const btnCancelar = document.getElementById('btn-confirmar-cancelar');

            texto.textContent = mensaje;
            btnAceptar.textContent = textoBotonAceptar;
            modal.classList.remove('hidden');
            modal.classList.add('flex');

            const cerrar = (resultado) => {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
                btnAceptar.removeEventListener('click', onAceptar);
                btnCancelar.removeEventListener('click', onCancelar);
                document.removeEventListener('keydown', onKeyDown);
                resolve(resultado);
            };

            const onAceptar = () => cerrar(true);
            const onCancelar = () => cerrar(false);
            const onKeyDown = (e) => {
                if (e.key === 'Escape') cerrar(false);
                if (e.key === 'Enter') cerrar(true);
            };

            btnAceptar.addEventListener('click', onAceptar);
            btnCancelar.addEventListener('click', onCancelar);
            document.addEventListener('keydown', onKeyDown);
        });
    };
})();
