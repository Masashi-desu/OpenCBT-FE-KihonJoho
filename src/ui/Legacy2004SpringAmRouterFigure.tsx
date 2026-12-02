import { useId } from 'react';
import { spring2004RouterFigure } from '../core/generators/legacy-2004-spring-am-supplement';
import type { BookletFigureProps } from './booklet-figure-renderer-contract';

export function Legacy2004SpringAmRouterFigure({ caption, values }: BookletFigureProps) {
  const id = useId();
  const titleId = id + '-title';
  const descriptionId = id + '-description';
  return <figure className="managed-diagram source-figure"><div className="diagram-scroll" tabIndex={0} aria-label={caption}>
    <svg role="img" aria-labelledby={titleId} aria-describedby={descriptionId} viewBox="0 0 460 225"
      style={{ display: 'block', width: 'max(calc(460px * var(--image-scale, 1)), 100%)', height: 'auto', maxWidth: 'none' }}>
      <title id={titleId}>{caption}</title>
      <desc id={descriptionId}>{spring2004RouterFigure.alt([...values])}</desc>
      <g fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M35 47H425 M35 181H425 M253 114H425 M91 32V47 M91 181V195 M198 47V95 M198 133V181 M309 47V58 M309 96V114 M372 114V134 M372 172V181" />
        <rect x={35} y={4} width={112} height={28} /><rect x={35} y={195} width={112} height={28} />
      </g>
      {([[91,47],[91,181],[198,47],[198,181],[309,47],[309,114],[372,114],[372,181]] as const).map(([x,y]) =>
        <rect key={x + ':' + y} x={x-3} y={y-2} width={6} height={4} fill="currentColor" />)}
      <g fill="currentColor" textAnchor="middle" fontSize={15}>
        <text x={91} y={24}>サーバ</text><text x={91} y={216}>クライアント</text>
        <text x={217} y={40}>LAN3</text><text x={217} y={175}>LAN1</text><text x={421} y={106}>LAN2</text>
      </g>
      {([['ルータ1',198,114],['ルータ2',372,153],['ルータ3',309,77]] as const).map(([label,x,y]) =>
        <g key={label}><ellipse cx={x} cy={y} rx={44} ry={19} fill="none" stroke="currentColor" strokeWidth={2} />
          <text x={x} y={y+5} textAnchor="middle" fill="currentColor" fontSize={14}>{label}</text></g>)}
    </svg>
  </div></figure>;
}
