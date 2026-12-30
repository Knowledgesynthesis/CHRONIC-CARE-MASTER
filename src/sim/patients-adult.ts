import { clamp } from '@/lib/longrun';
import { ask, cost, count, done, every, firstDid, fresh, L, lab, last, mood, saddens, shots, simple, treatMood } from './kit';
import { drift, ever, f, hit, measure, onTime, raw, say, since, u, type Patient, type S } from './years';

const kept = (p: Patient, s: S, act: string) => { const r = onTime(p, s).find((x) => x.d.act === act)?.cells ?? []; return r.filter((c) => c.ok).length >= r.length * 0.75; };

/* ───────── type 2 diabetes, from the first day ───────── */
const t2: Patient = {
  id: 't2', who: 'Bus driver, 52', line: 'Type 2 diabetes, found today: A1c 8.6%, BMI 34.', age: 52, topic: 'dm-drugs', src: ['dt-ada9', 'dg-ada-goal', 'dg-direct1'],
  story: 'No symptoms. LDL 132 mg/dL, eGFR 88. Takes nothing. Blood pressure is not part of this patient.',
  charts: [
    { key: 'a1c', name: 'A1c', unit: '%', y: [5, 11], hue: 246, band: { lo: 5, hi: 7, label: 'goal under 7' } },
    { key: 'kg', name: 'Weight', unit: 'kg', y: [80, 112], hue: 28, d: 0 },
    { key: 'ldl', name: 'LDL', unit: 'mg/dL', y: [40, 160], hue: 340, band: { lo: 40, hi: 70, label: 'goal under 70' }, d: 0 },
  ],
  events: { heart: 'heart attack or stroke', sight: 'sight lost to eye disease nobody looked for', admit: 'hospital stay', low: 'severe low sugar', foot: 'foot ulcer' },
  start: { v: { a1c: 8.6, bg: 8.7, kg: 104, ldl: 132, acr: 18, eye: 0, prog: 0 }, ad: 0.62 }, base: 0.68,
  acts: [
    lab('a1c', 'A1c', 1, 'a1c', 'A1c', '%', 0.15, 1, (s, x) => (x > 7 ? [Object.keys(s.on).length ? 'Above goal. Is it the dose, or the taking?' : 'Above goal.', 'bad'] : ['At goal.', 'good'])),
    lab('ldl', 'Cholesterol', 1, 'ldl', 'LDL', ' mg/dL', 8, 0),
    { id: 'eyes', label: 'Eye exam with pupils dilated, or a retinal photo', g: 'look', min: 2, run: (s) => { if (s.v.eye > 0.7) { s.v.eye = 0.2; s.v.eyeSafe = s.m; return ['Early eye disease found and sent for treatment in time.', 'good']; } return 'No eye disease that needs treatment.'; } },
    { id: 'kidney', label: 'Kidneys: urine albumin and eGFR', g: 'look', min: 2, run: (s) => { const x = measure(s, 'acr', 4, 0); return x > 30 ? [`Albumin ratio ${x} mg/g: kidney disease has begun. An SGLT2 inhibitor protects the kidney.`, 'bad'] : `Albumin ratio ${x} mg/g, eGFR fine.`; } },
    { id: 'feet', label: 'Look at and test the feet', g: 'look', min: 3, run: () => 'Pulses and 10-g filament felt. Showed how to check the feet every evening.' },
    mood,
    { id: 'met', label: 'Metformin, slowly up to 2,000 mg a day', g: 'start', min: 3, hold: true, load: 1 },
    { id: 'statin', label: 'Statin', g: 'start', min: 3, hold: true, load: 1 },
    { id: 'glp', label: 'GLP-1 drug or tirzepatide, once a week', g: 'start', min: 5, hold: true, load: 1 },
    { id: 'sglt', label: 'SGLT2 inhibitor', g: 'start', min: 4, hold: true, load: 1 },
    { id: 'basal', label: 'Basal insulin, dose raised to a fasting target', g: 'start', min: 8, hold: true, load: 2.5 },
    { id: 'prog', label: 'Weight program: meal replacement, then long support', g: 'help', min: 6, gate: (s) => since(s, 'prog') < 24 && 'the last one is under 2 years ago', run: () => 'Starts a 3-month low-calorie phase, then food again step by step with a coach.' },
    { id: 'learn', label: 'Diabetes education: food, activity, own goals', g: 'help', min: 4, gate: (s) => since(s, 'learn') < 12 && 'done in the past year', run: () => 'Picked one goal: walk to the depot, 25 minutes each way.' },
    ask, simple, cost, shots, treatMood,
  ],
  due: [
    { act: 'a1c', name: 'A1c', every: 6 }, { act: 'eyes', name: 'Eyes', every: 12 }, { act: 'kidney', name: 'Kidneys', every: 12 }, { act: 'feet', name: 'Feet', every: 12 },
    { act: 'ldl', name: 'Cholesterol', every: 12 }, { act: 'mood', name: 'Mood', every: 12 }, { act: 'shots', name: 'Vaccines', every: 12 },
  ],
  life: [saddens(34, 'Moved to night shifts. Says: "I am fine, just tired."'), { m: 80, text: 'Lost the job for 6 months, then found another.', run: (s) => { s.v.push = -0.12; } }, { m: 86, text: 'Working again.', run: (s) => { s.v.push = 0; } }],
  step: (s) => {
    s.v.bg += 0.013;
    if (since(s, 'prog') === 1) s.v.prog = 1;
    s.v.prog *= since(s, 'learn') < 14 ? 0.985 : 0.965;
    const learn = since(s, 'learn') < 18 ? 0.35 : 0;
    drift(s, 'kg', 104 - 15 * f(s, 'glp', 12) - 13 * s.v.prog - 2 * f(s, 'sglt') + 3 * f(s, 'basal'), 0.12);
    const want = s.v.bg - 1.2 * f(s, 'met') - 1.5 * f(s, 'glp', 5) - 0.7 * f(s, 'sglt') - learn - 0.07 * Math.max(0, 104 - s.v.kg) * (s.m < 60 ? 1 : 0.6);
    drift(s, 'a1c', Math.max(5.4, want - Math.max(0, want - 6.8) * 0.8 * f(s, 'basal', 5)), 0.35);
    drift(s, 'ldl', 132 * (1 - 0.52 * f(s, 'statin', 2)) - 5 * f(s, 'glp'), 0.5);
    const high = Math.max(0, s.v.a1c - 6.8);
    s.v.acr += (0.12 + 0.35 * high) * (1 - 0.7 * f(s, 'sglt')) ; s.v.eye += 0.003 + 0.01 * high;
    hit(s, 'heart', 0.022 * (s.v.ldl / 100) * (1 + 0.25 * high) * (1 - 0.15 * f(s, 'glp')) * (1 + s.m / 120), 'Chest pain at work: a heart attack.');
    hit(s, 'admit', 0.05 + 0.07 * high, 'Three days in hospital with an infection and high sugar.');
    if (s.on.basal !== undefined) hit(s, 'low', 0.06 * (s.v.a1c < 6.8 ? 2 : 1), 'Found confused at the wheel in the depot: sugar 38 mg/dL.');
    hit(s, 'foot', (0.01 + 0.02 * high) * (since(s, 'feet') <= 14 ? 0.45 : 1), 'A foot ulcer from a new pair of shoes.');
    if (s.v.eye > 1.1 + 2 * u(s.seed, 0, 'eye') && !s.ev.some((e) => e.key === 'sight')) { s.ev.push({ m: s.m, key: 'sight' }); say(s, 'Sudden floaters: bleeding in the eye from vessels nobody had looked for.', 'bad'); }
  },
  good: (s) => s.v.a1c <= 7, goodText: 'A1c at or under 7%',
  usual: [[0, 'met'], [0, 'learn'], [6, 'a1c'], [12, 'a1c'], [12, 'ldl'], [18, 'statin'], [24, 'a1c'], [24, 'eyes'], [30, 'a1c'], [30, 'kidney'], [36, 'a1c'], [42, 'sglt'], [48, 'a1c'], [54, 'ldl'], [60, 'a1c'], [66, 'glp'], [72, 'a1c'], [72, 'kidney'], [84, 'a1c'], [96, 'a1c'], [102, 'basal'], [108, 'a1c'], [114, 'a1c'], ...every('shots', 24)],
  careful: (s) => {
    const want: string[] = []; const a = fresh(s, 'a1c', 4);
    if (s.m === 0) want.push('a1c', 'met', 'learn', 'statin', 'eyes', 'kidney');
    else {
      want.push('mood', 'a1c'); if (s.v.sad && since(s, 'mood') <= 3) want.push('treatmood');
      if (s.m === 3) want.push('prog', 'simple'); if ((a ?? 0) > 7) want.push('ask', 'cost', ...(since(s, 'ask') <= 6 ? ['glp', ...(raw(s, 'glp') ? ['sglt'] : []), ...(s.on.glp !== undefined && s.m - s.on.glp > 12 && s.on.sglt !== undefined && (a ?? 0) > 7.6 ? ['basal'] : [])] : []));
      if ((last(s, 'acr') ?? 0) > 30) want.push('sglt'); if (s.m % 12 === 0) want.push('learn');
    }
    return { want, next: s.m === 0 || (a ?? 9) > 7 ? 3 : 6 };
  },
  lessons: (s) => [
    L(s.on.glp !== undefined && s.on.glp < 24, 'The second drug came within 2 years, as soon as one was not enough.', 'The A1c sat above goal for a long time before the next step. Waiting is the most common fault in diabetes care: look again at 3 months, and change something if it is still high.', 'dm-drugs', ['dt-ada9', 'dt-grade']),
    L(firstDid(s, 'treatmood') < 60, 'The depression was found and treated.', 'Low mood began in year 3. It cut the share of drugs taken, and showed up only as a rising A1c.', 'mind-body', ['ol-katon']),
    L(kept(t2, s, 'eyes'), 'Eye checks were on time, so early disease was treated before it bled.', 'Eye checks were missed. Eye disease gives no warning until it bleeds.', 'dm-complications', ['dt-ada12']),
    L(s.on.statin !== undefined && s.on.statin <= 6, 'The statin started early. At this age with diabetes it does more against heart attacks than the sugar does.', 'The statin came late or not at all. From 40 on it is part of diabetes care from the start.', 'dm-complications', ['dt-ada10']),
    L(done(s, 'prog') > 0 && firstDid(s, 'prog') < 24, 'The weight program came early, when remission is still possible: 46% at 1 year in DiRECT.', 'A weight program in the first years can bring remission. Later the effect is smaller.', 'dm-living', ['dg-direct1', 'dg-direct5']),
  ],
};

/* ───────── COPD, still smoking ───────── */
const copd: Patient = {
  id: 'copd', who: 'Roofer, 58', line: 'COPD, FEV1 1.75 L (54%), smokes a pack a day.', age: 58, topic: 'copd-drugs', src: ['ca-gold23', 'ca-impact', 'cb-nma', 'ca-lhs'],
  story: 'One hospital stay for an attack last winter. Has only an albuterol inhaler. 40 pack-years.',
  charts: [
    { key: 'fev', name: 'FEV1', unit: 'L', y: [0.8, 2], hue: 200, d: 2 },
    { key: 'cat', name: 'CAT score (symptoms)', unit: 'points', y: [0, 40], hue: 24, band: { lo: 0, hi: 10, label: 'few symptoms' }, d: 0 },
  ],
  events: { flare: 'attack treated at home', admit: 'attack in hospital', cancer: 'lung cancer found late', pneu: 'pneumonia' },
  start: { v: { fev: 1.75, cat: 23, smoke: 1, tech: 0.55, fit: 0, eos: 340 }, ad: 0.55 }, base: 0.66,
  acts: [
    { id: 'spiro', label: 'Spirometry and oxygen saturation', g: 'look', min: 3, run: (s) => { const x = measure(s, 'fev', 0.05, 2); return `FEV1 ${x} L. Saturation ${s.v.fev < 1 ? 90 : s.v.fev < 1.3 ? 92 : 95}% at rest.`; } },
    lab('cat', 'CAT score', 1, 'cat', 'CAT', '', 1.5, 0, (_, x) => (x >= 10 ? ['Many symptoms.', 'bad'] : ['Few symptoms.', 'good'])),
    { id: 'eos', label: 'Blood eosinophils', g: 'look', min: 1, run: () => 'Eosinophils 340 a microliter: an inhaled steroid is likely to help here.' },
    { id: 'tech', label: 'Watch the inhaler being used, and correct it', g: 'look', min: 3, run: (s) => { const was = s.v.tech; s.v.tech = 1; return was < 0.8 ? ['Breathed in too fast and did not hold. Shown again, done right.', 'bad'] : ['Technique is good.', 'good']; } },
    { id: 'ct', label: 'Yearly low-dose CT of the lungs', g: 'look', min: 3, gate: (s) => since(s, 'ct') < 11 && 'done this year', run: (s) => { if (s.v.tumor && !s.v.cured) { s.v.cured = 1; return ['A 9 mm nodule: early lung cancer, removed by surgery.', 'good']; } return 'No nodule that matters.'; } },
    mood,
    { id: 'dual', label: 'Two long-acting bronchodilators (LABA + LAMA)', g: 'start', min: 3, hold: true, load: 1, gate: (s) => s.on.triple !== undefined && 'already part of the triple inhaler' },
    { id: 'triple', label: 'Triple inhaler (LABA + LAMA + steroid)', g: 'start', min: 3, hold: true, load: 1, run: (s) => { delete s.on.dual; return since(s, 'eos') < 121 ? 'Changed to one triple inhaler, once a day.' : ['Triple inhaler started without an eosinophil count to back it.', 'info']; } },
    { id: 'quit', label: 'Quit try: varenicline or two nicotine products, plus counseling', g: 'help', min: 6, gate: (s) => (!s.v.smoke ? 'not smoking' : since(s, 'quit') < 4 && 'the last try was under 4 months ago'), run: (s) => { if (u(s.seed, s.m, 'quit') < 0.17) { s.v.smoke = 0; s.v.quitAt = s.m; return ['This time it held: no cigarettes since.', 'good']; } return 'Stopped for some weeks, then smoked again. Most people need several tries.'; } },
    { id: 'advice', label: 'Short advice to stop smoking', g: 'help', min: 1, gate: (s) => !s.v.smoke && 'not smoking', run: (s) => { if (u(s.seed, s.m, 'advice') < 0.02) { s.v.smoke = 0; s.v.quitAt = s.m; return ['Stopped on his own after the talk.', 'good']; } return 'Listens, nods, still smokes.'; } },
    { id: 'rehab', label: 'Pulmonary rehabilitation, 8 weeks', g: 'help', min: 4, gate: (s) => since(s, 'rehab') < 18 && 'done in the past 18 months', run: (s) => { s.v.fit = 1; return ['Walks 45 m further in 6 minutes, and is less afraid of being breathless.', 'good']; } },
    { id: 'plan', label: 'Written plan for an attack', g: 'help', min: 3, run: () => 'Knows what a bad day looks like, what to start and who to call.' },
    { id: 'pneumo', label: 'Pneumococcal and RSV vaccines', g: 'help', min: 2, once: true }, ask, simple, cost, shots, treatMood,
  ],
  due: [
    { act: 'cat', name: 'CAT score', every: 6 }, { act: 'spiro', name: 'Spirometry', every: 12 }, { act: 'tech', name: 'Inhaler technique', every: 12 }, { act: 'ct', name: 'Lung CT', every: 12 },
    { act: 'shots', name: 'Vaccines', every: 12 }, { act: 'mood', name: 'Mood', every: 12 }, { act: 'plan', name: 'Attack plan', every: 24 },
  ],
  life: [saddens(52, 'His wife died in the spring. He has stopped going to the club.')],
  step: (s) => {
    s.v.tech = Math.max(0.55, s.v.tech - 0.02); s.v.fit *= 0.955;
    if (!s.v.tumor && u(s.seed, 0, 'tumor') < 0.16 && s.m === 30 + Math.floor(u(s.seed, 1, 'tumor') * 60)) s.v.tumor = s.m;
    if (s.v.tumor && !s.v.cured && s.m - s.v.tumor === 20) { s.ev.push({ m: s.m, key: 'cancer' }); say(s, 'Coughs blood. Lung cancer, already spread.', 'bad'); s.v.cured = 1; }
    const early = s.v.quitAt !== undefined && s.m - s.v.quitAt <= 12;
    s.v.fev = Math.max(0.6, s.v.fev - (s.v.smoke ? 0.062 : 0.031) / 12 + (early ? 0.047 / 12 : 0));
    const inh = Math.max(f(s, 'dual', 1), f(s, 'triple', 1)) * s.v.tech; const ics = f(s, 'triple', 2) * s.v.tech;
    drift(s, 'cat', clamp(23 - 5 * inh - 4 * s.v.fit + 9 * (1.75 - s.v.fev) - (s.v.smoke ? 0 : 3) + (s.v.sad ? 3 : 0), 3, 38), 0.4);
    const rate = 1.75 * (1 - 0.35 * inh) * (1 - 0.4 * ics) * (s.v.smoke ? 1 : 0.8) * (since(s, 'shots') <= 12 ? 0.88 : 1) * (1 - 0.2 * s.v.fit) * (1 + 0.5 * (1.75 - s.v.fev)) * ([11, 0, 1, 2].includes(s.m % 12) ? 1.5 : 0.83);
    if (!hit(s, 'admit', rate * (since(s, 'plan') <= 24 ? 0.16 : 0.24), 'A bad attack: four days in hospital.')) hit(s, 'flare', rate * 0.76, 'An attack: 5 days of prednisone and an antibiotic at home.');
    hit(s, 'pneu', 0.05 * (1 + 0.5 * raw(s, 'triple')) * (ever(s, 'pneumo') ? 0.8 : 1), 'Pneumonia.');
  },
  good: (s) => s.v.cat < 15, goodText: 'CAT score under 15',
  usual: [[0, 'advice'], [6, 'dual'], [12, 'advice'], [18, 'cat'], [24, 'quit'], [30, 'spiro'], [36, 'advice'], [48, 'triple'], [60, 'quit'], [66, 'spiro'], [72, 'advice'], [84, 'cat'], [90, 'quit'], [102, 'spiro'], ...every('shots', 24)],
  careful: (s) => {
    const want = s.m === 0 ? ['quit', 'dual', 'tech', 'eos', 'cat'] : ['mood', ...(s.v.sad && since(s, 'mood') <= 3 ? ['treatmood'] : []), 'quit'];
    if (s.m >= 3 && done(s, 'eos') && s.ev.some((e) => s.m - e.m < 12)) want.push('triple'); if (s.m >= 3) want.push('rehab', 'pneumo', 'ct', 'plan', 'ask'); if (s.m >= 6) want.push('simple', 'cost');
    return { want, next: s.v.smoke || s.m < 12 ? 4 : 6 };
  },
  lessons: (s) => [
    L(s.v.smoke === 0, `Stopped smoking in year ${Math.floor((s.v.quitAt ?? 0) / 12) + 1}, after ${done(s, 'quit')} supported ${done(s, 'quit') === 1 ? 'try' : 'tries'}. From then on the lungs aged at half the speed.`, `Still smoking after ${done(s, 'quit')} supported ${done(s, 'quit') === 1 ? 'try' : 'tries'}. Each try with drugs and counseling has a chance of about 1 in 6, so offer it again and again.`, 'quit-smoking', ['cb-nma', 'ca-lhs']),
    L(done(s, 'tech') >= 6, 'The inhaler was watched every year or so. Good technique fades within months.', 'Nobody looked at how the inhaler was used. Half the drug never reached the lungs.', 'asthma-inhalers', ['ab-sanchis']),
    L(done(s, 'rehab') >= 2, 'Rehabilitation was repeated. The gain fades over a year or two.', 'Rehabilitation was used once or not at all. It improves walking and breathlessness, and halves readmission after an attack.', 'copd-support', ['cb-cochrane-pr', 'cb-ats-pr']),
    L(s.on.triple !== undefined && done(s, 'eos') > 0, 'The eosinophil count chose the steroid: at 310 or more it cut attacks by nearly half in IMPACT.', 'With eosinophils of 340 and attacks going on, adding an inhaled steroid would have helped. The blood count tells who gains.', 'copd-drugs', ['ca-impact-eos']),
    L(kept(copd, s, 'ct'), 'Yearly lung CT was done: 40 pack-years at 58 qualifies.', 'Yearly low-dose CT was missed. From 50 to 80, with 20 pack-years and smoking now or in the past 15 years, it finds cancer early.', 'quit-smoking', ['ca-lungca']),
  ],
};

/* ───────── heart failure after the first admission ───────── */
const pillars = ['arni', 'bb', 'mra', 'sglt'];
const four = (s: S) => pillars.filter((x) => s.on[x] !== undefined).length;
const hf: Patient = {
  id: 'hf', who: 'Teacher, 61', line: 'Heart failure, EF 27%, home from hospital this week.', age: 61, topic: 'hfref', src: ['fb-tromp', 'fb-strong', 'fb-icd'], alive: true,
  story: 'No blocked arteries. Left hospital on a low dose of metoprolol succinate and a water pill. Breathless on one flight of stairs.',
  charts: [
    { key: 'ef', name: 'Ejection fraction', unit: '%', y: [15, 60], hue: 350, band: { lo: 50, hi: 60, label: 'normal' }, d: 0 },
    { key: 'k', name: 'Potassium', unit: 'mmol/L', y: [3.5, 6.5], hue: 170, band: { lo: 3.5, hi: 5, label: 'safe' } },
  ],
  events: { admit: 'hospital stay for heart failure', high: 'dangerous potassium', shock: 'dangerous rhythm stopped by the ICD' },
  start: { v: { ef: 27, k: 4.4, dose: 0.3, luck: 0, nsaid: 0 }, on: ['bb'], ad: 0.66 }, base: 0.72,
  acts: [
    { id: 'labs', label: 'Potassium and creatinine', g: 'look', min: 1, run: (s) => { const x = measure(s, 'k', 0.15); return x > 5.5 ? [`Potassium ${x} mmol/L: halve or pause the MRA, look for a cause, repeat within days.`, 'bad'] : `Potassium ${x} mmol/L, creatinine steady.`; } },
    { id: 'echo', label: 'Echo', g: 'look', min: 2, gate: (s) => since(s, 'echo') < 3 && 'too soon for a change', run: (s) => { const x = measure(s, 'ef', 2, 0); return x <= 35 ? [`Ejection fraction ${x}%.`, 'bad'] : [`Ejection fraction ${x}%.`, 'good']; } },
    { id: 'iron', label: 'Ferritin and transferrin saturation', g: 'look', min: 2, run: (s) => { if (!s.v.fed) { s.v.fed = 1; return ['Ferritin 48: iron deficiency. IV iron given.', 'good']; } return 'Iron is fine.'; } },
    { id: 'pills', label: 'Open every pill bottle, store-bought ones too', g: 'look', min: 3, run: (s) => { if (s.v.nsaid) { s.v.nsaid = 0; return ['Ibuprofen three times a day for the knee. Stopped, other pain plan made.', 'good']; } return 'Nothing that harms the heart.'; } },
    mood,
    { id: 'arni', label: 'Sacubitril/valsartan', g: 'start', min: 4, hold: true, load: 1 },
    { id: 'bb', label: 'Heart failure beta blocker', g: 'start', min: 3, hold: true, load: 0.5, off: () => ['Beta blocker stopped.', 'bad'] },
    { id: 'mra', label: 'Spironolactone or eplerenone (MRA)', g: 'start', min: 3, hold: true, load: 0.5, gate: (s) => (last(s, 'k') === undefined ? 'needs a potassium first' : (last(s, 'k') ?? 0) >= 5.1 && 'potassium is too high') },
    { id: 'sglt', label: 'SGLT2 inhibitor', g: 'start', min: 3, hold: true, load: 0.5 },
    { id: 'up', label: 'Raise the doses one step', g: 'start', min: 3, gate: (s) => s.v.dose >= 1 && 'already at target', run: (s) => { s.v.dose = Math.min(1, s.v.dose + 0.25); return s.v.dose >= 1 ? ['Now at target doses, or the highest taken well.', 'good'] : `Doses at about ${Math.round(s.v.dose * 100)}% of target.`; } },
    { id: 'icd', label: 'Refer for an ICD', g: 'help', min: 4, hold: true, gate: (s) => (four(s) < 3 || s.m - Math.max(...pillars.map((x) => s.on[x] ?? -99)) < 3 ? 'first 3 months of full drug treatment' : (fresh(s, 'ef', 12) ?? 99) > 35 && 'needs an echo with EF 35% or less'), run: () => 'ICD placed.', off: () => 'The ICD is switched off.' },
    { id: 'weigh', label: 'Daily weight, with a number to call for 3 lb in a day or 5 lb in a week', g: 'help', min: 3, hold: true, load: 0.5 },
    { id: 'rehab', label: 'Cardiac rehabilitation', g: 'help', min: 2, gate: (s) => since(s, 'rehab') < 24 && 'done in the past 2 years' },
    { id: 'wishes', label: 'Talk about wishes for bad days', g: 'help', min: 6, run: () => 'Names a person to decide, and says what matters most: teaching the grandchildren to swim.' },
    ask, simple, cost, shots, treatMood,
  ],
  due: [
    { act: 'labs', name: 'Potassium and kidneys', every: 6 }, { act: 'pills', name: 'Every pill bottle', every: 12 }, { act: 'iron', name: 'Iron', every: 24 }, { act: 'echo', name: 'Echo', every: 12, until: 24 },
    { act: 'shots', name: 'Vaccines', every: 12 }, { act: 'mood', name: 'Mood', every: 12 }, { act: 'wishes', name: 'Wishes', every: 36 },
  ],
  life: [{ m: 44, text: 'The knee is worse. The pharmacy sold something for it.', run: (s) => { s.v.nsaid = 1; } }, saddens(26, 'Has stopped singing in the choir. Says that there is no point.'), { m: 82, text: 'Feels completely well, and wonders why all the pills.', run: (s) => { s.v.well = 1; } }],
  step: (s) => {
    s.v.push = s.v.well && since(s, 'ask') > 14 ? -0.28 : 0;
    const d = 0.55 + 0.45 * s.v.dose; const g = (x: string) => f(s, x, 3) * (x === 'sglt' ? 1 : d); const resp = 0.5 + 1.1 * u(s.seed, 0, 'resp');
    drift(s, 'ef', clamp(25 + resp * (9 * g('arni') + 10 * g('bb') + 5 * g('mra') + 4 * g('sglt')), 18, 57), 0.09);
    const kWant = 4.3 + 0.75 * g('mra') + 0.3 * g('arni') + 0.45 * s.v.nsaid + 0.0012 * s.m; drift(s, 'k', (last(s, 'k') ?? 0) > 5.5 && since(s, 'labs') < 6 ? kWant - 0.8 : kWant, 0.5);
    const cut = (1 - 0.25 * g('arni')) * (1 - 0.36 * g('bb')) * (1 - 0.3 * g('mra')) * (1 - 0.32 * g('sglt'));
    const seen = s.seen[s.seen.length - 1]; const early = s.m <= 6 ? 2.6 * (s.m - seen <= 1 ? 0.55 : 1) : 1;
    hit(s, 'admit', 0.52 * cut * early * (s.on.weigh !== undefined ? 0.8 : 1) * (s.v.nsaid ? 2 : 1) * (s.v.fed ? 0.88 : 1) * (since(s, 'rehab') < 18 ? 0.88 : 1) * (since(s, 'shots') <= 12 ? 0.93 : 1), 'Swollen, breathless lying flat: five days in hospital.');
    hit(s, 'high', 0.05 * Math.max(0, s.v.k - 4.8) * 6 * (since(s, 'labs') <= 6 ? 0.25 : 1), 'Potassium 7.1 in the emergency room.');
    if (s.on.icd !== undefined) hit(s, 'shock', 0.02, 'The ICD fired once: a dangerous rhythm, stopped.', 'good');
    s.surv *= Math.exp((-0.115 * (1 - 0.16 * g('arni')) * (1 - 0.34 * g('bb')) * (1 - 0.27 * g('mra')) * (1 - 0.13 * g('sglt')) * (s.on.icd !== undefined ? 0.77 : 1)) / 12);
  },
  good: (s) => s.v.ef >= 40, goodText: 'Ejection fraction 40% or more',
  usual: [[0, 'labs'], [6, 'arni'], [12, 'labs'], [12, 'echo'], [18, 'up'], [24, 'labs'], [30, 'mra'], [36, 'labs'], [48, 'sglt'], [48, 'echo'], [54, 'labs'], [60, 'icd'], [72, 'labs'], [78, 'up'], [90, 'labs'], [96, 'echo'], [108, 'labs'], ...every('shots', 24)],
  careful: (s) => {
    const want: string[] = ['labs']; if (s.m === 0) want.push('sglt', 'mra', 'arni', 'weigh', 'iron'); else want.push('up', ...pillars);
    if (s.m === 1) want.push('simple', 'cost'); if (s.m >= 2) want.push('rehab'); if (s.m >= 4) want.push('echo', 'icd', 'wishes'); if (s.m >= 6 && s.m % 12 >= 6) want.push('ask', 'pills');
    if (s.v.sad) want.push('treatmood');
    return { want: s.m >= 24 ? want.filter((x) => x !== 'echo') : want, next: s.m < 3 ? 1 : s.m < 12 ? 3 : 6 };
  },
  lessons: (s) => [
    L(pillars.every((x) => s.on[x] !== undefined && s.on[x] <= 3), 'All four drugs were on board within 3 months. In STRONG-HF fast doses cut death or readmission from 23 to 15% at 180 days.', 'The four drugs came one by one over years. Each protects within weeks, so start them together at low dose and raise fast.', 'hfref', ['fb-strong', 'fb-tromp']),
    L(s.seen.filter((m) => m > 0 && m <= 3).length >= 2, 'Seen often in the first 3 months, when most readmissions happen.', 'The first months after hospital are the riskiest. A visit within 7 to 14 days, then every 1 to 2 weeks, belongs there.', 'hf-follow-up', ['fb-hernandez', 'fb-freshup']),
    L(s.on.icd !== undefined || s.v.ef > 35, 'The echo was repeated on full treatment, and the ICD question was answered.', 'The EF stayed at 35% or under and nobody asked for an ICD. After 3 months of full treatment, repeat the echo and decide.', 'hf-devices', ['fb-icd', 'fb-scdheft']),
    L(!s.v.nsaid, 'The ibuprofen was found.', 'The knee pills were ibuprofen. They hold salt and water and doubled the admissions here.', 'hf-follow-up', ['fb-nsaid']),
    L(s.v.push === 0, 'When the patient felt well, somebody asked, and the drugs went on.', 'Feeling well led to stopping the drugs. In TRED-HF 44% relapsed within 6 months.', 'hf-follow-up', ['fb-tred']),
  ],
};

/* ───────── depression that comes back ───────── */
const dep: Patient = {
  id: 'dep', who: 'Nurse, 33', line: 'Third depression in eight years, PHQ-9 is 17.', age: 33, topic: 'depression-course', src: ['md-antler', 'md-geddes', 'md-taper'],
  story: 'Sleeps badly, cannot enjoy her children. Both earlier episodes ended after 6 to 9 months. Takes nothing.',
  charts: [{ key: 'phq', name: 'PHQ-9', unit: 'points', y: [0, 27], hue: 262, band: { lo: 0, hi: 5, label: 'remission: under 5' }, d: 0 }],
  events: { relapse: 'new episode', ill: 'month with a score of 10 or more' },
  start: { v: { phq: 17, epi: 1, base: 17, dose: 0, well: 0, prot: 0, stress: 0 }, ad: 0.6 }, base: 0.7,
  acts: [
    lab('phq', 'PHQ-9', 1, 'phq', 'PHQ-9', '', 1.2, 0, (_, x) => (x < 5 ? ['Remission.', 'good'] : x < 10 ? ['Better, not well.', 'info'] : ['Still depressed.', 'bad'])),
    { id: 'safe', label: 'Ask directly about thoughts of suicide', g: 'look', min: 3, run: (s) => (s.v.phq >= 15 ? 'Has had thoughts of not waking up, no plan. Safety plan written together, with the 988 number.' : 'No such thoughts.') },
    { id: 'bip', label: 'Ask about times of too much energy, before any antidepressant', g: 'look', min: 3, once: true, run: () => 'No high times, none in the family: not bipolar disorder.' },
    { id: 'ssri', label: 'Antidepressant (SSRI)', g: 'start', min: 4, hold: true, load: 1, run: (s) => { s.v.dose = 0.6; return 'Started at a low dose. Told: side effects first, benefit after 2 to 6 weeks.'; }, off: (s) => { s.v.stopAt = s.m; const slow = since(s, 'taper') >= 2 && since(s, 'taper') <= 12; s.v.sharp = slow ? 0 : 1; return slow ? ['Last tablet, after a slow taper.', 'info'] : ['Stopped from one day to the next: dizzy, electric feelings, poor sleep for 2 weeks.', 'bad']; } },
    { id: 'up', label: 'Raise the dose', g: 'start', min: 2, gate: (s) => (s.on.ssri === undefined ? 'no antidepressant' : s.v.dose >= 1 && 'full dose already'), run: (s) => { s.v.dose = Math.min(1, s.v.dose + 0.2); return 'Dose raised.'; } },
    { id: 'swap', label: 'Change to another antidepressant', g: 'start', min: 4, gate: (s) => (s.on.ssri === undefined ? 'no antidepressant' : (s.v.swaps ?? 0) >= 2 && 'two changes made: refer'), run: (s) => { s.v.swaps = (s.v.swaps ?? 0) + 1; s.on.ssri = s.m; s.v.dose = 0.8; return 'Changed over 2 weeks to a different one.'; } },
    { id: 'taper', label: 'Plan to come off: smaller steps over months', g: 'help', min: 4, gate: (s) => s.on.ssri === undefined && 'no antidepressant', run: (s) => (s.v.epi || s.v.well < 6 ? ['Planned, though she has been well for less than 6 months.', 'bad'] : 'Written plan: 4 steps over 3 months, a call after each. Then stop.') },
    { id: 'cbt', label: 'Talking therapy (CBT), 12 to 16 sessions', g: 'help', min: 4, gate: (s) => since(s, 'cbt') < 18 && 'done in the past 18 months', run: () => 'First session next week.' },
    { id: 'move', label: 'Exercise, planned like an appointment', g: 'help', min: 3, hold: true, load: 1 },
    { id: 'care', label: 'Care manager who calls and tracks the score', g: 'help', min: 3, hold: true, load: 0.5 },
    ask, simple, cost,
  ],
  due: [{ act: 'phq', name: 'PHQ-9', every: 6 }, { act: 'safe', name: 'Asked about suicide', every: 12 }],
  life: [
    { m: 30, text: 'A baby is born. Two hours of sleep at a time.', run: (s) => { s.v.stress = 7; } }, { m: 66, text: 'Her mother has a stroke and moves in.', run: (s) => { s.v.stress = 9; } }, { m: 100, text: 'Her unit is closed. New ward, new team.', run: (s) => { s.v.stress = 5; } },
  ],
  step: (s) => {
    s.v.stress = Math.max(0, s.v.stress - 1); if (since(s, 'cbt') === 4) s.v.prot = 1; s.v.prot *= 0.988;
    const drug = f(s, 'ssri', 2) * s.v.dose * (u(s.seed, s.v.swaps ?? 0, 'fit') < 0.5 ? 1.25 : 0.5); const cbt = since(s, 'cbt') <= 6 ? Math.min(1, since(s, 'cbt') / 4) : 0; const move = f(s, 'move', 2); const care = s.on.care !== undefined ? 0.12 : 0;
    s.v.push = care;
    if (s.v.epi) {
      drift(s, 'phq', clamp(s.v.base - 11 * drug - 5 * cbt - 3 * move - 2 * raw(s, 'care', 2) - 1.5 * s.v.prot, 1, 24), 0.45);
      s.v.sick = (s.v.sick ?? 0) + 1;
      if (s.v.phq < 6 || (s.v.sick > 5 && u(s.seed, s.m, 'natural') < 0.12)) { s.v.epi = 0; s.v.well = 0; s.v.sick = 0; say(s, 'She says: "I am back."', 'good'); }
    } else {
      s.v.well += 1; drift(s, 'phq', 3, 0.5);
      const stopped = s.v.stopAt !== undefined && s.on.ssri === undefined ? s.m - s.v.stopAt : 99;
      const rate = 0.4 * (1 - 0.6 * clamp(f(s, 'ssri', 1) * 1.15, 0, 1)) * (1 - 0.45 * s.v.prot) * (1 - 0.2 * move) * (s.v.stress ? 2.4 : 1) * (s.v.well < 6 && s.on.ssri === undefined ? 1.8 : 1) * (stopped <= 6 && s.v.sharp ? 1.7 : 1);
      if (hit(s, 'relapse', rate, 'It is back: cannot sleep, cannot care.')) { s.v.epi = 1; s.v.sick = 0; s.v.base = 15 + Math.round(4 * u(s.seed, s.m, 'deep')); s.v.phq = 11; }
    }
    if (s.v.phq >= 10) s.ev.push({ m: s.m, key: 'ill' });
  },
  good: (s) => s.v.phq < 5, goodText: 'PHQ-9 under 5',
  usual: [[0, 'phq'], [0, 'ssri'], [6, 'phq'], [12, 'ssri', 'off'], [36, 'ssri'], [42, 'phq'], [48, 'ssri', 'off'], [72, 'ssri'], [72, 'phq'], [78, 'up'], [90, 'ssri', 'off'], [108, 'ssri']],
  careful: (s) => {
    const x = fresh(s, 'phq', 2); const want = ['phq'];
    if (s.m === 0) want.push('bip', 'safe', 'ssri', 'cbt', 'care'); else {
      if (s.v.phq >= 10) want.push('safe');
      if ((x ?? s.v.phq) >= 5) want.push(...(s.on.ssri === undefined ? ['ssri'] : s.v.dose < 1 ? ['up'] : s.m - s.on.ssri >= 3 && s.v.phq >= 9 ? ['ask', 'swap'] : ['ask']), 'cbt'); if (s.m <= 6) want.push('move', 'simple');
      if (since(s, 'cbt') > 48) want.push('cbt');
    }
    return { want, next: s.v.epi ? 1 : 3 };
  },
  lessons: (s) => [
    L(done(s, 'phq') >= 14, 'The score was measured often, so a change came as soon as it stalled.', 'The PHQ-9 was rarely measured. Without a number, "a bit better" is left alone for months.', 'depression-treatment', ['md-mcid', 'md-canmat']),
    L(!(s.dec.some((d) => d.id === 'ssri' && d.off)) || s.dec.filter((d) => d.id === 'ssri' && d.off).every((d) => s.dec.some((q) => q.id === 'taper' && q.m <= d.m - 2 && q.m >= d.m - 12)), 'The drug was kept going, or came off slowly.', 'The drug was stopped at once, or as soon as she felt well. Keep it at least 6 to 12 months after recovery, longer after a third episode, and come off slowly with therapy beside it.', 'depression-course', ['md-antler', 'md-geddes', 'md-taper']),
    L(done(s, 'cbt') >= 1, 'Talking therapy was used. Its effect lasts after the last session.', 'No talking therapy. It works about as well as a drug, and goes on protecting after it ends.', 'depression-treatment', ['md-canmat']),
    L(done(s, 'bip') > 0, 'High times were asked about before the first antidepressant.', 'Nobody asked about times of too much energy. An antidepressant alone can do harm in bipolar disorder.', 'depression-diagnosis', ['md-bipolar']),
    L(done(s, 'safe') >= 3, 'Suicide was asked about openly, more than once.', 'Ask about suicide directly at each low point. Asking does not plant the thought.', 'mood-safety', ['md-gould']),
  ],
};

/* ───────── later life: too much treatment ───────── */
const old: Patient = {
  id: 'old', who: 'Widow, 77', line: 'Diabetes for 20 years, A1c 6.4%, eleven drugs, one fall this winter.', age: 77, topic: 'later-life', src: ['ol-beers', 'dg-ada-goal', 'ol-exercise'],
  story: 'Lives alone. eGFR 47. Glipizide, basal insulin, metformin, statin, a stomach acid blocker, zolpidem and diphenhydramine for sleep, and more.',
  charts: [
    { key: 'a1c', name: 'A1c', unit: '%', y: [5, 11], hue: 246, band: { lo: 7, hi: 8, label: 'aim here: 7 to 8' } },
    { key: 'gfr', name: 'eGFR', unit: 'mL/min', y: [0, 60], hue: 190, d: 0 },
  ],
  events: { low: 'severe low sugar', fall: 'fall with an injury', break: 'broken hip or spine', admit: 'other hospital stay' },
  start: { v: { a1c: 6.4, gfr: 47, box: 0, memory: 0 }, on: ['glip', 'basal', 'met', 'statin', 'zolp', 'diph', 'ppi'], ad: 0.6 }, base: 0.72,
  acts: [
    lab('a1c', 'A1c', 1, 'a1c', 'A1c', '%', 0.15, 1, (s, x) => (x < 7 && (s.on.glip !== undefined || s.on.basal !== undefined) ? ['Too low for drugs that cause lows, at this age.', 'bad'] : x > 8.5 ? ['Too high: thirst, infections.', 'bad'] : ['Fine.', 'good'])),
    { id: 'lows', label: 'Ask about low sugar: shaky, sweaty, confused, falls at night', g: 'look', min: 2, run: (s) => (s.on.glip !== undefined || s.on.basal !== undefined ? (s.v.a1c < 7 ? ['Yes: wakes up soaked in sweat about twice a week.', 'bad'] : 'Rarely.') : 'None.') },
    { id: 'kidney', label: 'Kidneys: eGFR and urine albumin', g: 'look', min: 2, run: (s) => { const x = measure(s, 'gfr', 2, 0); return x < 30 && s.on.met !== undefined ? [`eGFR ${x}: metformin has to stop under 30.`, 'bad'] : x < 45 ? [`eGFR ${x}: halve the metformin.`, 'info'] : `eGFR ${x}.`; } },
    { id: 'stand', label: 'Fall check: stand and walk, blood pressure lying and standing', g: 'look', min: 4, run: () => 'Slow to stand up, drops 22 points on standing. Told to sit for a minute first.' },
    { id: 'bone', label: 'Bone density', g: 'look', min: 1, once: true, run: () => ['T-score -2.8: osteoporosis.', 'bad'] },
    { id: 'senses', label: 'Eyes and hearing', g: 'look', min: 2, run: () => 'New glasses, hearing aid cleaned.' },
    mood,
    { id: 'glip', label: 'Glipizide', g: 'start', min: 2, hold: true, load: 1, off: () => ['Glipizide stopped.', 'good'] },
    { id: 'basal', label: 'Basal insulin', g: 'start', min: 6, hold: true, load: 2.5, off: () => ['Insulin stopped, with a sugar check twice a week for a month.', 'good'] },
    { id: 'met', label: 'Metformin', g: 'start', min: 2, hold: true, load: 1, gate: (s) => s.v.gfr < 45 && 'not started under an eGFR of 45' },
    { id: 'sglt', label: 'SGLT2 inhibitor for the kidney', g: 'start', min: 4, hold: true, load: 0.5, gate: (s) => s.v.gfr < 20 && 'eGFR under 20' },
    { id: 'statin', label: 'Statin', g: 'start', min: 2, hold: true, load: 0.5 },
    { id: 'alen', label: 'Bone drug (alendronate, once a week)', g: 'start', min: 4, hold: true, load: 0.5, gate: (s) => (!done(s, 'bone') ? 'needs the bone density' : s.v.gfr < 35 && 'eGFR under 35: use another bone drug') },
    { id: 'zolp', label: 'Zolpidem at night', g: 'start', min: 2, hold: true, load: 0.5, gate: () => 'on the list of drugs to avoid at this age', off: (s) => (since(s, 'cbti') <= 6 ? ['Zolpidem tapered off while the sleep program ran. Sleeps as well as before.', 'good'] : ['Zolpidem stopped without a plan: four bad nights, much complaint.', 'info']) },
    { id: 'diph', label: 'Diphenhydramine at night', g: 'start', min: 2, hold: true, load: 0.5, gate: () => 'on the list of drugs to avoid at this age', off: () => ['Diphenhydramine stopped. Clearer in the mornings.', 'good'] },
    { id: 'ppi', label: 'Stomach acid blocker', g: 'start', min: 2, hold: true, load: 0.5, gate: () => 'no reason for it', off: () => 'Acid blocker lowered, then stopped. Two weeks of heartburn, then none.' },
    { id: 'cbti', label: 'Sleep program (CBT-I) in place of tablets', g: 'help', min: 4, gate: (s) => since(s, 'cbti') < 24 && 'done' },
    { id: 'tai', label: 'Balance and strength class, twice a week', g: 'help', min: 2, hold: true, load: 0.5 },
    { id: 'home', label: 'Therapist looks at the home: rails, light, rugs', g: 'help', min: 2, once: true },
    { id: 'box', label: 'Pharmacy packs the pills by day, daughter looks in', g: 'help', min: 3, hold: true },
    { id: 'wishes', label: 'Talk about what matters and who decides', g: 'help', min: 6, run: () => 'Wants to stay in her house, and names her daughter to decide if she cannot.' },
    ask, shots, treatMood,
  ],
  due: [
    { act: 'a1c', name: 'A1c', every: 6 }, { act: 'lows', name: 'Asked about lows', every: 6, only: (s) => s.on.glip !== undefined || s.on.basal !== undefined }, { act: 'kidney', name: 'Kidneys', every: 6 }, { act: 'stand', name: 'Fall check', every: 12 },
    { act: 'senses', name: 'Eyes and hearing', every: 12 }, { act: 'mood', name: 'Mood', every: 12 }, { act: 'shots', name: 'Vaccines', every: 12 }, { act: 'wishes', name: 'Wishes', every: 36 },
  ],
  life: [{ m: 58, text: 'Asks the same question twice. The daughter noticed it at Christmas.', run: (s) => { s.v.memory = 1; } }, saddens(84, 'Her sister died. Eats little, stays in.')],
  step: (s) => {
    s.v.push = s.v.memory && s.on.box === undefined ? -0.2 : 0;
    const w = f(s, 'glip') * 0.7 + f(s, 'basal') * 1.1 + f(s, 'met') * (s.v.gfr < 45 ? 0.5 : 0.9) + f(s, 'sglt') * 0.3;
    drift(s, 'a1c', clamp(8 + 0.006 * s.m - w, 5.8, 10.5), 0.3);
    s.v.gfr = Math.max(9, s.v.gfr - (2.7 * (1 - 0.45 * f(s, 'sglt'))) / 12);
    const lowDrug = raw(s, 'glip') * 0.16 + raw(s, 'basal') * 0.17; const tight = s.v.a1c < 7 ? 1.9 : s.v.a1c < 7.6 ? 1 : 0.5;
    hit(s, 'low', lowDrug * tight * (s.v.gfr < 45 ? 1.3 : 1) * (s.v.memory ? 1.4 : 1) * (since(s, 'lows') <= 6 ? 0.8 : 1), 'Found on the kitchen floor by the daughter: sugar 31 mg/dL.');
    const fall = 0.3 * (raw(s, 'zolp') ? 1.45 : 1) * (raw(s, 'diph') ? 1.25 : 1) * (1 - 0.23 * raw(s, 'tai', 3)) * (ever(s, 'home') ? 0.7 : 1) * (since(s, 'stand') <= 12 ? 0.9 : 1) * (since(s, 'senses') <= 14 ? 0.92 : 1) * (1 + s.m / 200) * (lowDrug && s.v.a1c < 7 ? 1.15 : 1);
    if (hit(s, 'fall', fall, 'A fall: stitches and a sore wrist.') && u(s.seed, s.m, 'bone') < 0.22 * (1 - 0.45 * f(s, 'alen', 12))) { s.ev.push({ m: s.m, key: 'break' }); say(s, 'The hip is broken.', 'bad'); }
    hit(s, 'admit', 0.16 + (s.v.a1c > 9 ? 0.15 : 0) + (raw(s, 'ppi') ? 0.02 : 0) + (s.v.gfr < 30 && raw(s, 'met') ? 0.08 : 0), 'Four days in hospital with a chest infection.');
  },
  good: (s) => s.v.a1c <= 8.2 && (s.v.a1c >= 7 || (s.on.glip === undefined && s.on.basal === undefined)), goodText: 'A1c not over 8.2%, and never under 7% on drugs that cause lows',
  usual: [[0, 'a1c'], ...every('a1c', 12, 6), [18, 'kidney'], [24, 'glip', 'off'], [42, 'kidney'], [54, 'bone'], [60, 'alen'], [66, 'kidney'], [78, 'diph', 'off'], [84, 'basal', 'off'], [90, 'kidney'], [96, 'met', 'off'], [108, 'wishes'], ...every('shots', 24)],
  careful: (s) => {
    const want: string[] = [], stop: string[] = [];
    if (s.m === 0) { stop.push('glip', 'diph'); want.push('a1c', 'lows', 'cbti', 'kidney', 'bone', 'tai', 'home'); }
    else { if (s.on.zolp !== undefined) stop.push('zolp'); if (s.on.basal !== undefined && s.v.a1c < 7.7) stop.push('basal'); want.push('sglt', 'alen', 'stand', 'wishes'); if (s.m >= 6) stop.push('ppi'); if ((last(s, 'gfr') ?? 99) < 30) stop.push('met'); if (s.v.memory) want.push('box'); if (s.v.sad) want.push('mood', 'treatmood'); if (s.on.basal === undefined && (last(s, 'a1c') ?? 0) > 8.4) want.push('basal'); }
    return { want, stop, next: s.m < 6 ? 3 : 6 };
  },
  lessons: (s) => [
    L((s.dec.find((d) => d.id === 'glip' && d.off)?.m ?? 999) <= 6, 'The glipizide went at once. At 77, an A1c of 6.4% on drugs that cause lows is a danger, not a success.', 'The drugs that cause lows stayed too long. In complex older adults the goal is under 8%, reached without lows.', 'later-life', ['dg-ada-goal', 'ol-beers']),
    L(s.on.zolp === undefined && s.on.diph === undefined && (s.dec.find((d) => d.id === 'zolp' && d.off)?.m ?? 0) <= 24, 'The night tablets came off, with a sleep program beside the taper.', 'The night tablets went on. They raise falls and cloud memory. Taper, with a sleep program beside it.', 'stopping-drugs', ['ol-beers', 'ol-beers-afp']),
    L(s.on.tai !== undefined && s.on.tai <= 12, 'The balance class started early: exercise cuts falls by about 23%.', 'No balance class, or late. Exercise is the best-proved way to prevent falls, by about 23%.', 'later-life', ['ol-exercise', 'ol-home']),
    L(s.on.sglt !== undefined && s.on.sglt <= 24, 'The SGLT2 inhibitor slowed the kidney loss.', 'The kidneys lost function year after year without an SGLT2 inhibitor. It can start down to an eGFR of 20.', 'heart-kidney-sugar', ['ol-dapackd', 'dt-ada11']),
    L(done(s, 'wishes') >= 1 && firstDid(s, 'wishes') <= 58, 'Her wishes were asked while she could still tell them.', 'The talk about wishes came late or never. Memory trouble began in year 5.', 'serious-illness', ['ol-detering']),
    L(s.on.box !== undefined, 'The pills were packed by day when memory failed.', 'Nobody noticed that she could no longer manage her pills alone.', 'taking-medicine', ['ol-minicog']),
  ].concat(count(s, 'low') ? [] : [L(true, 'Not one severe low in ten years.', '', 'hypoglycemia', ['dt-ada6'])]),
};

export const ADULTS: Patient[] = [t2, hf, copd, dep, old];
