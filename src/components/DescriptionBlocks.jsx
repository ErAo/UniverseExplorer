import { toBlocks } from '../lib/blocks';

/** Muestra una descripción por bloques. El texto se escapa (no se interpreta HTML). */
export default function DescriptionBlocks({ value, className = '' }) {
	const blocks = toBlocks(value);
	if (!blocks.length) return null;
	return (
		<div className={`description-blocks ${className}`}>
			{blocks.map((block, i) => {
				switch (block.type) {
					case 'heading':
						return block.level === 3 ? <h4 key={i}>{block.text}</h4> : <h3 key={i}>{block.text}</h3>;
					case 'list': {
						const items = (block.items || []).filter((item) => item.trim());
						const List = block.ordered ? 'ol' : 'ul';
						return (
							<List key={i}>
								{items.map((item, j) => (
									<li key={j}>{item}</li>
								))}
							</List>
						);
					}
					case 'quote':
						return (
							<blockquote key={i}>
								<p>{block.text}</p>
								{block.cite && <cite>— {block.cite}</cite>}
							</blockquote>
						);
					case 'image':
						return block.src ? (
							<figure key={i}>
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img src={block.src} alt={block.alt || ''} loading='lazy' />
								{block.caption && <figcaption>{block.caption}</figcaption>}
							</figure>
						) : null;
					default:
						return block.text ? <p key={i}>{block.text}</p> : null;
				}
			})}
		</div>
	);
}
