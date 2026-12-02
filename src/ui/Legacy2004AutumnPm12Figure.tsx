import { useId } from 'react';
import type { BookletFigureProps } from './booklet-figure-renderer-contract';
import { phoneTimeline } from '../core/generators/legacy-2004-autumn-pm-12';
export function Legacy2004AutumnPm12Figure({caption,values}:BookletFigureProps) {
  const id=useId(), {rows,alt}=phoneTimeline.panel(values), x=(t:number)=>95+t;
  const y=(operator:number)=>operator===1?80:130;
  return <figure className="managed-diagram source-figure"><div className="diagram-scroll" tabIndex={0} aria-label={caption}>
    <svg role="img" aria-labelledby={id+'-title'} aria-describedby={id+'-desc'} data-source-figure={phoneTimeline.profile} viewBox="0 0 565 190" style={{width:'max(calc(490px * var(--image-scale, 1)), 100%)',height:'auto'}}>
      <title id={id+'-title'}>{caption}</title><desc id={id+'-desc'}>{alt}</desc><g fill="currentColor">
        <text x={5} y={25}>着信番号</text><text x={2} y={97}>担当者1</text><text x={2} y={147}>担当者2</text>
        {[0,60,120,180,240,300,360,420].map(t=><g key={t}><path d={'M'+x(t)+' 160v5'} stroke="currentColor"/>
          <text x={x(t)} y={183} textAnchor="middle">{t}</text></g>)}<text x={540} y={182}>秒</text>
      </g>
      <path d="M90 160H540" fill="none" stroke="currentColor"/>
      {rows.map(r=><g key={r.call} fill="currentColor">
        <text x={x(r.arrival)} y={26} textAnchor="middle">{r.call}</text>
        <path d={'M'+x(r.arrival)+' 33V'+(y(r.operator)-4)+'H'+x(r.start)}
          fill="none" stroke="currentColor" strokeDasharray="3 3"/>
        <rect x={x(r.start)} y={y(r.operator)} width={r.end-r.start} height={24} fill="none" stroke="currentColor"/>
        <text x={x((r.start+r.end)/2)} y={y(r.operator)+17} textAnchor="middle">{'通話'+r.call}</text>
        {r.start>r.arrival&&<text x={x(r.start)+4} y={y(r.operator)-9}>{'待ち'+(r.start-r.arrival)+'秒'}</text>}
      </g>)}
    </svg>
  </div><figcaption>{caption}</figcaption></figure>;
}
