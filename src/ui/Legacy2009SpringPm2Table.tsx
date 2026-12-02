import React from 'react';
import { spring2009Pm2Review, spring2009Pm2TableProfile } from '../core/generators/legacy-2009-spring-pm-2-model';

export function Legacy2009SpringPm2Table({ values, caption }: { values: number[]; caption: string }) {
  const { rows } = spring2009Pm2Review(values);
  return (
    <div className="diagram-scroll" tabIndex={0} aria-label={caption + '。幅が足りない場合は左右にスクロールできます。'}>
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">処理</th>
            <th scope="col">修正する前のコード</th>
            <th scope="col">レビュー指摘</th>
            <th scope="col">品質特性（副特性）</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.name}>
              <th scope="row">{row.name}</th>
              <td><pre><code>{row.code}</code></pre></td>
              <td><p>{row.comment}</p>{row.revision && <pre><code>{row.revision}</code></pre>}</td>
              <td>{row.quality}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const legacy2009SpringPm2TableRenderers = [{
  profile: spring2009Pm2TableProfile,
  component: Legacy2009SpringPm2Table,
}];
