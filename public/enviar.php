<?php
/**
 * Turismaya – envío del formulario de cotización a hola@turismaya.com
 * Requiere un hosting con PHP y la función mail() habilitada (cPanel, Hostinger, GoDaddy, etc.).
 */

// ====== CONFIGURACIÓN ======
$destino   = 'hola@turismaya.com';        // A dónde llegan las solicitudes
$remitente = 'no-reply@turismaya.com';    // Debe ser un correo de TU dominio para que no caiga en spam
// ===========================

header('Content-Type: application/json; charset=utf-8');

function responder($ok, $error = '') {
    echo json_encode(['ok' => $ok, 'error' => $error]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    responder(false, 'Método no permitido');
}

// Trampa anti-spam: los robots llenan este campo oculto
if (!empty($_POST['sitio_web'])) {
    responder(true);
}

function limpiar($v) {
    $v = trim((string)$v);
    $v = str_replace(["\r", "\n", "%0a", "%0d"], ' ', $v); // evita inyección de cabeceras
    return mb_substr(strip_tags($v), 0, 1000);
}

$tipo   = (isset($_POST['tipo']) && $_POST['tipo'] === 'personal') ? 'personal' : 'viaje';
$nombre = limpiar($_POST['nombre'] ?? '');
$tel    = limpiar($_POST['telefono'] ?? '');
$correo = filter_var(trim($_POST['correo'] ?? ''), FILTER_VALIDATE_EMAIL);
$detalles = trim(strip_tags((string)($_POST['detalles'] ?? '')));
$detalles = mb_substr($detalles, 0, 3000);

if ($nombre === '' || $tel === '' || !$correo) {
    http_response_code(422);
    responder(false, 'Faltan datos obligatorios');
}
if ($tipo === 'personal' && limpiar($_POST['empresa'] ?? '') === '') {
    http_response_code(422);
    responder(false, 'Falta el nombre de la empresa');
}

if ($tipo === 'personal') {
    $asunto = 'Nueva solicitud de TRANSPORTE DE PERSONAL – ' . limpiar($_POST['empresa'] ?? '');
    $campos = [
        'Empresa'                        => limpiar($_POST['empresa'] ?? ''),
        'Nombre de contacto'             => $nombre,
        'Teléfono / WhatsApp'            => $tel,
        'Correo'                         => $correo,
        'Ubicación de la planta/oficina' => limpiar($_POST['ubicacion'] ?? ''),
    ];
} else {
    $asunto = 'Nueva solicitud de COTIZACIÓN DE VIAJE – ' . $nombre;
    $campos = [
        'Nombre'              => $nombre,
        'Teléfono / WhatsApp' => $tel,
        'Correo'              => $correo,
        'Tipo de servicio'    => limpiar($_POST['tipo_servicio'] ?? ''),
        'Lugar de salida'     => limpiar($_POST['salida'] ?? ''),
        'Destino'             => limpiar($_POST['destino'] ?? ''),
        'Fecha de salida'     => limpiar($_POST['fecha_salida'] ?? ''),
        'Fecha de regreso'    => limpiar($_POST['fecha_regreso'] ?? ''),
    ];
}

$cuerpo = "Se recibió una nueva solicitud desde turismaya.com\n\n";
foreach ($campos as $k => $v) {
    $cuerpo .= str_pad($k . ':', 34) . ($v !== '' ? $v : '—') . "\n";
}
$cuerpo .= "\nDetalles:\n" . ($detalles !== '' ? $detalles : '—') . "\n";
$cuerpo .= "\n—\nEnviado el " . date('d/m/Y H:i') . " desde " . ($_SERVER['REMOTE_ADDR'] ?? '') . "\n";

$cabeceras  = "From: Sitio web Turismaya <{$remitente}>\r\n";
$cabeceras .= "Reply-To: {$nombre} <{$correo}>\r\n";
$cabeceras .= "MIME-Version: 1.0\r\n";
$cabeceras .= "Content-Type: text/plain; charset=UTF-8\r\n";

$asuntoCodificado = '=?UTF-8?B?' . base64_encode($asunto) . '?=';

if (@mail($destino, $asuntoCodificado, $cuerpo, $cabeceras, '-f' . $remitente)) {
    responder(true);
} else {
    http_response_code(500);
    responder(false, 'No se pudo enviar el correo');
}
