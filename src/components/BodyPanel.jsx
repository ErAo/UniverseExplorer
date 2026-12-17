'use client';

import { useEffect, useState } from 'react';
import * as Icon from 'react-feather';
import DescriptionBlocks from './DescriptionBlocks';
import { hasContent } from '../lib/blocks';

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
function DetailRow({ title, subtitle, texture, ring, visible, onToggle, open, onOpen, children }) {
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
			{open && <div className='body-panel__row-detail'>{children}</div>}
		</li>
	);
}

export default function BodyPanel({ system, selection, onSelect, hidden, onToggle, onClose }) {
	const [showDescription, setShowDescription] = useState(false);
	const [openRow, setOpenRow] = useState(null);

	// Al cambiar de cuerpo se pliega todo.
	useEffect(() => {
		setShowDescription(false);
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

	return (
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
						<button type='button' className='body-panel__toggle' onClick={() => setShowDescription(!showDescription)} aria-expanded={showDescription}>
							<Icon.BookOpen size={15} /> {showDescription ? 'Ocultar descripción' : 'Mostrar descripción'}
						</button>
						{showDescription && <DescriptionBlocks value={body.description} className='body-panel__description' />}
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
												onOpen={() => toggleRow(key)}>
												<Stats
													items={[
														['Radio', fmt(layer.radius)],
														['Opacidad', fmt(layer.opacity)],
													]}
												/>
												<DescriptionBlocks value={layer.description} />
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
												onOpen={() => toggleRow(key)}>
												<Stats
													items={[
														['Radio interior', fmt(ring.inside_radius)],
														['Radio exterior', fmt(ring.outside_radius)],
													]}
												/>
												<DescriptionBlocks value={ring.description} />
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
	);
}
