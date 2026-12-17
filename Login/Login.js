document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const usernameInput = document.getElementById('usernameInput');
    const passwordInput = document.getElementById('passwordInput');
    const loginButton = document.getElementById('loginButton');
    const messageDisplay = document.getElementById('messageDisplay');
    const togglePasswordBtn = document.getElementById('togglePasswordBtn');
    const togglePasswordIcon = document.getElementById('togglePasswordIcon');

    const LOGIN_API_URL = 'Login.php';

    // Mostrar / ocultar contraseña
    if (togglePasswordBtn) {
        togglePasswordBtn.addEventListener('click', () => {
            const esPassword = passwordInput.type === 'password';
            passwordInput.type = esPassword ? 'text' : 'password';
            togglePasswordIcon.textContent = esPassword ? 'visibility_off' : 'visibility';
        });
    }

    function displayMessage(message, type) {
        if (!message) {
            messageDisplay.className = 'hidden';
            messageDisplay.textContent = '';
            return;
        }

        messageDisplay.textContent = message;
        if (type === 'success') {
            messageDisplay.className = 'mb-4 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-center bg-green-50 text-green-800 border border-green-200';
        } else {
            messageDisplay.className = 'mb-4 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-center bg-red-50 text-red-700 border border-red-200';
        }
    }

    async function handleLogin(event) {
        event.preventDefault();

        const btnSpan = loginButton.querySelector('span');
        loginButton.disabled = true;
        btnSpan.textContent = 'Verificando...';

        const username = usernameInput.value.trim();
        const password = passwordInput.value;

        displayMessage('', '');

        if (username === '' || password === '') {
            displayMessage('Por favor, ingrese su correo electrónico y contraseña.', 'error');
            loginButton.disabled = false;
            btnSpan.textContent = 'Iniciar Sesión';
            return;
        }

        try {
            const response = await fetch(LOGIN_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: username,
                    password: password
                })
            });

            const data = await response.json();

            if (response.ok) {
                sessionStorage.setItem('usuario_rol', data.id_rol);
                sessionStorage.setItem('usuario_nombre', data.userDisplayName);

                displayMessage(`¡Acceso autorizado! Bienvenido/a, ${data.userDisplayName}.`, 'success');

                // Pantalla inicial según el rol del usuario
                const destinosPorRol = {
                    1: '../Reportes/Reportes.html',          // Propietario
                    2:  '../Inventario y Alertas/Inventario_alerta.html',          // Gerente
                    3: '../Inventario y Alertas/Inventario_alerta.html',   // Vendedor Repositor
                    4: '../Gestión de ventas/Ventas.html'    // Vendedor
                };

                const destino = destinosPorRol[data.id_rol] || '../Gestión de ventas/Ventas.html';

                setTimeout(() => {
                    window.location.href = destino;
                }, 900);
            } else {
                displayMessage(data.message || 'Correo o contraseña incorrectos.', 'error');
                passwordInput.value = '';
                passwordInput.focus();
            }
        } catch (error) {
            displayMessage('Error de red. No se pudo conectar con el servidor.', 'error');
            console.error('Error en la llamada a la API:', error);
        } finally {
            loginButton.disabled = false;
            btnSpan.textContent = 'Iniciar Sesión';
        }
    }

    loginForm.addEventListener('submit', handleLogin);
});

