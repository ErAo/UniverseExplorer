'use client';

import { useEffect, useRef, useState } from 'react';
import * as Icon from 'react-feather';
import DescriptionBlocks from './DescriptionBlocks';
import { hasContent } from '../lib/blocks';

/**
 * Ventana centrada con la descripción. El fondo es translúcido para seguir
 * viendo el sistema mientras se lee. Se cierra con Esc, con la X o con un clic fuera.
 */
function DescriptionModal({ title, subtitle, texture, ring, description, onClose }) {
	const closeRef = useRef(null);

	useEffect(() => {
		closeRef.current?.focus();
		// En captura: Esc cierra solo esta ventana (no la vista previa del admin).
		const onKey = (e) => {
			if (e.key === 'Escape') {
				e.stopPropagation();
				onClose();
			}
		};
		window.addEventListener('keydown', onKey, true);
		return () => window.removeEventListener('keydown', onKey, true);
	}, [onClose]);

	return (
		<div className='description-modal' onClick={(e) => e.target === e.currentTarget && onClose()}>
			<div className='description-modal__dialog' role='dialog' aria-modal='true' aria-labelledby='description-modal-title'>
				<header className='description-modal__header'>
					{ring ? <span className='body-panel__ring' /> : <span className='description-modal__sphere' style={{ backgroundImage: `url("${texture}")` }} />}
					<div className='description-modal__titles'>
						<h2 id='description-modal-title'>{title}</h2>
						<small>{subtitle}</small>
					</div>
					<button ref={closeRef} type='button' className='description-modal__close' onClick={onClose} aria-label='Cerrar descripción'>
						<Icon.X size={20} />
					</button>
				</header>
				<div className='description-modal__body'>
					<DescriptionBlocks value={description} />
				</div>
			</div>
		</div>
	);
}

const fmt = (n) => (Number.isFinite(Number(n)) ? Number(n).toLocaleString('es') : '–');

function Stats({ items }) {
	return (
		<dl className='body-panel__stats'>
			{items.map(([label, value]) => (
				<div key={label}>
					<dt>{label}</dt>
					<dd>{value}</dd>
				</div>
			))}
		</dl>
	);
}

/** Fila de capa o anillo: ojo para ocultar y despliegue con más información. */
function DetailRow({ title, subtitle, texture, ring, visible, onToggle, open, onOpen, onRead, children }) {
	return (
		<li className={`body-panel__row${open ? ' is-open' : ''}${visible ? '' : ' is-hidden'}`}>
			<div className='body-panel__row-main'>
				<button type='button' className='body-panel__row-btn' onClick={onOpen} aria-expanded={open}>
					{ring ? <span className='body-panel__ring' /> : <span className='body-panel__dot' style={{ backgroundImage: `url("${texture}")` }} />}
					<span className='body-panel__row-text'>
						<strong>{title}</strong>
						<small>{subtitle}</small>
					</span>
					<Icon.ChevronDown size={16} className='body-panel__chevron' />
				</button>
				<button type='button' className='body-panel__icon' onClick={onToggle} title={visible ? 'Ocultar' : 'Mostrar'} aria-label={visible ? `Ocultar ${title}` : `Mostrar ${title}`}>
					{visible ? <Icon.Eye size={16} /> : <Icon.EyeOff size={16} />}
				</button>
			</div>
			{open && (
				<div className='body-panel__row-detail'>
					{children}
					{onRead && (
						<button type='button' className='body-panel__toggle body-panel__toggle--sm' onClick={onRead}>
							<Icon.BookOpen size={14} /> Leer descripción
						</button>
					)}
				</div>
			)}
		</li>
	);
}

export default function BodyPanel({ system, selection, onSelect, hidden, onToggle, onClose }) {
	const [reading, setReading] = useState(null);
	const [openRow, setOpenRow] = useState(null);

	// Al cambiar de cuerpo se pliega todo y se cierra la descripción.
	useEffect(() => {
		setReading(null);
		setOpenRow(null);
	}, [selection.kind, selection.planet, selection.moon]);

	const planetData = selection.kind !== 'star' ? system.planets?.[selection.planet] : null;
	const body = selection.kind === 'star' ? system.stars?.[0] : selection.kind === 'moon' ? planetData?.moons?.[selection.moon] : planetData;
	if (!body) return null;

	const kind = { star: 'Estrella', planet: 'Planeta', moon: `Luna de ${planetData?.display_name}` }[selection.kind];
	const stats =
		selection.kind === 'star'
			? [
					['Radio', fmt(body.radius)],
					['Planetas', fmt(system.planets?.length ?? 0)],
				]
			: [
					['Radio', fmt(body.radius)],
					[selection.kind === 'moon' ? 'Distancia al planeta' : 'Distancia al centro', fmt(body.distance)],
					[selection.kind === 'moon' ? 'Órbita' : 'Año', `${fmt(body.year)} días`],
					['Día', `${fmt(body.day)} h`],
				];

	const toggleRow = (key) => setOpenRow((k) => (k === key ? null : key));
	const p = selection.planet;

	const closeReading = () => setReading(null);

	return (
		<>
		<aside className='body-panel' aria-label={`Detalles de ${body.display_name}`}>
			<header className='body-panel__header'>
				<span className='body-panel__sphere' style={{ backgroundImage: `url("${body.texture}")` }} />
				<div className='body-panel__titles'>
					{selection.kind === 'moon' && (
						<button type='button' className='body-panel__back' onClick={() => onSelect({ kind: 'planet', planet: p })}>
							<Icon.ArrowLeft size={13} /> {planetData.display_name}
						</button>
					)}
					<h2>{body.display_name}</h2>
					<small>{kind}</small>
				</div>
				<button type='button' className='body-panel__icon' onClick={onClose} aria-label='Cerrar panel'>
					<Icon.X size={18} />
				</button>
			</header>

			<div className='body-panel__body'>
				<Stats items={stats} />

				{hasContent(body.description) && (
					<>
						<button
							type='button'
							className='body-panel__toggle'
							onClick={() => setReading({ title: body.display_name, subtitle: kind, texture: body.texture, description: body.description })}
							aria-haspopup='dialog'>
							<Icon.BookOpen size={15} /> Leer descripción
						</button>
					</>
				)}

				{selection.kind === 'planet' && (
					<>
						{body.moons?.length > 0 && (
							<section className='body-panel__section'>
								<h3>
									<Icon.Moon size={14} /> Lunas <span>{body.moons.length}</span>
								</h3>
								<ul className='body-panel__list'>
									{body.moons.map((moon, i) => (
										<li key={i} className='body-panel__row'>
											<div className='body-panel__row-main'>
												<button type='button' className='body-panel__row-btn' onClick={() => onSelect({ kind: 'moon', planet: p, moon: i })}>
													<span className='body-panel__dot' style={{ backgroundImage: `url("${moon.texture}")` }} />
													<span className='body-panel__row-text'>
														<strong>{moon.display_name}</strong>
														<small>a {fmt(moon.distance)} · órbita de {fmt(moon.year)} días</small>
													</span>
													<Icon.ChevronRight size={16} className='body-panel__chevron' />
												</button>
											</div>
										</li>
									))}
								</ul>
							</section>
						)}

						{body.layers?.length > 0 && (
							<section className='body-panel__section'>
								<h3>
									<Icon.Layers size={14} /> Capas <span>{body.layers.length}</span>
								</h3>
								<ul className='body-panel__list'>
									{body.layers.map((layer, i) => {
										const key = `${p}.layers.${i}`;
										return (
											<DetailRow
												key={i}
												title={layer.display_name}
												subtitle={`Opacidad ${fmt(layer.opacity)}`}
												texture={layer.texture}
												visible={!hidden[key]}
												onToggle={() => onToggle(key)}
												open={openRow === key}
												onOpen={() => toggleRow(key)}
												onRead={
													hasContent(layer.description)
														? () => setReading({ title: layer.display_name, subtitle: `Capa de ${body.display_name}`, texture: layer.texture, description: layer.description })
														: undefined
												}>
												<Stats
													items={[
														['Radio', fmt(layer.radius)],
														['Opacidad', fmt(layer.opacity)],
													]}
												/>

											</DetailRow>
										);
									})}
								</ul>
							</section>
						)}

						{body.rings?.length > 0 && (
							<section className='body-panel__section'>
								<h3>
									<Icon.Disc size={14} /> Anillos <span>{body.rings.length}</span>
								</h3>
								<ul className='body-panel__list'>
									{body.rings.map((ring, i) => {
										const key = `${p}.rings.${i}`;
										return (
											<DetailRow
												key={i}
												ring
												title={ring.display_name}
												subtitle={`Radio ${fmt(ring.inside_radius)}–${fmt(ring.outside_radius)}`}
												visible={!hidden[key]}
												onToggle={() => onToggle(key)}
												open={openRow === key}
												onOpen={() => toggleRow(key)}
												onRead={
													hasContent(ring.description)
														? () => setReading({ title: ring.display_name, subtitle: `Anillo de ${body.display_name}`, ring: true, description: ring.description })
														: undefined
												}>
												<Stats
													items={[
														['Radio interior', fmt(ring.inside_radius)],
														['Radio exterior', fmt(ring.outside_radius)],
													]}
												/>

											</DetailRow>
										);
									})}
								</ul>
							</section>
						)}
					</>
				)}
			</div>
		</aside>
		{reading && <DescriptionModal {...reading} onClose={closeReading} />}
		</>
	);
}
