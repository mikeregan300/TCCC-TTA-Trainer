// Dev test: plays every scenario by following the walkthrough hints with correct answers.
// Load in the page console (served over http): await import('/tests/simbot.js'); runBot('walk')
// A "perfect" run must come out GO with no failures; anything else is a hint/grading mismatch.
window.confirm = () => true;
window.botArgs = function (S, act, key) {
  const sc = S.sc, st = S.st;
  switch (act.id) {
    case 'tq': {
      if (st.phase === 'CUF') { const w = sc.wounds.find(w => w.tq && st.w[w.id].revealed && !woundControlled(S, w)); return { limb: w.limb, place: 'hasty' }; }
      const cuf = st.tqs.find(q => q.type === 'cuf' && q.active);
      const w = sc.wounds.find(w => w.tq && st.w[w.id].revealed && !woundControlled(S, w));
      return w ? { limb: w.limb, place: 'skin' } : { limb: cuf.limb, place: 'skin' };
    }
    case 'triage': return { pick: String(sc.triage.opts.findIndex(o => o[1])) };
    case 'march': { const o = {}; ['massive hemorrhage', 'airway', 'respiration', 'circulation', 'hypothermia and head injuries', 'pain', 'antibiotics', 'wounds', 'splinting'].forEach((a, i) => o['m' + i] = a); return o; }
    case 'sweep': return { areas: ['neck', 'axillary', 'inguinal', 'anterior', 'posterior', 'extremities'] };
    case 'pack': { const w = revealedW(S, w => (key === 'm.5' ? w.junctional : w.pack) && !st.w[w.id].packed)[0]; return { w: w.id, p: '3' }; }
    case 'npa': return { rate: '10' };
    case 'seal': return { w: revealedW(S, w => w.chest && !st.w[w.id].sealed)[0].id, type: 'vented' };
    case 'ndc': return { side: sc.side || 'L', needle: 'ok', site: st.ndc.length ? (st.ndc[0] === 'aal5' ? 'mcl2' : 'aal5') : 'aal5', hold: 'ok' };
    case 'meds': {
      if (key === 'c.13') return { drug: 'txa', dose: '2 g', route: 'Slow IV/IO push' };
      if (key === 'c.15') return { drug: 'calcium', dose: '1 g (10% calcium chloride, 10 mL)', route: 'Slow IV/IO push' };
      if (key === 'ab.1' || key === 'h2.7') return canPO(sc) ? { drug: 'cefadroxil', dose: '1 g', route: 'PO' } : { drug: 'ceftriaxone', dose: '2 g', route: 'IV/IO' };
      if (key === 'p.3') return sc.missionCapable ? { drug: 'cwmp', dose: 'One pack', route: 'PO' } : { drug: 'ketamine', dose: '25 mg', route: 'IV/IO over 1 minute' };
      if (key === 'h.16' || key === 'h.17') return { drug: 'hts', dose: '250 mL of 3%', route: 'IV/IO over at least 10 minutes' };
      if (key === 'h.12') return { drug: 'plasma', dose: '1 unit', route: 'IV/IO' };
      throw new Error('bot: no med answer for ' + key);
    }
    case 'headGauze': return { how: 'gentle' };
    case 'shield': return { how: 'rigid' };
    case 'cric': return { lido: 'yes' };
    case 'dress': return { w: revealedW(S, w => (w.evisceration || w.impaled || w.amp) && !st.w[w.id].dressed)[0].id, how: 'ok' };
    case 'tbsa': return { pct: String(sc.burns) };
    case 'coverBurn': return { how: 'dry' };
    case 'splint': return { how: 'ok' };
    case 'lead': return { what: '345' };
    case 'mist': return { what: 'mist' };
  }
  return {};
};
window.runBot = function (mode, only) {
  const results = {};
  for (const sc of SCEN) {
    if (only && sc.id !== only) continue;
    simStart(sc.id, mode); SIM.tech = false;
    let n = 0, last = null, rep = 0;
    while (n++ < 300 && !SIM.ended) {
      const h = simHint(SIM); if (!h.act) break;
      const key = h.it && h.it.key;
      let args;
      try { args = (h.act.form || h.act.custom) ? botArgs(SIM, h.act, key) : undefined; }
      catch (e) { results[sc.id] = { error: String(e), act: h.act.id, key }; break; }
      const sig = h.act.id + key; rep = sig === last ? rep + 1 : 0; last = sig;
      if (rep > 4 && h.act.id !== 'wait') { results[sc.id] = { stuck: h.act.id, key, log: SIM.log.slice(-3).map(l => l.text) }; break; }
      simDo(h.act.id, args);
    }
    if (results[sc.id]) continue;
    const S = SIM; if (!S.ended) simEnd();
    const r = DB.sims[DB.sims.length - 1];
    results[sc.id] = { go: r.go, done: r.done + '/' + r.total, critMiss: r.critMiss, steps: n, scen: tfmt(S.t), dead: S.dead,
      fails: Object.entries(S.failed).map(([k, v]) => k + ': ' + v), seq: S.st.seqNotes, traps: S.st.traps };
  }
  return results;
};
