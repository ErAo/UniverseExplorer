<?php
declare(strict_types=1);

/**
 * API de Universe Explorer (PHP + MySQL).
 * Sustituye a las rutas /api de Next.js, NextAuth y MongoDB de la versión original.
 *
 *   POST   /api/auth/signup        Registro (inicia sesión)
 *   POST   /api/auth/login         Inicio de sesión
 *   POST   /api/auth/logout        Cierre de sesión
 *   GET    /api/auth/me            Usuario de la sesión (o null)
 *   GET    /api/systems            Sistemas del usuario
 *   POST   /api/systems            Crear sistema
 *   GET    /api/systems/{id}       Ver un sistema (público, para compartir)
 *   PUT    /api/systems/{id}       Actualizar (solo el dueño)
 *   DELETE /api/systems/{id}       Borrar (solo el dueño)
 */

foreach (['Http', 'Config', 'Db', 'Auth', 'SystemValidator'] as $class) {
    require __DIR__ . "/src/$class.php";
}

set_exception_handler(static function (Throwable $e): void {
    error_log('[universe-explorer] ' . $e);
    Http::error(500, 'Error interno del servidor.');
});

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = preg_replace('#^.*?/api(?=/|$)#', '', $path, 1);
$path = '/' . trim((string) $path, '/');

if ($method !== 'GET') Http::requireAjax();

switch (true) {
    case $path === '/auth/signup' && $method === 'POST':
        signup();
    case $path === '/auth/login' && $method === 'POST':
        login();
    case $path === '/auth/logout' && $method === 'POST':
        Auth::logout();
        Http::json(200, ['message' => 'Sesión cerrada.']);
    case $path === '/auth/me' && $method === 'GET':
        Http::json(200, ['user' => Auth::currentUser()]);
    case $path === '/systems' && $method === 'GET':
        listSystems();
    case $path === '/systems' && $method === 'POST':
        createSystem();
    case (bool) preg_match('#^/systems/([a-f0-9]{16})$#', $path, $m):
        match ($method) {
            'GET' => getSystem($m[1]),
            'PUT' => updateSystem($m[1]),
            'DELETE' => deleteSystem($m[1]),
            default => Http::error(405, 'Método no permitido.'),
        };
    default:
        Http::error(404, 'Ruta no encontrada.');
}

function signup(): void
{
    $in = Http::input();
    $first = trim((string) ($in['first_name'] ?? ''));
    $last = trim((string) ($in['last_name'] ?? ''));
    $email = mb_strtolower(trim((string) ($in['email'] ?? '')));
    $password = (string) ($in['password'] ?? '');

    $errors = [];
    $namePattern = '/^[\p{L}\s\'-]{1,100}$/u';
    if (!preg_match($namePattern, $first)) $errors['first_name'] = 'Nombre inválido.';
    if (!preg_match($namePattern, $last)) $errors['last_name'] = 'Apellido inválido.';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) $errors['email'] = 'Email inválido.';
    if (strlen($password) < 8) $errors['password'] = 'La contraseña debe tener al menos 8 caracteres.';
    elseif (strlen($password) > 72) $errors['password'] = 'La contraseña no puede superar 72 caracteres.';
    if ($errors) Http::error(400, reset($errors), $errors);

    $pdo = Db::pdo();
    $exists = $pdo->prepare('SELECT 1 FROM users WHERE email = ?');
    $exists->execute([$email]);
    if ($exists->fetchColumn()) Http::error(409, 'Ya existe una cuenta con ese email.');

    $pdo->prepare('INSERT INTO users (first_name, last_name, email, password_hash) VALUES (?, ?, ?, ?)')
        ->execute([$first, $last, $email, password_hash($password, PASSWORD_DEFAULT)]);
    $id = (int) $pdo->lastInsertId();

    Auth::login($id);
    Http::json(201, ['user' => Auth::currentUser()]);
}

function login(): void
{
    Auth::throttle();
    $in = Http::input();
    $email = mb_strtolower(trim((string) ($in['email'] ?? '')));
    $password = (string) ($in['password'] ?? '');

    $stmt = Db::pdo()->prepare('SELECT id, password_hash FROM users WHERE email = ?');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    // Los hashes bcrypt de bcryptjs ($2a$/$2b$) también se verifican aquí,
    // así que los usuarios importados de MongoDB conservan su contraseña.
    if (!$user || !password_verify($password, $user['password_hash'])) {
        Auth::recordFailure();
        Http::error(401, 'Email o contraseña incorrectos.');
    }
    if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
        Db::pdo()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
            ->execute([password_hash($password, PASSWORD_DEFAULT), $user['id']]);
    }
    Auth::login((int) $user['id']);
    Http::json(200, ['user' => Auth::currentUser()]);
}

function systemRow(array $row, ?int $viewer): array
{
    $data = json_decode($row['data'], true) ?: [];
    return [
        '_id' => $row['uid'],
        'name' => $row['name'],
        'display_name' => $row['display_name'],
        'stars' => $data['stars'] ?? [],
        'planets' => $data['planets'] ?? [],
        'is_owner' => $viewer !== null && (int) $row['user_id'] === $viewer,
        'created_at' => $row['created_at'],
        'updated_at' => $row['updated_at'],
    ];
}

function findOwned(string $uid): array
{
    $userId = Auth::requireUser();
    $stmt = Db::pdo()->prepare('SELECT * FROM solar_systems WHERE uid = ?');
    $stmt->execute([$uid]);
    $row = $stmt->fetch();
    if (!$row) Http::error(404, 'Sistema no encontrado.');
    if ((int) $row['user_id'] !== $userId) Http::error(403, 'Este sistema no es tuyo.');
    return $row;
}

function listSystems(): void
{
    $userId = Auth::requireUser();
    $stmt = Db::pdo()->prepare('SELECT * FROM solar_systems WHERE user_id = ? ORDER BY updated_at DESC');
    $stmt->execute([$userId]);
    Http::json(200, ['data' => array_map(fn($r) => systemRow($r, $userId), $stmt->fetchAll())]);
}

function createSystem(): void
{
    $userId = Auth::requireUser();
    $count = Db::pdo()->prepare('SELECT COUNT(*) FROM solar_systems WHERE user_id = ?');
    $count->execute([$userId]);
    if ((int) $count->fetchColumn() >= 50) Http::error(400, 'Has alcanzado el máximo de 50 sistemas.');

    $sys = SystemValidator::validate(Http::input());
    $uid = bin2hex(random_bytes(8));
    Db::pdo()->prepare('INSERT INTO solar_systems (uid, user_id, name, display_name, data) VALUES (?, ?, ?, ?, ?)')
        ->execute([$uid, $userId, $sys['name'], $sys['display_name'], encodeSystem($sys)]);
    getSystem($uid, 201);
}

function getSystem(string $uid, int $status = 200): void
{
    $stmt = Db::pdo()->prepare('SELECT * FROM solar_systems WHERE uid = ?');
    $stmt->execute([$uid]);
    $row = $stmt->fetch();
    if (!$row) Http::error(404, 'Sistema no encontrado.');
    Http::json($status, systemRow($row, Auth::userId()));
}

function updateSystem(string $uid): void
{
    findOwned($uid);
    $sys = SystemValidator::validate(Http::input());
    Db::pdo()->prepare('UPDATE solar_systems SET name = ?, display_name = ?, data = ? WHERE uid = ?')
        ->execute([$sys['name'], $sys['display_name'], encodeSystem($sys), $uid]);
    getSystem($uid);
}

function deleteSystem(string $uid): void
{
    findOwned($uid);
    Db::pdo()->prepare('DELETE FROM solar_systems WHERE uid = ?')->execute([$uid]);
    Http::json(200, ['message' => 'Sistema eliminado.']);
}

function encodeSystem(array $sys): string
{
    return json_encode(['stars' => $sys['stars'], 'planets' => $sys['planets']], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
}
