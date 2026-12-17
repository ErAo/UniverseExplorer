<?php
// Servidor local que imita al hosting: sirve el build estático (out/) y la API PHP.
//   php -S 127.0.0.1:8000 -t out dev/router.php
// Con UE_CONFIG apuntando a tu archivo de configuración local.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('#^/api(/|$)#', $path)) {
    require dirname(__DIR__) . '/api/index.php';
    return true;
}
$file = $_SERVER['DOCUMENT_ROOT'] . $path;
if (is_dir($file) && substr($path, -1) !== '/') {
    header('Location: ' . $path . '/', true, 301);
    return true;
}
if (is_file($file) || is_file(rtrim($file, '/') . '/index.html')) return false;
http_response_code(404);
readfile($_SERVER['DOCUMENT_ROOT'] . '/404.html');
return true;
