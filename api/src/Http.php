<?php
declare(strict_types=1);

final class Http
{
    /** Tamaño máximo del cuerpo: las texturas viajan como data URL. */
    public const MAX_BODY_BYTES = 8 * 1024 * 1024;

    public static function json(int $status, $data): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        header('X-Content-Type-Options: nosniff');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function error(int $status, string $message, array $errors = []): void
    {
        $body = ['message' => $message];
        if ($errors) $body['errors'] = $errors;
        self::json($status, $body);
    }

    /** Lee el cuerpo JSON de la petición. */
    public static function input(): array
    {
        $length = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
        if ($length > self::MAX_BODY_BYTES) self::error(413, 'La petición es demasiado grande (máx. 8 MB).');

        $raw = file_get_contents('php://input', false, null, 0, self::MAX_BODY_BYTES + 1);
        if ($raw === false || $raw === '') return [];
        if (strlen($raw) > self::MAX_BODY_BYTES) self::error(413, 'La petición es demasiado grande (máx. 8 MB).');

        $data = json_decode($raw, true);
        if (!is_array($data)) self::error(400, 'El cuerpo debe ser JSON válido.');
        return $data;
    }

    /**
     * Protección CSRF: las peticiones que modifican datos deben llevar la cabecera
     * X-Requested-With. Un formulario de otro sitio no puede añadirla sin CORS,
     * y la API no habilita CORS.
     */
    public static function requireAjax(): void
    {
        if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') {
            self::error(403, 'Petición no permitida.');
        }
    }

    public static function clientIp(): string
    {
        return (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
    }
}
