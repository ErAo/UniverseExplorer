'use client';

import React from 'react';
import Earth from '../../../components/Earth';
import Layout from '../../../layouts/DashboardLayout';
import { useAuth } from '../../providers';

export default function Page() {
	const { user } = useAuth();

	return (
		<Layout>
			<Earth />
			{user && (
				<h3>
					You are {user.first_name} {user.last_name}
				</h3>
			)}
		</Layout>
	);
}
