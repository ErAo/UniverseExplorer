'use client';

import Link from 'next/link';
import { useAuth } from '../app/providers';
import { InvisibleBtn } from '../components/Buttons';

export default function NavPrimary() {
	const { logout } = useAuth();
	return (
		<nav className='nav_primary'>
			<ul className='left'>
				<li>
					<Link href='/#hero'>Home</Link>
				</li>
				<li>
					<Link href='/#footer'>DevTeam</Link>
				</li>
			</ul>
			<ul className='right'>
				<li>
					<InvisibleBtn func={logout}>SignOut</InvisibleBtn>
				</li>
			</ul>
		</nav>
	);
}
