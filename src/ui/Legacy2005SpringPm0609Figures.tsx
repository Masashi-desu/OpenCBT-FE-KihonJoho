import { Fragment, useId } from 'react';
import type { BookletFigureProps, BookletFigureRenderer } from './booklet-figure-renderer-contract';
import { description, formatCells, names, wordExamples, profile, stockCells, stockConditions, surveyConditions } from '../core/generators/legacy-2005-spring-pm-06-09-figures';
import { selectCase } from '../core/generators/legacy-2016-autumn-pm-09-13-support';

function Reflection({caption,values,name}:BookletFigureProps & {name:'8-example'|'8-directions'}) {
  const id=useId(), i=selectCase(values,4), example=name==='8-example';
  const x=example?147:207, y=example?82:77;
  const paths=example?['M147 82l58 58 79-79']:['M207 77l-53-53-31 31','M207 77l53-53 31 31','M207 77l-63 63-31-31','M207 77l63 63 31-31'];
  return <figure className="source-figure"><div className="diagram-scroll" tabIndex={0} aria-label={caption}>
    <svg viewBox="0 0 414 176" role="img" aria-labelledby={id+'-title'} aria-describedby={id+'-desc'}
      style={{color:'var(--diagram-ink)',width:'calc(414px * var(--image-scale, 1))',height:'auto'}}>
      <title id={id+'-title'}>{caption}</title><desc id={id+'-desc'}>{description(name,i)}</desc>
      <defs><marker id={id+'-tip'} viewBox="0 0 10 10" refX={8} refY={5} markerWidth={7} markerHeight={7} orient="auto">
        <path d="M1 1l7 4-7 4" fill="none" stroke="currentColor"/></marker></defs>
      <g stroke="currentColor" strokeWidth={1.4} fill="none">
        <rect x={77} y={24} width={260} height={116}/>
        {['M77 140V8','M77 140H365',...paths].map(d=><path key={d} d={d} markerEnd={'url(#'+id+'-tip)'}/>)}
        <circle cx={x} cy={y} r={3.5} fill="currentColor"/>
      </g>
      <g fill="currentColor" textAnchor="middle" fontSize={15}>
        <text x={68} y={12}>y</text><text x={365} y={160}>x</text><text x={49} y={157}>（0，0）</text>
        <text x={x+(example?-7:0)} y={y+(example?-12:21)}>{example?'点':'P'}</text>
        {!example&&['①','②','③','④'].map((label,k)=><text key={label} x={[113,301,123,281][k]} y={[46,46,113,113][k]}>{label}</text>)}
      </g>
    </svg></div></figure>;
}

function Words({caption,values}:BookletFigureProps) {
  const id=useId(), i=selectCase(values,4), words=wordExamples[i];
  let position=15;
  return <figure className="source-figure">
    <div className="diagram-scroll" tabIndex={0} aria-label={caption}>
      <svg viewBox="0 0 400 98" role="img" aria-labelledby={id+'-title'} aria-describedby={id+'-desc'}
        style={{color:'var(--diagram-ink)',width:'calc(400px * var(--image-scale, 1))',height:'auto'}}>
        <title id={id+'-title'}>{caption}</title><desc id={id+'-desc'}>{description('6-words',i)}</desc>
        <g fill="currentColor" stroke="none" aria-hidden="true">
          {words.map((word,k)=>{
            const x=position,w=word.length*12;
            position+=w+18;
            return <g key={k}>
              <text x={x} y={27} fontFamily="monospace" fontSize={19}>{word}</text>
              {k<words.length-1&&<text x={x+w+2} y={27}>△</text>}
              <path d={'M'+x+' 32v5h'+w+'v-5M'+(x+w/2)+' 39v16h'+(300-x-w/2)} fill="none" stroke="currentColor"/>
            </g>;
          })}
          <text x={306} y={60}>単語</text><text x={13} y={87}>△は空白を示す。</text>
        </g>
      </svg>
    </div>
  </figure>;
}

function SurveyForm({ caption, values, styleName }: BookletFigureProps & { styleName: '7-age-form' | '7-purpose-form' }) {
  const condition = selectCase(values, 4);
  const { ages, jobs, purposes, firstRow } = surveyConditions[condition];
  const age = styleName === '7-age-form';
  const titleLine = firstRow >= 6 ? 2 : 1;
  const headerLine = firstRow - 2;
  const rows = age ? ages.map(item => item.label) : jobs;
  const columns = [...(age ? jobs : purposes), '合計'];
  const rowSpanWidth = columns.length + 1;
  const showMargin = (line: number) => line + ' →';
  return <figure className="source-figure" data-cohort-figure={styleName}>
    <div className="table-scroll" role="region" aria-label={caption + 'の表示'} tabIndex={0}>
      <table aria-label={caption}>
        <thead>
          {Array.from({ length: headerLine - 1 }, (_, i) => {
            const line = i + 1;
            return <tr key={line} data-print-line={age ? line : undefined}>{age && <th scope="row">{showMargin(line)}</th>}
              <td colSpan={rowSpanWidth}>{line === titleLine ? caption : '\u00a0'}</td></tr>;
          })}
          <tr data-print-line={age ? headerLine : undefined}>
            {age && <th scope="col" aria-label="行番号">{showMargin(headerLine)}</th>}
            <th scope="col">{age ? '年代' : '職業'}</th>
            {columns.map(column => <th key={column} scope="col">{column}</th>)}
          </tr>
        </thead>
        <tbody>
          <tr data-print-line={age ? firstRow - 1 : undefined}>
            {age && <th scope="row">{showMargin(firstRow - 1)}</th>}<td colSpan={rowSpanWidth}>&nbsp;</td>
          </tr>
          {rows.map((row, i) => {
            const line = firstRow + i * 2;
            return <Fragment key={row}>
              <tr data-print-line={age ? line : undefined}>
                {age && <th scope="row">{showMargin(line)}</th>}
                <th scope="row">{row}</th>
                {columns.map(column => <td key={column}>{age ? 'zzz,zz9' : '\u00a0'}</td>)}
              </tr>
              {i + 1 < rows.length && <tr data-print-line={age ? line + 1 : undefined}>
                {age && <th scope="row">{showMargin(line + 1)}</th>}<td colSpan={rowSpanWidth}>&nbsp;</td></tr>}
            </Fragment>;
          })}
        </tbody>
      </table>
    </div>
  </figure>;
}

function WordRow({ cells, widths, start, y }: { cells: readonly (number | string)[]; widths: readonly number[]; start: number; y: number }) {
  return <g>{cells.map((cell, i) => {
    const x = start + widths.slice(0, i).reduce((sum, width) => sum + width, 0);
    const width = widths[i];
    return <g key={i}>
      <rect x={x} y={y} width={width} height={29} fill="none" stroke="currentColor" />
      <text x={x + width / 2} y={y + 19} textAnchor="middle">{cell}</text>
    </g>;
  })}</g>;
}

function Inventory({ caption, values, styleName }: BookletFigureProps & { styleName: '9-format' | '9-stock-example' }) {
  const condition = selectCase(values, 4);
  const example = styleName === '9-stock-example';
  const titleId = useId();
  const descriptionId = useId();
  const cells = example ? stockCells(condition) : formatCells;
  const widths = example ? cells.map(() => 35) : [36, 96, 82, 96, 82, 36, 96, 82];
  const width = 665;
  const height = example ? 143 : 58;
  return <figure className="managed-diagram source-figure" data-cohort-figure={styleName}>
    <div className="diagram-scroll" role="region" aria-label={caption + 'の表示'} tabIndex={0}>
      <svg role="img" aria-labelledby={titleId} aria-describedby={descriptionId}
        viewBox={'0 0 ' + width + ' ' + height} fontSize={14} fontFamily="inherit" fill="currentColor"
        style={{ display: 'block', width: 'calc(' + width + 'px * var(--image-scale, 1))',
          maxWidth: 'none', height: 'auto', marginInline: 'auto', color: 'var(--diagram-ink)' }}>
        <title id={titleId}>{caption}</title>
        <desc id={descriptionId}>{description(styleName, condition)}</desc>
        {example && <g>
          <text x={76} y={38}>GR1</text>
          <rect x={116} y={20} width={80} height={28} fill="none" stroke="currentColor" />
          <text x={180} y={38} textAnchor="end">{stockConditions[condition].key}</text>
          <path d="M42.5 113 V101 m-4 5 4 -5 4 5" stroke="currentColor" fill="none" />
          <text x={42.5} y={131} textAnchor="middle">（GR2）</text>
        </g>}
        <WordRow cells={cells} widths={widths} start={25} y={example ? 69 : 12} />
      </svg>
    </div>
    {!example && <figcaption>{caption}</figcaption>}
  </figure>;
}

export const legacy2005SpringPm0609FigureRenderers: readonly BookletFigureRenderer[] = names.map(name => ({
  profile: profile(name),
  component: (props: BookletFigureProps) => name === '8-example'||name==='8-directions' ? <Reflection {...props} name={name}/> : name === '6-words' ? <Words {...props}/> : name === '7-age-form' || name === '7-purpose-form'
    ? <SurveyForm {...props} styleName={name} /> : <Inventory {...props} styleName={name} />,
}));
