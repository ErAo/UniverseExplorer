'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as Icon from 'react-feather';
import { Toaster } from 'react-hot-toast';
import { useAuth } from '../../app/providers';

const NAV = [
	{ href: '/dashboard/', label: 'Mis sistemas', icon: Icon.Grid, match: (p) => p === '/dashboard/' || p.startsWith('/dashboard/model/edit') },
	{ href: '/dashboard/model/create/', label: 'Nuevo sistema', icon: Icon.PlusCircle, match: (p) => p.startsWith('/dashboard/model/create') },
	{ href: '/dashboard/profile/', label: 'Mi perfil', icon: Icon.User, match: (p) => p.startsWith('/dashboard/profile') },
];

/** Estructura del panel: barra lateral + contenido. Exige sesión. */
export default function AdminShell({ children }) {
	const { user, status, logout } = useAuth();
	const router = useRouter();
	const pathname = (usePathname() || '/').replace(/\/?$/, '/');

	useEffect(() => {
		if (status === 'unauthenticated') router.replace('/login/');
	}, [status, router]);

	if (status !== 'authenticated') {
		return (
			<div className='ue-admin ue-admin--loading'>
				<span className='ue-spinner' aria-hidden='true' />
				Cargando…
			</div>
		);
	}

	const initials = `${user.first_name?.[0] ?? ''}${user.last_name?.[0] ?? ''}`.toUpperCase();

	return (
		<div className='ue-admin'>
			<aside className='ue-sidebar'>
				<Link href='/' className='ue-brand'>
					<span className='ue-brand__logo' aria-hidden='true' />
					Universe Explorer
				</Link>

				<nav className='ue-nav' aria-label='Panel'>
					{NAV.map(({ href, label, icon: NavIcon, match }) => (
						<Link key={href} href={href} className={`ue-nav__link${match(pathname) ? ' is-active' : ''}`}>
							<NavIcon size={18} />
							<span>{label}</span>
						</Link>
					))}
					<Link href='/model/' className='ue-nav__link' target='_blank'>
						<Icon.Globe size={18} />
						<span>Explorar ejemplo</span>
					</Link>
				</nav>

				<div className='ue-user'>
					<span className='ue-avatar' aria-hidden='true'>
						{initials}
					</span>
					<div className='ue-user__info'>
						<strong>
							{user.first_name} {user.last_name}
						</strong>
						<small>{user.email}</small>
					</div>
					<button type='button' className='ue-icon-btn' onClick={logout} title='Cerrar sesión' aria-label='Cerrar sesión'>
						<Icon.LogOut size={18} />
					</button>
				</div>
			</aside>

			<main className='ue-main'>{children}</main>
			<Toaster position='bottom-right' toastOptions={{ className: 'ue-toast' }} />
		</div>
	);
}
