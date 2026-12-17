'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import SolarSystemLayout from '../../../../layouts/SolarSystemLayout';
import Layout from '../../../../layouts/DashboardLayout';

// Antes era /dashboard/model/[model]; en un sitio estático el id va en la query: ?id=...
function EditSystem() {
	const id = useSearchParams().get('id');
	return <SolarSystemLayout key={id} model={id} />;
}

export default function Page() {
	return (
		<Layout>
			<Suspense fallback={<p>Cargando…</p>}>
				<EditSystem />
			</Suspense>
		</Layout>
	);
}
