import { useEffect } from 'react';
import { Cite } from '@/components/ui/Cite';
import { TOOLS } from '@/components/tools';
import { useProgress } from '@/store/progress';

interface F { name: string; formula: string; example: string; note?: string }
const GROUPS: { title: string; src: string[]; items: F[] }[] = [
  { title: 'Sugar and insulin', src: ['dg-adag', 'dg-gmi', 'dg-ispad-insulin', 'dt-titrate'], items: [
    { name: 'Average glucose from A1c', formula: '28.7 x A1c - 46.7', example: 'A1c 8%: 183 mg/dL (10.2 mmol/L)' },
    { name: 'GMI from a sensor', formula: '3.31 + 0.02392 x mean glucose in mg/dL', example: 'Mean 150: 6.9%', note: 'It differs from the lab A1c by 0.5 or more in 28 of 100 people.' },
    { name: 'Carb ratio', formula: '500 / total daily dose = grams for 1 unit', example: '40 units a day: 12.5 g', note: 'Under 6 years use 330 or 250.' },
    { name: 'Correction factor', formula: '1,800 / total daily dose = fall in mg/dL for 1 unit', example: '40 units a day: 45 mg/dL', note: 'In mmol/L use 100. With marked insulin resistance use 1,500.' },
    { name: 'First basal dose in type 2', formula: '10 units, or 0.1 to 0.2 unit/kg once a day', example: '90 kg: 9 to 18 units' },
  ] },
  { title: 'Kidneys', src: ['ol-ckdepi', 'ol-child-gfr', 'ol-kfre'], items: [
    { name: 'eGFR, adult (CKD-EPI 2021)', formula: '142 x min(Cr/k, 1)^a x max(Cr/k, 1)^-1.2 x 0.9938^age (x 1.012 in women)', example: 'Man, 60, creatinine 1.4: 58', note: 'k is 0.7 in women and 0.9 in men. a is -0.241 in women and -0.302 in men.' },
    { name: 'eGFR, child (bedside Schwartz)', formula: '0.413 x height in cm / creatinine', example: '120 cm, creatinine 0.5: 99' },
  ] },
  { title: 'Is the change real?', src: ['nm-westgard', 'nm-creat', 'nm-steady'], items: [
    { name: 'Smallest real change (RCV)', formula: '2.77 x root(lab CV squared + person CV squared), in percent', example: 'Creatinine, lab 1.1% and person 4.4%: 12.6%', note: 'Within it, two results of an unchanged person differ by chance 95 times in 100.' },
    { name: 'Steady state', formula: 'share reached = 1 - 0.5 ^ (time / half-life)', example: '5 half-lives: 97%', note: 'Take the blood level after that, not before.' },
    { name: 'How many must be treated', formula: '100 / (percent without - percent with treatment)', example: '10% against 8%: 50 people' },
  ] },
  { title: 'Growing up', src: ['cd-cdc-bmi', 'cd-stadio', 'tr-corr', 'aa-camp'], items: [
    { name: 'BMI', formula: 'kg / (m x m)', example: '45 kg, 1.40 m: 23.0' },
    { name: 'Severe obesity in a child', formula: '100 x BMI / 95th percentile for age and sex', example: 'Boy, 12, BMI 30 against 24.2: 124%, class 2', note: 'Class 2 from 120% or BMI 35, class 3 from 140% or BMI 40, whichever is lower.' },
    { name: 'Family height', formula: '(father + mother + 13 cm for a boy, - 13 cm for a girl) / 2', example: '178 and 165 cm, girl: 165 cm', note: 'Most children end within 10 cm of it.' },
    { name: 'Growth speed', formula: '(height now - height before) / years between', example: '2.4 cm in 6 months: 4.8 cm a year', note: 'Measure at least 6 months apart. Under 5 cm a year from 5 to puberty needs a look.' },
    { name: 'Corrected age', formula: 'age - (40 - weeks at birth)', example: '6 months old, born at 28 weeks: about 3 months', note: 'For growth and milestones in the first 2 years, never for vaccines.' },
  ] },
  { title: 'Smoke, sleep and mood', src: ['ca-lungca', 'ax-spiel', 'ax-cafpk', 'md-mcid'], items: [
    { name: 'Pack-years', formula: 'packs a day x years smoked', example: '1.5 packs for 20 years: 30' },
    { name: 'Sleep efficiency', formula: '100 x time asleep / time in bed', example: '5.5 of 8.5 hours: 65%', note: '85% or more is usual in good sleepers.' },
    { name: 'Caffeine left', formula: 'dose x 0.5 ^ (hours / half-life)', example: '200 mg at 2 pm, half-life 5 hours: 50 mg at midnight', note: 'Late in pregnancy the half-life is about 10 hours or more.' },
    { name: 'PHQ-9 over time', formula: '5 points: real change. Half: response. Under 5: remission', example: '18 to 8: response, not yet remission' },
  ] },
];

const CALCS: string[] = ['a1c-translate', 'goal-setter', 'egfr-dose', 'bolus-math', 'child-dose', 'glucagon-pick', 'child-bp', 'stage-map', 'h2fpef', 'neck-vein', 'target-dose', 'child-hf-dose', 'track-picker', 'ics-dose', 'biologic-match', 'gold-grid', 'bode', 'oxygen-criteria', 'cabin-altitude', 'copd-shots', 'pack-years', 'phq-reader', 'gad-reader', 'screen-math', 'anx-dose', 'sleep-window', 'caffeine-clock', 'change-or-chance', 'how-many', 'steady-state', 'monitor-ring', 'drift-dose', 'steroid-stress', 'ckd-grid', 'kfre', 'hydroxy-steps', 'enzyme-dose', 'bmi-map', 'epi-device', 'velocity', 'parent-target', 'corrected-age', 'hip-watch', 'lace', 'cost-coach'];

export default function Formulas() {
  const visit = useProgress((s) => s.visit);
  useEffect(() => visit('formulas'), [visit]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Formulas</h1>
        <p className="mt-1 text-muted-foreground">The arithmetic of long-term care, each line with a worked example. The calculators from across the site are collected at the bottom.</p>
      </div>
      {GROUPS.map((g) => (
        <section key={g.title}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{g.title}</h2><Cite ids={g.src} /></div>
          <div className="overflow-hidden rounded-2xl border">
            {g.items.map((f) => (
              <div key={f.name} className="grid gap-1 border-b p-3 last:border-b-0 sm:grid-cols-[11rem_1fr]">
                <div className="text-sm font-semibold">{f.name}</div>
                <div className="space-y-0.5 text-sm">
                  <code className="block rounded bg-muted px-2 py-1 font-mono text-[13px]">{f.formula}</code>
                  <div className="text-muted-foreground">e.g. {f.example}</div>
                  {f.note && <div className="text-xs text-muted-foreground">{f.note}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Calculators</h2>
        {CALCS.map((k) => <div key={k}>{TOOLS[k]?.()}</div>)}
      </section>
    </div>
  );
}
