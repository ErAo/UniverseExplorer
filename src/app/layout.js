import { Roboto } from 'next/font/google';
import '../styles/sass/global.scss';
import Providers from './providers';

const roboto = Roboto({
	weight: ['300', '400', '500', '700'],
	subsets: ['latin'],
});

export const metadata = {
	title: 'Universe Explorer',
	description: 'Explora sistemas solares en 3D y crea los tuyos con Three.js.',
};

export default function RootLayout({ children }) {
	return (
		<html lang='en'>
			<body className={roboto.className}>
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}
