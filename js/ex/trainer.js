// Gemeinsamer Rahmen für alle Trainer (endlos neue Aufgaben):
// Auswahl-Kasten, Aufgabe (Lücken, Auswahl, Eintippen, Sätze bauen), Rückmeldung, Bilanz.
// Der Stand (Auswahl, aktuelle Aufgabe, Eingaben) bleibt gespeichert.
//
// def = { key, filters: [{ id, label, kind: 'multi'|'one'|'pick', options: [[wert, text, hinweis?]], groups? }],
//         defaults(klasse) → f, load?() → Promise<data>, make(f, recent, data) → Aufgabe | null, rule?(aufgabe) → href }
// Aufgabe: { type: 'blanks', sentence, blanks } | { type: 'mc', question, options, correct }
//        | { type: 'type', question, answers } | { type: 'order', tokens, answer, end }
//        + badge, info, word?: {en, de}, key (für „nicht gleich wiederholen“)
import { esc, words, toast } from '../util.js';
import { store } from '../store.js';
import { same, splitBlanks } from '../check.js';
import { note } from '../mistakes.js';
import { makeCard } from './card.js';

const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

export function trainer(def){
  return function(set, ctx){
    const card = makeCard({ id: ctx.id, title: '', anchor: ctx.anchor });
    const saved = store.settings()[def.key] || {};
    const k = store.settings().klasse || 0;
    const st = {
      f: { ...def.defaults(k), ...(saved.f || {}) }, open: saved.open ?? true, q: '',
      task: saved.task || null, values: saved.values || [], chosen: saved.chosen ?? null, built: saved.built || [], answered: !!saved.answered,
      ok: saved.ok || 0, all: saved.all || 0, streak: saved.streak || 0, recent: saved.recent || []
    };
    const save = () => store.set(def.key, { f: st.f, open: st.open, task: st.task, values: st.values, chosen: st.chosen, built: st.built, answered: st.answered, ok: st.ok, all: st.all, streak: st.streak, recent: st.recent.slice(-40) });
    card.body.innerHTML = `<div class="gf"></div><div class="gen-main">
      <div class="gen-top"><span class="gen-badge"></span><span class="gen-stats"></span></div>
      <div class="ff-task"></div><div class="gen-feedback"></div>
      <div class="gen-foot"><button class="btn" data-go>Prüfen</button><button class="btn ghost" data-skip>Überspringen</button></div></div>`;
    const $ = s => card.body.querySelector(s);
    let data = null;

    // ------------------------------------------------------------ Auswahl
    const chip = (on, attrs, label, title = '') => `<button type="button" class="gf-chip${on ? ' on' : ''}" ${attrs}${title ? ` title="${esc(title)}"` : ''}>${esc(label)}</button>`;
    const optLabel = (flt, v) => (flt.options || flt.groups?.flatMap(g => g.options) || []).find(o => o[0] === v)?.[1] || v;
    function summary(){
      return def.filters.filter(x => !x.hideSum).map(flt => {
        const v = st.f[flt.id];
        if(flt.kind === 'one') return optLabel(flt, v);
        const all = (flt.options || flt.groups.flatMap(g => g.options)).length;
        if(v.length === all) return flt.allLabel || `alle ${flt.label}`;
        return v.length <= 3 ? v.map(x => optLabel(flt, x)).join(', ') : `${v.length} ${flt.label}`;
      }).join(' · ');
    }
    function drawFilter(){
      const f = st.f;
      const row = flt => {
        let inner;
        if(flt.kind === 'one') inner = `<div class="gf-seg">${flt.options.map(([v, l]) => `<button type="button" data-f="${flt.id}" data-v="${esc(v)}" class="${f[flt.id] === v ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
        else if(flt.kind === 'pick'){
          const q = st.q.trim().toLowerCase();
          inner = `<div class="gf-pick"><input type="search" class="gf-search" placeholder="Suchen …" value="${esc(st.q)}">
            <div class="gf-pick-list">${flt.groups.map(g => {
              const opts = g.options.filter(o => !q || o[1].toLowerCase().includes(q));
              if(!opts.length) return '';
              const n = g.options.filter(o => f[flt.id].includes(o[0])).length;
              return `<details${q ? ' open' : ''}><summary><span>${esc(g.label)}</span><em>${n}/${g.options.length}</em><button type="button" data-gall="${esc(g.label)}" data-fid="${flt.id}">${n === g.options.length ? 'keine' : 'alle'}</button></summary>
                <div class="gf-chips">${opts.map(([v, l]) => chip(f[flt.id].includes(v), `data-f="${flt.id}" data-v="${esc(v)}"`, l)).join('')}</div></details>`;
            }).join('')}</div></div>`;
        } else inner = `<div class="gf-chips">${flt.options.map(([v, l, t]) => chip(f[flt.id].includes(v), `data-f="${flt.id}" data-v="${esc(v)}"`, l, t)).join('')}</div>`;
        return `<div class="gf-row"><span class="gf-label">${esc(flt.label)}</span>${inner}</div>`;
      };
      $('.gf').innerHTML = `<button type="button" class="gf-head" data-open aria-expanded="${st.open}"><span class="gf-title">Auswahl</span><span class="gf-sum">${esc(summary())}</span><svg class="gf-chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
        <div class="gf-body"${st.open ? '' : ' hidden'}>${def.filters.map(row).join('')}</div>`;
      const s = $('.gf-search');
      if(s) s.addEventListener('input', () => { st.q = s.value; const pos = s.selectionStart; drawFilter(); const n = $('.gf-search'); n.focus(); n.setSelectionRange(pos, pos); });
    }

    // ------------------------------------------------------------ Aufgabe
    const isRight = () => {
      const t = st.task;
      if(t.type === 'mc') return st.chosen === t.correct;
      if(t.type === 'type') return same(st.values[0] || '', t.answers);
      if(t.type === 'order') return same(st.built.map(i => t.tokens[i]).join(' '), [t.answer, ...(t.alts || [])]);
      return t.blanks.every((b, i) => same(st.values[i] || '', b));
    };
    const blankInput = (i, ok) => `<input class="blank${ok === undefined ? '' : ok ? ' ok' : ' bad'}" data-i="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(st.values[i] || '')}"${st.answered ? ' readonly' : ''}>`;
    function drawTask(){
      const t = st.task, A = st.answered;
      $('.gen-badge').textContent = t.badge || '';
      let html = '';
      if(t.type === 'blanks'){
        const parts = splitBlanks(t.sentence);
        html = `<p class="gen-sentence">${parts.map((p, i) => words(p) + (i < parts.length - 1 ? blankInput(i, A ? same(st.values[i] || '', t.blanks[i]) : undefined) : '')).join('')}</p>`;
      }
      if(t.type === 'mc'){
        html = `${t.lead ? `<p class="ff-lead">${words(t.lead)}</p>` : ''}<p class="ff-prompt">${words(t.question).replace(/___/g, '<span class="ff-gap">_____</span>')}</p>
          <div class="ff-opts${t.options.length === 2 ? ' two' : ''}">${t.options.map((o, i) => `<button type="button" class="ff-opt${A ? (i === t.correct ? ' ok' : i === st.chosen ? ' bad' : '') : ''}" data-opt="${i}"${A ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
      }
      if(t.type === 'type') html = `<p class="ff-prompt">${words(t.question)}</p>${blankInput(0, A ? isRight() : undefined).replace('class="blank', 'class="field ff-input blank')}`;
      if(t.type === 'order'){
        const used = new Set(st.built);
        html = `${t.lead ? `<p class="ff-lead">${esc(t.lead)}</p>` : ''}<div class="ord-line${A ? (isRight() ? ' ok' : ' bad') : ''}">${st.built.map((i, n) => `<button type="button" class="ord-tok" data-back="${n}"${A ? ' disabled' : ''}>${esc(t.tokens[i])}</button>`).join('') || '<span class="ord-ph">Tippe die Wörter in der richtigen Reihenfolge an</span>'}<span class="ord-end">${esc(t.end || '')}</span></div>
          <div class="ord-pool">${t.tokens.map((w, i) => `<button type="button" class="ord-tok${used.has(i) ? ' used' : ''}" data-tok="${i}"${used.has(i) || A ? ' disabled' : ''}>${esc(w)}</button>`).join('')}</div>`;
      }
      $('.ff-task').innerHTML = html;
      $('[data-go]').hidden = t.type === 'mc' && !A;
      $('[data-go]').textContent = A ? 'Weiter' : 'Prüfen';
      $('[data-skip]').hidden = A;
      if(A){
        const ok = isRight();
        let sol = '';
        if(!ok && t.type === 'blanks') sol = `<p class="gen-solution">${splitBlanks(t.sentence).map((p, i) => words(i ? p.replace(/^\s*\([^)]*\)/, '') : p) + (i < t.blanks.length ? `<b>${esc(t.blanks[i][0])}</b>` : '')).join('')}</p>`;
        if(!ok && t.type === 'type') sol = `<p class="gen-solution"><b>${esc(t.answers[0])}</b></p>`;
        if(!ok && t.type === 'order') sol = `<p class="gen-solution">${words(t.answer + (t.end || ''))}</p>`;
        const rule = def.rule?.(t);
        $('.gen-feedback').innerHTML = `<div class="gen-fb ${ok ? 'good' : 'bad'}"><div class="gen-fb-head">${ok ? 'Richtig!' : 'Nicht ganz – so ist es richtig:'}</div>${sol}
          ${t.info || rule ? `<div class="gen-why">${t.info ? esc(t.info) : ''}${rule ? `<a href="${rule}" class="gen-rule">Regel ansehen</a>` : ''}</div>` : ''}
          ${t.word ? '<button type="button" class="btn ghost small" data-addw>+ Wortliste</button>' : ''}</div>`;
      } else $('.gen-feedback').innerHTML = '';
    }
    function stats(){ $('.gen-stats').innerHTML = st.all ? `<b>${st.ok}</b> von ${st.all} richtig${st.streak > 1 ? ` · Serie ${st.streak}` : ''}` : ''; }
    function next(){
      st.task = def.make(st.f, st.recent, data); st.values = []; st.chosen = null; st.built = []; st.answered = false;
      if(!st.task){ $('.ff-task').innerHTML = '<p class="empty">Mit dieser Auswahl gibt es keine Aufgaben.</p>'; $('.gen-feedback').innerHTML = ''; return; }
      if(st.task.type === 'order' && !st.task.shuffled){ const idx = shuffle(st.task.tokens.map((_, i) => i)); st.task.tokens = idx.map(i => st.task.tokens[i]); st.task.shuffled = true; }
      st.recent = [...st.recent, st.task.key || st.task.sentence || st.task.question || st.task.answer].slice(-40);
      save(); drawTask(); stats();
      card.body.querySelector('.ff-task input')?.focus({ preventScroll: true });
    }
    function answer(choice){
      const t = st.task;
      if(t.type === 'mc') st.chosen = choice;
      else if(t.type === 'order'){ if(!st.built.length) return; }
      else { st.values = [...card.body.querySelectorAll('.ff-task input')].map(i => i.value); if(st.values.every(v => !v.trim())) return; }
      st.answered = true;
      const ok = isRight();
      st.all++; if(ok){ st.ok++; st.streak++; } else st.streak = 0;
      if(t.type === 'mc') note(ctx, 'm', { question: (t.lead ? t.lead + ' ' : '') + t.question, options: t.options, correctIndex: t.correct }, ok);
      if(t.type === 'blanks') note(ctx, 's', { sentence: t.sentence, blanks: t.blanks }, ok);
      if(st.ok >= 15) card.done();
      card.result(st.ok, st.all, false);
      save(); drawTask(); stats();
      $('[data-go]').focus({ preventScroll: true });
    }
    card.body.addEventListener('click', e => {
      if(e.target.closest('[data-open]')){ st.open = !st.open; save(); drawFilter(); return; }
      const ga = e.target.closest('[data-gall]');
      if(ga){ e.preventDefault(); const flt = def.filters.find(x => x.id === ga.dataset.fid), g = flt.groups.find(x => x.label === ga.dataset.gall), vals = g.options.map(o => o[0]);
        const cur = st.f[flt.id], allOn = vals.every(v => cur.includes(v));
        let nv = allOn ? cur.filter(v => !vals.includes(v)) : [...new Set([...cur, ...vals])];
        if(!nv.length) return; st.f[flt.id] = nv; drawFilter(); next(); return; }
      const fb = e.target.closest('[data-f]');
      if(fb){ const flt = def.filters.find(x => x.id === fb.dataset.f), v = fb.dataset.v;
        if(flt.kind === 'one') st.f[flt.id] = v;
        else { const cur = st.f[flt.id]; st.f[flt.id] = cur.includes(v) ? (cur.length > 1 ? cur.filter(x => x !== v) : cur) : [...cur, v]; }
        const open = [...card.body.querySelectorAll('.gf-pick details[open] summary span')].map(s => s.textContent);
        drawFilter(); card.body.querySelectorAll('.gf-pick details').forEach(d => { if(open.includes(d.querySelector('summary span').textContent)) d.open = true; });
        next(); return; }
      const o = e.target.closest('[data-opt]'); if(o && !st.answered){ answer(+o.dataset.opt); return; }
      const tk = e.target.closest('[data-tok]'); if(tk && !st.answered){ st.built.push(+tk.dataset.tok); save(); drawTask(); return; }
      const bk = e.target.closest('[data-back]'); if(bk && !st.answered){ st.built.splice(+bk.dataset.back, 1); save(); drawTask(); return; }
      if(e.target.closest('[data-addw]')){ const w = st.task.word; toast(store.addWord(w.en, w.de, def.source || 'Trainer') ? `„${w.en}“ in der Wortliste` : 'Steht schon in der Wortliste'); return; }
      if(e.target.closest('[data-skip]')){ next(); return; }
      if(e.target.closest('[data-go]')) st.answered ? next() : answer();
    });
    card.body.addEventListener('input', e => { if(e.target.matches('.ff-task input')){ st.values = [...card.body.querySelectorAll('.ff-task input')].map(i => i.value); save(); } });
    card.body.addEventListener('keydown', e => {
      if(!e.target.closest('.gen-main') || e.key !== 'Enter') return;
      e.preventDefault(); e.stopPropagation();
      const inputs = [...card.body.querySelectorAll('.ff-task input')], i = inputs.indexOf(e.target);
      if(!st.answered && i >= 0 && i < inputs.length - 1) inputs[i + 1].focus();
      else st.answered ? next() : (st.task?.type === 'mc' ? null : answer());
    }, true);

    drawFilter();
    Promise.resolve(def.load ? def.load() : null).then(d => { data = d; if(st.task){ drawTask(); stats(); } else next(); });
    return card.el;
  };
}
