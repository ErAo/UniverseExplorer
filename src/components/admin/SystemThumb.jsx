/** Miniatura del sistema: la estrella y los planetas en sus órbitas. */
export default function SystemThumb({ system, size = 'md' }) {
	const star = system.stars?.[0];
	const planets = (system.planets || []).slice(0, 6);
	return (
		<div className={`ue-thumb ue-thumb--${size}`} aria-hidden='true'>
			{planets.map((p, i) => (
				<span key={i} className='ue-thumb__orbit' style={{ '--i': i, '--n': planets.length }}>
					<span className='ue-thumb__planet' style={{ backgroundImage: `url("${p.texture}")`, '--a': `${(i * 137) % 360}deg` }} />
				</span>
			))}
			<span className='ue-thumb__star' style={star ? { backgroundImage: `url("${star.texture}")` } : undefined} />
		</div>
	);
}
