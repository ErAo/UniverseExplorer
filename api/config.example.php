<?php
// Configuración de la API.
// Copia este archivo como config.php en esta misma carpeta (api/) y complétalo.
// api/.htaccess impide leerlo desde la web, y como no viene en el paquete,
// desplegar no lo sobrescribe.
return [
    // cPanel → Bases de datos MySQL: crea la base, el usuario y asígnale todos los privilegios.
    'db_host' => 'localhost',
    'db_port' => 3306,
    'db_name' => 'usuario_universe',
    'db_user' => 'usuario_universe',
    'db_pass' => 'cambia-esta-contraseña',

    // Cadena aleatoria larga (sirve para anonimizar IPs en el límite de intentos).
    'secret' => 'cambia-esto-por-una-cadena-aleatoria-larga',
];
