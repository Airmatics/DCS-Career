// Gestickt wird in einem eigenen Thread, damit die Oberfläche nicht stockt.

/** Eine Werkbank nimmt Aufträge an (siehe stick/arbeiter.js) und gibt für jeden ein Versprechen auf das Ergebnis zurück. Der Thread startet mit dem ersten Auftrag. */
export function werkbank(fehlertext) {
  let worker = null, count = 0;
  const waiting = new Map(), ende = () => { worker?.terminate(); worker = null; waiting.forEach(x => x.no(new Error(fehlertext))); waiting.clear(); };
  const auftrag = (was, move = []) => {
    if (!worker) {
      worker = new Worker(new URL('./stick/arbeiter.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => { const x = waiting.get(data.id); waiting.delete(data.id); if (data.error) { console.error(data.error); x?.no(new Error(fehlertext)); } else x?.yes(data); };
      worker.onerror = ende;
    }
    return new Promise((yes, no) => { waiting.set(++count, { yes, no }); worker.postMessage({ ...was, id: count }, move); });
  };
  return Object.assign(auftrag, { ende });
}
