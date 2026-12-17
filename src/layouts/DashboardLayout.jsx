'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import SideMenu from '../components/SideMenu';
import { useAuth } from '../app/providers';

// Antes lo protegía el middleware de NextAuth; en un sitio estático la
// comprobación se hace en el cliente (la API igualmente exige sesión).
const Layout = ({ children }) => {
	const { status } = useAuth();
	const router = useRouter();

	useEffect(() => {
		if (status === 'unauthenticated') router.replace('/login/');
	}, [status, router]);

	if (status !== 'authenticated') {
		return <div className='dashboard dashboard--loading'>Cargando…</div>;
	}

	return (
		<div className='dashboard'>
			<div className='dashboard__grid-container'>
				<aside className='dashboard__side-menu'>
					<SideMenu />
				</aside>
				<div className='dashboard__content'>{children}</div>
			</div>
		</div>
	);
};

export default Layout;
