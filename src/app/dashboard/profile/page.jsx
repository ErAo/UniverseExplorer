'use client';

import { useEffect, useState } from 'react';
import Layout from '../../../layouts/DashboardLayout';
import { useAuth } from '../../providers';
import { api } from '../../../lib/api';
import { countMoons } from '../../../lib/systemTemplates';

export default function ProfilePage() {
	const { user } = useAuth();
	const [systems, setSystems] = useState(null);

	useEffect(() => {
		api('/systems')
			.then(({ data }) => setSystems(data))
			.catch(() => setSystems([]));
	}, []);

	const since = user?.created_at ? new Date(user.created_at.replace(' ', 'T')).toLocaleDateString('es', { month: 'long', year: 'numeric' }) : '';
	const planets = systems?.reduce((n, s) => n + (s.planets?.length ?? 0), 0) ?? '–';
	const moons = systems?.reduce((n, s) => n + countMoons(s), 0) ?? '–';

	return (
		<Layout>
			<header className='ue-page-header'>
				<div>
					<h1>Mi perfil</h1>
					<p>Los datos de tu cuenta.</p>
				</div>
			</header>
			{user && (
				<section className='ue-card ue-profile'>
					<span className='ue-avatar ue-avatar--lg' aria-hidden='true'>
						{`${user.first_name?.[0] ?? ''}${user.last_name?.[0] ?? ''}`.toUpperCase()}
					</span>
					<div>
						<h2>
							{user.first_name} {user.last_name}
						</h2>
						<p>{user.email}</p>
						{since && <p className='ue-muted'>Miembro desde {since}</p>}
					</div>
				</section>
			)}
			<div className='ue-stats'>
				<div className='ue-card ue-stat'>
					<strong>{systems?.length ?? '–'}</strong>
					<span>Sistemas</span>
				</div>
				<div className='ue-card ue-stat'>
					<strong>{planets}</strong>
					<span>Planetas</span>
				</div>
				<div className='ue-card ue-stat'>
					<strong>{moons}</strong>
					<span>Lunas</span>
				</div>
			</div>
		</Layout>
	);
}
