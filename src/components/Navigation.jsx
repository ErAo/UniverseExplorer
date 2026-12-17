'use client';

import Link from 'next/link';
import { useAuth } from '../app/providers';

export default function Navigation() {
	const { status } = useAuth();

	return (
		<nav className='navigation'>
			<div className='container flex'>
				<ul className='left'>
					<li>
						<Link href='/'>Home</Link>
					</li>
					<li>
						<Link href='/model/'>Explore</Link>
					</li>
				</ul>
				<ul className='right'>
					{status === 'authenticated' ? (
						<li>
							<Link href='/dashboard/'>Dashboard</Link>
						</li>
					) : (
						<>
							<li>
								<Link href='/login/'>Login</Link>
							</li>
							<li>
								<Link href='/register/'>Register</Link>
							</li>
						</>
					)}
				</ul>
			</div>
		</nav>
	);
}
