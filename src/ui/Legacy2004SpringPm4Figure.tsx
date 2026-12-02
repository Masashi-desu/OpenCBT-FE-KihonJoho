import { useId } from 'react';
import { mergeFigure, mergeSeries } from '../core/generators/legacy-2004-spring-pm-4';
import type { BookletFigureProps } from './booklet-figure-renderer-contract';

function Merge({caption,values}:BookletFigureProps){
  const id=useId(), series=mergeSeries(values[0]);
  return <figure className="source-figure managed-diagram">
    <div className="diagram-scroll" aria-label={caption} tabIndex={0}>
      <svg role="img" aria-labelledby={id+'-title'} aria-describedby={id+'-desc'} viewBox="0 0 676 277"
        style={{color:'var(--diagram-ink)',width:'calc(676px * var(--image-scale, 1))',maxWidth:'none',height:'auto'}}>
        <title id={id+'-title'}>{caption}</title><desc id={id+'-desc'}>{mergeFigure.alt(values)}</desc>
        <defs><marker id={id+'-arrow'} viewBox="0 0 10 8" refX={8} refY={4} markerWidth={7} markerHeight={6} orient="auto">
          <path d="M1 1l7 3-7 3" fill="none" stroke="currentColor"/></marker></defs>
        <g fill="currentColor" textAnchor="middle" fontSize={16}>
          {series.map((pass,stage)=>{
            const x=18+192*stage, height=28, group=2**stage;
            return <g key={stage}>
              <text x={x+26} y={22}>{stage?stage+'回目の併合':'入力データ'}</text>
              {pass.map((value,i)=><text key={i} x={x+26} y={48+height*i}>{value}</text>)}
              {Array.from({length:pass.length/group},(_,k)=><rect key={k} x={x} y={29+height*group*k}
                width={52} height={height*group-2} fill="none" stroke="currentColor"/>)}
              {stage<3&&Array.from({length:pass.length/(group*2)},(_,k)=>{
                const center=28+height*group*(2*k+1), half=height*group/2;
                return <g key={k} stroke="currentColor" fill="none">
                  <path d={'M'+(x+52)+' '+(center-half)+'h20v'+(2*half)+'h-20'}/>
                  <path d={'M'+(x+72)+' '+center+'h112'} markerEnd={'url(#'+id+'-arrow)'}/>
                </g>;
              })}
            </g>;
          })}
        </g>
      </svg>
    </div>
  </figure>;
}
export const spring2004Pm4FigureRenderer={profile:mergeFigure.profile,component:Merge};
