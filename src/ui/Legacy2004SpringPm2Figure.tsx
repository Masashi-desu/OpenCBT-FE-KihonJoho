import React, { useId } from 'react';
import { transactionBars, transactionFigure } from '../core/generators/legacy-2004-spring-pm-2-model';
import type { BookletFigureProps, BookletFigureRenderer } from './booklet-figure-renderer-contract';

function RecoveryTimeline({ values, caption }: BookletFigureProps) {
  const id = useId(), rows = transactionBars(values[0]);
  const x = (time: number) => 70 + time * 77;
  return <figure className="managed-diagram source-figure">
    <div className="diagram-scroll" tabIndex={0} aria-label={caption + '。左右にスクロールできます。'}>
      <svg viewBox="0 0 982 250" role="img" aria-labelledby={id+'-title'} aria-describedby={id+'-desc'}
        style={{ display: 'block', width: 'calc(982px * var(--image-scale, 1))', height: 'auto', color: 'var(--diagram-ink)' }}>
        <title id={id+'-title'}>{caption}</title><desc id={id+'-desc'}>{transactionFigure.alt(values)}</desc>
        <g aria-hidden="true" fill="currentColor" fontSize="14" textAnchor="middle">
          {[[0,'運用開始'],[4,'チェックポイント'],[10,'障害発生'],[11.1,'再起動']].map(([time,label]) =>
            <g key={label}><text x={x(Number(time))} y="20">{label}</text>
              <line x1={x(Number(time))} x2={x(Number(time))} y1="30" y2="223" stroke="currentColor" strokeDasharray="4 4"/></g>)}
          {rows.map((row,i) => { const y=61+i*48; return <g key={row.id}>
            <text x="26" y={y+4}>{row.id}</text>
            <line x1={x(row.start)} x2={x(row.end)} y1={y} y2={y} stroke="currentColor" strokeWidth="2"/>
            {row.operations.map(op => <g key={op.time}><circle cx={x(op.time)} cy={y} r="3"/>
              <text x={x(op.time)} y={y-9}>{op.label}</text></g>)}
            {row.committed && <path d={'M '+x(row.end)+' '+y+' l -5 9 h 10 z'}/>}
          </g>; })}
          <text x="900" y="242">時間 →</text>
        </g>
      </svg>
    </div><figcaption>{caption}</figcaption>
  </figure>;
}

export const recoveryTimelineRenderer: BookletFigureRenderer = {
  profile: transactionFigure.profile, component: RecoveryTimeline,
};
