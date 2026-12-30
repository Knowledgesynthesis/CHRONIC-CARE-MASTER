import { clamp } from '@/lib/longrun';
import { ask, cost, count, done, every, firstDid, fresh, L, lab, last, mood, saddens, shots, simple, treatMood } from './kit';
import { drift, ever, f, hit, measure, onTime, raw, say, since, u, type Patient, type S } from './years';

const kept = (p: Patient, s: S, act: string) => { const r = onTime(p, s).find((x) => x.d.act === act)?.cells ?? []; return r.filter((c) => c.ok).length >= r.length * 0.75; };
/** Month of the calendar when the ten years begin in January: 0 is January. */
const cal = (s: S) => s.m % 12;

/* ───────── asthma from 7 to 17 ───────── */
const asthma: Patient = {
  id: 'asthma', who: 'Boy, 7', line: 'Asthma, two emergency visits last year, only an albuterol inhaler.', age: 7, child: true, topic: 'asthma-children', src: ['aa-gina26', 'aa-smart', 'ab-camp'],
  story: 'Coughs at night once a week. His father smokes in the kitchen. 122 cm tall. The ten years start in January.',
  charts: [
    { key: 'act', name: 'Asthma control score (19 or under: not controlled)', unit: 'points', y: [5, 27], hue: 150, band: { lo: 20, hi: 25, label: 'controlled' }, d: 0 },
    { key: 'fev', name: 'FEV1', unit: '% of predicted', y: [60, 110], hue: 200, d: 0 },
    { key: 'cm', name: 'Height', unit: 'cm', y: [115, 185], hue: 30 },
  ],
  events: { attack: 'attack that needed steroid tablets', admit: 'hospital stay' },
  start: { v: { act: 17, fev: 84, cm: 122, tech: 0.55, smoke: 1, vape: 0, ics: 0 }, ad: 0.5 }, base: 0.68,
  acts: [
    lab('act', 'Control score', 1, 'act', 'Score', '', 1, 0, (_, x) => (x <= 19 ? ['Not controlled.', 'bad'] : ['Controlled.', 'good'])),
    { id: 'spiro', label: 'Spirometry', g: 'look', min: 3, run: (s) => `FEV1 ${measure(s, 'fev', 3, 0)}% of predicted.` },
    { id: 'height', label: 'Measure height, plot the speed', g: 'look', min: 1, run: (s) => { const o = s.obs.cm ?? []; const x = measure(s, 'cm', 0.3); const b = o.filter(([t]) => s.m / 12 - t >= 0.45).slice(-1)[0]; return b ? `Height ${x} cm: ${((x - b[1]) / (s.m / 12 - b[0])).toFixed(1)} cm a year.` : `Height ${x} cm.`; } },
    { id: 'tech', label: 'Watch the inhaler and spacer being used', g: 'look', min: 2, run: (s) => { const w = s.v.tech; s.v.tech = 1; return w < 0.8 ? ['Spacer was in a drawer, and he breathed through the nose. Shown again.', 'bad'] : ['Good technique.', 'good']; } },
    mood,
    { id: 'ics', label: 'Low-dose inhaled steroid every day', g: 'start', min: 3, hold: true, load: 2, gate: (s) => s.on.smart !== undefined && 'already in the one-inhaler plan' },
    { id: 'smart', label: 'One inhaler for every day and for relief (steroid plus formoterol)', g: 'start', min: 4, hold: true, load: 1, run: (s) => { delete s.on.ics; return ['Albuterol goes into the drawer. One inhaler for both jobs.', 'good']; } },
    { id: 'plan', label: 'Written action plan', g: 'help', min: 3, run: () => 'Green, yellow and red steps, one copy for the fridge, one for the bag.' },
    { id: 'smoke', label: 'Help the father stop smoking', g: 'help', min: 4, gate: (s) => (!s.v.smoke ? 'the home is smoke-free' : since(s, 'smoke') < 4 && 'the last try was under 4 months ago'), run: (s) => { if (u(s.seed, s.m, 'smoke') < 0.22) { s.v.smoke = 0; return ['He stopped. The home is smoke-free.', 'good']; } return 'He tried, and smokes on the balcony now. Better, not enough.'; } },
    { id: 'school', label: 'School: form, spare inhaler, teacher told', g: 'help', min: 2, gate: (s) => since(s, 'school') < 9 && 'done for this school year' },
    { id: 'teen', label: 'See the teenager alone for part of the visit', g: 'help', min: 4, gate: (s) => s.m < 48 && 'from about 11 or 12 years', run: (s) => { if (s.v.vape) { s.v.vape = 0; return ['Alone, he says that he vapes and leaves the inhaler at home. A plan for both.', 'good']; } return ['Alone, he says that the inhaler is embarrassing. He picks a time at home for it.', 'good']; } },
    ask, simple, cost, shots, treatMood,
  ],
  due: [
    { act: 'act', name: 'Control score', every: 6 }, { act: 'tech', name: 'Inhaler technique', every: 6 }, { act: 'spiro', name: 'Spirometry', every: 12 }, { act: 'height', name: 'Height', every: 12 },
    { act: 'plan', name: 'Action plan', every: 12 }, { act: 'shots', name: 'Flu vaccine', every: 12 }, { act: 'school', name: 'School form', every: 12, from: 6 }, { act: 'teen', name: 'Time alone', every: 12, from: 60 },
  ],
  life: [{ m: 62, text: 'He is 12. Nobody else in his class has an inhaler.' }, { m: 92, text: 'He is 14, and out a lot with new friends.', run: (s) => { s.v.vape = 1; } }],
  step: (s) => {
    s.v.push = s.m >= 62 && since(s, 'teen') > 14 ? -0.2 : 0; s.v.tech = Math.max(0.6, s.v.tech - 0.03);
    const ics = Math.max(f(s, 'ics', 2), f(s, 'smart', 2)) * s.v.tech; const smart = f(s, 'smart', 2) * s.v.tech;
    const taking = Math.max(raw(s, 'ics'), raw(s, 'smart')) * s.ad; if (taking > 0.3) s.v.ics += 1;
    const age = 7 + s.m / 12; const speed = age < 11 ? 5.8 : age < 13 ? 7.2 : age < 14.5 ? 9 : age < 16 ? 4.5 : 1.6;
    s.v.cm += (speed - (s.v.ics > 0 && s.v.ics <= 18 ? 0.55 : 0)) / 12;
    const smoky = s.v.smoke * 0.3 + s.v.vape * 0.3; const wave = [1.2, 1.2, 1.1, 1, 0.9, 0.7, 0.45, 0.9, 2.3, 1.3, 1.1, 1.2][cal(s)];
    drift(s, 'act', clamp(17.3 + 8 * ics + 1 * smart - 3 * smoky - (wave > 2 ? 1.5 : 0) - (s.v.sad ? 1.5 : 0), 6, 25), 0.45); drift(s, 'fev', clamp(83 + 14 * ics - 5 * smoky, 65, 104), 0.12);
    const rate = 0.95 * (1 - 0.5 * ics) * (1 - 0.4 * smart) * (1 + smoky) * wave * (since(s, 'shots') <= 12 ? 0.92 : 1) * (since(s, 'plan') <= 14 ? 0.85 : 1);
    if (hit(s, 'attack', rate, cal(s) === 8 ? 'September, back to school: an attack, steroid tablets for 5 days.' : 'An attack: steroid tablets for 5 days.') && u(s.seed, s.m, 'bed') < (since(s, 'plan') <= 14 ? 0.12 : 0.25)) { s.ev.push({ m: s.m, key: 'admit' }); say(s, 'Two nights in hospital on oxygen.', 'bad'); }
  },
  good: (s) => s.v.act >= 20, goodText: 'Control score 20 or more',
  usual: [[0, 'act'], [6, 'ics'], [12, 'act'], [24, 'act'], [30, 'plan'], [36, 'spiro'], [42, 'ics', 'off'], [60, 'ics'], [60, 'act'], [72, 'act'], [84, 'plan'], [96, 'spiro'], [102, 'smart'], ...every('shots', 24)],
  careful: (s) => ({
    want: s.m === 0 ? ['act', 'smart', 'tech', 'plan', 'smoke', 'shots', 'height'] : ['act', 'tech', 'ask', 'smoke', ...(s.m >= 60 && since(s, 'teen') >= 6 ? ['teen'] : []), ...(s.m <= 12 ? ['simple', 'cost'] : []), ...(cal(s) >= 6 && cal(s) <= 9 ? ['school', 'shots'] : [])],
    next: s.m < 6 ? 3 : (fresh(s, 'act', 3) ?? 25) <= 19 ? 3 : 6,
  }),
  lessons: (s) => [
    L((s.on.smart ?? 99) <= 6 || (s.on.ics ?? 99) <= 6 || s.dec.some((d) => ['ics', 'smart'].includes(d.id) && !d.off && d.m <= 6), 'An inhaled steroid from the start. Albuterol alone treats the cough and leaves the risk.', 'He was left on albuterol alone. Every child with asthma that needs treatment gets an inhaled steroid.', 'asthma-steps', ['aa-gina26', 'aa-beasley']),
    L(s.dec.some((d) => d.id === 'smart' && !d.off && d.m <= 48), 'One inhaler for every day and for relief: fewer attacks at the same dose, and less to carry.', 'One steroid and formoterol inhaler for both jobs would have cut attacks further.', 'asthma-steps', ['aa-smart', 'aa-gina26']),
    L(firstDid(s, 'teen') <= 74, 'He was seen alone from about 12, and told what his parents did not know.', 'At 12 he stopped using the inhaler in secret, and at 14 he began to vape. Time alone in every teenage visit finds both.', 'growing-up', ['tr-six']),
    L(kept(asthma, s, 'tech'), 'Technique was watched again and again.', 'Technique was rarely watched. Most children lose it within months.', 'asthma-inhalers', ['ab-sanchis']),
    L(kept(asthma, s, 'height'), `Height was followed. The steroid slows growth by about half a centimeter in the first year, once: he ends at ${s.v.cm.toFixed(0)} cm.`, 'Height was not followed. The effect of inhaled steroids is about 1 cm in the end, and parents ask about it.', 'asthma-children', ['ab-zhang', 'ab-camp']),
  ],
};

/* ───────── type 1 diabetes from 11 to 21 ───────── */
const t1: Patient = {
  id: 't1', who: 'Girl, 11', line: 'Type 1 diabetes for a year, A1c 8.7%.', age: 11, child: true, topic: 'dm-children', src: ['dg-ada-child', 'dg-ispad-goal', 'tr-t1gap'],
  story: 'Four injections a day and a finger-stick meter. Puberty is about to begin. The parents do everything now.',
  charts: [
    { key: 'a1c', name: 'A1c', unit: '%', y: [5, 12], hue: 246, band: { lo: 5, hi: 7, label: 'goal under 7' } },
    { key: 'tir', name: 'Time in range, 70 to 180 mg/dL', unit: '% of the day', y: [0, 100], hue: 150, band: { lo: 70, hi: 100, label: 'over 70%' }, d: 0 },
  ],
  events: { dka: 'hospital stay for ketoacidosis', low: 'severe low sugar', gap: 'month without any clinic', eye: 'eye or kidney damage found late' },
  start: { v: { a1c: 8.7, tir: 40, dose: 0.5, hurt: 0, gap: 0 }, on: ['mdi'], ad: 0.68 }, base: 0.74,
  acts: [
    lab('a1c', 'A1c', 1, 'a1c', 'A1c', '%', 0.12, 1, (_, x) => (x <= 7 ? ['At goal.', 'good'] : ['Above goal.', 'bad'])),
    { id: 'tir', label: 'Read the sensor report together', g: 'look', min: 3, gate: (s) => s.on.cgm === undefined && 'no sensor', run: (s) => `Time in range ${measure(s, 'tir', 2, 0)}%.` },
    { id: 'eyes', label: 'Eye exam', g: 'look', min: 1, run: (s) => { if (s.v.hurt > 0.8) { s.v.hurt = 0.3; return ['Early eye disease, sent to the eye clinic in time.', 'good']; } return 'No eye disease.'; } },
    { id: 'acr', label: 'Urine albumin', g: 'look', min: 1, run: () => 'Albumin ratio 9 mg/g: normal.' },
    { id: 'tsh', label: 'Thyroid test', g: 'look', min: 1, run: (s) => (s.m >= 60 && !s.v.thy ? ((s.v.thy = 1), ['TSH 14: thyroid is failing. Levothyroxine started.', 'good'] as [string, 'good']) : 'TSH normal.') },
    mood,
    { id: 'mdi', label: 'Insulin pens', g: 'start', min: 2, hold: true, load: 4, gate: (s) => s.on.aid !== undefined && 'uses an insulin pump', off: () => ['Insulin cannot stop. The pens stay.', 'bad'] },
    { id: 'cgm', label: 'Glucose sensor', g: 'start', min: 5, hold: true, load: -0.5 },
    { id: 'aid', label: 'Automated insulin pump (needs the sensor)', g: 'start', min: 8, hold: true, load: 2, gate: (s) => s.on.cgm === undefined && 'needs a sensor first', run: (s) => { delete s.on.mdi; return ['The pump now raises and lowers insulin by itself. She still enters meals.', 'good']; }, off: (s) => { s.on.mdi = s.m; return 'Back to pens.'; } },
    { id: 'dose', label: 'Go through the numbers and change the doses', g: 'start', min: 5, run: (s) => { s.v.dose = 1; return s.m > 10 && s.m < 72 ? 'Puberty: needs half as much insulin again. Ratios and basal changed.' : 'Ratios and basal changed.'; } },
    { id: 'sick', label: 'Sick-day plan: ketones, fluids, never stop insulin, who to call', g: 'help', min: 3 },
    { id: 'school', label: 'School plan and glucagon at school', g: 'help', min: 3, gate: (s) => (s.m > 86 ? 'finished school' : since(s, 'school') < 9 && 'done for this school year') },
    { id: 'teen', label: 'See her alone for part of the visit', g: 'help', min: 4, gate: (s) => s.m < 12 && 'from about 12 years', run: () => ['Alone, she says that she skips insulin when friends are around. Agreed: one text to her mother a day, no questions.', 'good'] },
    { id: 'ready', label: 'Practice for adult care: refills, dates, her own words', g: 'help', min: 4, gate: (s) => s.m < 36 && 'from about 14 years' },
    { id: 'move', label: 'Book the first adult visit and hand over', g: 'help', min: 5, once: true, gate: (s) => s.m < 84 && 'from 18 years', run: () => ['Adult clinic booked, letter sent, first visit before the last one here.', 'good'] },
    ask, cost, shots, treatMood,
  ],
  due: [
    { act: 'a1c', name: 'A1c', every: 3 }, { act: 'dose', name: 'Doses changed', every: 6 }, { act: 'eyes', name: 'Eyes', every: 24, from: 24 }, { act: 'acr', name: 'Urine albumin', every: 12, from: 48 }, { act: 'tsh', name: 'Thyroid', every: 24 },
    { act: 'mood', name: 'Mood', every: 12, from: 12 }, { act: 'sick', name: 'Sick-day plan', every: 12 }, { act: 'school', name: 'School plan', every: 12, until: 84 }, { act: 'ready', name: 'Practice for adult care', every: 12, from: 36, until: 96 }, { act: 'shots', name: 'Flu vaccine', every: 12 },
  ],
  life: [{ m: 30, text: 'She is 13 and wants to do it all alone. The parents step back.' }, saddens(50, 'She is 15. Her best friend moved away.'), { m: 86, text: 'She is 18 and leaves for college.' }, { m: 104, text: 'She is too old for the children’s clinic. This is where it closes its doors.', run: (s) => { s.v.gap = ever(s, 'move') ? 1 : done(s, 'ready') >= 2 ? 5 : 9; } }],
  step: (s) => {
    s.v.push = (s.m >= 30 && since(s, 'teen') > 14 ? -0.2 : 0) + (s.m >= 86 && done(s, 'ready') < 2 ? -0.08 : 0);
    const pub = s.m < 8 ? 0 : s.m < 72 ? 1 : 0.3; s.v.dose = Math.max(0.1, s.v.dose - (pub === 1 ? 0.13 : 0.06) * (s.on.aid !== undefined ? 0.5 : 1));
    if (s.v.gap > 1) { s.v.gap -= 1; s.v.dose = 0.1; s.ev.push({ m: s.m, key: 'gap' }); }
    const aid = raw(s, 'aid', 2), cgm = raw(s, 'cgm', 2);
    drift(s, 'a1c', clamp(10 + 0.8 * pub - 0.5 * cgm - 1.0 * aid - 1.1 * s.v.dose - 3.4 * (s.ad - 0.55), 5.9, 12), 0.3); s.v.tir = clamp(70 - 20 * (s.v.a1c - 7), 8, 92);
    s.v.hurt += 0.003 + 0.011 * Math.max(0, s.v.a1c - 7.2) * (s.m > 12 ? 1 : 0.5);
    hit(s, 'dka', 0.05 * (s.v.a1c > 9 ? 3 : s.v.a1c > 8 ? 1.5 : 1) * (s.ad < 0.5 ? 1.8 : 1) * (since(s, 'sick') <= 14 ? 0.55 : 1), 'Vomiting for a day with missed insulin: ketoacidosis, three days in hospital.');
    hit(s, 'low', 0.1 * (1 - 0.35 * cgm) * (1 - 0.4 * aid) * (s.v.a1c < 7 && !aid ? 1.5 : 1), 'A seizure from low sugar at night. Glucagon worked.');
    if (s.v.hurt > 1.3 + 2 * u(s.seed, 0, 'eye') && !count(s, 'eye')) { s.ev.push({ m: s.m, key: 'eye' }); say(s, 'Blurred vision: eye disease that had been there for years.', 'bad'); }
  },
  good: (s) => s.v.tir >= 60, goodText: 'Time in range 60% or more',
  usual: [[0, 'a1c'], [0, 'dose'], [0, 'school'], ...every('a1c', 6, 6), ...every('dose', 12, 12), [30, 'cgm'], [24, 'tsh'], [36, 'eyes'], [72, 'aid'], [84, 'eyes'], [60, 'mood'], ...every('shots', 24)],
  careful: (s) => {
    const want = s.m === 0 ? ['a1c', 'cgm', 'dose', 'sick', 'tsh', 'school'] : ['a1c', ...(s.on.aid === undefined ? ['aid'] : []), 'dose', ...(s.m >= 30 && since(s, 'teen') >= 6 ? ['teen'] : []), ...(s.v.sad ? ['mood', 'treatmood'] : []), ...(s.m >= 84 ? ['move'] : []), 'ask', 'tir', 'cost'];
    return { want, next: 3 };
  },
  lessons: (s) => [
    L((s.dec.find((d) => d.id === 'aid' && !d.off)?.m ?? 999) <= 24, 'The automated pump came early. It takes over the nights and part of the thinking.', 'The automated pump came late or never. ISPAD asks for an A1c of 6.5% or less with a sensor and automated pump, because it can be done safely.', 'dm-children', ['dg-ispad-goal', 'dg-aid']),
    L(done(s, 'dose') >= 24, 'Doses kept up with puberty.', 'Puberty needs 1 to 2 units per kg a day. Doses that stay the same for 6 months fall behind.', 'dm-children', ['dg-ispad-insulin']),
    L(firstDid(s, 'teen') <= 42, 'She was seen alone, and said what she skips.', 'At 13 her parents stepped back too fast. Share the work instead, and see her alone.', 'growing-up', ['tr-six', 'dg-ada-child']),
    L(!count(s, 'gap'), 'She moved to adult care without a gap.', `She had no clinic for ${count(s, 'gap')} months. In one US center the median gap was 8 months, and each month raised emergency visits by 7%.`, 'growing-up', ['tr-t1gap', 'tr-six']),
    L(kept(t1, s, 'tsh') && kept(t1, s, 'eyes'), 'Thyroid and eyes were checked on time.', 'Thyroid or eye checks were missed. Both are silent at first.', 'dm-children', ['dg-ada-child']),
    L(firstDid(s, 'treatmood') < 80, 'The depression at 15 was found and treated.', 'From age 12, ask about mood every year. Low mood at 15 doubled the missed doses.', 'depression-youth', ['dg-ada-child', 'md-uspstf-y']),
  ],
};

/* ───────── sickle cell disease from 1 to 11 ───────── */
const scd: Patient = {
  id: 'scd', who: 'Girl, 1', line: 'Sickle cell disease (HbSS), found by newborn screening.', age: 1, child: true, topic: 'sickle-cell', src: ['cc-aap-scd', 'cc-babyhug', 'cc-stop'],
  story: 'Swollen, painful fingers once. Takes penicillin twice a day. Hemoglobin 7.9.',
  charts: [
    { key: 'hb', name: 'Hemoglobin', unit: 'g/dL', y: [5, 12], hue: 350 },
    { key: 'hbf', name: 'Fetal hemoglobin', unit: '%', y: [0, 40], hue: 285, band: { lo: 20, hi: 40, label: 'over 20%: few crises' }, d: 0 },
    { key: 'tcd', name: 'Speed of blood in the brain arteries (TCD)', unit: 'cm/s', y: [100, 240], hue: 24, band: { lo: 100, hi: 170, label: 'normal: under 170' }, d: 0 },
  ],
  events: { pain: 'pain crisis in hospital', chest: 'acute chest syndrome', infect: 'blood infection', spleen: 'blood trapped in the spleen', stroke: 'stroke', counts: 'blood counts too low' },
  start: { v: { hb: 7.9, hbf: 24, tcd: 142, dose: 0 }, on: ['pen'], ad: 0.72 }, base: 0.78,
  acts: [
    { id: 'cbc', label: 'Blood count, and fit the hydroxyurea dose to it', g: 'look', min: 2, run: (s) => { const x = measure(s, 'hb', 0.2), y = measure(s, 'hbf', 1, 0); if (s.on.hu !== undefined && s.v.dose < 1) s.v.dose = Math.min(1, s.v.dose + 0.2); return `Hemoglobin ${x}, fetal hemoglobin ${y}%.${s.on.hu !== undefined ? s.v.dose >= 1 ? ' Best dose reached.' : ' Counts are safe: dose raised.' : ''}`; } },
    { id: 'tcd', label: 'Ultrasound of the brain arteries (TCD)', g: 'look', min: 2, gate: (s) => s.m < 12 && 'from 2 years', run: (s) => { const x = measure(s, 'tcd', 4, 0); return x >= 200 ? [`${x} cm/s: abnormal. Without treatment about 1 in 10 has a stroke each year.`, 'bad'] : x >= 170 ? [`${x} cm/s: borderline. Repeat in 3 months.`, 'info'] : [`${x} cm/s: normal.`, 'good']; } },
    { id: 'spleen', label: 'Fever and spleen plan: what to feel for, when to come the same hour', g: 'help', min: 4, run: () => 'The parents can feel the spleen, and know that 101.3 °F (38.5 °C) means hospital now, day or night.' },
    { id: 'pen', label: 'Penicillin twice a day', g: 'start', min: 2, hold: true, load: 2, off: (s) => (s.m >= 48 ? ['Penicillin stopped after the fifth birthday, all pneumococcal vaccines done.', 'good'] : ['Penicillin stopped before 5 years.', 'bad']) },
    { id: 'hu', label: 'Hydroxyurea once a day', g: 'start', min: 6, hold: true, load: 1, run: (s) => { s.v.dose = 0.6; return 'Hydroxyurea started at 20 mg/kg a day, blood count every 4 weeks at first.'; } },
    { id: 'tx', label: 'Monthly transfusions to prevent stroke', g: 'start', min: 6, hold: true, load: 3, gate: (s) => (last(s, 'tcd') ?? 0) < 200 && 'only for a TCD of 200 or more', run: () => ['First transfusion this week. Iron will need watching.', 'good'] },
    { id: 'pneu', label: 'Extra vaccines: pneumococcal, meningococcal', g: 'help', min: 2, gate: (s) => since(s, 'pneu') < 24 && 'up to date' },
    { id: 'pain', label: 'Pain plan for home', g: 'help', min: 3, run: () => 'Ibuprofen, fluids, warmth, and when to come in.' },
    { id: 'school', label: 'School plan: water, toilet, warm clothes, fever rule', g: 'help', min: 3, gate: (s) => (s.m < 44 ? 'from school age' : since(s, 'school') < 9 && 'done for this school year') },
    { id: 'later', label: 'Urine albumin and dilated eye exam', g: 'look', min: 2, gate: (s) => s.m < 106 && 'from 10 years', run: () => 'Both normal.' },
    { id: 'cure', label: 'Talk about cure: transplant and gene therapy', g: 'help', min: 5, run: () => 'Her brother is tested as a donor. The parents want time to think.' },
    ask, simple, cost, shots,
  ],
  due: [
    { act: 'cbc', name: 'Blood count', every: 3 }, { act: 'tcd', name: 'TCD', every: 12, from: 12 }, { act: 'spleen', name: 'Fever and spleen plan', every: 12, until: 72 }, { act: 'pneu', name: 'Extra vaccines', every: 48 }, { act: 'shots', name: 'Flu vaccine', every: 12 },
    { act: 'pain', name: 'Pain plan', every: 24 }, { act: 'school', name: 'School plan', every: 12, from: 48 }, { act: 'later', name: 'Urine and eyes', every: 12, from: 108 },
  ],
  life: [{ m: 62, text: 'The family moves. The new pharmacy does not stock hydroxyurea.', run: (s) => { s.v.away = 1; } }],
  step: (s) => {
    if (s.v.away && (since(s, 'ask') < s.m - 61 || since(s, 'cost') < s.m - 61)) s.v.away = 0; s.v.push = s.v.away ? -0.35 : 0;
    const hu = f(s, 'hu', 6) * s.v.dose; const tx = raw(s, 'tx', 2);
    drift(s, 'hbf', clamp(9 + 15 * Math.exp(-s.m / 14) + 24 * hu, 4, 38), 0.12); drift(s, 'hb', 7.7 + 1.9 * hu + 1.2 * tx, 0.2);
    const risky = u(s.seed, 0, 'tcd') < 0.3; const rise = risky && s.m > 30 ? Math.min(1, (s.m - 30) / 24) : 0;
    drift(s, 'tcd', 145 + 74 * rise * (1 - 0.85 * Math.min(1, hu * 1.35)) - 8 * hu - (tx ? 45 * rise : 0), 0.12);
    const mild = 1 - 0.62 * hu; const age = 1 + s.m / 12;
    hit(s, 'pain', 0.95 * mild * (since(s, 'pain') <= 24 ? 0.85 : 1) * (tx ? 0.4 : 1), 'A pain crisis: three days in hospital.');
    hit(s, 'chest', 0.2 * mild * (since(s, 'shots') <= 12 ? 0.9 : 1), 'Fever, cough and a new shadow on the film: acute chest syndrome.');
    hit(s, 'infect', (age < 5 ? 0.07 * (1 - 0.84 * raw(s, 'pen') * Math.min(1, s.ad * 1.2)) : 0.012) * (since(s, 'pneu') <= 48 ? 0.5 : 1), 'High fever: pneumococcus in the blood.');
    if (age < 6) hit(s, 'spleen', 0.07 * (since(s, 'spleen') <= 12 ? 0.6 : 1), since(s, 'spleen') <= 12 ? 'Pale and floppy, but the mother felt the big spleen and came at once.' : 'Pale and floppy since the morning: half her blood is in the spleen.');
    hit(s, 'stroke', s.v.tcd >= 200 ? (tx ? 0.008 : 0.11) : s.v.tcd >= 170 ? 0.015 : 0.003, 'Cannot lift her right arm: a stroke.');
    if (s.on.hu !== undefined && since(s, 'cbc') > 4) hit(s, 'counts', 0.18, 'White cells are too low: hydroxyurea paused for 2 weeks.');
    if (s.v.away && s.v.away < 2) { s.v.away = 2; }
  },
  good: (s) => s.v.hbf >= 20, goodText: 'Fetal hemoglobin 20% or more',
  usual: [[0, 'cbc'], [0, 'pneu'], ...every('cbc', 6, 6), [18, 'tcd'], [30, 'hu'], [48, 'pen', 'off'], [54, 'tcd'], [66, 'school'], [90, 'tcd'], [72, 'pain'], ...every('shots', 12)],
  careful: (s) => ({
    want: [...(s.m === 0 ? ['hu', 'spleen', 'pneu', 'cbc', 'pain'] : ['cbc', ...((last(s, 'tcd') ?? 0) >= 200 ? ['tx'] : (last(s, 'tcd') ?? 0) >= 170 ? ['tcd'] : []), ...(s.v.away ? ['ask', 'cost'] : []), ...(s.m === 6 ? ['simple', 'cost'] : []), ...(s.m === 12 ? ['cure'] : [])])],
    stop: s.m >= 50 ? ['pen'] : [], next: 3,
  }),
  lessons: (s) => [
    L((s.dec.find((d) => d.id === 'hu' && !d.off)?.m ?? 999) <= 6, 'Hydroxyurea started in the second year of life. It is offered to every child with HbSS from 9 months, not only after crises.', 'Hydroxyurea waited. It is offered to every child with HbSS from 9 months: in BABY HUG it halved pain crises.', 'sickle-cell', ['cc-aap-scd', 'cc-babyhug']),
    L(kept(scd, s, 'tcd'), 'The brain arteries were checked every year from age 2.', 'Yearly TCD from 2 to 16 years was missed. It is the only way to see the stroke risk before the stroke.', 'sickle-cell', ['cc-ash-cns', 'cc-stop']),
    ...((s.tru.tcd ?? []).some(([, x]) => x >= 200) ? [L(ever(s, 'tx'), 'The abnormal TCD was answered with transfusions, which cut strokes by over 90% in the STOP trial.', 'The speed in the brain arteries went over 200 cm/s and no transfusions followed.', 'sickle-cell', ['cc-stop', 'cc-twitch'])] : []),
    L(!s.dec.some((d) => d.id === 'pen' && d.off && d.m < 48), 'Penicillin went on to the fifth birthday.', 'Penicillin stopped too early. It prevents 84% of pneumococcal infections up to age 5.', 'sickle-cell', ['cc-props']),
    L(kept(scd, s, 'cbc'), 'Blood counts kept the dose high and safe.', 'Too few blood counts: the dose stayed low, or the white cells fell unseen.', 'drug-monitoring', ['cc-ash-hu']),
    L(!s.v.away, 'After the move somebody asked, and the hydroxyurea came again.', 'After the move the pharmacy had no hydroxyurea, and nobody asked. A falling fetal hemoglobin was the only sign.', 'taking-medicine', ['cc-ash-hu']),
  ],
};

export const CHILDREN: Patient[] = [asthma, t1, scd];
