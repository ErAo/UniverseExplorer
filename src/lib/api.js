// Cliente de la API PHP (mismo dominio, cookie de sesión HttpOnly).
const BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

export class ApiError extends Error {
	constructor(message, status, errors) {
		super(message);
		this.status = status;
		this.errors = errors;
	}
}

export async function api(path, { method = 'GET', body } = {}) {
	const res = await fetch(`${BASE}${path}`, {
		method,
		credentials: 'same-origin',
		headers: {
			Accept: 'application/json',
			'X-Requested-With': 'fetch',
			...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
		},
		body: body !== undefined ? JSON.stringify(body) : undefined,
	});
	let data = null;
	try {
		data = await res.json();
	} catch {
		/* respuesta vacía o no JSON */
	}
	if (!res.ok) {
		throw new ApiError(data?.message || `Error ${res.status}`, res.status, data?.errors);
	}
	return data;
}

/** Primer error de validación legible, con su campo. */
export function describeError(error) {
	if (error?.errors) {
		const [field, message] = Object.entries(error.errors)[0];
		return `${field}: ${message}`;
	}
	return error?.message || 'Error inesperado';
}
