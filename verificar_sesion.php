<?php
session_start();
header('Content-Type: application/json; charset=UTF-8');

$accion = $_GET['accion'] ?? 'verificar';

if ($accion === 'logout') {
    session_unset();
    session_destroy();
    echo json_encode(['loggedIn' => false]);
    exit;
}

if (!isset($_SESSION['loggedin']) || $_SESSION['loggedin'] !== true) {
    http_response_code(401);
    echo json_encode(['loggedIn' => false]);
    exit;
}

echo json_encode([
    'loggedIn' => true,
    'id_usuario' => $_SESSION['id_usuario'],
    'nombre' => $_SESSION['nombre_usuario'],
    'id_rol' => (int)$_SESSION['id_rol']
]);
?>
