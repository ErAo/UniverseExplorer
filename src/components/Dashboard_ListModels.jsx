'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Earth from './Earth';
import { api } from '../lib/api';

const Dashboard_ListModels = () => {
	const [systems, setSystems] = useState(null);
	const [error, setError] = useState(null);

	useEffect(() => {
		api('/systems')
			.then(({ data }) => setSystems(data))
			.catch((err) => setError(err.message));
	}, []);

	const list = [['New System', 'Crea un sistema solar desde cero', '/dashboard/model/create/']];
	(systems || []).forEach((record) => {
		const planets = record.planets?.length ?? 0;
		list.push([record.display_name, `${planets} ${planets === 1 ? 'planeta' : 'planetas'}`, `/dashboard/model/edit/?id=${record._id}`]);
	});

	return (
		<div className='dashboard__content-container'>
			<Earth />
			{error && <p className='warning'>{error}</p>}
			{list.map(([item, description, link], index) => (
				<Link key={index} href={link} className='dashboard_content-item'>
					<h3>{item}</h3>
					<p>{description}</p>
				</Link>
			))}
			{systems === null && !error && <p>Cargando sistemas…</p>}
		</div>
	);
};

export default Dashboard_ListModels;
