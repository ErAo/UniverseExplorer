'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import SolarSystem from '../../components/SolarSystem';
import exampleSystem from '../../mocks/solar_system.json';
import { api } from '../../lib/api';

// Vista pública de un sistema: /model/?id=... (sin id muestra el sistema de ejemplo,
// para explorar sin registrarse).
function PublicSystem() {
	const id = useSearchParams().get('id');
	const [system, setSystem] = useState(id ? null : exampleSystem);
	const [error, setError] = useState(null);

	useEffect(() => {
		if (!id) return;
		api(`/systems/${encodeURIComponent(id)}`)
			.then(setSystem)
			.catch((err) => setError(err.status === 404 ? 'Este sistema solar no existe.' : err.message));
	}, [id]);

	if (error) {
		return (
			<div className='public-system__message'>
				<p>{error}</p>
				<Link href='/'>Volver al inicio</Link>
			</div>
		);
	}
	if (!system) return <div className='public-system__message'>Cargando sistema solar…</div>;
	return (
		<div className='public-system'>
			<SolarSystem solarSystemDB={{ ...system }} />
			<Link href='/' className='public-system__back'>
				← Universe Explorer
			</Link>
		</div>
	);
}

export default function Page() {
	return (
		<Suspense fallback={<div className='public-system__message'>Cargando…</div>}>
			<PublicSystem />
		</Suspense>
	);
}
