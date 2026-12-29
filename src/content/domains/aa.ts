import type { CaseFile, CaseStep, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Asthma: diagnosis, control, steps.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `aa-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `aa-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `aa-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
/** A case step. The first letter of a choice marks it: "+" correct, "-" not. */
const step = (prompt: string, rows: D[], choices: [string, string][]): CaseStep => ({
  prompt, ...(rows.length ? { data: rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) })) } : {}),
  choices: choices.map(([t, feedback]) => ({ text: t.slice(1), feedback, ...(t[0] === '+' ? { correct: true } : {}) })),
});
const K = (topic: string, n: number, title: string, setting: string, steps: CaseStep[], takeaway: string, src: string[]): CaseFile => ({ id: `case-${topic}-${n}`, topic, title, setting, steps, takeaway, src: src.map((s) => `aa-${s}`) });

const sources: Source[] = [
  S('gina26', 'Global Initiative for Asthma. Summary Guide for Asthma Management and Prevention, 2026', 2026, 'https://ginasthma.org/wp-content/uploads/2026/07/GINA-Summary-Guide-2026-WEB-WMS.pdf'),
  S('gina25', 'Global Initiative for Asthma. Summary Guide 2025: dose tables for inhaled steroids and ICS-formoterol', 2025, 'https://ginasthma.org/wp-content/uploads/2025/11/GINA-Summary-Guide-2025-WEB_FINAL-WMS.pdf', 'the 2026 dose tables could not be opened; the 2026 steps were checked against these'),
  S('ginarep', 'Global Initiative for Asthma. Strategy Report 2026: definition, diagnosis, assessment', 2026, 'https://ginasthma.org/2026-gina-strategy-report/', 'first chapters read'),
  S('erj', 'GINA 2026 executive summary. Eur Respir J 2026', 2026, 'https://doi.org/10.1183/13993003.02304-2026'),
  S('ers22', 'Stanojevic S and others. ERS/ATS technical standard on interpretive strategies for lung function tests. Eur Respir J 2022', 2022, 'https://publications.ersnet.org/content/erj/60/1/2101499'),
  S('gli', 'Bowerman C and others. A race-neutral approach to the interpretation of lung function: GLI Global. Am J Respir Crit Care Med 2023', 2023, 'https://doi.org/10.1164/rccm.202205-0963OC', 'official equations used for the drawings'),
  S('ers-adult', 'Louis R and others. European Respiratory Society guidelines for the diagnosis of asthma in adults. Eur Respir J 2022', 2022, 'https://boris.unibe.ch/165794/1/13993003.01585-2021.full.pdf'),
  S('ers-child', 'Gaillard EA and others. European Respiratory Society guidelines for the diagnosis of asthma in children aged 5 to 16 years. Eur Respir J 2021', 2021, 'https://boris.unibe.ch/155972/1/Gaillard_EurRespirJ_2021_AAM.pdf'),
  S('uk24', 'BTS, NICE and SIGN. Asthma pathway 2024: objective tests for diagnosing asthma', 2024, 'https://rightdecisions.scot.nhs.uk/asthma-pathway-bts-nice-sign-sign-244/diagnosis/objective-tests-for-diagnosing-asthma-in-adults-young-people-and-children-aged-5-to-16-with-a-history-suggestive-of-asthma'),
  S('aaron', 'Aaron SD and others. Reevaluation of diagnosis in adults with physician-diagnosed asthma. JAMA 2017', 2017, 'https://doi.org/10.1001/jama.2016.19627', 'abstract only'),
  S('act', 'Chipps BE and others. Asthma Control Test categories in a US cohort. J Asthma Allergy 2024', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11317051', 'secondary source for the score bands'),
  S('actmid', 'Schatz M and others. The minimally important difference of the Asthma Control Test. J Allergy Clin Immunol 2009', 2009, 'https://doi.org/10.1016/j.jaci.2009.06.053', 'abstract only'),
  S('cact', 'Liu AH and others. Development and validation of the Childhood Asthma Control Test. J Allergy Clin Immunol 2007', 2007, 'https://doi.org/10.1016/j.jaci.2006.12.662', 'abstract only'),
  S('epr3', 'Classification of asthma severity (US Expert Panel Report 3, 2007), table in the MSD Manual', 2024, 'https://www.msdmanuals.com/professional/multimedia/table/classification-of-asthma-severity', 'secondary copy of the 2007 US table'),
  S('nhlbi', 'NHLBI. Asthma care quick guide for clinicians: 2020 focused updates to the asthma management guidelines', 2021, 'https://internet-prod.nhlbi.nih.gov/sites/default/files/publications/Asthma%20Clinicians%20Guide%20508_02-03-21.pdf'),
  S('sabina', 'Nwaru BI and others. Overuse of short-acting beta2-agonists in asthma is associated with increased risk of exacerbation and mortality (SABINA Sweden). Eur Respir J 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7160635'),
  S('sygma1', 'O\'Byrne PM and others. Inhaled combined budesonide-formoterol as needed in mild asthma (SYGMA 1). N Engl J Med 2018', 2018, 'https://doi.org/10.1056/NEJMoa1715274', 'abstract only'),
  S('start', 'Beasley R and others. Controlled trial of budesonide-formoterol as needed for mild asthma (Novel START). N Engl J Med 2019', 2019, 'https://doi.org/10.1056/NEJMoa1901963', 'abstract only'),
  S('batura', 'LaForce C and others. As-needed albuterol-budesonide in mild asthma (BATURA). N Engl J Med 2025', 2025, 'https://doi.org/10.1056/NEJMoa2504544', 'abstract only'),
  S('mandala', 'Papi A and others. Albuterol-budesonide fixed-dose combination rescue inhaler for asthma (MANDALA). N Engl J Med 2022', 2022, 'https://doi.org/10.1056/NEJMoa2203163', 'abstract only'),
  S('care', 'Hatter L and others. Budesonide-formoterol versus salbutamol as reliever therapy in children with mild asthma (CARE). Lancet 2025', 2025, 'https://doi.org/10.1016/S0140-6736(25)00861-X', 'abstract only; a correction was published in September 2026'),
  S('smart', 'Sobieraj DM and others. Inhaled corticosteroids and long-acting beta-agonists as controller and quick relief therapy: meta-analysis. JAMA 2018', 2018, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5876810'),
  S('airsupra', 'Airsupra (albuterol and budesonide) prescribing information, September 2025', 2025, 'https://nctr-crs.fda.gov/fdalabel/services/spl/set-ids/e60aa9f9-5139-44df-b886-ebddc3c7eb13/spl-doc'),
  S('aero', 'Symbicort Aerosphere (budesonide and formoterol) prescribing information, April 2026', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/216579s001lbl.pdf'),
  S('breztri', 'Breztri Aerosphere (budesonide, glycopyrrolate, formoterol) prescribing information, 2026', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/212122Orig1s009lbl.pdf'),
  S('monte', 'FDA requires boxed warning about serious mental health side effects for montelukast', 2020, 'https://www.fda.gov/drugs/drug-safety-and-availability/fda-requires-boxed-warning-about-serious-mental-health-side-effects-asthma-and-allergy-drug'),
  S('beasley', 'Beasley R and others. Inhaled corticosteroid therapy in adult asthma: time for a new therapeutic dose terminology. Am J Respir Crit Care Med 2019', 2019, 'https://ourarchive.otago.ac.nz/esploro/outputs/journalArticle/Inhaled-Corticosteroid-Therapy-in-Adult-Asthma/9926530363301891', 'abstract only'),
  S('bloom', 'Bloom CI and others. Association of dose of inhaled corticosteroids and frequency of adverse events. Am J Respir Crit Care Med 2025', 2025, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11755354/'),
  S('camp', 'Kelly HW and others. Effect of inhaled glucocorticoids in childhood on adult height (CAMP). N Engl J Med 2012', 2012, 'https://doi.org/10.1056/NEJMoa1203229', 'abstract only'),
  S('rank', 'Rank MA and others. The risk of asthma exacerbation after stopping low-dose inhaled corticosteroids: meta-analysis. J Allergy Clin Immunol 2013', 2013, 'https://doi.org/10.1016/j.jaci.2012.11.038', 'abstract only'),
];

/* ───────────── 1. Is it asthma? ───────────── */
const DX = 'asthma-diagnosis';
const dx: Topic = {
  id: DX, name: 'Is it asthma?', short: 'Is it asthma', pillar: 'asthma', hue: 204, icon: 'ScanSearch',
  oneLiner: 'Two halves make the diagnosis: symptoms that vary and airflow that is shown to vary, on paper, before treatment.',
  bigIdeas: [
    'Asthma is variation. A person who is breathless in the same way every day needs another explanation.',
    'Get one objective result before the first controller dose: treatment hides the evidence within weeks.',
    'A normal test on a good day excludes nothing. Test again on a bad day, or provoke the airway.',
    'One in three adults with a recent asthma label had no current asthma when it was tested again.',
    'The rules differ by age and by country. Write down which rule was met, with the numbers.',
  ],
  tools: ['spiro-lab', 'peak-flow-diary', 'odds-of-asthma'],
  facts: [
    F('What asthma is', '- Asthma: respiratory symptoms (wheeze, breathlessness, chest tightness, cough) that change over time and in strength, together with airflow out of the lungs that also changes.\n- It is an umbrella for several diseases, usually with chronic airway inflammation.\n- Airflow limitation may become fixed later.', ['gina26', 'ginarep']),
    F('The words on a lung function report', '- FEV1: air blown out in the first second. FVC: all the air blown out.\n- Obstruction: FEV1/FVC below the lower limit of normal, which is the 5th percentile for age, sex and height.\n- Peak expiratory flow (PEF): the fastest flow of one hard blow.\n- FeNO: nitric oxide in breath, in parts per billion (ppb), a marker of type 2 (allergic-type) inflammation.\n- Bronchodilator response: the rise in FEV1 or FVC 10 to 15 minutes after albuterol 200 to 400 mcg.', ['ers22', 'gina26', 'ginarep']),
    F('Why the airflow varies', 'Inflamed airway walls swell, make mucus and overreact: the muscle around them tightens after triggers that others do not notice, and lets go again. That swing is what every asthma test looks for. Eosinophils and FeNO rise when type 2 inflammation drives it, which is also when inhaled steroids work best.', ['ginarep', 'gina26']),
    F('Symptoms that fit, symptoms that do not', '- Fit: more than one symptom, worse at night or on waking, varying over days, set off by colds, exercise, allergens, laughter, cold air or smoke.\n- Do not fit: cough alone, daily phlegm, chest pain, light-headedness or tingling, and breathlessness on exercise with noisy breathing IN.', ['ginarep']),
    F('Bronchodilator response: three rules', '- GINA, adults: FEV1 or FVC up 12% or more from baseline AND 200 mL or more.\n- GINA, 6 to 17 years: FEV1 up 12% or more of the PREDICTED value.\n- ERS/ATS 2022: up more than 10% of predicted, all ages.\n- UK: either the adult 12% and 200 mL, or 10% of predicted; children 12% from baseline or 10% of predicted.\n- PEF can stand in: up 20% in adults, 15% in children, on the same meter.', ['gina26', 'ers22', 'uk24'], { varies: true }),
    F('Prepare for the test', 'Hold albuterol for 4 hours, formoterol and salmeterol for 24 hours, vilanterol and indacaterol for 48 hours. If the person could not, test anyway and write the last dose on the report.', ['gina26']),
    F('Two weeks of peak flow', '- Best of 3 blows, morning and evening, one meter, 2 weeks.\n- Daily variability = (highest minus lowest) divided by their mean. Average the days.\n- GINA: more than 10% in adults, more than 13% in children. UK: 20% or more.\n- Specific when clearly high, but it misses many people: useful where spirometry is not at hand.', ['gina26', 'uk24', 'ers-adult'], { varies: true }),
    F('FeNO and eosinophils', '- FeNO above 50 ppb from 12 years, above 35 ppb in children, or eosinophils above the laboratory range support asthma in a person with the right symptoms.\n- The UK lets either one settle the diagnosis (50 ppb in adults, 35 ppb from 5 to 16) when the history fits. GINA uses them as support only.\n- Smoking and steroid treatment lower FeNO; hay fever and eczema raise it. A low value excludes nothing.', ['gina26', 'uk24', 'ginarep'], { varies: true, updated: 'Updated 2024' }),
    F('Challenge tests', 'For symptoms with normal airflow. Positive when FEV1 falls 20% or more on methacholine, or more than 10% and 200 mL after exercise in adults, more than 12% of predicted in children. Overreaction also occurs with hay fever, cystic fibrosis and preterm lungs, so a negative test in an untreated person helps more than a positive one.', ['ginarep', 'gina26']),
    F('Already on a steroid inhaler?', '- Few symptoms and FEV1 above 70%: cut the steroid by 25 to 50% and retest in 2 to 4 weeks, with a written plan.\n- Frequent symptoms and FEV1 below 70%: step up and retest in 1 to 2 months. A clear rise confirms it.\n- FEV1 up 12% and 200 mL after 4 weeks of steroid also counts as proof in adults (12% of predicted in children).', ['gina26', 'ginarep']),
    F('Overdiagnosis', 'Canada retested 613 adults labeled within 5 years, tapering their drugs. Current asthma was ruled out in 33%, and 2% had a serious heart or lung disease instead. Those without asthma had been tested less often at the start (44% against 56%). A label without a number deserves a retest.', ['aaron']),
    F('What else it could be, by age', '- Under 5: viral wheeze, swallowed object, reflux, cystic fibrosis, floppy airway. See [[asthma-children]].\n- 6 to 17: blocked nose with cough, inducible laryngeal obstruction, foreign body, bronchiectasis, congenital heart disease, vaping injury.\n- Adults: COPD, heart failure ([[hf-types]]), laryngeal obstruction, ACE inhibitor cough, breathing pattern disorder, blood clot in the lung (diagnosis: Cardio Master), tumor.', ['ginarep']),
    F('Kinds of asthma worth naming', '- Allergic: starts in childhood, with eczema or hay fever, responds well to steroids.\n- Non-allergic, adult-onset, with obesity: often needs more than a steroid.\n- With fixed airflow limitation after many years.\n- Work-related: ask every adult with new asthma whether days off are better, and refer early.', ['ginarep']),
  ],
  traps: [
    'Diagnosing on wheeze "heard once" and a good answer to albuterol by story alone, with no number in the chart.',
    'Calling normal spirometry on a symptom-free day proof against asthma.',
    'Using the adult 200 mL rule in a small child: a 7-year-old may never reach it. Use percent of predicted.',
    'Averaging a two-week peak flow diary and missing the one crash or the pattern of work days.',
    'Reading noisy breathing in as wheeze: that is the throat, and more albuterol will not help.',
  ],
};
const dxQ: Question[] = [
  Q(DX, 1, 'A 9-year-old has wheeze with colds and a night cough. FEV1 is 1.42 L before and 1.66 L after albuterol; predicted FEV1 is 1.80 L. The ratio is under the lower limit before. How do you read the response?', ['Not met: only a rise of 400 mL counts at this age', 'Met: the rise is 13% of the predicted value', 'Met only if FeNO is raised as well', 'Cannot be read under the age of 12'], 1, 'The rise is 240 mL, which is 13% of the predicted 1.80 L. GINA asks for 12% or more of predicted from 6 to 17 years. The 200 mL rule belongs to adults, and FeNO supports but is not required.', ['gina26']),
  Q(DX, 2, 'A 41-year-old was told she has asthma 3 years ago after a chest infection. No test was done. She takes a daily low-dose steroid inhaler and has no symptoms. FEV1 is 98% of predicted. What is the best plan?', ['Go on for life with the same dose, since she is well', 'Stop the inhaler today and discharge her', 'Add a long-acting bronchodilator and review', 'Reduce the steroid and retest in 2 to 4 weeks'], 3, 'Few symptoms and an FEV1 above 70% allow a careful reduction with a plan and a retest. In a Canadian cohort a third of such labels were not confirmed. Stopping at once without a plan risks an attack, and adding a drug treats a disease that nobody has shown.', ['gina26', 'aaron']),
  Q(DX, 3, 'A 15-year-old swimmer has sudden noisy breathing during races that stops within minutes. Albuterol before racing does nothing. Spirometry at rest is normal and the lower half of the loop is flat during an episode. What is the next test?', ['Laryngoscopy during exercise', 'A 4-week trial of inhaled steroid', 'Chest CT with contrast', 'Total IgE and skin tests'], 0, 'A flat breath-in limb with a normal breath-out points to the larynx. Seeing the vocal folds during symptoms proves inducible laryngeal obstruction. A steroid trial treats the wrong airway, and allergy tests or a chest CT do not look at the site.', ['ginarep']),
  Q(DX, 4, 'A 34-year-old has chest tightness twice a week. Spirometry today, on a good day, is normal with a 3% change after albuterol. FeNO is 18 ppb. What do you tell her?', ['Asthma has been ruled out by two normal tests, no more visits', 'She has asthma and should start treatment now', 'Not settled: keep a peak flow diary and retest when it is tight', 'The tests are unreliable and should be ignored'], 2, 'Asthma varies, so tests on a good day are often normal, and low FeNO excludes nothing. A diary for 2 weeks, a test on a bad day or a challenge test can still catch it. Starting treatment without evidence creates the label that is hard to remove later.', ['gina26', 'ers-adult']),
  Q(DX, 5, 'A baker, 38, has had cough and wheeze for 6 months. Two weeks of peak flow show evening values 25% under the morning on work days and flat curves on both weekends. What matters most?', ['Send him home with albuterol for work', 'Repeat the diary in the spring', 'Give a course of oral steroid first', 'Refer now for work-related asthma'], 3, 'Falls on work days with recovery on days off point to a cause at work, here probably flour. Early removal from exposure gives the best chance of recovery, so referral comes now. Albuterol alone hides it, and a steroid course would flatten the curve before it is proven.', ['ginarep', 'gina26']),
  Q(DX, 6, 'In a 10-year-old with a 50% chance of asthma, FeNO is 32 ppb. The European guideline gives 57% sensitivity and 81% specificity at 25 ppb. What is the chance now?', ['About 50%, it adds nothing', 'About 75%, not yet a diagnosis', 'About 95%, the diagnosis is made', 'About 25%, asthma is now unlikely'], 1, 'The likelihood ratio is 0.57 / 0.19 = 3, so odds of 1 become 3, or 75%. That guideline wants two abnormal objective tests, so spirometry with a bronchodilator comes next. A 95% chance would need a ratio near 19, and no single asthma test has that.', ['ers-child']),
  Q(DX, 7, 'A 63-year-old with 40 pack-years has daily breathlessness for years. The ratio is 0.52 before and 0.53 after albuterol, FEV1 rises 2%. Which statement fits?', ['Asthma is likely: the ratio is low', 'Lung volumes must be low as well, so restriction', 'Fixed obstruction: think of COPD first', 'The blow was poor and says nothing'], 2, 'A low ratio that does not move in a long-time smoker with constant symptoms is COPD until shown otherwise. A low ratio shows obstruction, not its cause. Restriction would leave the ratio normal or high. Long-standing asthma can look the same, so ask about childhood.', ['ers22', 'ginarep']),
];
const dxC = C(DX, [
  ['Asthma, in one line', 'Respiratory symptoms that vary over time and strength, plus expiratory airflow shown to vary.'],
  ['Obstruction on spirometry', 'FEV1/FVC below the lower limit of normal (5th percentile), not a fixed 0.70.'],
  ['Bronchodilator response, adult, GINA', 'FEV1 or FVC up 12% or more from baseline AND 200 mL or more.'],
  ['Bronchodilator response, 6 to 17 years, GINA', 'FEV1 up 12% or more of the predicted value (or PEF up 15%).'],
  ['ERS/ATS 2022 rule', 'A rise of more than 10% of the predicted FEV1 or FVC.'],
  ['How to work out daily peak flow variability', '(Highest minus lowest) divided by the mean of the two. Average it over 2 weeks. GINA: above 10% adults, above 13% children. UK: 20%.'],
  ['FeNO levels that support asthma', 'Above 50 ppb from 12 years, above 35 ppb in children. Low values do not exclude it.'],
  ['Hold before spirometry', 'Albuterol 4 hours; formoterol, salmeterol 24 hours; vilanterol, indacaterol 48 hours.'],
  ['Share of adults whose recent asthma label was not confirmed', '33% (203 of 613) in Canada; 2% had a serious other disease.'],
  ['Flat lower half of the flow-volume loop', 'Obstruction above the trachea on breathing in: inducible laryngeal obstruction, not asthma.'],
]);
const dxK: CaseFile[] = [
  K(DX, 1, 'The cough that came back every fall', 'Zuri, 8, seen at a clinic in West Palm Beach with her grandfather, who has custody', [
    step('September. A third wheezy cold in a year. Between colds she coughs at night twice a week. She has eczema. What comes first?', [['Oxygen saturation', '97%'], ['Chest', 'scattered wheeze on breathing out'], ['Weight', '26 kg']], [
      ['-Start a steroid inhaler today and see if the cough goes', 'It might help, and the proof would be gone. She is well enough to be tested first.'],
      ['+Spirometry before and after albuterol, today', 'She is wheezing now: the best day to catch the change in airflow.'],
      ['-Chest CT to look for bronchiectasis', 'Nothing here points to it: no wet cough every day, no clubbing, normal growth.'],
    ]),
    step('She blows well. What do the numbers say?', [['FEV1 before', '1.10 L (predicted 1.52)', 'low'], ['FEV1 after', '1.31 L'], ['FEV1/FVC before', '0.71 (lower limit 0.79)', 'low']], [
      ['+Obstructed, and up 14% of predicted: met', '210 mL is 14% of 1.52 L. The child rule asks for 12% of predicted.'],
      ['-Obstructed, but the rise in liters is too small', 'The 200 mL rule is for adults, and she passed even that by chance.'],
      ['-Normal for her age and height', 'The ratio is under the lower limit of normal.'],
    ]),
    step('Asthma is diagnosed and written down with the numbers. Four weeks into a daily low-dose steroid, her grandfather says the cough is gone. What do you do?', [['Night cough', 'none in 3 weeks'], ['FEV1', '1.44 L']], [
      ['-Stop the inhaler: she is cured', 'The steroid is why she is well. Stopping it more than doubles the risk of an attack.'],
      ['-Double the dose now, before the winter colds arrive', 'She is controlled. More drug adds harm and no gain.'],
      ['+Go on, watch her technique, review in 3 months', 'The rise in FEV1 on treatment is a second proof of asthma.'],
    ]),
    step('A year later a new school asks whether the diagnosis is real, because "she looks fine". What settles it?', [['Attacks this year', 'none'], ['FEV1', '96% of predicted']], [
      ['-A normal FEV1 today shows that she outgrew it', 'She is on treatment, and asthma varies.'],
      ['+The first spirometry report, in her chart', 'The numbers from the untreated day answer the question for years.'],
      ['-A fresh FeNO and allergy panel', 'Neither proves or removes the diagnosis in a treated child.'],
    ]),
  ], 'Test the child on the bad day, before treatment, and keep the report.', ['gina26', 'ers-child', 'rank']),
  K(DX, 2, 'Eleven years of blue inhalers', 'Marek, 52, truck driver, new to the practice in January', [
    step('He was told "asthma" at 41. He uses albuterol daily and has no controller. Breathless on every slope, never clearly better. Which question changes the picture most?', [['Smoking', '30 cigarettes a day for 32 years', 'high'], ['Body mass index', '31'], ['Saturation', '95%']], [
      ['-Which brand of albuterol he prefers', 'It does not help to tell asthma from anything else.'],
      ['-Whether a cousin has hay fever', 'A distant family story moves the chance very little.'],
      ['+Whether any day is really good', 'Asthma has good days. Constant breathlessness needs another explanation.'],
    ]),
    step('No good days, and cough with phlegm each morning. Spirometry:', [['FEV1 before', '1.92 L (55% of predicted)', 'low'], ['FEV1 after', '2.00 L (+4%)'], ['FEV1/FVC after', '0.55 (lower limit 0.68)', 'low']], [
      ['+Fixed obstruction: treat as COPD, look for asthma features', 'Ratio low after albuterol, no response, heavy smoking.'],
      ['-Severe asthma: refer him now to start a biologic drug', 'Asthma has not been shown, and he has never had an inhaled steroid.'],
      ['-Restriction from his weight, so advise weight loss first', 'Weight alone leaves the ratio normal.'],
    ]),
    step('February. He is on a long-acting bronchodilator pair and says stairs are easier. Eosinophils are 420, FeNO 61 ppb, and his mother says he "had a chest" as a boy. What now?', [['Eosinophils', '420 per microliter', 'high'], ['FeNO', '61 ppb', 'high']], [
      ['-Ignore it: the diagnosis is already made', 'Both diseases can sit in one chest, and it changes treatment.'],
      ['-Stop all inhalers and start over', 'Dangerous in a man with an FEV1 of 55%.'],
      ['+Add an inhaled steroid and retest', 'Signs of asthma with COPD: no long-acting bronchodilator without a steroid.'],
    ]),
    step('May. On triple treatment. How do you use the retest?', [['FEV1', '2.36 L (+0.44 L since January)'], ['Cigarettes', '10 a day', 'high']], [
      ['-FEV1 is still low, so the steroid failed and can be stopped now', 'A rise of 440 mL, 23%, is far more than chance.'],
      ['+Airflow varied: record asthma and COPD, keep the steroid', 'Between visits FEV1 rose over 12% and 200 mL. The steroid must stay in any later plan.'],
      ['-Record asthma only and delete COPD', 'The ratio stays under the limit after albuterol, with 48 pack-years.'],
    ]),
    step('He asks what will help most from here.', [], [
      ['+Stopping smoking, with drugs and support', 'It slows the loss of lung function and lets the steroid work better.'],
      ['-A higher dose of the inhaled steroid', 'He has had the gain. More brings pneumonia, above all with COPD.'],
      ['-Home oxygen', 'His saturation is 95%.'],
    ]),
  ], 'An old label without a number is a question. Test, treat what you find, and test again.', ['gina26', 'ginarep', 'ers22', 'bloom']),
];

/* ───────────── 2. Control, severity and risk ───────────── */
const CT = 'asthma-control';
const ct: Topic = {
  id: CT, name: 'Control, severity and risk', short: 'Control', pillar: 'asthma', hue: 190, icon: 'Gauge',
  oneLiner: 'Control is how the last 4 weeks went. Risk is what the next year may bring. Severity is what it takes to keep both quiet.',
  bigIdeas: [
    'Ask four questions about the last 4 weeks, then ask about attacks in the last year. They are different questions.',
    'A person with few symptoms can still have a dangerous attack. Quiet is not the same as safe.',
    'Severity is judged looking back, from the treatment that keeps control. It does not choose the first step.',
    'Before any step up: watch the inhaler, count the refills, check the diagnosis.',
    'Three albuterol canisters a year is a warning, twelve is an alarm.',
  ],
  tools: ['control-check', 'puff-counter', 'severity-old-new'],
  facts: [
    F('Four words kept apart', '- Control: symptoms and limits in the past 4 weeks.\n- Risk: the chance of attacks, lost lung function and drug side effects ahead.\n- Severity: how much treatment it takes to keep asthma controlled.\n- Severe attack (exacerbation): worsening that needs oral steroids for days, an emergency visit or a hospital stay.', ['gina26', 'ginarep']),
    F('The four questions', 'In the past 4 weeks:\n- Day symptoms more than twice a week?\n- Any night waking from asthma?\n- Albuterol for symptoms more than twice a week? (Leave out puffs before exercise. Do not count this for a budesonide-formoterol reliever.)\n- Anything given up because of asthma?\nNo yes: well controlled. 1 or 2: partly. 3 or 4: not controlled.', ['gina26']),
    F('Scores: ACT and C-ACT', '- Asthma Control Test (from 12 years): 5 to 25. 20 or more well controlled, 16 to 19 not well, 15 or less very poorly controlled.\n- A change of 3 points matters. A score 3 lower went with 33% more attacks in the next year.\n- Childhood version (4 to 11 years, child and parent): 0 to 27; 19 or less means not controlled (sensitivity 68%, specificity 74%).', ['act', 'actmid', 'cact']),
    F('Risk of an attack, even with few symptoms', '- A severe attack in the past year; ever intubated or in intensive care for asthma.\n- Albuterol: 3 or more 200-puff canisters a year.\n- No steroid inhaler, missed doses, wrong technique.\n- FEV1 under 60% of predicted, or a large bronchodilator response.\n- Raised eosinophils or FeNO.\n- Smoke, vaping, allergens, air pollution.\n- Food allergy, obesity, sinus disease, reflux, pregnancy.\n- Money, housing or mental health trouble.', ['gina26']),
    F('Canisters in the pharmacy record', 'In 365,324 Swedes aged 12 to 45, against 0 to 2 canisters a year:\n- 3 to 5: attacks 1.26 times, deaths 1.26 times.\n- 6 to 10: 1.44 and 1.67 times.\n- 11 or more: 1.77 and 2.35 times.\nNearly one in three collected 3 or more. GINA marks 12 or more a year as a sign of a much higher risk of dying. This is association: heavy use marks danger and also hides it.', ['sabina', 'gina25']),
    F('Mild, moderate, severe: what GINA means today', '- Mild: well controlled on as-needed low-dose ICS-formoterol, or on a low daily steroid (ICS, inhaled corticosteroid). Avoid the word with patients: people with "mild" asthma also have severe attacks.\n- Difficult to treat: not controlled on a medium or high dose of ICS with a long-acting bronchodilator (LABA).\n- Severe: still not controlled when high-dose ICS-LABA is taken well and other causes are dealt with. See [[asthma-severe]].', ['gina26']),
    F('The 2007 US severity table, with the right units', 'For people not yet on a controller, 12 and over. The worst row decides.\n- Intermittent: 2 days a week or fewer, 2 nights a MONTH or fewer, FEV1 over 80%.\n- Mild persistent: more than 2 days a week, 3 to 4 nights a MONTH, FEV1 over 80%.\n- Moderate: daily, more than 1 night a WEEK, FEV1 60 to 80%.\n- Severe: all day, often 7 nights a WEEK, FEV1 under 60%.\n- 2 or more oral steroid courses a year: persistent.', ['epr3']),
    F('Why the old class no longer sets the step', 'It rated an untreated moment, its cut-offs were agreed, not measured, and "intermittent" led to albuterol alone, which leaves attacks unprevented. GINA matches the first treatment to symptoms and risk, then watches the response. US insurers, school forms and the ICD-10 codes still use the four names, so you must know them.', ['gina26', 'epr3', 'sygma1'], { varies: true }),
    F('Before you step up: five checks', '- Watch the inhaler being used and correct it. See [[asthma-inhalers]].\n- Ask about missed doses without blame, and count refills.\n- Look for triggers: smoke, vaping, allergens, work, beta-blockers, aspirin and NSAIDs.\n- Treat the nose, reflux with symptoms, obesity, anxiety, depression.\n- Ask again whether it is asthma.\nThen step up if it is still not controlled.', ['gina26']),
    F('How often to look', '- 1 to 3 months after starting or changing treatment.\n- Then every 3 to 12 months.\n- Within a week after an attack.\n- Every 4 to 6 weeks in pregnancy.\n- Lung function at the start, after 3 to 6 months of treatment, then every 1 to 2 years, more often with risk.\n- In children: height at least once a year.', ['gina26', 'ginarep', 'erj']),
    F('Children tell it differently', 'A child who stops running reports no symptoms. Ask what they no longer do, ask about nights at both homes, and ask the school how often the inhaler comes out. Parents often rate control higher than the child does. From 5 years down other questions apply: [[asthma-children]].', ['gina26', 'cact']),
    F('When to refer', '- More than one attack a year on medium or high-dose ICS-LABA.\n- More than one oral steroid course in a year.\n- Doubt about the diagnosis, suspected work-related asthma.\n- Any past near-fatal attack, or asthma with food allergy.', ['gina26', 'ginarep']),
  ],
  traps: [
    'Asking "How is your asthma?" and writing "fine". Ask the four questions.',
    'Calling asthma mild in a person who was in hospital last spring.',
    'Counting night waking per month where the old table counts per week.',
    'Stepping up because of symptoms when the inhaler has been empty since May.',
    'Refilling albuterol for the sixth time this year without a visit.',
  ],
};
const ctQ: Question[] = [
  Q(CT, 1, 'In the past 4 weeks a 13-year-old had chest tightness on 3 days a week, woke once at night, used albuterol twice a month and missed no sport. How is control?', ['Well controlled', 'Not controlled', 'Partly controlled', 'Cannot be judged without spirometry'], 2, 'Two answers are yes: symptoms more than twice a week and any night waking. One or two yes is partly controlled, three or four is not controlled. Lung function belongs to risk, not to the four questions.', ['gina26']),
  Q(CT, 2, 'A 29-year-old scores 22 on the Asthma Control Test. She had two oral steroid courses this year and once needed a ventilator. What do you conclude?', ['High risk of an attack in spite of good symptom control', 'Well controlled, review in 12 months', 'The score proves that she hides her symptoms from you', 'Low risk, so begin to step treatment down'], 0, 'Attacks in the past year and any past ventilation are among the strongest risk markers, and no score asks about them. A 12-month gap or a step down ignores that risk. Nothing suggests that she is hiding anything: symptoms and risk simply differ.', ['gina26', 'act']),
  Q(CT, 3, 'A pharmacist calls: a 24-year-old collected 13 albuterol canisters and 2 steroid inhalers this year. He has no visit booked. What is the best response?', ['Refuse the refill until he is seen', 'Refill, and add a nebulizer at home', 'Refill and see him next year as planned', 'Refill once and see him within days'], 3, 'Thirteen canisters a year marks a much higher risk of death, and two steroid inhalers cover a small part of the year. He needs a visit now and must not be left without a reliever, so refusing is dangerous. A nebulizer makes the same undertreatment easier to hide.', ['sabina', 'gina25', 'gina26']),
  Q(CT, 4, 'A student reads in an old handout: "Night waking 4 times a month means moderate persistent asthma." What does the 2007 US table say?', ['Correct: that is moderate persistent', '3 to 4 nights a month is mild persistent', '4 nights a month is severe persistent', 'Night waking is not in the table'], 1, 'In that table 3 to 4 nights a month is mild persistent, more than one night a week is moderate, and often 7 nights a week is severe. The units change from month to week halfway across, which is where copies go wrong.', ['epr3']),
  Q(CT, 5, 'A 7-year-old on daily low-dose steroid has symptoms 4 days a week. What do you do before changing the prescription?', ['Order a chest CT', 'Double the daily dose for 3 months, then review', 'Watch him use the inhaler and check refills', 'Switch to montelukast for a month'], 2, 'Wrong technique and missed doses are the commonest reasons for poor control and cost nothing to fix. Doubling a dose that does not reach the lung changes nothing. A CT is not a routine step, and montelukast is weaker than a steroid and has a boxed warning.', ['gina26', 'monte']),
  Q(CT, 6, 'A 45-year-old on budesonide-formoterol as needed only takes it 3 days a week. She has no night waking and gives nothing up. Symptoms come 2 days a week. What about the reliever question?', ['It is not counted for this inhaler', 'Yes: more than twice a week', 'Yes: any use counts', 'It counts double, as a steroid is inside'], 0, 'The question about reliever use was written for albuterol. With ICS-formoterol each puff also treats the inflammation, so use is not scored. All four answers are no: she is well controlled. The average use still helps to decide whether daily doses are needed.', ['gina26']),
  Q(CT, 7, 'A man of 58 stays uncontrolled on medium-dose ICS-LABA. His technique is right, he collects every refill, and he smokes. Which label fits today?', ['Severe asthma', 'Mild asthma', 'Moderate persistent asthma', 'Difficult-to-treat asthma'], 3, 'Not controlled on a medium dose is difficult to treat. The word severe is kept for asthma that stays uncontrolled after contributing factors such as smoking are dealt with and a high dose is taken well. The persistent classes belong to people not yet on a controller.', ['gina26', 'epr3']),
];
const ctC = C(CT, [
  ['Control, risk, severity', 'Control: the past 4 weeks. Risk: attacks and harm ahead. Severity: how much treatment it takes.'],
  ['Four control questions', 'Past 4 weeks: day symptoms over 2 a week, any night waking, albuterol over 2 a week, any limitation. 0 well, 1 to 2 partly, 3 to 4 not controlled.'],
  ['ACT bands', '5 to 25. 20 or more well, 16 to 19 not well, 15 or less very poorly controlled.'],
  ['ACT change that matters', '3 points.'],
  ['C-ACT', 'Ages 4 to 11, 0 to 27. 19 or less: not controlled.'],
  ['Canisters that mark risk', '3 or more a year: more attacks. 12 or more: markedly higher risk of death (GINA).'],
  ['Difficult-to-treat asthma', 'Not controlled on medium or high-dose ICS-LABA, before other causes are dealt with.'],
  ['Severe asthma', 'Not controlled on optimized high-dose ICS-LABA with other causes treated, or worse whenever the high dose is cut.'],
  ['Night waking in the 2007 US table', '2 a month or fewer intermittent; 3 to 4 a month mild; more than 1 a week moderate; often 7 a week severe.'],
  ['Review after starting treatment', 'At 1 to 3 months, then every 3 to 12 months; within a week after an attack.'],
]);
const ctK: CaseFile[] = [
  K(CT, 1, 'Fine, thanks', 'Tomasz, 12, plays trombone; lives with his mother who works nights', [
    step('October. His mother says his asthma is "fine". What do you ask?', [['Last visit', '14 months ago'], ['Prescription', 'low-dose steroid daily, albuterol']], [
      ['-Whether she thinks it is mild, moderate or severe', 'Families cannot answer that, and it does not measure anything.'],
      ['+Days, nights, puffs and things given up, in 4 weeks', 'Four concrete questions find what "fine" hides.'],
      ['-Whether he wants a different color of inhaler', 'Kind, but it tells you nothing about control.'],
    ]),
    step('Answers: tight chest 4 days a week, woke twice this month, albuterol 5 days a week, switched from trombone to triangle. How is control?', [['Childhood score at age 11', '23'], ['Today, adult version', '14', 'low']], [
      ['+Not controlled: four of four', 'Each answer is yes, and 14 points is in the very poor band.'],
      ['-Partly controlled: he still goes to school', 'Partly means 1 or 2 yes.'],
      ['-Changed by 9 points, so clearly worse', 'He is worse, but the two versions use different scales and cannot be subtracted.'],
    ]),
    step('The pharmacy record is on the screen.', [['Albuterol canisters, 12 months', '8', 'high'], ['Steroid inhalers, 12 months', '1 (one lasts 60 days)', 'low'], ['FEV1', '71% of predicted', 'low']], [
      ['-Step up to a medium-dose combination inhaler, twice a day', 'He has had 2 months of drug in 12. A stronger inhaler would sit in the same drawer.'],
      ['-Report the mother for neglect today', 'First find out what stands in the way. She came, and she is asking.'],
      ['+Ask what makes the daily inhaler hard, watch him use it', 'One inhaler of 60 days covers a sixth of the year.'],
    ]),
    step('He says: "Mornings I am alone, and the albuterol works." Together you choose one inhaler for daily use and symptoms. What do you book?', [], [
      ['-A visit in 12 months, as before', 'Too long after a change in a child at risk.'],
      ['+A visit in 4 to 6 weeks and a written action plan', 'GINA asks for review within 1 to 3 months; with this record, earlier is better.'],
      ['-No date, but the advice to come if it gets worse', 'He did not come when it got worse last time.'],
    ]),
    step('January. No nights, tight chest once a week, back on trombone. FEV1 93%.', [['Score', '21'], ['Inhalers collected', '2 of 2']], [
      ['+Well controlled: go on, look again in 3 months', 'One quiet winter month is a good start, not yet a reason to cut.'],
      ['-Step down today, since all four answers are no', 'He needs about 3 months of control first, and it is the season of colds.'],
      ['-Stop the reliever, since he no longer needs it now', 'Nobody with asthma should be without one.'],
    ]),
  ], '"Fine" is an opinion. Four questions and one pharmacy record are data.', ['gina26', 'act', 'sabina']),
  K(CT, 2, 'Good score, bad year', 'Adaeze, 36, lawyer, moved to Florida in March', [
    step('April. New patient visit. She has few symptoms and wants refills only.', [['Asthma Control Test', '21'], ['Oral steroid courses, 12 months', '3', 'high'], ['Lifetime', 'one night in intensive care, 2019']], [
      ['-Refill and see her in a year', 'Three severe attacks in 12 months is the finding of the day.'],
      ['+Tell her that the score is good and the risk is high', 'Attacks and an intensive care stay predict the next attack better than symptoms do.'],
      ['-Repeat the score and ask her to answer more strictly', 'The score is right. It does not ask about attacks.'],
    ]),
    step('What do you look for next?', [['FEV1', '58% of predicted', 'low'], ['Eosinophils', '510 per microliter', 'high'], ['Drug', 'high-dose ICS-LABA, all refills collected']], [
      ['+Technique, nose and sinuses, aspirin, smoke, home', 'Find what can be treated before you call it severe.'],
      ['-Nothing more: the numbers already show severe asthma', 'That word needs the checks to be done first.'],
      ['-A lower steroid dose, since the score is 21', 'Not with three attacks and an FEV1 of 58%.'],
    ]),
    step('May. Technique is right. She has lost her sense of smell and has polyps. Ibuprofen once "started a bad week". What does this change?', [['CT sinuses', 'polyps on both sides', 'high']], [
      ['-Nothing: polyps are a separate disease for another doctor', 'Nose and lung are one airway here.'],
      ['-Try ibuprofen in the office', 'A challenge belongs in a specialist unit, never in a clinic room.'],
      ['+Aspirin-sensitive asthma is likely: no NSAIDs, refer', 'Polyps, lost smell and a reaction to an NSAID belong together, and there are drugs for both nose and lung.'],
    ]),
    step('August. After 3 months of nasal steroid and no NSAIDs she had one more attack. The specialist asks which name to use.', [['Oral steroid courses since April', '1', 'high'], ['Treatment', 'high-dose ICS-LABA, taken well']], [
      ['-Moderate persistent', 'A 2007 name for people not yet on a controller.'],
      ['+Severe asthma with type 2 inflammation', 'Uncontrolled on a high dose, taken well, with other causes treated.'],
      ['-Difficult to treat, cause not yet searched', 'The search is done. This is what is left.'],
    ]),
  ], 'Score the month, then count the attacks of the year. The second number decides the danger.', ['gina26', 'gina25', 'act']),
];

/* ───────────── 3. Stepping treatment up and down ───────────── */
const ST = 'asthma-steps';
const st: Topic = {
  id: ST, name: 'Stepping treatment up and down', short: 'Steps', pillar: 'asthma', hue: 225, icon: 'Layers',
  oneLiner: 'Every step contains an inhaled steroid. Go up after the checks, come down after three quiet months, never to zero.',
  bigIdeas: [
    'Albuterol alone is no longer a step. The first step already contains a steroid.',
    'One inhaler for daily use and for symptoms (MART) prevents more attacks than two inhalers at the same steroid dose.',
    'Most of what a steroid can do is done at a low dose. High doses add little benefit and real harm.',
    'Review 1 to 3 months after every change, up or down.',
    'US labels, the US guideline and GINA do not say the same. Know which one your prescription follows.',
  ],
  tools: ['step-sim', 'track-picker', 'ics-dose', 'step-down'],
  facts: [
    F('The names in the inhaler', '- ICS: inhaled corticosteroid, treats the inflammation.\n- SABA: short-acting reliever, albuterol.\n- LABA: long-acting bronchodilator (formoterol, salmeterol, vilanterol). Never without an ICS in asthma.\n- LAMA: long-acting muscarinic blocker (tiotropium, glycopyrrolate).\n- AIR: anti-inflammatory reliever, a reliever puff that contains an ICS.\n- MART (US: SMART): ICS-formoterol as maintenance and reliever in one inhaler. Formoterol works because it starts within minutes; salmeterol does not.', ['gina26', 'nhlbi']),
    F('Why no step is albuterol alone', 'Albuterol opens the airway and leaves the inflammation. SYGMA 1 (3,836 people from 12 years, 1 year): severe attacks 0.20 a year on a reliever alone, 0.07 on budesonide-formoterol as needed, 0.09 on daily budesonide. As-needed use took 17% of the steroid dose, but daily treatment gave more weeks with good control (44% against 34%).', ['sygma1']),
    F('GINA Track 1, from 12 years (preferred)', 'Budesonide-formoterol 160/4.5 (US puff; 200/6 metered):\n- Steps 1 and 2: 1 puff as needed, nothing daily.\n- Step 3: 1 puff once or twice a day, plus 1 as needed.\n- Step 4: 2 puffs twice a day, plus 1 as needed.\n- Step 5: refer; add a LAMA, test for a biologic.\n- More than 12 puffs in one day, daily puffs included: medical care the same day.', ['gina25', 'gina26']),
    F('GINA Track 2, from 12 years', 'With albuterol, or albuterol-budesonide, as the reliever:\n- Step 1: albuterol-budesonide as needed, or an ICS puff every time albuterol is taken.\n- Step 2: low-dose ICS daily.\n- Step 3: low-dose ICS-LABA daily.\n- Step 4: medium-dose ICS-LABA.\n- Step 5: refer.\nFits a person who is sure to take the daily inhaler. If not, the reliever alone is left.', ['gina26'], { updated: 'Updated 2026' }),
    F('Children 6 to 11', '- Step 1: low-dose ICS-formoterol as needed (new in 2026), or an ICS puff with each albuterol dose.\n- Step 2: low-dose ICS daily.\n- Step 3: MART, budesonide-formoterol 80/4.5, 1 puff once a day plus 1 as needed; or low-dose ICS-LABA; or medium-dose ICS.\n- Step 4: MART 1 puff twice a day plus 1 as needed, or medium-dose ICS-LABA; ask a specialist.\n- Limit 8 puffs a day. MART is not used at Step 5.\n- 5 and under: [[asthma-children]].', ['gina26', 'gina25'], { updated: 'Updated 2026' }),
    F('The trials in children and in mild asthma', '- CARE (360 children, 5 to 15): budesonide-formoterol 50/3, 2 puffs as needed, 0.23 attacks a year against 0.41 on albuterol (rate ratio 0.55, 0.35 to 0.86).\n- Novel START (668 adults): 0.195 against 0.400 (0.49, 0.33 to 0.72).\n- BATURA (2,516, mostly adults): albuterol-budesonide, severe attack in 5.1% against 9.1% (hazard ratio 0.53, 0.39 to 0.73).\n- MANDALA (3,132 people already on a controller): albuterol-budesonide against albuterol, hazard ratio 0.74 (0.62 to 0.89).', ['care', 'start', 'batura', 'mandala'], { updated: 'Updated 2025' }),
    F('MART against two inhalers', 'From 12 years, against the same steroid dose as ICS-LABA plus albuterol: 6.4 fewer people per 100 with an attack (risk ratio 0.68, 0.58 to 0.80). From 4 to 11 years one trial of 341 children pointed the same way. Do not mix: a person on fluticasone-salmeterol keeps albuterol, or albuterol-budesonide from 18, as the reliever.', ['smart', 'gina26', 'erj']),
    F('The US guideline and US labels', '- NAEPP 2020: Step 1 is still albuterol as needed. Step 2 from 12 years: daily low ICS, or 2 to 4 puffs of albuterol followed by an ICS puff, as needed. Steps 3 and 4 from 4 years: MART. Up to 8 puffs a day (36 mcg formoterol) from 4 to 11, 12 puffs (54 mcg) from 12.\n- Labels: no budesonide-formoterol inhaler is labeled for as-needed use. Symbicort Aerosphere, labeled for asthma from 12 years since April 2026, says 2 puffs twice a day and no more.\n- Albuterol-budesonide (Airsupra): 18 and over, 2 puffs as needed, at most 12 puffs in 24 hours.', ['nhlbi', 'aero', 'airsupra'], { varies: true, updated: 'Updated 2026' }),
    F('Daily steroid doses, low / medium / high (mcg)', 'Total a day, metered:\n- Budesonide powder: 200 to 400 / over 400 to 800 / over 800. Age 6 to 11: 100 to 200 / to 400 / over 400.\n- Fluticasone propionate: 100 to 250 / to 500 / over 500. Age 6 to 11: 50 to 100 / to 200 / over 200.\n- Beclomethasone extrafine: 100 to 200 / to 400 / over 400. Age 6 to 11: 50 to 100 / to 200 / over 200.\n- Fluticasone furoate: 100 low, 200 high; age 6 to 11: 50.', ['gina25']),
    F('What a higher dose buys', '80 to 90% of the benefit is reached at 200 to 250 mcg of fluticasone propionate a day. In 162,202 UK adults new to ICS, low doses carried no added risk; pneumonia rose 2.3 times at medium and 4.1 times at high dose (1 more per 230 and per 93 people a year). Sicker people get higher doses, so part of this is not the drug. Use a high dose for 3 to 6 months at most, then come down.', ['beasley', 'bloom', 'gina26']),
    F('Steroid safety in daily life', '- Hoarseness and thrush: spacer with a metered-dose inhaler, rinse and spit after daily doses.\n- Growth: budesonide 400 mcg a day for 4 to 6 years cost 1.2 cm of adult height, lost early and not adding up. Attacks and oral steroids cost more health. Measure height every year.\n- Adrenal suppression: high doses for long, or repeated oral courses. Think of it with tiredness, weight loss or low glucose, and never stop suddenly.', ['camp', 'gina26', 'erj']),
    F('Add-on drugs', '- LAMA: for asthma not controlled on ICS-LABA. Tiotropium mist from 6 years; Breztri (budesonide, glycopyrrolate, formoterol) from 12 years since April 2026, 2 puffs twice a day. Over budesonide-formoterol it added 42 and 107 mL of FEV1 before the morning dose in its two trials.\n- Montelukast: weaker than ICS. Boxed warning since 2020: agitation, nightmares, low mood, suicidal thoughts. Ask about mood before and during, and stop it if they appear.\n- Biologics: [[asthma-severe]].', ['breztri', 'monte', 'erj'], { updated: 'Updated 2026' }),
    F('Coming down', '- When: well controlled for 2 to 3 months (children at least 3), no attack risk that worries you, not in pregnancy, before travel or with a cold.\n- How: cut the ICS by 25 to 50%, keep the plan for bad days, review, wait 2 to 3 months, repeat.\n- Where it ends: low-dose ICS once a day, or as-needed ICS-formoterol. Not nothing: stopping a low dose led to 23 more attacks per 100 people over 27 weeks (risk ratio 2.35).\n- Pregnancy: keep what works, review every 4 to 6 weeks.', ['gina26', 'rank']),
  ],
  traps: [
    'Starting with albuterol "to see how it goes" and never adding the steroid.',
    'Telling a person on fluticasone-salmeterol to take extra puffs for symptoms. Only formoterol fits that use.',
    'Doubling the steroid for symptoms instead of adding a long-acting bronchodilator.',
    'Stepping down in October, or a week before a long trip.',
    'Dropping the steroid and keeping the long-acting bronchodilator.',
    'Leaving a 9-year-old on the hospital dose for three years because nobody booked the step down.',
  ],
};
const stQ: Question[] = [
  Q(ST, 1, 'A 16-year-old has wheeze about once a week and no night waking. FEV1 is 95% of predicted. Which start does GINA 2026 prefer?', ['Albuterol as needed', 'Montelukast every evening', 'Budesonide-formoterol as needed', 'A daily medium-dose steroid inhaler'], 2, 'As-needed budesonide-formoterol is Track 1, Steps 1 and 2. In SYGMA 1 it cut severe attacks to about a third of those on a reliever alone. Albuterol alone is not a step any more, montelukast is weaker with a boxed warning, and a medium daily dose is more than he needs.', ['gina26', 'sygma1']),
  Q(ST, 2, 'A 44-year-old on MART takes 2 puffs of budesonide-formoterol 160/4.5 twice a day. Today, with a cold, she took 9 more puffs. What do you advise?', ['Fine: only as-needed puffs count', 'Medical care today: 13 puffs is over 12', 'Add albuterol every hour at home until night', 'Skip the evening dose to stay in range'], 1, 'Daily and as-needed puffs count together: 4 + 9 = 13, over the line of 12 a day from 12 years. That much need means an attack is under way. Skipping the evening dose removes steroid when it matters, and hourly albuterol at home delays care.', ['gina25', 'gina26']),
  Q(ST, 3, 'A 10-year-old takes fluticasone 100 mcg a day, uses it well, and still has symptoms 4 days a week. Which change fits Step 3?', ['Budesonide-formoterol 80/4.5, 1 puff daily plus as needed', 'Salmeterol alone twice daily', 'Fluticasone 500 mcg a day', 'Oral prednisone every other day for the next 3 months'], 0, 'MART in a low dose is a Step 3 choice from 6 to 11, with 8 puffs a day as the limit. A LABA without a steroid is unsafe in asthma. 500 mcg is far into the high range at this age (over 200), and long-term oral steroid is a last resort.', ['gina25', 'gina26']),
  Q(ST, 4, 'A 30-year-old on fluticasone-salmeterol asks to use the same inhaler for symptoms, as her sister does with another brand. What is right?', ['Yes, any ICS-LABA can be used so', 'Yes, up to 12 puffs a day', 'No inhaler can be used for both', 'No: that works only with formoterol'], 3, 'Formoterol opens the airway within minutes and extra doses were studied; salmeterol starts slowly and extra puffs are unsafe. She can keep her inhaler with a separate reliever, or switch to budesonide-formoterol for both jobs, which cut attacks in the trials.', ['gina26', 'smart']),
  Q(ST, 5, 'A 39-year-old has been well controlled for 5 months on medium-dose ICS-LABA. It is June, no trip or pregnancy, no attack for 2 years. What is the best step?', ['Stop the inhaler for the summer and restart in the fall', 'Halve the steroid and review in 2 to 3 months', 'Change to the LABA alone', 'Stay on the medium dose for life'], 1, 'Three quiet months and a calm season allow a cut of 25 to 50% in the steroid. Stopping doubles the risk of an attack, a LABA alone leaves the inflammation, and staying on a medium dose gives side effects without gain.', ['gina26', 'rank', 'bloom']),
  Q(ST, 6, 'A mother asks whether 400 mcg of budesonide a day will stunt her 7-year-old. What did the CAMP trial find?', ['About 1.2 cm less adult height', 'No effect on height at all', 'About 1 cm less for every year of use', 'A delay that is fully caught up'], 0, 'After 4 to 6 years, adult height was 1.2 cm lower (0.5 to 1.9) than with placebo. The loss came in the first 2 years and did not add up, but it was not caught up either. Use the lowest dose that controls, and measure height every year.', ['camp']),
  Q(ST, 7, 'A 14-year-old gets a new Symbicort Aerosphere inhaler. The parents ask about extra puffs for symptoms. What does the US label say?', ['1 extra puff as needed, up to 12 a day', 'Extra puffs only from 18 years', '2 puffs twice a day and no more', 'Extra puffs only before exercise'], 2, 'The 2026 label allows 2 inhalations twice a day and tells against extra doses, with a separate reliever. GINA and the US guideline support MART with budesonide-formoterol, but that use is off label, so the plan must name one of the two ways clearly.', ['aero', 'nhlbi']),
];
const stC = C(ST, [
  ['AIR', 'Anti-inflammatory reliever: a reliever puff that contains an inhaled steroid (ICS-formoterol or albuterol-budesonide).'],
  ['MART (SMART)', 'Maintenance and reliever therapy: one ICS-formoterol inhaler for daily doses and for symptoms.'],
  ['Track 1, Step 3, from 12 years', 'Budesonide-formoterol 160/4.5: 1 puff once or twice a day plus 1 as needed.'],
  ['Track 1, Step 4, from 12 years', 'Budesonide-formoterol 160/4.5: 2 puffs twice a day plus 1 as needed.'],
  ['Puffs a day that mean medical care', 'More than 12 from 12 years; more than 8 from 6 to 11 years. Daily puffs count.'],
  ['Fluticasone propionate from 12 years', 'Low 100 to 250, medium over 250 to 500, high over 500 mcg a day.'],
  ['Albuterol-budesonide (Airsupra)', '18 and over. 2 puffs as needed, at most 6 doses (12 puffs) in 24 hours.'],
  ['When to step down', 'After 2 to 3 months of good control (children 3 or more): cut ICS by 25 to 50%, review, wait 2 to 3 months.'],
  ['Stopping a low-dose ICS', 'Risk ratio of an attack 2.35; 23 more per 100 people over about 27 weeks.'],
  ['Montelukast boxed warning', 'Serious mood and behavior changes, including suicidal thoughts (FDA, 2020).'],
]);
const stK: CaseFile[] = [
  K(ST, 1, 'From the emergency room to one puff a day', 'Kenji, 7, 24 kg, foster family in Lake Worth', [
    step('December. Second emergency visit in 3 months. Treated and sent home. He has only albuterol. What does he leave with?', [['Attacks since September', '2', 'high'], ['FEV1 after recovery', '74% of predicted', 'low']], [
      ['-Albuterol and a visit in the spring', 'That is the treatment that failed twice.'],
      ['+A regular treatment that contains a steroid, and a plan', 'After an attack GINA starts from 6 years with low-dose MART or a medium-dose ICS-LABA.'],
      ['-Montelukast every evening, since a tablet is easier for him', 'Weaker, and with a boxed warning.'],
    ]),
    step('You choose MART: budesonide-formoterol 80/4.5, 1 puff twice a day plus 1 as needed, with a spacer. The foster father asks how much is too much.', [], [
      ['-More than 12 puffs a day, not counting the 2 daily ones', 'That is the line from 12 years.'],
      ['-4 puffs a day', 'He would come in after two extra puffs.'],
      ['+More than 8 puffs a day, the 2 daily ones included', 'Then he needs care the same day.'],
    ]),
    step('February. One cold, 4 extra puffs a day for 3 days, no attack. Good technique. No symptoms since.', [['Symptom days', '1 in 4 weeks'], ['FEV1', '92%'], ['Height', '122 cm']], [
      ['+Stay on the dose, book April', 'Two good months in the season of colds. Not yet the time to come down.'],
      ['-Step up: he needed extra puffs', 'The extra puffs did what they are for.'],
      ['-Stop the daily puffs today', 'Too early and too much at once.'],
    ]),
    step('May. Four quiet months. The pollen season is over for him. What now?', [['Symptom days', '0 in 4 weeks'], ['FEV1', '97%']], [
      ['-Go back to albuterol alone', 'There is no such step.'],
      ['+1 puff once a day plus as needed, review in August', 'Half the daily steroid, the same reliever, and a visit before school starts.'],
      ['-Keep the same dose until he is 12, to be on the safe side', 'He would take twice what he needs.'],
    ]),
    step('August. Still quiet. He moves to a new home in 2 weeks and school starts. The next step would be as-needed use only.', [['Height', '125 cm (+3 cm in 6 months)']], [
      ['-Step down today, he has earned it', 'New home, new school and new colds in the same month.'],
      ['-Step up now to protect him through the fall', 'He is controlled. A plan protects him better than a higher dose.'],
      ['+Wait: same dose, plan handed to the new family', 'Come down in a calm stretch, with someone who knows him.'],
    ]),
  ], 'Up after an attack, down in a calm season, and a visit booked for each change.', ['gina26', 'gina25', 'care']),
  K(ST, 2, 'The strongest one, please', 'Rosa, 47, hotel cook, pays cash for some drugs', [
    step('March. On fluticasone 500 mcg twice a day since a bad winter 4 years ago. Hoarse, white patches in the mouth, no symptoms for a year.', [['Dose', '1,000 mcg a day, high', 'high'], ['FEV1', '90% of predicted']], [
      ['-Stop it today and give albuterol for any symptoms left', 'After years of a high dose, sudden stopping risks an attack and adrenal crisis.'],
      ['-Leave it: she is well', 'She pays for a dose with harm and hardly any added benefit.'],
      ['+Cut to 250 mcg twice a day, treat the thrush, add a spacer', 'A 50% cut, reviewed in 2 to 3 months.'],
    ]),
    step('She is afraid. "The strong one saved me." What do you say?', [], [
      ['+Most of the effect comes with a quarter of your dose', '80 to 90% of the benefit is reached at 200 to 250 mcg a day. And there is a plan if it gets worse.'],
      ['-Steroids are dangerous at this dose, you must come off', 'Fear will end in a stopped inhaler.'],
      ['-The guideline says so', 'True, and no help to her.'],
    ]),
    step('June. Well on 250 mcg twice a day, voice back. She still buys an albuterol inhaler every 2 months. Cost is a worry. Next?', [['Albuterol canisters a year', '6', 'high'], ['Symptom days', '3 a week', 'high']], [
      ['-Go back to 1,000 mcg', 'The dose is not what is missing.'],
      ['+Watch the inhaler, then one budesonide-formoterol inhaler for both', 'One inhaler, one payment, less steroid, and fewer attacks than with two.'],
      ['-Add montelukast in the evening and keep both of the inhalers', 'Three drugs to pay for, and the weakest one added.'],
    ]),
    step('October. On 1 puff twice a day plus as needed. Symptoms once a week. She is 9 weeks pregnant and wants to stop everything.', [['As-needed puffs', '2 a week']], [
      ['+Keep the same treatment, visits every 4 to 6 weeks', 'An attack is the larger danger to her and the baby.'],
      ['-Halve the dose for the baby until the second trimester', 'Pregnancy is not the time to step down.'],
      ['-Switch to albuterol alone', 'It takes away the steroid just when attacks matter most.'],
    ]),
  ], 'High doses are a visit, not a home. Come down in halves, and never in pregnancy.', ['gina26', 'beasley', 'bloom', 'smart']),
];

export const DOMAIN: Domain = {
  sources, topics: [dx, ct, st], questions: [...dxQ, ...ctQ, ...stQ], flashcards: [...dxC, ...ctC, ...stC], cases: [...dxK, ...ctK, ...stK],
  notConfirmed: [
    'Asthma: the GINA 2026 dose tables could not be opened. Dose bands and MART doses are from the GINA 2025 Summary Guide; the 2026 steps and limits agree with them.',
    'Asthma: the GINA 2026 executive summary and the full report were read for a sister site on December 18, 2026, and not reopened. Symptom lists, look-alikes and phenotypes rest on that reading.',
    'Asthma: SYGMA 1, Novel START, BATURA, MANDALA, CARE, CAMP, the Canadian retesting study and the trials of stopping inhaled steroids were read as abstracts. CARE had a correction in September 2026 that we could not see.',
    'Asthma: the Asthma Control Test bands (20, 16 to 19, 15) come from a 2024 cohort paper that cites them, and the 2007 US severity table from the MSD Manual.',
    'Asthma: the year in the step simulator, the generated spirometry and the benefit curve for steroid dose are teaching models. Only their anchors come from trials.',
  ],
};
