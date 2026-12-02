import { useId, type ReactNode } from 'react';
import type { BookletFigureProps, BookletFigureRenderer } from './booklet-figure-renderer-contract';
import { routeFigure, fareFigure } from '../core/generators/legacy-2005-spring-pm-10';
import { numberFormatsFigure, registerWordsFigure } from '../core/generators/legacy-2005-spring-pm-13';

type SceneProps = { caption: string; alt: string; width: number; height: number; children: ReactNode };

function Scene({ caption, alt, width, height, children }: SceneProps) {
  const id = useId();
  return <figure className="managed-diagram source-figure">
    <div className="diagram-scroll" tabIndex={0} aria-label={caption + 'の表示'}>
      <svg role="img" aria-labelledby={id + '-title'} aria-describedby={id + '-desc'}
        viewBox={'0 0 ' + width + ' ' + height}
        style={{ display: 'block', width: 'calc(' + width + 'px * var(--image-scale, 1))',
          height: 'auto', maxWidth: 'none', color: 'var(--diagram-ink)' }}>
        <title id={id + '-title'}>{caption}</title>
        <desc id={id + '-desc'}>{alt}</desc>
        <g fill="currentColor" fontSize="15">{children}</g>
      </svg>
    </div>
    <figcaption>{caption}</figcaption>
  </figure>;
}

const wordWidth = 36;
function WordCells({ x, y, cells }: { x: number; y: number; cells: readonly string[] }) {
  return <g>
    <rect x={x} y={y} width={cells.length * wordWidth} height="29" fill="none" stroke="currentColor"/>
    {cells.map((word, index) => {
      const left = x + index * wordWidth;
      return <g key={index}>
        {index > 0 && <path d={'M ' + left + ' ' + y + ' v 29'} stroke="currentColor"/>}
        <text x={left + wordWidth / 2} y={y + 20} textAnchor="middle" fontFamily="monospace">{word}</text>
      </g>;
    })}
  </g>;
}

function Format({ caption, values }: BookletFigureProps) {
  const { layouts, alt } = numberFormatsFigure.panel(values);
  return <Scene caption={caption} alt={alt} width={592} height={150}>
    {layouts.map((cells, row) => {
      const x = row === 0 ? 15 : 322, left = x + wordWidth, right = x + cells.length * wordWidth;
      const middle = (left + right) / 2;
      const bracket = 'M ' + left + ' 47 q 3 10 13 10 H ' + (middle - 8) + ' q 6 0 8 7 q 2 -7 8 -7 H ' + (right - 13) + ' q 10 0 13 -10';
      return <g key={row}>
        <WordCells x={x} y={13} cells={cells}/>
        <path d={bracket} fill="none" stroke="currentColor"/>
        <text x={middle} y="81" textAnchor="middle">N文字</text>
      </g>;
    })}
    <text x="280" y="35">又は</text>
    <text x="344" y="104">N：文字数（N＞0）</text>
    <text x="344" y="124">−：負符号</text>
    <text x="344" y="144">x：数字</text>
  </Scene>;
}

function Argument({ caption, values }: BookletFigureProps) {
  const { length, digits, alt } = registerWordsFigure.panel(values);
  return <Scene caption={caption} alt={alt} width={281} height={98}>
    <WordCells x={27} y={14} cells={[String(length), ...digits.map(digit => "'" + digit + "'")]}/>
    <path d="M 45 65 V 46 M 40 51 L 45 46 L 50 51" fill="none" stroke="currentColor"/>
    <text x="45" y="86" textAnchor="middle">（GR1）</text>
  </Scene>;
}

function RailRoute({caption,values}:BookletFigureProps) {
  const stations=['駅0','駅1','駅2','駅num−2','駅num−1'], positions=[20,141,262,456,601];
  return <Scene caption={caption} alt={routeFigure.alt(values)} width={735} height={131}>
    <path d="M36 48H360m35 0h240" fill="none" stroke="currentColor"/><text x={363} y={51}>…</text>
    {stations.map((name,i)=><g key={name}>
      <rect x={positions[i]} y={21} width={104} height={51} fill="var(--diagram-surface)" stroke="currentColor"/>
      <text x={positions[i]+52} y={i===0||i===4?41:51} textAnchor="middle">{name}</text>
      {(i===0||i===4)&&<text x={positions[i]+52} y={60} textAnchor="middle">{i===0?'（始発駅）':'（終着駅）'}</text>}
    </g>)}
    {[[0,1,'0'],[1,2,'1'],[3,4,'num−2']].map(([a,b,label])=>{
      const start=positions[Number(a)]+52,end=positions[Number(b)]+52;
      return <g key={label}><path d={'M'+start+' 73v18h'+(end-start)+'v-18'} fill="none" stroke="currentColor"/>
        <text x={(start+end)/2} y={116} textAnchor="middle">{'dist_list['+label+']'}</text></g>;
    })}
  </Scene>;
}
function RailTariff({caption,values}:BookletFigureProps) {
  const {first,second,alt}=fareFigure.panel(values);
  const marks=[0,5,10,15,20,30,40,90,100], xs=[88,125,162,199,236,313,390,460,537];
  const ys=[270,240,210,180,150,112,74,36];
  const amounts=[0,first,2*first,3*first,4*first,4*first+second,4*first+2*second,4*first+8*second];
  const steps=[[0,1,1],[1,2,2],[2,3,3],[3,4,4],[4,5,5],[5,6,6],[7,8,7]];
  return <Scene caption={caption} alt={alt} width={740} height={357}>
    <g fill="none" stroke="currentColor"><path d="M88 12V270H592"/>
      <path d="M84 18l4-6 4 6m494 248 6 4-6 4"/>
      <path d="M236 150v120m301-234v234M88 150h148M88 36h449" strokeDasharray="4 3"/>
    </g>
    <text x={22} y={17}>運賃（円）</text><text x={600} y={274}>距離（km）</text>
    {amounts.slice(1).map((v,i)=><text key={v} x={76} y={ys[i+1]+5} textAnchor="end">{v.toLocaleString('ja-JP')}</text>)}
    {marks.map((v,i)=><text key={v} x={xs[i]} y={292} textAnchor="middle">{v}</text>)}
    {steps.map(([a,b,k])=><g key={a}><path d={'M'+xs[a]+' '+ys[k]+'H'+xs[b]} fill="none" stroke="currentColor"/>
      <circle cx={xs[a]} cy={ys[k]} r={3.3} fill="var(--diagram-surface)" stroke="currentColor"/>
      <circle cx={xs[b]} cy={ys[k]} r={3.3}/></g>)}
    <text x={416} y={277}>∿</text><text x={80} y={61}>∿</text>
    <text x={90} y={320}>{'区間［0］　5 kmごとに'+first+'円（上限20 km）'}</text>
    <text x={90} y={342}>{'区間［1］　10 kmごとに'+second+'円（上限100 km）'}</text>
  </Scene>;
}

export const legacy2005SpringPm1013FigureRenderers: readonly BookletFigureRenderer[] = [
  { profile: numberFormatsFigure.profile, component: Format },
  { profile: registerWordsFigure.profile, component: Argument },
  {profile:routeFigure.profile,component:RailRoute},{profile:fareFigure.profile,component:RailTariff},
];
