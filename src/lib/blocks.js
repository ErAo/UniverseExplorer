// Descripciones por bloques (estilo Gutenberg), compartidas por el editor y el visor.

export const BLOCK_TYPES = [
	{ type: 'paragraph', label: 'Párrafo' },
	{ type: 'heading', label: 'Título' },
	{ type: 'list', label: 'Lista' },
	{ type: 'quote', label: 'Cita' },
	{ type: 'image', label: 'Imagen' },
];

export function newBlock(type = 'paragraph') {
	switch (type) {
		case 'heading':
			return { type, text: '', level: 2 };
		case 'list':
			return { type, ordered: false, items: [''] };
		case 'quote':
			return { type, text: '', cite: '' };
		case 'image':
			return { type, src: '', alt: '', caption: '' };
		default:
			return { type: 'paragraph', text: '' };
	}
}

/** Normaliza la descripción: texto plano antiguo → un párrafo. */
export function toBlocks(description) {
	if (Array.isArray(description)) return description;
	const text = typeof description === 'string' ? description.trim() : '';
	return text ? [{ type: 'paragraph', text }] : [];
}

export function hasContent(description) {
	return toBlocks(description).some((b) => (b.type === 'image' ? b.src : b.type === 'list' ? b.items?.some((i) => i.trim()) : b.text?.trim()));
}
