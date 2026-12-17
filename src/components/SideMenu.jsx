'use client';

import React from 'react';
import Link from 'next/link';
import * as Icon from 'react-feather';
import { InvisibleBtn } from './Buttons';
import { useAuth } from '../app/providers';

const SideMenu = () => {
	const { logout } = useAuth();

	return (
		<>
			<ul>
				<li>
					<Link href='/dashboard/'>
						<Icon.Home size='21' />
						Dashboard
					</Link>
				</li>
				<li>
					<Link href='/dashboard/model/create/'>
						<Icon.PlusCircle size='21' />
						New system
					</Link>
				</li>
				<li>
					<Link href='/dashboard/profile/'>
						<Icon.User size='21' />
						Profile
					</Link>
				</li>
			</ul>
			<ul className='buttons flex'>
				<li style={{ marginRight: '1rem' }}>
					<InvisibleBtn func={logout}>SignOut</InvisibleBtn>
				</li>
			</ul>
		</>
	);
};

export default SideMenu;
