import { Reveal } from './Reveal';

/**
 * Numbered section heading: a mono index and label, a large title and an
 * optional intro. `align` is "left" or "center".
 */
export function SectionHeading({ index, eyebrow, title, intro, align = 'left', className = '' }) {
  const centred = align === 'center';
  return (
    <div className={`${centred ? 'mx-auto text-center' : ''} max-w-3xl ${className}`}>
      <Reveal>
        <p className={`eyebrow flex items-center gap-3 ${centred ? 'justify-center' : ''}`}>
          {index && <span className="text-signal-soft">{index}</span>}
          {index && <span aria-hidden className="h-px w-8 bg-line-strong" />}
          <span>{eyebrow}</span>
        </p>
      </Reveal>
      <Reveal delay={0.08}>
        <h2 className="display mt-5 text-4xl text-ink md:text-6xl">{title}</h2>
      </Reveal>
      {intro && (
        <Reveal delay={0.16}>
          <p className={`mt-6 text-lg leading-relaxed text-mute ${centred ? 'mx-auto' : ''} max-w-2xl`}>{intro}</p>
        </Reveal>
      )}
    </div>
  );
}
