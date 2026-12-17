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
    private const MAX_BLOCKS = 40;
    private const MAX_BLOCK_IMAGES = 6;
    private const MAX_BLOCK_IMAGE_BYTES = 1536 * 1024;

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
            'description' => $this->blocks($s, 'description', $p),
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
            'description' => $this->blocks($s, 'description', $p),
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
            'description' => $this->blocks($s, 'description', $p),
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
            'description' => $this->blocks($s, 'description', $p),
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
            'description' => $this->blocks($s, 'description', $p),
        ];
    }

    /**
     * Descripción por bloques (estilo Gutenberg). Acepta también el texto plano
     * de versiones anteriores y lo convierte en un párrafo.
     *
     *   paragraph {text} · heading {text, level 2|3} · quote {text, cite}
     *   list {ordered, items[]} · image {src, alt, caption}
     */
    private function blocks(array $in, string $key, string $p = ''): array
    {
        $path = $p . $key;
        $value = $in[$key] ?? [];
        if (is_string($value)) {
            $text = trim($value);
            if ($text === '') return [];
            if (mb_strlen($text) > 4000) $this->errors[$path] = 'Máximo 4000 caracteres.';
            return [['type' => 'paragraph', 'text' => $text]];
        }
        if (!is_array($value) || !array_is_list($value)) {
            $this->errors[$path] = 'Formato de descripción inválido.';
            return [];
        }
        if (count($value) > self::MAX_BLOCKS) {
            $this->errors[$path] = 'Máximo ' . self::MAX_BLOCKS . ' bloques.';
            return [];
        }

        $out = [];
        $images = 0;
        foreach ($value as $i => $block) {
            $bp = "$path.$i";
            if (!is_array($block)) {
                $this->errors[$bp] = 'Bloque inválido.';
                continue;
            }
            $type = $block['type'] ?? '';
            switch ($type) {
                case 'paragraph':
                case 'heading':
                case 'quote':
                    $text = $this->plain($block['text'] ?? '', 4000, "$bp.text");
                    if ($text === '') break;
                    $item = ['type' => $type, 'text' => $text];
                    if ($type === 'heading') $item['level'] = (int) ($block['level'] ?? 2) === 3 ? 3 : 2;
                    if ($type === 'quote') $item['cite'] = $this->plain($block['cite'] ?? '', 200, "$bp.cite");
                    $out[] = $item;
                    break;
                case 'list':
                    $items = [];
                    foreach (is_array($block['items'] ?? null) ? $block['items'] : [] as $j => $entry) {
                        $entry = $this->plain($entry, 500, "$bp.items.$j");
                        if ($entry !== '') $items[] = $entry;
                    }
                    if (count($items) > 50) $this->errors["$bp.items"] = 'Máximo 50 elementos.';
                    if ($items) $out[] = ['type' => 'list', 'ordered' => !empty($block['ordered']), 'items' => array_slice($items, 0, 50)];
                    break;
                case 'image':
                    $src = $block['src'] ?? '';
                    if (!is_string($src) || $src === '') break;
                    if (++$images > self::MAX_BLOCK_IMAGES) {
                        $this->errors["$bp.src"] = 'Máximo ' . self::MAX_BLOCK_IMAGES . ' imágenes por descripción.';
                        break;
                    }
                    if (!$this->imageSrc($src)) {
                        $this->errors["$bp.src"] = 'Imagen inválida: usa una URL https o sube una imagen de hasta 1 MB.';
                        break;
                    }
                    $out[] = [
                        'type' => 'image',
                        'src' => $src,
                        'alt' => $this->plain($block['alt'] ?? '', 300, "$bp.alt"),
                        'caption' => $this->plain($block['caption'] ?? '', 300, "$bp.caption"),
                    ];
                    break;
                default:
                    $this->errors[$bp] = 'Tipo de bloque desconocido.';
            }
        }
        return $out;
    }

    private function plain($value, int $max, string $path): string
    {
        if (!is_string($value)) return '';
        $value = trim(str_replace("\r", '', $value));
        if (mb_strlen($value) > $max) {
            $this->errors[$path] = "Máximo $max caracteres.";
            return '';
        }
        return $value;
    }

    private function imageSrc(string $src): bool
    {
        if (preg_match('#^data:image/(png|jpe?g|gif|webp);(name=[^;]*;)?base64,[A-Za-z0-9+/=]+$#', $src)) {
            return strlen($src) <= self::MAX_BLOCK_IMAGE_BYTES * 4 / 3 + 200;
        }
        return strlen($src) <= 2000
            && str_starts_with($src, 'https://')
            && filter_var($src, FILTER_VALIDATE_URL) !== false
            && !preg_match('/["\'<>\s]/', $src);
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
