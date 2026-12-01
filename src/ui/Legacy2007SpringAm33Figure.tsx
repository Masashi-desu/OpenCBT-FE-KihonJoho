import { useId } from 'react';
import type { BookletFigureProps } from './booklet-figure-renderer-contract';
import { spring2007AvailabilityFigure } from '../core/generators/legacy-2007-spring-am-33';

export function Legacy2007SpringAm33Figure({ caption, values }: BookletFigureProps) {
  const id = useId();
  const titleId = id + '-title';
  const descriptionId = id + '-description';
  const description = spring2007AvailabilityFigure.alt([...values]);

  return <figure className="managed-diagram source-figure"><div className="diagram-scroll" tabIndex={0} aria-label={caption}>
    <svg role="img" aria-labelledby={titleId} aria-describedby={descriptionId} viewBox="0 0 360 140"
      style={{ display: 'block', width: 'max(calc(360px * var(--image-scale, 1)), 100%)', height: 'auto', maxWidth: 'none' }}>
      <title id={titleId}>{caption}</title>
      <desc id={descriptionId}>{description}</desc>
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M8 70H35 M35 37V103 M35 37H62 M35 103H62 M116 37H143 M116 103H143 M143 37V103 M143 70H184 M184 37V103 M184 37H211 M184 103H211 M265 37H292 M265 103H292 M292 37V103 M292 70H342" />
      </g>
      {([['A', 62, 20], ['C', 62, 86], ['B', 211, 20], ['D', 211, 86]] as const).map(([label, x, y]) =>
        <g key={label}><rect x={x} y={y} width={54} height={34} fill="none" stroke="currentColor" strokeWidth={2} />
          <text x={x + 27} y={y + 23} textAnchor="middle" fill="currentColor">{label}</text></g>)}
    </svg>
  </div></figure>;
}
