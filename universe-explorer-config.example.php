<?php
// Copia este archivo FUERA de public_html, en la carpeta de inicio de tu cuenta
// cPanel: /home/TU_USUARIO/universe-explorer-config.php
// (o junto a la carpeta del subdominio: un nivel por encima de su document root).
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
