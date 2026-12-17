<?php
declare(strict_types=1);

/**
 * Carga la configuración desde un archivo PHP que devuelve un array.
 * Se busca, en orden:
 *   1. La ruta en la variable de entorno UE_CONFIG (desarrollo local).
 *   2. api/config.php, junto a index.php (protegido por api/.htaccess).
 *   3. universe-explorer-config.php una carpeta por encima del document root
 *      (ubicación anterior, por compatibilidad).
 */
final class Config
{
    private static ?array $values = null;

    public static function get(string $key, $default = null)
    {
        if (self::$values === null) self::$values = self::load();
        return self::$values[$key] ?? $default;
    }

    private static function load(): array
    {
        $docRoot = rtrim((string) ($_SERVER['DOCUMENT_ROOT'] ?? ''), '/' . chr(92));
        $candidates = array_filter([
            getenv('UE_CONFIG') ?: null,
            dirname(__DIR__) . '/config.php',
            $docRoot !== '' ? dirname($docRoot) . '/universe-explorer-config.php' : null,
            dirname(__DIR__, 3) . '/universe-explorer-config.php',
        ]);
        foreach ($candidates as $path) {
            if (is_file($path)) return (array) require $path;
        }
        Http::error(500, 'Falta la configuración del servidor (copia api/config.example.php como api/config.php).');
    }
}
