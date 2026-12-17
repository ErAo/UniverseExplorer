'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import * as Icon from 'react-feather';
import toast from 'react-hot-toast';
import Layout from '../../layouts/DashboardLayout';
import SystemThumb from '../../components/admin/SystemThumb';
import { api } from '../../lib/api';
import { countMoons } from '../../lib/systemTemplates';

const formatDate = (value) => {
	const date = new Date(String(value).replace(' ', 'T'));
	return isNaN(date) ? '' : date.toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
};

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function SystemCard({ system, onDelete }) {
	const publicUrl = `/model/?id=${system._id}`;

	const copyLink = async () => {
		try {
			await navigator.clipboard.writeText(window.location.origin + publicUrl);
			toast.success('Enlace copiado');
		} catch {
			toast.error('No se pudo copiar el enlace');
		}
	};

	return (
		<article className='ue-card ue-system'>
			<Link href={`/dashboard/model/edit/?id=${system._id}`} className='ue-system__preview' aria-label={`Editar ${system.display_name}`}>
				<SystemThumb system={system} />
			</Link>
			<div className='ue-system__body'>
				<h2 className='ue-system__title'>{system.display_name}</h2>
				<p className='ue-system__meta'>
					{plural(system.stars?.length ?? 0, 'estrella', 'estrellas')} · {plural(system.planets?.length ?? 0, 'planeta', 'planetas')} ·{' '}
					{plural(countMoons(system), 'luna', 'lunas')}
				</p>
				<p className='ue-system__date'>Actualizado el {formatDate(system.updated_at)}</p>
			</div>
			<div className='ue-system__actions'>
				<Link href={`/dashboard/model/edit/?id=${system._id}`} className='ue-btn ue-btn--primary ue-btn--sm'>
					<Icon.Edit2 size={15} /> Editar
				</Link>
				<a href={publicUrl} target='_blank' rel='noreferrer' className='ue-icon-btn' title='Ver en 3D' aria-label='Ver en 3D'>
					<Icon.ExternalLink size={17} />
				</a>
				<button type='button' className='ue-icon-btn' onClick={copyLink} title='Copiar enlace público' aria-label='Copiar enlace público'>
					<Icon.Link size={17} />
				</button>
				<button type='button' className='ue-icon-btn ue-icon-btn--danger' onClick={() => onDelete(system)} title='Eliminar' aria-label='Eliminar'>
					<Icon.Trash2 size={17} />
				</button>
			</div>
		</article>
	);
}

export default function DashboardPage() {
	const [systems, setSystems] = useState(null);
	const [error, setError] = useState(null);

	useEffect(() => {
		api('/systems')
			.then(({ data }) => setSystems(data))
			.catch((err) => setError(err.message));
	}, []);

	const handleDelete = async (system) => {
		if (!window.confirm(`¿Eliminar "${system.display_name}"? Esta acción no se puede deshacer.`)) return;
		try {
			await api(`/systems/${system._id}`, { method: 'DELETE' });
			setSystems((list) => list.filter((s) => s._id !== system._id));
			toast.success('Sistema eliminado');
		} catch (err) {
			toast.error(err.message);
		}
	};

	return (
		<Layout>
			<header className='ue-page-header'>
				<div>
					<h1>Mis sistemas solares</h1>
					<p>Crea, edita y comparte tus sistemas en 3D.</p>
				</div>
				<Link href='/dashboard/model/create/' className='ue-btn ue-btn--primary'>
					<Icon.Plus size={17} /> Nuevo sistema
				</Link>
			</header>

			{error && <div className='ue-alert ue-alert--error'>{error}</div>}

			{systems === null && !error && (
				<div className='ue-grid'>
					{[0, 1, 2].map((i) => (
						<div key={i} className='ue-card ue-skeleton' />
					))}
				</div>
			)}

			{systems?.length === 0 && (
				<div className='ue-empty'>
					<Icon.Sun size={40} />
					<h2>Aún no tienes sistemas</h2>
					<p>Empieza con un sistema de ejemplo y modifícalo a tu gusto.</p>
					<Link href='/dashboard/model/create/' className='ue-btn ue-btn--primary'>
						<Icon.Plus size={17} /> Crear mi primer sistema
					</Link>
				</div>
			)}

			{systems?.length > 0 && (
				<div className='ue-grid'>
					{systems.map((system) => (
						<SystemCard key={system._id} system={system} onDelete={handleDelete} />
					))}
				</div>
			)}
		</Layout>
	);
}
