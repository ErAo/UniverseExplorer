'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as Icon from 'react-feather';
import toast from 'react-hot-toast';
import SolarSystem from '../components/SolarSystem';
import { BodyCard, Field, Group, TexturePicker } from '../components/admin/EditorFields';
import DescriptionEditor from '../components/admin/DescriptionEditor';
import { api, describeError } from '../lib/api';
import { getIn, newLayer, newMoon, newPlanet, newRing, newStar, newSystem, setIn, stripMeta, withNames } from '../lib/systemTemplates';

/** Editor de un sistema solar (nuevo si no hay `model`). */
export default function SolarSystemLayout({ model }) {
	const router = useRouter();
	const [id, setId] = useState(model || null);
	const [system, setSystem] = useState(model ? null : newSystem);
	const [savedSnapshot, setSavedSnapshot] = useState(null);
	const [errors, setErrors] = useState({});
	const [saving, setSaving] = useState(false);
	const [preview, setPreview] = useState(null);
	const [loadError, setLoadError] = useState(null);

	useEffect(() => {
		if (!model) return;
		api(`/systems/${encodeURIComponent(model)}`)
			.then((data) => {
				const clean = stripMeta(data);
				setSystem(clean);
				setSavedSnapshot(JSON.stringify(clean));
			})
			.catch((err) => setLoadError(err.status === 404 ? 'Este sistema no existe o fue eliminado.' : err.message));
	}, [model]);

	const dirty = useMemo(() => system && JSON.stringify(system) !== savedSnapshot, [system, savedSnapshot]);

	// Aviso al salir con cambios sin guardar.
	useEffect(() => {
		if (!dirty) return;
		const warn = (e) => {
			e.preventDefault();
			e.returnValue = '';
		};
		window.addEventListener('beforeunload', warn);
		return () => window.removeEventListener('beforeunload', warn);
	}, [dirty]);

	const update = useCallback((path, value) => {
		setSystem((s) => setIn(s, path, value));
		const key = path.join('.');
		setErrors((e) => {
			if (!e[key]) return e;
			const { [key]: _removed, ...rest } = e;
			return rest;
		});
	}, []);

	const add = (path, item) => update(path, [...(getIn(system, path) || []), item]);
	const remove = (path, index, label) => {
		if (!window.confirm(`¿Quitar "${label}"?`)) return;
		const list = getIn(system, path) || [];
		update(
			path,
			list.filter((_, i) => i !== index)
		);
		setErrors({});
	};

	const save = useCallback(async () => {
		if (saving || !system) return;
		setSaving(true);
		const body = withNames(system);
		try {
			const saved = id ? await api(`/systems/${id}`, { method: 'PUT', body }) : await api('/systems', { method: 'POST', body });
			const clean = stripMeta(saved);
			setSystem(clean);
			setSavedSnapshot(JSON.stringify(clean));
			setErrors({});
			toast.success('Cambios guardados');
			if (!id) {
				setId(saved._id);
				router.replace(`/dashboard/model/edit/?id=${saved._id}`);
			}
		} catch (err) {
			setErrors(err.errors || {});
			toast.error(err.errors ? 'Revisa los campos marcados en rojo' : describeError(err), { duration: 5000 });
		} finally {
			setSaving(false);
		}
	}, [saving, system, id, router]);

	// Ctrl/Cmd + S para guardar.
	const saveRef = useRef(save);
	saveRef.current = save;
	useEffect(() => {
		const onKey = (e) => {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
				e.preventDefault();
				saveRef.current();
			}
			if (e.key === 'Escape') setPreview(null);
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);

	if (loadError) {
		return (
			<div className='ue-empty'>
				<Icon.AlertTriangle size={36} />
				<h2>{loadError}</h2>
				<Link href='/dashboard/' className='ue-btn ue-btn--ghost'>
					Volver a mis sistemas
				</Link>
			</div>
		);
	}
	if (!system) {
		return (
			<div className='ue-empty'>
				<span className='ue-spinner' />
				Cargando sistema…
			</div>
		);
	}

	const err = (path) => errors[path.join('.')];
	const hasErrors = (path) => {
		const prefix = path.join('.') + '.';
		return Object.keys(errors).some((k) => k.startsWith(prefix));
	};
	const num = (path, label, props = {}) => <Field label={label} value={getIn(system, path)} onChange={(v) => update(path, v)} error={err(path)} {...props} />;
	const text = (path, label, props = {}) => <Field type='text' label={label} value={getIn(system, path)} onChange={(v) => update(path, v)} error={err(path)} {...props} />;
	const texture = (path) => <TexturePicker value={getIn(system, [...path, 'texture'])} onChange={(v) => update([...path, 'texture'], v)} error={err([...path, 'texture'])} />;
	// Errores de la descripción relativos al bloque: { '': general, '2.text': … }
	const descriptionErrors = (path) => {
		const prefix = [...path, 'description'].join('.');
		const out = {};
		for (const [key, message] of Object.entries(errors)) {
			if (key === prefix) out[''] = message;
			else if (key.startsWith(prefix + '.')) out[key.slice(prefix.length + 1)] = message;
		}
		return out;
	};
	const description = (path) => (
		<DescriptionEditor
			value={getIn(system, [...path, 'description'])}
			onChange={(v) => {
				setSystem((s) => setIn(s, [...path, 'description'], v));
				const prefix = [...path, 'description'].join('.');
				setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== prefix && !k.startsWith(prefix + '.'))));
			}}
			errors={descriptionErrors(path)}
		/>
	);

	const status = saving ? 'Guardando…' : dirty ? (id ? 'Cambios sin guardar' : 'Sin guardar todavía') : 'Todo guardado';

	return (
		<div className='ue-editor'>
			<div className='ue-toolbar'>
				<Link href='/dashboard/' className='ue-icon-btn' title='Volver a mis sistemas' aria-label='Volver a mis sistemas'>
					<Icon.ArrowLeft size={18} />
				</Link>
				<input
					className={`ue-toolbar__title${err(['display_name']) ? ' has-error' : ''}`}
					value={system.display_name ?? ''}
					onChange={(e) => update(['display_name'], e.target.value)}
					placeholder='Nombre del sistema'
					aria-label='Nombre del sistema'
					maxLength={150}
				/>
				<span className={`ue-status${dirty ? ' is-dirty' : ''}`}>
					<span className='ue-status__dot' /> {status}
				</span>
				<div className='ue-toolbar__actions'>
					{id && (
						<a href={`/model/?id=${id}`} target='_blank' rel='noreferrer' className='ue-icon-btn' title='Abrir enlace público' aria-label='Abrir enlace público'>
							<Icon.ExternalLink size={18} />
						</a>
					)}
					<button type='button' className='ue-btn ue-btn--ghost' onClick={() => setPreview(withNames(system))}>
						<Icon.Eye size={16} /> Vista previa
					</button>
					<button type='button' className='ue-btn ue-btn--primary' onClick={save} disabled={saving || (!dirty && !!id)} title='Ctrl + S'>
						<Icon.Save size={16} /> {saving ? 'Guardando…' : 'Guardar'}
					</button>
				</div>
			</div>

			<Group title='Estrellas' icon={Icon.Sun} count={system.stars?.length ?? 0} addLabel='Añadir estrella' onAdd={() => add(['stars'], newStar())}>
				{system.stars?.map((star, i) => {
					const p = ['stars', i];
					return (
						<BodyCard
							key={i}
							kind={i === 0 ? 'Estrella principal' : 'Estrella'}
							title={star.display_name}
							subtitle={`radio ${star.radius}`}
							texture={star.texture}
							defaultOpen={false}
							hasErrors={hasErrors(p)}
							onRemove={system.stars.length > 1 ? () => remove(['stars'], i, star.display_name) : undefined}
							removeLabel='Quitar estrella'>
							<div className='ue-fields'>
								{text([...p, 'display_name'], 'Nombre')}
								{texture(p)}
								{num([...p, 'radius'], 'Radio', { hint: 'Tamaño de la esfera' })}
								{num([...p, 'speed'], 'Velocidad de giro', { hint: 'Multiplicador; 1 = normal' })}
								{description(p)}
							</div>
						</BodyCard>
					);
				})}
			</Group>

			<Group
				title='Planetas'
				icon={Icon.Globe}
				count={system.planets?.length ?? 0}
				addLabel='Añadir planeta'
				onAdd={() => add(['planets'], newPlanet(system.planets))}
				empty='Este sistema todavía no tiene planetas.'>
				{system.planets?.map((planet, i) => {
					const p = ['planets', i];
					return (
						<BodyCard
							key={i}
							kind='Planeta'
							title={planet.display_name}
							subtitle={`a ${planet.distance} del centro · ${planet.moons?.length ?? 0} lunas`}
							texture={planet.texture}
							defaultOpen={system.planets.length === 1}
							hasErrors={hasErrors(p)}
							onRemove={() => remove(['planets'], i, planet.display_name)}
							removeLabel='Quitar planeta'>
							<div className='ue-fields'>
								{text([...p, 'display_name'], 'Nombre')}
								{texture(p)}
								{num([...p, 'radius'], 'Radio', { hint: 'La Tierra del ejemplo mide 5' })}
								{num([...p, 'distance'], 'Distancia al centro', { hint: 'Debe ser mayor que el radio de la estrella' })}
								{num([...p, 'year'], 'Duración del año', { unit: 'días', min: 0.01 })}
								{num([...p, 'day'], 'Duración del día', { unit: 'horas', min: 0.01 })}
								{num([...p, 'orbit_speed'], 'Velocidad de la órbita', { hint: 'Multiplicador de la animación' })}
								{num([...p, 'rotation_speed'], 'Velocidad de rotación', { hint: 'Multiplicador de la animación' })}
								{description(p)}
							</div>

							<Group title='Lunas' icon={Icon.Moon} count={planet.moons?.length ?? 0} addLabel='Añadir luna' onAdd={() => add([...p, 'moons'], newMoon(planet))}>
								{planet.moons?.map((moon, j) => {
									const mp = [...p, 'moons', j];
									return (
										<BodyCard
											key={j}
											level={2}
											kind='Luna'
											title={moon.display_name}
											subtitle={`a ${moon.distance} del planeta`}
											texture={moon.texture}
											hasErrors={hasErrors(mp)}
											onRemove={() => remove([...p, 'moons'], j, moon.display_name)}
											removeLabel='Quitar luna'>
											<div className='ue-fields'>
												{text([...mp, 'display_name'], 'Nombre')}
												{texture(mp)}
												{num([...mp, 'radius'], 'Radio')}
												{num([...mp, 'distance'], 'Distancia al planeta')}
												{num([...mp, 'year'], 'Duración de la órbita', { unit: 'días', min: 0.01 })}
												{num([...mp, 'day'], 'Duración del día', { unit: 'horas', min: 0.01 })}
												{num([...mp, 'orbit_speed'], 'Velocidad de la órbita', { hint: 'Multiplicador' })}
												{num([...mp, 'rotation_speed'], 'Velocidad de rotación', { hint: 'Multiplicador' })}
												{description(mp)}
											</div>
										</BodyCard>
									);
								})}
							</Group>

							<Group title='Capas' icon={Icon.Layers} count={planet.layers?.length ?? 0} addLabel='Añadir capa' onAdd={() => add([...p, 'layers'], newLayer(planet))}>
								{planet.layers?.map((layer, j) => {
									const lp = [...p, 'layers', j];
									return (
										<BodyCard
											key={j}
											level={2}
											kind='Capa (nubes, atmósfera…)'
											title={layer.display_name}
											subtitle={`opacidad ${layer.opacity}`}
											texture={layer.texture}
											hasErrors={hasErrors(lp)}
											onRemove={() => remove([...p, 'layers'], j, layer.display_name)}
											removeLabel='Quitar capa'>
											<div className='ue-fields'>
												{text([...lp, 'display_name'], 'Nombre')}
												{texture(lp)}
												{num([...lp, 'radius'], 'Radio', { hint: 'Un poco mayor que el del planeta' })}
												{num([...lp, 'opacity'], 'Opacidad', { hint: 'De 0 (invisible) a 1', step: 0.05, max: 1 })}
												{num([...lp, 'rotation_speed'], 'Velocidad de rotación', { hint: 'Multiplicador' })}
												{description(lp)}
											</div>
										</BodyCard>
									);
								})}
							</Group>

							<Group title='Anillos' icon={Icon.Disc} count={planet.rings?.length ?? 0} addLabel='Añadir anillo' onAdd={() => add([...p, 'rings'], newRing(planet))}>
								{planet.rings?.map((ring, j) => {
									const rp = [...p, 'rings', j];
									return (
										<BodyCard
											key={j}
											level={2}
											kind='Anillo'
											title={ring.display_name}
											subtitle={`${ring.inside_radius}–${ring.outside_radius}`}
											hasErrors={hasErrors(rp)}
											onRemove={() => remove([...p, 'rings'], j, ring.display_name)}
											removeLabel='Quitar anillo'>
											<div className='ue-fields'>
												{text([...rp, 'display_name'], 'Nombre')}
												{num([...rp, 'segments'], 'Segmentos', { hint: 'Más segmentos, borde más suave', step: 1, min: 3 })}
												{num([...rp, 'inside_radius'], 'Radio interior')}
												{num([...rp, 'outside_radius'], 'Radio exterior')}
												{description(rp)}
											</div>
										</BodyCard>
									);
								})}
							</Group>
						</BodyCard>
					);
				})}
			</Group>

			{preview && (
				<div className='ue-preview' role='dialog' aria-modal='true' aria-label='Vista previa'>
					<div className='ue-preview__bar'>
						<strong>Vista previa · {preview.display_name}</strong>
						<span className='ue-muted'>Arrastra para girar · rueda para acercar · Esc para cerrar</span>
						<button type='button' className='ue-icon-btn' onClick={() => setPreview(null)} aria-label='Cerrar vista previa'>
							<Icon.X size={20} />
						</button>
					</div>
					<div className='ue-preview__canvas'>
						<SolarSystem solarSystemDB={preview} />
					</div>
				</div>
			)}
		</div>
	);
}
