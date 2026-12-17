/** @type {import('next').NextConfig} */
const path = require('path');
const { PHASE_DEVELOPMENT_SERVER } = require('next/constants');

module.exports = (phase) => {
	const config = {
		sassOptions: {
			includePaths: [path.join(__dirname, 'styles/sass')],
		},
	};

	if (phase === PHASE_DEVELOPMENT_SERVER) {
		// En desarrollo, /api/* va a la API PHP local (npm run api).
		const api = process.env.API_DEV_URL || 'http://127.0.0.1:8000';
		config.rewrites = async () => [{ source: '/api/:path*', destination: `${api}/api/:path*` }];
	} else {
		// En producción el sitio es estático (out/) y la API PHP vive en /api del mismo dominio.
		config.output = 'export';
		config.trailingSlash = true;
		config.images = { unoptimized: true };
	}
	return config;
};
