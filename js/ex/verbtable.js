// Unregelmäßige Verben: Simple Past und Past Participle eintragen
import { esc } from '../util.js';
import { same } from '../check.js';
import { makeCard } from './card.js';

// {title, verbs:[{base, past, pp, de}]}  – "was/were" bedeutet: beide Formen sind richtig
export function verbtable(set, ctx){
  const alts = s => s.replace(/[()]/g, '').split('/').concat(s.includes('(') ? [s.replace(/\(.*?\)/g, '')] : []);
  const card = makeCard({ id: ctx.id, title: ctx.title ?? set.title, anchor: ctx.anchor,
    check(){
      let c = 0;
      card.body.querySelectorAll('tbody tr').forEach((tr, i) => {
        const v = set.verbs[i];
        const [a, b] = tr.querySelectorAll('input');
        const oa = same(a.value, alts(v.past)), ob = same(b.value, alts(v.pp));
        a.classList.toggle('ok', oa); a.classList.toggle('bad', !oa);
        b.classList.toggle('ok', ob); b.classList.toggle('bad', !ob);
        if(oa && ob) c++;
      });
      return { correct: c, total: set.verbs.length };
    },
    solve(){
      card.body.querySelectorAll('tbody tr').forEach((tr, i) => {
        const [a, b] = tr.querySelectorAll('input');
        if(!a.classList.contains('ok')) { a.value = set.verbs[i].past; a.classList.add('bad'); }
        if(!b.classList.contains('ok')) { b.value = set.verbs[i].pp; b.classList.add('bad'); }
      });
    },
    reset(){ card.body.querySelectorAll('input').forEach(i => { i.value = ''; i.classList.remove('ok', 'bad'); }); }
  });
  card.body.innerHTML = `<table class="table"><thead><tr><th>Grundform</th><th>Simple Past</th><th>Past Participle</th><th>Deutsch</th></tr></thead>
    <tbody>${set.verbs.map(v => `<tr><td>${esc(v.base)}</td>
      <td><input class="blank verb-input" autocomplete="off" autocapitalize="off" spellcheck="false"></td>
      <td><input class="blank verb-input" autocomplete="off" autocapitalize="off" spellcheck="false"></td>
      <td style="color:var(--muted)">${esc(v.de)}</td></tr>`).join('')}</tbody></table>`;
  return card.el;
}
