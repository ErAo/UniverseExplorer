<?php
declare(strict_types=1);

/** Sesión con cookie HttpOnly (reemplaza a NextAuth). */
final class Auth
{
    private const LOGIN_WINDOW_MIN = 15;
    private const LOGIN_MAX_ATTEMPTS = 10;

    public static function start(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) return;
        $https = ($_SERVER['HTTPS'] ?? '') !== '' && ($_SERVER['HTTPS'] ?? '') !== 'off';
        session_name('ue_session');
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'secure' => $https,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        ini_set('session.use_strict_mode', '1');
        ini_set('session.gc_maxlifetime', (string) (60 * 60 * 24 * 7));
        session_start();
    }

    public static function userId(): ?int
    {
        self::start();
        return isset($_SESSION['uid']) ? (int) $_SESSION['uid'] : null;
    }

    public static function requireUser(): int
    {
        $id = self::userId();
        if ($id === null) Http::error(401, 'Debes iniciar sesión.');
        return $id;
    }

    public static function currentUser(): ?array
    {
        $id = self::userId();
        if ($id === null) return null;
        $stmt = Db::pdo()->prepare('SELECT id, first_name, last_name, email, created_at FROM users WHERE id = ?');
        $stmt->execute([$id]);
        $user = $stmt->fetch();
        if (!$user) {
            self::logout();
            return null;
        }
        return self::publicUser($user);
    }

    public static function publicUser(array $u): array
    {
        return [
            'id' => (int) $u['id'],
            'first_name' => $u['first_name'],
            'last_name' => $u['last_name'],
            'email' => $u['email'],
            'created_at' => $u['created_at'] ?? null,
        ];
    }

    public static function login(int $userId): void
    {
        self::start();
        session_regenerate_id(true);
        $_SESSION['uid'] = $userId;
    }

    public static function logout(): void
    {
        self::start();
        $_SESSION = [];
        $p = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 3600, 'path' => $p['path'], 'secure' => $p['secure'],
            'httponly' => true, 'samesite' => 'Lax',
        ]);
        session_destroy();
    }

    /** Limita intentos de login fallidos por IP. */
    public static function throttle(): void
    {
        $pdo = Db::pdo();
        $ip = hash('sha256', Http::clientIp() . '|' . Config::get('secret', ''));
        $pdo->prepare('DELETE FROM login_attempts WHERE attempted_at < (NOW() - INTERVAL 1 DAY)')->execute();
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM login_attempts WHERE ip_hash = ? AND attempted_at > (NOW() - INTERVAL ' . self::LOGIN_WINDOW_MIN . ' MINUTE)');
        $stmt->execute([$ip]);
        if ((int) $stmt->fetchColumn() >= self::LOGIN_MAX_ATTEMPTS) {
            Http::error(429, 'Demasiados intentos. Vuelve a intentarlo en unos minutos.');
        }
    }

    public static function recordFailure(): void
    {
        $ip = hash('sha256', Http::clientIp() . '|' . Config::get('secret', ''));
        Db::pdo()->prepare('INSERT INTO login_attempts (ip_hash) VALUES (?)')->execute([$ip]);
    }
}
