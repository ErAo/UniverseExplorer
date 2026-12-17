'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast, { Toaster } from 'react-hot-toast';
import SolarSystem from '../components/SolarSystem';
import systemSolar from '../mocks/solar_system.json';
import EditMenu from '../components/EditMenu';
import * as Icon from 'react-feather';
import { api, describeError } from '../lib/api';

export default function SolarSystemLayout({ model }) {
	// Un sistema nuevo parte del sistema de ejemplo.
	const [solarSystemDB, setSolarSystemDB] = useState(model ? {} : structuredClone(systemSolar));
	const [isPreview, setIsPreview] = useState(false);
	const [threeConfig, setThreeConfig] = useState(null);
	const [saving, setSaving] = useState(false);
	const [loadError, setLoadError] = useState(null);
	const router = useRouter();

	const renderCanvas = (getConfig) => {
		setThreeConfig(getConfig());
	};

	const saveSystem = async () => {
		if (saving) return;
		setSaving(true);
		const { _id, is_owner, created_at, updated_at, ...body } = solarSystemDB;
		try {
			const saved = _id
				? await api(`/systems/${_id}`, { method: 'PUT', body })
				: await api('/systems', { method: 'POST', body });
			setSolarSystemDB(saved);
			toast.success('Sistema guardado', { position: 'bottom-right' });
			if (!_id) router.replace(`/dashboard/model/edit/?id=${saved._id}`);
		} catch (err) {
			toast.error(describeError(err), { duration: 6000, position: 'bottom-right' });
		} finally {
			setSaving(false);
		}
	};

	const handleSystemChange = (newSystem) => {
		setSolarSystemDB({ ...solarSystemDB, ...newSystem.formData });
	};

	const openModal = () => {
		if (threeConfig) threeConfig.setLocalSolarSystem({ ...solarSystemDB });
		setIsPreview(true);
	};

	const closeModal = () => {
		threeConfig?.setThreeScene(false);
		setIsPreview(false);
	};

	useEffect(() => {
		if (solarSystemDB._id || !model) return;
		api(`/systems/${encodeURIComponent(model)}`)
			.then((data) => setSolarSystemDB(data))
			.catch((err) => setLoadError(err.message));
	}, [model]);

	if (loadError) return <p className='warning'>{loadError}</p>;
	if (model && !solarSystemDB._id) return <p>Cargando sistema solar…</p>;

	return (
		<>
			{solarSystemDB._id && (
				<p className='public-link'>
					<Icon.Share2 size='16' /> Enlace público:{' '}
					<Link href={`/model/?id=${solarSystemDB._id}`} target='_blank'>
						/model/?id={solarSystemDB._id}
					</Link>
				</p>
			)}
			<EditMenu openModal={openModal} isPreview={isPreview} formData={solarSystemDB} handleChange={handleSystemChange} saveSystem={saveSystem} schema={systemSolar} />
			{isPreview && (
				<div className='modal'>
					<div className='modal__content'>
						<button onClick={closeModal} className='modal__close'>
							<Icon.X />
						</button>
						<SolarSystem cta={renderCanvas} solarSystemDB={solarSystemDB} />
					</div>
				</div>
			)}
			<Toaster />
		</>
	);
}
