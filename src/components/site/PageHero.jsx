import { ShaderBackdrop } from '@/components/scene/ShaderBackdrop';
import { Reveal } from './Reveal';

/**
 * The opening of an inner page: a WebGL backdrop, a mono eyebrow, a large
 * title and an intro, with a fade into the page below. `children` render
 * under the intro (buttons, stats). `backdrop` replaces the shader scene
 * with a page's own (it should fill its parent): beside the copy on wide
 * screens, and in a band above it on portrait ones, where the copy takes
 * the full width.
 */
export function PageHero({
  eyebrow,
  title,
  intro,
  scene = 'field',
  colors = { background: '#05060a', primary: '#8b5cf6', secondary: '#c4b5fd' },
  focus = [0.72, 0.5],
  backdrop,
  children,
  className = '',
}) {
  return (
    <section
      className={`relative isolate flex min-h-[78vh] items-end overflow-hidden pb-20 pt-40 md:min-h-[86vh] ${backdrop ? 'portrait:pt-[48vh]' : ''} ${className}`}
    >
      {backdrop ? (
        <div className="absolute inset-0 -z-10 portrait:bottom-auto portrait:h-[54vh] portrait:[mask-image:linear-gradient(to_bottom,black_70%,transparent)]">
          {backdrop}
        </div>
      ) : (
        <ShaderBackdrop scene={scene} colors={colors} focus={focus} className="absolute inset-0 -z-10" />
      )}
      <div
        aria-hidden
        className={`absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(5_6_10/0.82),rgb(5_6_10/0.35)_55%,transparent)] ${backdrop ? 'portrait:hidden' : ''}`}
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-void to-transparent" />
      <div className="mx-auto w-full max-w-7xl px-6 md:px-10">
        <Reveal>
          <p className="eyebrow flex items-center gap-3">
            <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-signal animate-signal" />
            {eyebrow}
          </p>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="display mt-6 max-w-5xl text-5xl text-ink sm:text-6xl md:text-8xl">{title}</h1>
        </Reveal>
        {intro && (
          <Reveal delay={0.16}>
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-mute md:text-xl">{intro}</p>
          </Reveal>
        )}
        {children && <Reveal delay={0.24}>{children}</Reveal>}
      </div>
    </section>
  );
}
