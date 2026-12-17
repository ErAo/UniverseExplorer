'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

/** Sesión del usuario (reemplaza al SessionProvider de NextAuth). */
export default function Providers({ children }) {
	const [user, setUser] = useState(null);
	const [status, setStatus] = useState('loading');

	const refresh = useCallback(async () => {
		try {
			const { user } = await api('/auth/me');
			setUser(user);
			setStatus(user ? 'authenticated' : 'unauthenticated');
		} catch {
			setUser(null);
			setStatus('unauthenticated');
		}
	}, []);

	useEffect(() => {
		refresh();
	}, [refresh]);

	const login = async (email, password) => {
		const { user } = await api('/auth/login', { method: 'POST', body: { email, password } });
		setUser(user);
		setStatus('authenticated');
		return user;
	};

	const signup = async (data) => {
		const { user } = await api('/auth/signup', { method: 'POST', body: data });
		setUser(user);
		setStatus('authenticated');
		return user;
	};

	const logout = async () => {
		await api('/auth/logout', { method: 'POST' }).catch(() => {});
		setUser(null);
		setStatus('unauthenticated');
		window.location.href = '/';
	};

	return <AuthContext.Provider value={{ user, status, login, signup, logout, refresh }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
