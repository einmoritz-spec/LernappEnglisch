// Lädt Inhalte aus dem Ordner data/. Jede Datei wird nur einmal geladen.
import { store } from './store.js';
const cache = new Map();

export function load(path){
  if(!cache.has(path)){
    cache.set(path, fetch('data/' + path).then(r => {
      if(!r.ok) throw new Error('Datei fehlt: data/' + path);
      return path.endsWith('.json') ? r.json() : r.text();
    }));
  }
  return cache.get(path);
}

export let manifest = null;
export let entries = [];   // flache Liste aller Einträge mit tab/area

export async function init(){
  manifest = await load('manifest.json');
  entries = [];
  manifest.tabs.forEach(tab => tab.areas.forEach(area => area.entries.forEach(e => {
    const key = `${tab.id}/${area.id}/${e.id}`;
    entries.push({ ...e, tab: tab.id, area: area.id, tabTitle: tab.title, areaTitle: area.title, key });
    // Anzahl der Übungen steht im Manifest – so stimmen Häkchen und Balken auch für noch nicht besuchte Seiten
    if(e.n) store.setTotal(key, e.n);
    Object.entries(e.parts || {}).forEach(([m, n]) => store.setTotal(`${key}/${m}`, n));
  })));
  return manifest;
}

export const tabById = id => manifest.tabs.find(t => t.id === id);
export const areaById = (tab, id) => tabById(tab)?.areas.find(a => a.id === id);
export const entryByKey = key => entries.find(e => e.key === key);
export const href = (e, ...rest) => '#/' + [e.tab, e.area, e.id, ...rest].filter(x => x !== undefined && x !== '').join('/');
