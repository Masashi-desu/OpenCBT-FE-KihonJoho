import { useId } from 'react';
import type { BookletFigureProps, BookletFigureRenderer } from './booklet-figure-renderer-contract';
import { circleSchematic } from '../core/generators/legacy-2004-spring-pm-6-figures';

function EnclosingCircle({ caption }: BookletFigureProps) {
  const id = useId();
  return <figure className="managed-diagram source-figure">
    <svg viewBox="0 0 320 216" role="img" data-source-figure={circleSchematic.profile}
      aria-labelledby={id+'-title'} aria-describedby={id+'-desc'}
      style={{width:'calc(320px * var(--image-scale, 1))',maxWidth:'100%',height:'auto',color:'var(--diagram-ink)'}}>
      <title id={id+'-title'}>{caption}</title>
      <desc id={id+'-desc'}>{circleSchematic.alt([0])}</desc>
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M30 12V188H305 M25 19L30 12 35 19 M298 183L305 188 298 193"/>
        <circle cx="170" cy="98" r="69"/>
        <path d="M170 98L239 98" strokeDasharray="4 3"/>
      </g>
      <g fill="currentColor" fontSize="12">
        <text x="12" y="207">(0, 0)</text><text x="12" y="16">y</text><text x="305" y="205">x</text>
        <circle cx="170" cy="98" r="3"/><text x="155" y="120">(cx, cy)</text><text x="205" y="91">r</text>
        <circle cx="170" cy="29" r="3"/><text x="178" y="25">(x1, y1)</text>
        <circle cx="239" cy="98" r="3"/><text x="246" y="103">(x2, y2)</text>
        <circle cx="170" cy="167" r="3"/><text x="177" y="174">(x3, y3)</text>
        <circle cx="149" cy="76" r="3"/><text x="94" y="72">(x4, y4)</text>
      </g>
    </svg>
  </figure>;
}

export const spring2004Pm6FigureRenderer: BookletFigureRenderer = {
  profile: circleSchematic.profile, component: EnclosingCircle,
};
