<?php
declare(strict_types=1);

/**
 * Valida y normaliza un sistema solar. Equivale a los esquemas de Mongoose
 * originales (models/solarSystem.js), que se guardan ahora como JSON en MySQL.
 */
final class SystemValidator
{
    private const MAX_PLANETS = 20;
    private const MAX_CHILDREN = 10;
    private const MAX_TEXTURE_BYTES = 3 * 1024 * 1024;

    private array $errors = [];

    public static function validate(array $in): array
    {
        $v = new self();
        $out = [
            'name' => $v->name($in, 'name'),
            'display_name' => $v->text($in, 'display_name', 150),
            'stars' => $v->list($in, 'stars', 'star', 5),
            'planets' => $v->list($in, 'planets', 'planet', self::MAX_PLANETS),
        ];
        if (!$out['stars'] && !isset($v->errors['stars'])) $v->errors['stars'] = 'Se necesita al menos una estrella.';
        if ($v->errors) Http::error(400, 'Hay datos inválidos en el sistema solar.', $v->errors);
        return $out;
    }

    private function list(array $in, string $key, string $type, int $max, string $path = ''): array
    {
        $items = $in[$key] ?? [];
        $p = $path . $key;
        if (!is_array($items) || !array_is_list($items)) {
            $this->errors[$p] = 'Debe ser una lista.';
            return [];
        }
        if (count($items) > $max) {
            $this->errors[$p] = "Máximo $max elementos.";
            return [];
        }
        $out = [];
        foreach ($items as $i => $item) {
            if (!is_array($item)) {
                $this->errors["$p.$i"] = 'Elemento inválido.';
                continue;
            }
            $out[] = $this->$type($item, "$p.$i.");
        }
        return $out;
    }

    private function star(array $s, string $p): array
    {
        return [
            'name' => $this->name($s, 'name', $p),
            'display_name' => $this->text($s, 'display_name', 150, $p),
            'radius' => $this->num($s, 'radius', $p),
            'texture' => $this->texture($s, 'texture', $p),
            'speed' => $this->num($s, 'speed', $p),
            'description' => $this->text($s, 'description', 2000, $p, false),
        ];
    }

    private function planet(array $s, string $p): array
    {
        return [
            'name' => $this->name($s, 'name', $p),
            'display_name' => $this->text($s, 'display_name', 150, $p),
            'radius' => $this->num($s, 'radius', $p),
            'texture' => $this->texture($s, 'texture', $p),
            'distance' => $this->num($s, 'distance', $p),
            'orbit_speed' => $this->num($s, 'orbit_speed', $p),
            'rotation_speed' => $this->num($s, 'rotation_speed', $p),
            'year' => $this->num($s, 'year', $p, true),
            'day' => $this->num($s, 'day', $p, true),
            'description' => $this->text($s, 'description', 2000, $p, false),
            'layers' => $this->list($s, 'layers', 'layer', self::MAX_CHILDREN, $p),
            'moons' => $this->list($s, 'moons', 'moon', self::MAX_CHILDREN, $p),
            'rings' => $this->list($s, 'rings', 'ring', self::MAX_CHILDREN, $p),
        ];
    }

    private function layer(array $s, string $p): array
    {
        return [
            'name' => $this->name($s, 'name', $p),
            'display_name' => $this->text($s, 'display_name', 150, $p),
            'radius' => $this->num($s, 'radius', $p),
            'opacity' => $this->num($s, 'opacity', $p),
            'texture' => $this->texture($s, 'texture', $p),
            'rotation_speed' => $this->num($s, 'rotation_speed', $p),
            'description' => $this->text($s, 'description', 2000, $p, false),
        ];
    }

    private function moon(array $s, string $p): array
    {
        return [
            'name' => $this->name($s, 'name', $p),
            'display_name' => $this->text($s, 'display_name', 150, $p),
            'radius' => $this->num($s, 'radius', $p),
            'distance' => $this->num($s, 'distance', $p),
            'orbit_speed' => $this->num($s, 'orbit_speed', $p),
            'rotation_speed' => $this->num($s, 'rotation_speed', $p),
            'texture' => $this->texture($s, 'texture', $p),
            'year' => $this->num($s, 'year', $p, true),
            'day' => $this->num($s, 'day', $p, true),
            'description' => $this->text($s, 'description', 2000, $p, false),
        ];
    }

    private function ring(array $s, string $p): array
    {
        return [
            'name' => $this->name($s, 'name', $p),
            'display_name' => $this->text($s, 'display_name', 150, $p),
            'inside_radius' => $this->num($s, 'inside_radius', $p),
            'outside_radius' => $this->num($s, 'outside_radius', $p),
            'segments' => $this->num($s, 'segments', $p, true),
            'description' => $this->text($s, 'description', 2000, $p, false),
        ];
    }

    private function name(array $in, string $key, string $p = ''): string
    {
        $v = $in[$key] ?? null;
        if (!is_string($v) || !preg_match('/^[a-z_0-9]{1,100}$/', $v)) {
            $this->errors[$p . $key] = 'Solo minúsculas, números y guiones bajos.';
            return '';
        }
        return $v;
    }

    private function text(array $in, string $key, int $max, string $p = '', bool $required = true): string
    {
        $v = $in[$key] ?? '';
        if (!is_string($v)) $v = '';
        $v = trim($v);
        if ($required && $v === '') $this->errors[$p . $key] = 'Es obligatorio.';
        elseif (mb_strlen($v) > $max) $this->errors[$p . $key] = "Máximo $max caracteres.";
        return $v;
    }

    private function num(array $in, string $key, string $p = '', bool $positive = false)
    {
        $v = $in[$key] ?? null;
        if (is_string($v) && is_numeric($v)) $v = $v + 0;
        if (!is_int($v) && !is_float($v) || !is_finite((float) $v) || $v < 0 || ($positive && $v == 0) || $v > 1e7) {
            $this->errors[$p . $key] = $positive ? 'Debe ser un número mayor que 0.' : 'Debe ser un número positivo.';
            return 0;
        }
        return $v;
    }

    /** Textura: ruta de las incluidas en el sitio o imagen subida (data URL). */
    private function texture(array $in, string $key, string $p = ''): string
    {
        $v = $in[$key] ?? '';
        if (!is_string($v) || $v === '') {
            $this->errors[$p . $key] = 'Es obligatoria.';
            return '';
        }
        if (preg_match('#^/[A-Za-z0-9_\-./]{1,200}\.(jpe?g|png|gif|webp)$#i', $v) && !str_contains($v, '..')) return $v;
        if (preg_match('#^data:image/(png|jpe?g|gif|webp);(name=[^;]*;)?base64,[A-Za-z0-9+/=]+$#', $v)) {
            if (strlen($v) > self::MAX_TEXTURE_BYTES) {
                $this->errors[$p . $key] = 'La imagen es demasiado grande (máx. ~2 MB).';
                return '';
            }
            return $v;
        }
        $this->errors[$p . $key] = 'Textura inválida: usa una imagen PNG, JPG, GIF o WebP.';
        return '';
    }
}
