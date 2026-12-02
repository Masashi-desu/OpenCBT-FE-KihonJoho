import { useId } from 'react';
import type { BookletFigureProps } from './booklet-figure-renderer-contract';
import { autumn2004Pm1Figure } from '../core/generators/legacy-2004-autumn-pm-1';

export function Legacy2004AutumnPm1Figure({caption,values}:BookletFigureProps) {
  const id=useId();
  return <figure className="managed-diagram source-figure"><div className="diagram-scroll" tabIndex={0} aria-label={caption}>
    <svg viewBox="0 0 450 170" role="img" aria-labelledby={id+'-title'} aria-describedby={id+'-desc'} data-source-figure={autumn2004Pm1Figure.profile} style={{width:'max(calc(380px * var(--image-scale, 1)), 100%)',height:'auto'}}>
      <title id={id+'-title'}>{caption}</title><desc id={id+'-desc'}>{autumn2004Pm1Figure.alt(values)}</desc>
      <g fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M217 28L132 58 M217 28L335 58 M132 93L68 123 M132 93L190 123 M335 93V123" />
        <ellipse cx={132} cy={76} rx={48} ry={17}/><ellipse cx={335} cy={76} rx={48} ry={17}/>
        {[68,190,335].map(x=><g key={x}><rect x={x-41} y={123} width={82} height={32} rx={8}/><path d={`M${x+32} 124q-8 15 0 30`}/></g>)}
      </g>
      <g fill="currentColor" textAnchor="middle">
        <text x={217} y={23}>ルートディレクトリ</text><text x={132} y={81}>dir1</text><text x={335} y={81}>dir2</text>
        {[68,190,335].map((x,i)=><text key={x} x={x-3} y={145}>{'file'+(i+1)}</text>)}
      </g>
    </svg>
  </div><figcaption>{caption}</figcaption></figure>;
}
