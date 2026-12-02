import { useId, type ReactNode } from 'react';
import type { BookletFigureProps, BookletFigureRenderer } from './booklet-figure-renderer-contract';
import { profitInputs, profitProfile, spring2005SupplementFigures, structureProfile } from '../core/generators/legacy-2005-spring-am-supplement';

function Frame({ caption, alt, width, height, children }: { caption: string; alt: string; width: number; height: number; children: ReactNode }) {
  const id = useId();
  const titleId = id + '-title';
  const descriptionId = id + '-description';
  return <figure className="managed-diagram source-figure"><div className="diagram-scroll" tabIndex={0} aria-label={caption}>
    <svg role="img" aria-labelledby={titleId} aria-describedby={descriptionId} viewBox={`0 0 ${width} ${height}`}
      style={{display:'block',width:`max(calc(${width}px * var(--image-scale, 1)), 100%)`,maxWidth:'none',height:'auto'}}>
      <title id={titleId}>{caption}</title>
      <desc id={descriptionId}>{alt}</desc>
      {children}
    </svg>
  </div></figure>;
}
function Device({ x, y }: { x: number; y: number }) {
  return <g><rect x={x-14} y={y-11} width={28} height={22} fill="var(--surface)" stroke="currentColor" />
    <text x={x} y={y+4} textAnchor="middle" fill="currentColor">X</text></g>;
}
function TwoInParallel({ x, y }: { x: number; y: number }) {
  return <g><path d={`M${x-39} ${y}h9m0 -16v32m0 -32h60m0 32h-60m60 -32v32m0 -16h9`} fill="none" stroke="currentColor" />
    <Device x={x} y={y-16}/><Device x={x} y={y+16}/></g>;
}
function Structure({ caption, values }: BookletFigureProps) {
  const desc=spring2005SupplementFigures[0].alt(values), [i]=values;
  return <Frame caption={caption} alt={desc} width={220} height={145}>
    {i===0 && <><path d="M28 70H71 M149 70H192" stroke="currentColor"/><TwoInParallel x={110} y={70}/></>}
    {i===1 && <><path d="M12 72H45 M45 37V107 M45 37H71 M45 107H71 M149 37H175 M149 107H175 M175 37V107 M175 72H208" fill="none" stroke="currentColor"/>
      <TwoInParallel x={110} y={37}/><TwoInParallel x={110} y={107}/></>}
    {i===2 && <><path d="M12 70H42 M42 46V94 M42 46H178 M42 94H178 M178 46V94 M178 70H208" fill="none" stroke="currentColor"/>
      <Device x={78} y={46}/><Device x={142} y={46}/><Device x={78} y={94}/><Device x={142} y={94}/></>}
    {i===3 && <><path d="M9 70H23 M101 70H119 M197 70H212" fill="none" stroke="currentColor"/>
      <TwoInParallel x={62} y={70}/><TwoInParallel x={158} y={70}/></>}
  </Frame>;
}
function Profit({ caption, values }: BookletFigureProps) {
  const desc=spring2005SupplementFigures[1].alt(values), [fa,fb,point]=profitInputs[values[0]];
  return <Frame caption={caption} alt={desc} width={540} height={242}>
    {[fa,fb].map((fixed,i) => {
      const origin=44, bottom=197, scale=1.18, x=(v:number)=>origin+v*scale, y=(v:number)=>bottom-v*scale;
      return <g key={i} transform={`translate(${i*267} 0)`}>
        <g fill="none" stroke="currentColor">
          <path d={`M${x(0)} ${y(146)}V${y(0)}H${x(151)}`}/>
          <path d={`M${x(0)} ${y(0)}L${x(140)} ${y(140)} M${x(0)} ${y(fixed)}L${x(140)} ${y(fixed+140*(1-fixed/point))}`}/>
          <path strokeDasharray="3 2" d={`M${x(0)} ${y(point)}H${x(point)}V${y(0)}`}/>
          <circle cx={x(point)} cy={y(point)} r="2" fill="currentColor"/>
        </g>
        <g fill="currentColor" fontSize="12">
          <text x={x(67)} y="16">{i===0?'A社':'B社'}</text>
          <text x={origin-9} y={y(point)+4} textAnchor="end">{point}</text>
          <text x={origin-9} y={y(fixed)+4} textAnchor="end">{fixed}</text>
          <text x={origin-7} y={bottom+11} textAnchor="end">0</text>
          <text x={x(point)} y={bottom+15} textAnchor="middle">{point}</text>
          <text x={x(143)} y={bottom+30} textAnchor="end">売上高</text>
          <text x="2" y="34">収益・費用</text><text x={x(38)} y={y(point)-7}>損益分岐点</text>
        </g>
      </g>;
    })}
  </Frame>;
}
export const spring2005SupplementRenderers: readonly BookletFigureRenderer[] = [
  { profile: structureProfile, component: Structure }, { profile: profitProfile, component: Profit },
];
