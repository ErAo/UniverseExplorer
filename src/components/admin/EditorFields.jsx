'use client';

import { useId, useRef, useState } from 'react';
import * as Icon from 'react-feather';
import toast from 'react-hot-toast';
import { TEXTURES, MAX_UPLOAD_BYTES } from '../../lib/systemTemplates';

/** Campo numérico o de texto con etiqueta, ayuda y error. */
export function Field({ label, hint, error, type = 'number', value, onChange, unit, step = 'any', min = 0, max, wide }) {
	const id = useId();
	const handle = (e) => {
		const raw = e.target.value;
		onChange(type === 'number' ? (raw === '' ? '' : Number(raw)) : raw);
	};
	return (
		<div className={`ue-field${error ? ' has-error' : ''}${wide ? ' ue-field--wide' : ''}`}>
			<label htmlFor={id}>{label}</label>
			<div className='ue-field__control'>
				{type === 'textarea' ? (
					<textarea id={id} value={value ?? ''} onChange={handle} rows={2} maxLength={2000} />
				) : (
					<input id={id} type={type} value={value ?? ''} onChange={handle} step={type === 'number' ? step : undefined} min={type === 'number' ? min : undefined} max={max} />
				)}
				{unit && <span className='ue-field__unit'>{unit}</span>}
			</div>
			{error ? <small className='ue-field__error'>{error}</small> : hint && <small className='ue-field__hint'>{hint}</small>}
		</div>
	);
}

/** Selector de textura: las del sitio o una imagen propia. */
export function TexturePicker({ value, onChange, error }) {
	const input = useRef(null);
	const [open, setOpen] = useState(false);
	const isUpload = typeof value === 'string' && value.startsWith('data:');
	const current = TEXTURES.find((t) => t.src === value);

	const upload = (e) => {
		const file = e.target.files?.[0];
		e.target.value = '';
		if (!file) return;
		if (!/^image\/(png|jpe?g|gif|webp)$/.test(file.type)) return toast.error('Usa una imagen PNG, JPG, GIF o WebP.');
		if (file.size > MAX_UPLOAD_BYTES) return toast.error('La imagen supera 2 MB.');
		const reader = new FileReader();
		reader.onload = () => {
			onChange(reader.result);
			setOpen(false);
		};
		reader.readAsDataURL(file);
	};

	return (
		<div className={`ue-field ue-texture${error ? ' has-error' : ''}`}>
			<span className='ue-field__label'>Textura</span>
			<button type='button' className='ue-texture__current' onClick={() => setOpen(!open)} aria-expanded={open}>
				<span className='ue-texture__swatch' style={{ backgroundImage: value ? `url("${value}")` : undefined }} />
				<span>{current ? current.label : isUpload ? 'Imagen propia' : 'Elegir textura'}</span>
				<Icon.ChevronDown size={16} className={open ? 'is-open' : ''} />
			</button>
			{open && (
				<div className='ue-texture__menu'>
					{TEXTURES.map((t) => (
						<button
							key={t.src}
							type='button'
							className={`ue-texture__option${t.src === value ? ' is-selected' : ''}`}
							onClick={() => {
								onChange(t.src);
								setOpen(false);
							}}
							title={t.label}>
							<span className='ue-texture__swatch' style={{ backgroundImage: `url("${t.src}")` }} />
							<small>{t.label}</small>
						</button>
					))}
					<button type='button' className='ue-texture__option ue-texture__upload' onClick={() => input.current?.click()} title='Subir imagen'>
						<span className='ue-texture__swatch'>
							<Icon.Upload size={18} />
						</span>
						<small>Subir…</small>
					</button>
					<input ref={input} type='file' accept='image/png,image/jpeg,image/gif,image/webp' hidden onChange={upload} />
				</div>
			)}
			{error && <small className='ue-field__error'>{error}</small>}
		</div>
	);
}

/** Tarjeta plegable de un cuerpo celeste (estrella, planeta, luna…). */
export function BodyCard({ title, subtitle, texture, kind, onRemove, removeLabel, hasErrors, defaultOpen = false, children, level = 1 }) {
	const [open, setOpen] = useState(defaultOpen);
	const isOpen = open || hasErrors;
	return (
		<section className={`ue-body ue-body--l${level}${isOpen ? ' is-open' : ''}${hasErrors ? ' has-error' : ''}`}>
			<header className='ue-body__header'>
				<button type='button' className='ue-body__toggle' onClick={() => setOpen(!isOpen)} aria-expanded={isOpen}>
					{texture !== undefined ? (
						<span className='ue-body__sphere' style={{ backgroundImage: texture ? `url("${texture}")` : undefined }} />
					) : (
						<span className='ue-body__ring' />
					)}
					<span className='ue-body__titles'>
						<strong>{title || 'Sin nombre'}</strong>
						<small>
							{kind}
							{subtitle ? ` · ${subtitle}` : ''}
						</small>
					</span>
					{hasErrors && <Icon.AlertCircle size={16} className='ue-body__alert' />}
					<Icon.ChevronDown size={18} className='ue-body__chevron' />
				</button>
				{onRemove && (
					<button type='button' className='ue-icon-btn ue-icon-btn--danger' onClick={onRemove} title={removeLabel} aria-label={removeLabel}>
						<Icon.Trash2 size={16} />
					</button>
				)}
			</header>
			{isOpen && <div className='ue-body__content'>{children}</div>}
		</section>
	);
}

/** Lista con título y botón de añadir. */
export function Group({ title, icon: GroupIcon, count, addLabel, onAdd, children, empty }) {
	return (
		<div className='ue-group'>
			<div className='ue-group__header'>
				<h3>
					{GroupIcon && <GroupIcon size={16} />} {title} <span className='ue-badge'>{count}</span>
				</h3>
				{onAdd && (
					<button type='button' className='ue-btn ue-btn--ghost ue-btn--sm' onClick={onAdd}>
						<Icon.Plus size={15} /> {addLabel}
					</button>
				)}
			</div>
			{count === 0 && empty ? <p className='ue-group__empty'>{empty}</p> : children}
		</div>
	);
}
