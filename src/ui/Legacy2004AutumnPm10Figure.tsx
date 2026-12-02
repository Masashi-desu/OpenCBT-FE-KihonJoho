import { useId } from 'react';
import type { BookletFigureProps } from './booklet-figure-renderer-contract';
import { drawingPanel, penDrawing } from '../core/generators/legacy-2004-autumn-pm-10';

export function Legacy2004AutumnPm10Figure({values,caption}:BookletFigureProps) {
  const id=useId(), form=drawingPanel(values);
  const rows=form ? Array.from({length:form.squares+1},(_,i)=>i) : [];
  return <figure className="managed-diagram source-figure"><div className="diagram-scroll" tabIndex={0} aria-label={caption}>
    <svg viewBox="0 0 510 250" role="img" aria-labelledby={id+'-title'} aria-describedby={id+'-desc'} data-source-figure={penDrawing.profile}
      style={{width:'max(calc(390px * var(--image-scale, 1)), 100%)',height:'auto'}}>
      <title id={id+'-title'}>{caption}</title><desc id={id+'-desc'}>{penDrawing.alt(values)}</desc>
      {form ? <g>
        <g stroke="currentColor" strokeWidth={2} fill="none">
          <rect x={185} y={25} width={42} height={42*form.squares}/>
          {rows.map(i=><path key={i} d={'M185 '+(25+42*i)+'h42'}/>)}
        </g>
        <path fill="currentColor" d="M227 17l-5 10h10z"/>
        <g fill="currentColor">{rows.map(i=>{
          const y=300-(form.squares-i)*form.size;
          return <g key={i}><text x={174} y={30+42*i} textAnchor="end">{'('+(400-form.size)+', '+y+')'}</text>
            <text x={237} y={30+42*i}>{'(400, '+y+')'}</text></g>;
        })}</g>
      </g> : <g>
        <g fill="none" stroke="currentColor" strokeWidth={2}>
          <rect x={90} y={32} width={260} height={165}/>
          <path d="M80 32H410l-9 -4m9 4-9 4 M90 24V233l-4 -9m4 9 4 -9 M220 75v54m-24 -28h48"/>
        </g>
        <path fill="currentColor" d="M220 71l-5 11h10z"/><g fill="currentColor">
          <text x={42} y={26}>(0, 0)</text><text x={323} y={26}>(799, 0)</text><text x={415} y={36}>x</text>
          <text x={17} y={205}>(0, 599)</text><text x={311} y={217}>(799, 599)</text><text x={99} y={236}>y</text>
          <text x={220} y={66} textAnchor="middle">上</text><text x={177} y={105}>左</text><text x={250} y={105}>右</text>
          <text x={220} y={146} textAnchor="middle">下</text><text x={235} y={127}>(400, 300)</text>
        </g>
      </g>}
    </svg>
  </div><figcaption>{caption}</figcaption></figure>;
}
