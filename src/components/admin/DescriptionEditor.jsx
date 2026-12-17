'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as Icon from 'react-feather';
import toast from 'react-hot-toast';
import { BLOCK_TYPES, newBlock, toBlocks } from '../../lib/blocks';

const MAX_IMAGE_BYTES = 1024 * 1024;

const ICONS = {
	paragraph: Icon.AlignLeft,
	heading: Icon.Type,
	list: Icon.List,
	quote: Icon.MessageSquare,
	image: Icon.Image,
};

/** Textarea que crece con el contenido. */
function AutoTextarea({ value, onChange, inputRef, className = '', ...props }) {
	const ref = useRef(null);
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		el.style.height = 'auto';
		el.style.height = `${el.scrollHeight}px`;
	}, [value]);
	return (
		<textarea
			ref={(el) => {
				ref.current = el;
				if (inputRef) inputRef(el);
			}}
			rows={1}
			className={`ue-block__text ${className}`}
			value={value}
			onChange={(e) => onChange(e.target.value)}
			{...props}
		/>
	);
}

/** Menú para elegir el tipo de bloque. */
function TypeMenu({ onPick, query = '', className = '' }) {
	const q = query.toLowerCase();
	const types = BLOCK_TYPES.filter((t) => !q || t.label.toLowerCase().startsWith(q) || t.type.startsWith(q));
	if (!types.length) return null;
	return (
		<div className={`ue-block-menu ${className}`} role='menu'>
			{types.map(({ type, label }) => {
				const TypeIcon = ICONS[type];
				return (
					<button
						key={type}
						type='button'
						role='menuitem'
						onMouseDown={(e) => e.preventDefault()}
						onClick={() => onPick(type)}>
						<TypeIcon size={16} /> {label}
					</button>
				);
			})}
		</div>
	);
}

/** Insertador "+" entre bloques y al final. */
function Inserter({ onInsert, label, always }) {
	const [open, setOpen] = useState(false);
	return (
		<div className={`ue-inserter${always ? ' ue-inserter--end' : ''}${open ? ' is-open' : ''}`}>
			<button type='button' className='ue-inserter__btn' onClick={() => setOpen(!open)} aria-label={label} title={label}>
				<Icon.Plus size={14} /> {always && <span>{label}</span>}
			</button>
			{open && (
				<TypeMenu
					onPick={(type) => {
						setOpen(false);
						onInsert(type);
					}}
				/>
			)}
		</div>
	);
}

function ImageBlock({ block, onChange }) {
	const file = useRef(null);
	const [url, setUrl] = useState('');

	const upload = (e) => {
		const f = e.target.files?.[0];
		e.target.value = '';
		if (!f) return;
		if (!/^image\/(png|jpe?g|gif|webp)$/.test(f.type)) return toast.error('Usa una imagen PNG, JPG, GIF o WebP.');
		if (f.size > MAX_IMAGE_BYTES) return toast.error('La imagen supera 1 MB.');
		const reader = new FileReader();
		reader.onload = () => onChange({ src: reader.result });
		reader.readAsDataURL(f);
	};

	if (!block.src) {
		return (
			<div className='ue-block-image__empty'>
				<Icon.Image size={22} />
				<div className='ue-block-image__actions'>
					<button type='button' className='ue-btn ue-btn--ghost ue-btn--sm' onClick={() => file.current?.click()}>
						<Icon.Upload size={14} /> Subir imagen
					</button>
					<span className='ue-muted'>o</span>
					<input
						type='url'
						placeholder='Pega una URL https://…'
						value={url}
						onChange={(e) => setUrl(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === 'Enter') {
								e.preventDefault();
								if (url.startsWith('https://')) onChange({ src: url.trim() });
								else toast.error('La URL debe empezar por https://');
							}
						}}
					/>
				</div>
				<small className='ue-muted'>PNG, JPG, GIF o WebP de hasta 1 MB. Pulsa Enter para usar la URL.</small>
				<input ref={file} type='file' accept='image/png,image/jpeg,image/gif,image/webp' hidden onChange={upload} />
			</div>
		);
	}
	return (
		<figure className='ue-block-image'>
			{/* eslint-disable-next-line @next/next/no-img-element */}
			<img src={block.src} alt={block.alt || ''} />
			<input className='ue-block-image__caption' placeholder='Pie de imagen (opcional)' value={block.caption || ''} onChange={(e) => onChange({ caption: e.target.value })} maxLength={300} />
			<input className='ue-block-image__alt' placeholder='Texto alternativo para lectores de pantalla' value={block.alt || ''} onChange={(e) => onChange({ alt: e.target.value })} maxLength={300} />
		</figure>
	);
}

/**
 * Editor de descripción por bloques, al estilo Gutenberg:
 * Enter crea un párrafo nuevo, Retroceso en un bloque vacío lo borra,
 * "/" en un párrafo vacío abre el menú de bloques.
 */
export default function DescriptionEditor({ label = 'Descripción', value, onChange, errors = {} }) {
	const blocks = toBlocks(value);
	const refs = useRef({});
	const pendingFocus = useRef(null);

	useEffect(() => {
		const target = pendingFocus.current;
		if (!target) return;
		pendingFocus.current = null;
		const el = refs.current[target.key];
		if (el) {
			el.focus();
			const end = target.atStart ? 0 : el.value?.length ?? 0;
			try {
				el.setSelectionRange(end, end);
			} catch {
				/* inputs sin selección */
			}
		}
	});

	const commit = (next) => onChange(next);
	const update = (i, patch) => commit(blocks.map((b, j) => (j === i ? { ...b, ...patch } : b)));
	const insert = (i, type = 'paragraph') => {
		const next = [...blocks];
		next.splice(i, 0, newBlock(type));
		pendingFocus.current = { key: type === 'list' ? `${i}.0` : `${i}` };
		commit(next);
	};
	const remove = (i, focusPrev = false) => {
		if (focusPrev && i > 0) pendingFocus.current = { key: blocks[i - 1].type === 'list' ? `${i - 1}.${blocks[i - 1].items.length - 1}` : `${i - 1}` };
		commit(blocks.filter((_, j) => j !== i));
	};
	const move = (i, dir) => {
		const j = i + dir;
		if (j < 0 || j >= blocks.length) return;
		const next = [...blocks];
		[next[i], next[j]] = [next[j], next[i]];
		commit(next);
	};
	const convert = (i, type) => {
		const old = blocks[i];
		const raw = old.type === 'list' ? old.items.join('\n') : old.text || '';
		// Si se eligió con "/comando", el comando no forma parte del texto.
		const text = raw.startsWith('/') ? '' : raw;
		const block = newBlock(type);
		if (type === 'list') block.items = text ? text.split('\n') : [''];
		else if (type !== 'image') block.text = text;
		const next = [...blocks];
		next[i] = block;
		pendingFocus.current = { key: type === 'list' ? `${i}.0` : `${i}` };
		commit(next);
	};

	const textKeys = (i) => (e) => {
		const block = blocks[i];
		if (e.key === 'Enter' && !e.shiftKey && block.type !== 'quote') {
			e.preventDefault();
			insert(i + 1);
		} else if (e.key === 'Backspace' && !block.text && blocks.length > 0) {
			e.preventDefault();
			remove(i, true);
		}
	};

	const listKeys = (i, j) => (e) => {
		const items = blocks[i].items;
		if (e.key === 'Enter') {
			e.preventDefault();
			if (!items[j] && j === items.length - 1) {
				// Enter en el último elemento vacío: sale de la lista.
				const next = [...blocks];
				next[i] = { ...blocks[i], items: items.slice(0, -1) };
				next.splice(i + 1, 0, newBlock());
				pendingFocus.current = { key: `${i + 1}` };
				return commit(next.filter((b) => b.type !== 'list' || b.items.length));
			}
			const nextItems = [...items];
			nextItems.splice(j + 1, 0, '');
			pendingFocus.current = { key: `${i}.${j + 1}` };
			update(i, { items: nextItems });
		} else if (e.key === 'Backspace' && !items[j]) {
			e.preventDefault();
			if (items.length === 1) return remove(i, true);
			pendingFocus.current = { key: `${i}.${Math.max(0, j - 1)}` };
			update(i, { items: items.filter((_, k) => k !== j) });
		}
	};

	const errorEntries = Object.entries(errors);
	const blockError = (i) => errorEntries.find(([k]) => k === `${i}` || k.startsWith(`${i}.`))?.[1];
	const generalError = errors[''];

	return (
		<div className='ue-field ue-field--wide ue-blocks-field'>
			<span className='ue-field__label'>{label}</span>
			<div className={`ue-blocks${generalError ? ' has-error' : ''}`}>
				{blocks.length === 0 && (
					<div className='ue-blocks__empty'>
						<span className='ue-muted'>Sin descripción. Añade un bloque:</span>
						<TypeMenu className='ue-block-menu--inline' onPick={(type) => insert(0, type)} />
					</div>
				)}

				{blocks.map((block, i) => {
					const TypeIcon = ICONS[block.type] || Icon.AlignLeft;
					const error = blockError(i);
					return (
						<div key={i} className={`ue-block ue-block--${block.type}${error ? ' has-error' : ''}`}>
							{i > 0 && <Inserter onInsert={(type) => insert(i, type)} label='Insertar bloque aquí' />}

							<div className='ue-block__toolbar' role='toolbar' aria-label='Opciones del bloque'>
								<span className='ue-block__type' title={BLOCK_TYPES.find((t) => t.type === block.type)?.label}>
									<TypeIcon size={14} />
								</span>
								<select
									className='ue-block__convert'
									value={block.type}
									onChange={(e) => convert(i, e.target.value)}
									aria-label='Tipo de bloque'
									disabled={block.type === 'image'}>
									{BLOCK_TYPES.map((t) => (
										<option key={t.type} value={t.type} disabled={t.type === 'image' && block.type !== 'image'}>
											{t.label}
										</option>
									))}
								</select>
								{block.type === 'heading' && (
									<button type='button' className='ue-block__tool' onClick={() => update(i, { level: block.level === 3 ? 2 : 3 })} title='Cambiar nivel'>
										H{block.level === 3 ? 3 : 2}
									</button>
								)}
								{block.type === 'list' && (
									<button type='button' className='ue-block__tool' onClick={() => update(i, { ordered: !block.ordered })} title={block.ordered ? 'Lista con viñetas' : 'Lista numerada'}>
										{block.ordered ? '1.' : '•'}
									</button>
								)}
								<button type='button' className='ue-block__tool' onClick={() => move(i, -1)} disabled={i === 0} title='Subir' aria-label='Subir bloque'>
									<Icon.ChevronUp size={14} />
								</button>
								<button type='button' className='ue-block__tool' onClick={() => move(i, 1)} disabled={i === blocks.length - 1} title='Bajar' aria-label='Bajar bloque'>
									<Icon.ChevronDown size={14} />
								</button>
								<button type='button' className='ue-block__tool ue-block__tool--danger' onClick={() => remove(i)} title='Eliminar bloque' aria-label='Eliminar bloque'>
									<Icon.Trash2 size={14} />
								</button>
							</div>

							{block.type === 'paragraph' && (
								<div className='ue-block__slash'>
									<AutoTextarea
										inputRef={(el) => (refs.current[`${i}`] = el)}
										value={block.text}
										onChange={(text) => update(i, { text })}
										onKeyDown={textKeys(i)}
										placeholder='Escribe aquí o pulsa / para elegir un bloque'
										maxLength={4000}
									/>
									{block.text.startsWith('/') && <TypeMenu query={block.text.slice(1)} onPick={(type) => convert(i, type)} />}
								</div>
							)}

							{block.type === 'heading' && (
								<AutoTextarea
									inputRef={(el) => (refs.current[`${i}`] = el)}
									className={`ue-block__heading ue-block__heading--${block.level === 3 ? 3 : 2}`}
									value={block.text}
									onChange={(text) => update(i, { text: text.replace(/\n/g, ' ') })}
									onKeyDown={textKeys(i)}
									placeholder='Título'
									maxLength={300}
								/>
							)}

							{block.type === 'quote' && (
								<blockquote className='ue-block__quote'>
									<AutoTextarea
										inputRef={(el) => (refs.current[`${i}`] = el)}
										value={block.text}
										onChange={(text) => update(i, { text })}
										onKeyDown={textKeys(i)}
										placeholder='Cita'
										maxLength={4000}
									/>
									<input className='ue-block__cite' value={block.cite || ''} onChange={(e) => update(i, { cite: e.target.value })} placeholder='Autor o fuente (opcional)' maxLength={200} />
								</blockquote>
							)}

							{block.type === 'list' && (
								<ul className={`ue-block__list${block.ordered ? ' is-ordered' : ''}`}>
									{block.items.map((item, j) => (
										<li key={j}>
											<span className='ue-block__marker'>{block.ordered ? `${j + 1}.` : '•'}</span>
											<input
												ref={(el) => (refs.current[`${i}.${j}`] = el)}
												value={item}
												onChange={(e) => update(i, { items: block.items.map((x, k) => (k === j ? e.target.value : x)) })}
												onKeyDown={listKeys(i, j)}
												placeholder='Elemento de la lista'
												maxLength={500}
											/>
										</li>
									))}
								</ul>
							)}

							{block.type === 'image' && <ImageBlock block={block} onChange={(patch) => update(i, patch)} />}

							{error && <small className='ue-field__error'>{error}</small>}
						</div>
					);
				})}

				{blocks.length > 0 && <Inserter always onInsert={(type) => insert(blocks.length, type)} label='Añadir bloque' />}
			</div>
			{generalError && <small className='ue-field__error'>{generalError}</small>}
		</div>
	);
}
