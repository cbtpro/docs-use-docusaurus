import React, {useState} from 'react';
import Link from '@docusaurus/Link';
import Cloud from './Cloud';
import Network from './Network';
import {categories, colors, terms, neighbors} from './data';
import styles from './styles.module.css';

export default function JargonExplorer() {
  const [selected, setSelected] = useState('');
  const term = terms.find(t => t.id === selected);
  const related = neighbors(selected);
  return <section className={styles.explorer} aria-label="黑话词云与关系图">
    <div className={styles.views}>
      <section className={styles.card} aria-label="3D 词云"><Cloud onSelect={setSelected} /></section>
      <section className={styles.card} aria-label="词条关系网"><Network selected={selected} onSelect={setSelected} /></section>
    </div>
    <div className={term ? styles.selection : styles.emptySelection} aria-live="polite" aria-atomic="true">
      {term ? <><button className={styles.clear} type="button" aria-label="清除词条选择" onClick={() => setSelected('')}>×</button><strong>{term.id}</strong> <Link to={`#${term.heading}`}>阅读解释与案例 →</Link>
        {related.length ? <ul>{related.map(item => <li key={item.id}><button type="button" onClick={() => setSelected(item.id)}>{item.id}</button>：{item.reason}</li>)}</ul>
          : <p>图中未标注这个词的直接关系，可以先阅读它的独立解释。</p>}</>
        : null}
    </div>
    <details><summary>词条列表与读图说明</summary>
      <div className={styles.legend}>{categories.map((name, i) => <span key={name}><i style={{background: colors[i]}} />{name}</span>)}</div>
      <p>拖动词云旋转，点词查看关系。关系网可以拖动节点和空白处，用右上角按钮缩放、复位。点选词条会放大到它及直接关联的词，清除选择或复位可回到总览。颜色对应文章分类；连线表示本文场景下的一种联系，不表示同义、因果或执行顺序。没有连线的词也完整保留，未连线不代表永远没有关系。词云大小和位置不代表使用频率。</p>
      <div className={styles.terms}>{terms.map(t => <button type="button" key={t.id} aria-pressed={selected === t.id} onClick={() => setSelected(t.id)}>{t.id}</button>)}</div>
    </details>
  </section>;
}
