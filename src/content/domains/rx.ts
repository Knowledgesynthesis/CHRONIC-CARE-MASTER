import type { CaseFile, CaseStep, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Medicines over years: taking them, stepping the dose, checking, stopping.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `rx-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `rx-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `rx-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
/** A case step. The first letter of a choice marks it: "+" correct, "-" not. */
const step = (prompt: string, rows: D[], choices: [string, string][]): CaseStep => ({
  prompt, ...(rows.length ? { data: rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) })) } : {}),
  choices: choices.map(([t, feedback]) => ({ text: t.slice(1), feedback, ...(t[0] === '+' ? { correct: true } : {}) })),
});
const K = (topic: string, n: number, title: string, setting: string, steps: CaseStep[], takeaway: string, src: string[]): CaseFile => ({ id: `case-${topic}-${n}`, topic, title, setting, steps, takeaway, src: src.map((s) => `rx-${s}`) });

const ABS = 'abstract only';
const sources: Source[] = [
  S('who', 'World Health Organization. Adherence to long-term therapies: evidence for action. 2003', 2003, 'https://www.paho.org/sites/default/files/WHO-Adherence-Long-Term-Therapies-Eng-2003.pdf'),
  S('fill', 'Fischer MA and others. Primary medication non-adherence: analysis of 195,930 electronic prescriptions. J Gen Intern Med 2010', 2010, 'https://doi.org/10.1007/s11606-010-1253-9', ABS),
  S('pdc', 'New Hampshire Medicaid quality program. Proportion of days covered: calculation appendix', 2020, 'https://medicaidquality.nh.gov/sites/default/files/user-uploads/11/Appendix_V__Proportion_of_Days_Covered_%28PDC%29_Calculations%20%282%29.pdf', 'state program method sheet; year approximate'),
  S('pqa', 'Pharmacy Quality Alliance. Proportion of days covered: measure rationale', 2020, 'https://www.pqaalliance.org/assets/docs/PQA_PDC-CMP_Rationale.pdf', 'year approximate'),
  S('claxton', 'Claxton AJ and others. A systematic review of the associations between dose regimens and medication compliance. Clin Ther 2001', 2001, 'https://doi.org/10.1016/s0149-2918(01)80109-0', ABS),
  S('coleman', 'Coleman CI and others. Dosing frequency and medication adherence in chronic disease: meta-analysis. J Manag Care Pharm 2012', 2012, 'https://doi.org/10.18553/jmcp.2012.18.7.527', ABS),
  S('cochrane', 'Nieuwlaat R and others. Interventions for enhancing medication adherence. Cochrane Database Syst Rev 2014', 2014, 'https://doi.org/10.1002/14651858.CD000011.pub4', ABS),
  S('freee', 'Choudhry NK and others. Full coverage for preventive medications after myocardial infarction (MI FREEE). N Engl J Med 2011', 2011, 'https://doi.org/10.1056/NEJMsa1107913', ABS),
  S('samson', 'Howard JP and others. Side effect patterns in a crossover trial of statin, placebo, and no treatment (SAMSON). J Am Coll Cardiol 2021', 2021, 'https://doi.org/10.1016/j.jacc.2021.07.022', ABS),
  S('ctt', 'Cholesterol Treatment Trialists. Effect of statin therapy on muscle symptoms: meta-analysis of individual data. Lancet 2022', 2022, 'https://doi.org/10.1016/S0140-6736(22)01545-8', ABS),
  S('kids', 'Quittner AL and others. Evidence-based assessment of adherence to medical treatments in pediatric psychology. J Pediatr Psychol 2008', 2008, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2639495'),
  S('cost', 'National Center for Health Statistics. Strategies used by adults aged 18 to 64 to reduce prescription drug costs, 2021. Data Brief 470', 2023, 'https://cdc.gov/nchs/products/databriefs/db470.htm'),
  S('food', 'Berkowitz SA and others. Treat or eat: food insecurity, cost-related medication underuse, and unmet needs. Am J Med 2014', 2014, 'https://doi.org/10.1016/j.amjmed.2014.01.002', ABS),
  S('apix', 'Eliquis (apixaban) prescribing information, FDA', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/202155s042lbl.pdf'),
  S('levo', 'Levothyroxine sodium tablets prescribing information (NDA 021342), FDA', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/021342s028lbl.pdf'),
  S('lev', 'Keppra (levetiracetam) prescribing information, FDA', 2023, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/021035s112,021505s051lbl.pdf'),
  S('meto', 'Toprol-XL (metoprolol succinate) prescribing information, FDA', 2023, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/019962s050s052lbl.pdf'),
  S('cloni', 'Clonidine extended-release for ADHD, prescribing information, FDA', 2024, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/217645s000lbl.pdf'),
  S('law', 'Law MR and others. Value of low dose combination treatment with blood pressure lowering drugs: analysis of 354 randomised trials. BMJ 2003', 2003, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC162261'),
  S('six', 'Cleveland Clinic Journal of Medicine 2005, volume 72: review of combination treatment to lower LDL', 2005, 'https://www.ccjm.org/content/72/9/811.full.pdf', 'review article, used for the size of a statin dose step'),
  S('inert', 'Khunti K and others. Clinical inertia in people with type 2 diabetes: a retrospective cohort of more than 80,000 people. Diabetes Care 2013', 2013, 'https://doi.org/10.2337/dc13-0331', ABS),
  S('visits', 'Morrison F and others. Encounter frequency and glucose, blood pressure and cholesterol control in diabetes. Arch Intern Med 2011', 2011, 'https://doi.org/10.1001/archinternmed.2011.400', ABS),
  S('fluox', 'Prozac (fluoxetine) prescribing information, FDA', 2009, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2009/018936s088,020101s042,021235s014lbl.pdf', 'older label edition, used for half-lives only'),
  S('amio', 'Cordarone (amiodarone) prescribing information, FDA', 2010, 'https://www.accessdata.fda.gov/Drugsatfda_Docs/Label/2010/018972s042lbl.Pdf', 'older label edition, used for half-life and interactions'),
  S('mtx', 'NHS Specialist Pharmacy Service. Methotrexate monitoring', 2025, 'https://sps.nhs.uk/monitorings/methotrexate-monitoring/', 'being updated to the November 2025 BSR guideline'),
  S('bsr', 'British Society for Rheumatology. Updated csDMARDs guideline expands to all ages, November 2025', 2025, 'https://www.rheumatology.org.uk/news/details/Updated-csDMARDs-guideline-2025-expands-to-all-ages', 'society news; the full guideline was not open'),
  S('bsr2', 'Clinical summary of the 2025 BSR guideline on DMARD monitoring', 2025, 'https://www.rheuma.com.au/?p=27642', 'secondary summary'),
  S('azaus', 'Imuran (azathioprine) prescribing information, FDA', 2024, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/017391s018lbl.pdf'),
  S('azauk', 'NHS Specialist Pharmacy Service. Azathioprine monitoring', 2025, 'https://sps.nhs.uk/monitorings/azathioprine-monitoring/', 'being updated to the November 2025 BSR guideline'),
  S('hcq', 'NHS Specialist Pharmacy Service. Hydroxychloroquine monitoring', 2025, 'https://sps.nhs.uk/monitorings/hydroxychloroquine-monitoring/'),
  S('liuk', 'NHS Specialist Pharmacy Service. Lithium monitoring', 2025, 'https://sps.nhs.uk/monitorings/lithium-monitoring/'),
  S('lius', 'Lithium carbonate label. DailyMed', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=c84cce95-cfcb-4426-aac6-d2f48f946ada'),
  S('amiouk', 'NHS Specialist Pharmacy Service. Amiodarone monitoring', 2025, 'https://sps.nhs.uk/monitorings/amiodarone-monitoring/'),
  S('cbz', 'NHS Specialist Pharmacy Service. Carbamazepine monitoring', 2025, 'https://sps.nhs.uk/monitorings/carbamazepine-monitoring/'),
  S('statin', 'NHS Specialist Pharmacy Service. Statins monitoring', 2025, 'https://sps.nhs.uk/monitorings/statins-monitoring/'),
  S('dig', 'NHS Specialist Pharmacy Service. Digoxin monitoring', 2025, 'https://sps.nhs.uk/monitorings/digoxin-monitoring/'),
  S('metf', 'Metformin label. DailyMed', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1ef6c527-89f5-4830-8900-7532b0a7ef26'),
  S('valus', 'Depakote Sprinkle (divalproex) prescribing information, FDA', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/019680s060lbl.pdf'),
  S('valuk', 'NHS Specialist Pharmacy Service. Valproate monitoring', 2025, 'https://sps.nhs.uk/monitorings/valproic-acid-and-sodium-valproate-monitoring/'),
  S('mph', 'Methylphenidate extended-release tablets label. DailyMed', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f6581305-cd1e-4171-8c1b-e184c7bde033'),
  S('lisi', 'Lisinopril tablets label. DailyMed', 2014, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6cf1d771-41e2-43d8-8ad7-4c4739c264a0', 'label edition of 2014'),
  S('apa', 'ADA, APA and others. Consensus conference on antipsychotic drugs and obesity and diabetes. 2004', 2004, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3979051'),
  S('nkf', 'National Kidney Foundation. Cockcroft-Gault equation and drug dosing', 2025, 'https://www.kidney.org/professionals/kdoqi/cockcroft-gault-equation-estimating-creatinine-clearance'),
  S('gaba', 'Neurontin (gabapentin) prescribing information, FDA', 2017, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2017/020235s062%2C020882s045%2C021129s044lbl.pdf'),
  S('beers', 'American Geriatrics Society 2023 updated Beers Criteria for potentially inappropriate medication use in older adults', 2023, 'https://health.hawaii.gov/docd/files/2024/08/AGS-Beers-Criteria-2023.pdf'),
  S('alt', 'American Geriatrics Society. Alternative treatments to medications in the 2023 Beers Criteria, 2025', 2025, 'https://www.americangeriatrics.org/node/1133', 'title and summary only'),
  S('ppi', 'deprescribing.org. Proton pump inhibitor deprescribing algorithm', 2018, 'https://deprescribing.org/wp-content/uploads/2018/08/ppi-deprescribing-algorithm_2018_En.pdf'),
  S('rebound', 'Reimer C and others. Proton-pump inhibitor therapy induces acid-related symptoms in healthy volunteers after withdrawal. Gastroenterology 2009', 2009, 'https://doi.org/10.1053/j.gastro.2009.03.058', ABS),
  S('ccb', 'Savage RD and others. Evaluation of a common prescribing cascade of calcium channel blockers and diuretics. JAMA Intern Med 2020', 2020, 'https://doi.org/10.1001/jamainternmed.2019.7087', ABS),
  S('ccb2', 'Rochon PA and others. Serious adverse events after the calcium channel blocker to diuretic cascade. J Am Geriatr Soc 2024', 2024, 'https://doi.org/10.1111/jgs.18683', ABS),
  S('gill', 'Gill SS and others. A prescribing cascade involving cholinesterase inhibitors and anticholinergic drugs. Arch Intern Med 2005', 2005, 'https://doi.org/10.1001/archinte.165.7.808', ABS),
  S('think', 'McCarthy LM and others. ThinkCascades: identifying clinically important prescribing cascades affecting older people. Drugs Aging 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9477172'),
  S('dpres', 'Martin P and others. Pharmacist-led educational intervention vs usual care on discontinuation of inappropriate medication (D-PRESCRIBE). JAMA 2018', 2018, 'https://doi.org/10.1001/jama.2018.16131', ABS),
  S('five', 'Scott IA and others. Reducing inappropriate polypharmacy: the process of deprescribing. JAMA Intern Med 2015', 2015, 'https://doi.org/10.1001/jamainternmed.2015.0324', ABS),
  S('qato', 'Qato DM and others. Changes in prescription and over-the-counter medication use among older adults in the United States, 2005 vs 2011. JAMA Intern Med 2016', 2016, 'https://doi.org/10.1001/jamainternmed.2015.8581', ABS),
  S('kidpoly', 'Kyler KE and others. Polypharmacy among Medicaid-insured children with and without documented obesity. Pharmacotherapy 2023', 2023, 'https://doi.org/10.1002/phar.2755', ABS),
  S('kutner', 'Kutner JS and others. Safety and benefit of discontinuing statin therapy in advanced, life-limiting illness. JAMA Intern Med 2015', 2015, 'https://doi.org/10.1001/jamainternmed.2015.0289', ABS),
  S('frail', 'Curtin D and others. Deprescribing in older people approaching end of life: STOPPFrail version 2. Age Ageing 2021', 2021, 'https://academic.oup.com/ageing/article/50/2/465/5913318'),
  S('stopp', 'O’Mahony D and others. STOPP/START criteria for potentially inappropriate prescribing in older people: version 3. Eur Geriatr Med 2023', 2023, 'https://doi.org/10.1007/s41999-023-00777-y', ABS),
  S('acb', 'Anticholinergic Cognitive Burden scale. Regenstrief Institute and Indiana University', 2012, 'https://www.hii.iu.edu/resources/anticholinergic-cognitive-burden-scale.pdf', 'the sheet contradicts itself on loratadine and cetirizine, which are left out here'),
  S('monte', 'FDA requires boxed warning about serious mental health side effects for montelukast', 2020, 'https://www.fda.gov/drugs/drug-safety-and-availability/fda-requires-boxed-warning-about-serious-mental-health-side-effects-asthma-and-allergy-drug'),
  S('steroid', 'Beuschlein F and others. European Society of Endocrinology and Endocrine Society guideline: glucocorticoid-induced adrenal insufficiency. 2024', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11180513'),
  S('reflux', 'Rosen R and others. Pediatric gastroesophageal reflux guidelines, NASPGHAN and ESPGHAN. J Pediatr Gastroenterol Nutr 2018', 2018, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5958910', 'the drug section was cut off in the open copy; the diagnosis and formula sections were read'),
  S('nice', 'NICE guideline NG222. Depression in adults: treatment and management, stopping antidepressants', 2022, 'https://www.nice.org.uk/guidance/NG222/chapter/recommendations'),
  S('who-growth', 'World Health Organization. Child growth standards and growth reference: weight for age', 2007, 'https://www.who.int/tools/child-growth-standards/standards/weight-for-age'),
];

/* ───────────── 1. taking the medicine ───────────── */
const TM = 'taking-medicine';
const taking: Topic = {
  id: TM, name: 'Taking the medicine', short: 'Taking it', pillar: 'plan', hue: 292, icon: 'Pill',
  oneLiner: 'About half of long-term medicine is taken as agreed. Find out which half, and why, before you change the dose.',
  bigIdeas: [
    'A drug that is not taken looks exactly like a drug that does not work. Ask before you add.',
    'Three failures, three answers: never filled, stopped early, or taken with holes.',
    'Every extra dosing time costs doses. Once a day beats a reminder.',
    'Each way of measuring is biased. Self-report runs high; a refill proves only that the box left the pharmacy.',
    'Most symptoms on a statin also come with a blank tablet. The symptom is real; the cause is often not the drug.',
    'A drug with a long half-life forgives a missed dose. A drug with a short one does not.',
  ],
  tools: ['refill-reader', 'missed-dose', 'samson-year', 'simplify'],
  facts: [
    F('The words', '- Adherence: how far what a person does matches what was agreed. The agreement is part of the definition.\n- Initiation: the first dose. Primary non-filling: the first prescription is never picked up.\n- Implementation: how well the daily doses follow the plan.\n- Persistence: time from the first dose to the last.\n- PDC (proportion of days covered): share of days with drug on hand.\n- Intentional: the person decides to skip. Unintentional: forgets, runs out, cannot open the bottle.\n- Forgiveness: how long the effect outlasts a missed dose.\n- Nocebo: harm that comes from expecting harm.', ['who', 'pdc']),
    F('How common it is', 'WHO put adherence to long-term treatment in rich countries at 50% on average. In children with chronic illness it is generally below 50%. The first step fails too: of 195,930 electronic prescriptions, 78% were filled, and only 72% of the new ones. New drugs left unfilled: diabetes 31.4%, blood pressure 28.4%, cholesterol 28.2%. For patients aged 18 and under, 87% were filled.', ['who', 'kids', 'fill']),
    F('Five sets of causes', 'WHO sorts them so that nobody stops at "the patient":\n- Social and economic: cost, food, transport, work shifts\n- Health system: refill limits, short visits, no follow-up call\n- The condition: no symptoms, low mood, poor memory\n- The treatment: many doses, taste, side effects, no felt benefit\n- The person: beliefs, fears, past harm, reading level\nTwo or three usually act together. Name the main one, because each has its own fix.', ['who']),
    F('Ask without blame', '- Normalize: "Many people miss doses. In the last 7 days, how many did you miss?"\n- Then ask about the pattern: "Which dose is the hardest? What happens on weekends?"\n- Then the reason: "What worries you about this one?"\n- Ask to see the bottles and the fill dates.\n- With a teen, ask alone for part of the visit; with a child, ask who gives each dose in each home.\nA question that expects a perfect answer gets one.', ['who', 'kids']),
    F('Reading refills: the PDC', 'Days covered divided by days from the first fill to the end of the period. An early refill is added to the end of the old supply, so it does not count twice. 80% or more is the US quality cut for diabetes drugs, ACE inhibitors or ARBs, and statins; 90% for HIV drugs. The cut is a convention for judging populations, not a biologic line. Read the shape too: one long gap, a steady drip of late refills, or a hole at the same season each mean something else.', ['pdc', 'pqa']),
    F('Every measure lies in its own way', '- Asking: cheap, finds reasons, reads high. A "no, I do not take it" is nearly always true.\n- Refills: catch gaps, miss dose dumping, cash fills and samples.\n- Pill counts: easy to empty before the visit.\n- Electronic caps and inhaler counters: best timing, costly, record openings and not swallowing.\n- Drug levels: only the last days.\nIn cystic fibrosis parents reported about 80% while monitors and refills showed 30 to 40%. Use two methods.', ['kids']),
    F('Dosing times', 'Electronic monitors in 76 studies: doses taken were 79% at once a day, 69% at twice, 65% at three times and 51% at four times. The step from once to twice was not significant in that review. A 2012 meta-analysis of 51 studies found 6.7, 13.5 and 19.2 points less taken at two, three and four times a day than at once, and timing suffered more: 26.7, 39.0 and 54.2 points less.', ['claxton', 'coleman'], { updated: 'Updated 2012' }),
    F('What works', 'A Cochrane review found 182 trials; 17 were at low risk of bias and only 5 of these improved both taking and outcome, mostly with frequent, complex support. So start with what removes work:\n- Fewer dosing times and combination pills\n- 90-day fills, all refills on one date, delivery\n- A cheaper drug on the plan’s list\n- A weekly box or blister pack for forgetting, not for doubt\n- A habit anchor ([[habits]])\n- A call 1 to 2 weeks after any new drug: was it filled, started, tolerated?', ['cochrane', 'coleman']),
    F('Cost', 'In 2021, adults aged 18 to 64 who did not take medicine as prescribed to save money: 22.9% without insurance, 8.0% on Medicaid, 6.5% with private insurance; 20.0% with a disability against 7.1% without. Food insecurity goes with about four times the odds. Ask everyone: "Has cost ever made you skip or stretch a medicine?" After a heart attack, free drugs raised adherence by 4 to 6 points from 36 to 49%; first events or procedures fell from 18.8 to 17.6 per 100 person-years, which was not significant (hazard ratio 0.93, 0.82 to 1.04).', ['cost', 'food', 'freee']),
    F('Side effect or nocebo?', 'SAMSON enrolled 60 people who had quit statins for side effects. Each spent months on statin, placebo and no tablet in random order. Mean symptom score (0 to 100): 8.0 with no tablet, 15.4 on placebo, 16.3 on statin. So 90% of the added burden came with the blank tablet too. Six months later 30 of 60 were back on a statin. Across blinded trials muscle pain was 27.1% on statin and 26.6% on placebo, and about 1 in 15 reports in the first year was due to the drug. Say: "Your pain is real. Let us test whether the tablet causes it."', ['samson', 'ctt']),
    F('A missed dose', 'General rule: take it when you remember on the same day; if the next dose is close, skip it; never take two to catch up. Then the exceptions, by drug:\n- Apixaban: half-life about 12 hours. Same day, then back to the schedule, no doubling.\n- Levothyroxine: half-life 6 to 7 days. One missed tablet changes almost nothing.\n- Clonidine extended-release: skip it, take the next as planned. Several missed doses risk a pressure rebound.\nPut the rule for each drug on the written plan.', ['apix', 'levo', 'cloni']),
    F('Children and teens', '- Ask who gives it, and who gives it when that person works.\n- Two homes need two supplies.\n- A once-daily drug can move to school, given by the nurse ([[school-plan]]).\n- Taste and volume decide in small children: ask the pharmacist for another strength, flavor or a crushable tablet, and check first that the tablet may be crushed.\n- In the teens hand over step by step: parent gives, parent watches, parent checks the counter ([[growing-up]]). A sudden hand-over is a common cause of a bad year.', ['kids']),
  ],
  traps: [
    'Raising the dose before asking how many doses were missed. If the person then takes them all, the new dose is too much.',
    'Reading PDC 95% as proof that the drug is swallowed. Auto-refill fills boxes, not stomachs.',
    'Offering a pill box to someone who skips on purpose. Doubt needs a talk, not a tray.',
    'Telling a person with statin aches that it is all in the head. SAMSON shows the pain is real and the tablet is rarely the cause.',
    'Counting on the parent’s report alone in a child who is not getting better.',
  ],
};
const qTaking: Question[] = [
  Q(TM, 1, 'A 58-year-old man has an LDL of 148 mg/dL, unchanged 4 months after a statin was sent to his pharmacy. He feels well. What comes first?', ['Double the statin', 'Add ezetimibe', 'Check whether it was ever filled, and ask', 'Order a genetic test for familial high cholesterol', 'Repeat the LDL in 4 months'], 2, 'An LDL that did not move at all suggests that no drug arrived. In 195,930 electronic prescriptions 28.2% of new lipid drugs were never filled. Doubling the dose or adding a second drug treats a failure that has not been shown, and waiting repeats the same 4 months.', ['fill']),
  Q(TM, 2, 'A woman fills 30 tablets on day 1 and 30 more on day 21. She fills nothing else in a 90-day period. What is her PDC?', ['67%', '56%', '100%', '78%'], 0, 'The second fill is early, so its start moves to the end of the first supply: days 1 to 30, then 31 to 60. That is 60 covered days of 90, or 67%. The answer 56% counts only 50 days because it lets the two supplies overlap.', ['pdc']),
  Q(TM, 3, 'In SAMSON, people who had stopped statins for side effects scored 8.0 with no tablet, 15.4 on placebo and 16.3 on statin. What does this show?', ['Statins cause no symptoms in anyone', 'Most of the added symptoms came with taking any tablet', 'The symptoms were invented, since the scores did not differ by period', 'Placebo tablets contain a statin'], 1, 'The rise with placebo (7.4 points) was 90% of the rise with the statin (8.3 points), so most of the burden came with the act of taking a tablet. It does not mean zero drug effect: pooled trials still show a small early excess of muscle pain. The scores were real symptoms, recorded daily.', ['samson', 'ctt']),
  Q(TM, 4, 'A 9-year-old with cystic fibrosis is losing lung function. Her mother says she gets "about 80%" of the treatments. What is the best next step?', ['Accept the report and add another inhaled drug to the plan now', 'Tell the mother that parents overstate', 'Start a drug level each week', 'Look at refills and device counters together with the family'], 3, 'Parents in one study reported about 80% while monitors and refills showed 30 to 40%, so a second method is needed. Doing it together keeps trust. Adding a drug adds work to a plan that may already be too long, and most of these treatments have no useful blood level.', ['kids']),
  Q(TM, 5, 'Which change has the best chance of raising the share of doses taken by a man on a drug four times a day?', ['A phone alarm for each dose', 'A leaflet about complications', 'The same drug class once a day', 'A stricter talk at each visit'], 2, 'Taking falls from about 79% at once a day to 51% at four times a day. Removing dosing times works on the cause. Alarms help some people who forget but leave four chances a day to miss, and leaflets or warnings alone do not change outcomes.', ['claxton', 'coleman']),
  Q(TM, 6, 'A 47-year-old woman without insurance says she takes her tablets "most days". The refill record shows 30 tablets lasting 60 days, five times in a row. What do you ask?', ['"Do you forget in the evening?"', '"Has cost made you stretch them?"', '"Do you know how serious this is?"', '"Did you go on vacation?"'], 1, 'A steady doubling of the interval is the pattern of stretching, and 22.9% of uninsured adults say that they change how they take medicine to save money. Forgetting gives an irregular pattern, a vacation gives one hole, and a warning closes the talk.', ['cost']),
  Q(TM, 7, 'Which drug forgives one missed daily dose best?', ['Immediate-release metoprolol, half-life 3 to 7 hours', 'Apixaban, half-life about 12 hours', 'Gabapentin, half-life 5 to 7 hours', 'Levothyroxine, half-life 6 to 7 days'], 3, 'After 24 hours without a dose, a drug with a 6.5-day half-life has lost about 10% of its level. One with a 12-hour half-life has lost 75%, and one with 5 hours almost everything. That is why apixaban has a same-day rule. Slow-release forms, such as metoprolol succinate, last longer than the half-life suggests.', ['levo', 'apix', 'meto']),
];
const fTaking = C(TM, [
  ['Adherence (WHO)', 'How far a person’s behavior matches the recommendations they AGREED on with the health worker.'],
  ['Persistence', 'Time from the first dose to the last.'],
  ['Primary non-filling: how many new prescriptions?', 'About 28 of 100 were never filled (US electronic prescriptions).'],
  ['PDC formula', 'Days with drug on hand divided by days from the first fill to the end of the period. Early refills move forward.'],
  ['PDC cut for a statin or a diabetes drug', '80% or more. A convention for populations.'],
  ['Doses taken at 1, 2, 3, 4 times a day', '79, 69, 65, 51% (electronic monitors).'],
  ['WHO’s five sets of causes', 'Social and economic, health system, condition, treatment, person.'],
  ['SAMSON in one line', 'Symptom score 8.0 none, 15.4 placebo, 16.3 statin: 90% of the added burden was nocebo.'],
  ['Missed dose, general rule', 'Same day when remembered; close to the next one, skip; never double.'],
  ['One question on cost', '"Has cost ever made you skip or stretch a medicine?"'],
]);
const kTaking: CaseFile[] = [
  K(TM, 1, 'The drug that did not work', 'Mr. Alvarez, 61, roofer, type 2 diabetes and a stent. Family clinic, over 9 months.', [
    step('Month 0. A1c is up although metformin and a second drug were prescribed. What do you do first?', [['A1c', '8.9%', 'high'], ['A1c 6 months ago', '8.7%', 'high'], ['Prescribed', '2 diabetes drugs, statin, aspirin']], [
      ['-Add a third diabetes drug today, since two are not enough', 'The first two may not be arriving. You would add cost and risk to an unknown.'],
      ['+Ask about the last 7 days and open the refill record', 'Right. Ten minutes that decide everything after.'],
      ['-Order a C-peptide', 'Reasonable later if the type is in doubt. Not the first question here.'],
      ['-Repeat the A1c in 3 months', 'Two high values already agree.'],
    ]),
    step('The record: metformin filled on time. The second drug was never filled. The statin lasted 30 days in January and never came back. How do you open?', [['PDC metformin', '94%'], ['PDC statin, 6 months', '17%', 'low'], ['Second drug', 'no fill', 'low']], [
      ['-"You need to take this more seriously."', 'He will agree and nothing will change.'],
      ['-"The pharmacy tells me that you are not taking your pills. We need to talk about that today."', 'True, and it sounds like an accusation.'],
      ['+"Many people leave some of these at the counter. What happened with these two?"', 'Right. It is normal, open, and names the facts.'],
      ['-"I will send them again."', 'The same reason will stop them again.'],
    ]),
    step('He says: "The new one was 340 dollars. And the cholesterol pill made my legs ache, so I quit." What next?', [['Creatine kinase', 'normal'], ['Ache', 'both thighs, after long days on roofs']], [
      ['+A listed cheaper drug, and a planned statin restart with a symptom diary', 'Right. One fix for cost, one test for the ache. In blinded trials about 1 in 15 first-year muscle reports was due to the drug.'],
      ['-A discount coupon and a lecture on heart attacks', 'Coupons run out, and fear is not his problem.'],
      ['-Record a statin allergy', 'An ache is not an allergy, and the label would follow him for life.'],
      ['-Restart both at once at full dose, so that he catches up on the lost six months', 'If he feels bad you will not know which one, and the cost is not solved.'],
    ]),
    step('Week 2, phone call. The new drug costs 4 dollars and was filled. On the statin he scores his legs 2 of 10; in the week before the restart he scored 2 of 10.', [['Legs before restart', '2 of 10'], ['Legs on statin', '2 of 10']], [
      ['-Stop the statin: he still has aches', 'He had the same aches without it.'],
      ['+Show him the two numbers and carry on', 'Right. His own record is the strongest argument.'],
      ['-Switch to another statin and score again', 'Nothing points to this one.'],
      ['-Say that the pain was imagined', 'It was real, and it was there without the tablet.'],
    ]),
    step('Month 9. All four drugs are in one 90-day fill on one date.', [['A1c', '7.1%'], ['LDL', '62 mg/dL'], ['PDC, all drugs', '91%']], [
      ['-Discharge him from follow-up', 'Persistence fades. Look at the record again.'],
      ['-Add a drug to reach 6.5%', 'No reason given by him or by his risk.'],
      ['-Ask for a pill count at each visit from now on', 'It adds distrust and little information.'],
      ['+Keep the plan and check refills at each visit', 'Right. A look at fill dates takes a minute.'],
    ]),
  ], 'Unfilled, stopped and stretched each need another answer. The refill record tells you which one you face before you write a new prescription.', ['fill', 'pdc', 'ctt', 'cost']),
  K(TM, 2, 'Two homes, one bottle', 'Amara, 11, epilepsy, on levetiracetam twice a day. Her parents separated in spring. Over 5 months.', [
    step('Visit 1. Two seizures in 6 weeks after a quiet year. Her dose is 25 mg/kg twice a day.', [['Seizures, last 6 weeks', '2', 'high'], ['Seizures, year before', '0'], ['Weight', '36 kg']], [
      ['-Raise to 30 mg/kg twice a day now', 'Possible later. First find out what she gets now.'],
      ['-Change to another seizure drug', 'This one worked for a year.'],
      ['+Ask who gives each dose, on which days, in which home', 'Right. Something changed in spring, and it was not the epilepsy.'],
      ['-Order an EEG tomorrow and decide on the drug when the report is back', 'It will not show missed doses.'],
    ]),
    step('She spends Friday to Sunday with her father. The bottle travels in her bag. Both seizures fell on a Monday.', [['Fills', 'on time, every 30 days'], ['Seizure days', 'Monday, Monday']], [
      ['+Suspect missed weekend doses and ask both parents together', 'Right. Half-life is about 5 hours in a child, so two missed days empty the blood.'],
      ['-Trust the refills: PDC is 100%, so look for another cause today', 'A refill shows that the drug left the pharmacy, not which child got it on Sunday.'],
      ['-Blame the father in the note', 'Blame ends the talk, and the bottle may simply have stayed at home.'],
      ['-Ask Amara to remember it herself', 'She is 11 and moves between two homes. Too much, too soon.'],
    ]),
    step('Father: "I found the bottle twice on Sunday night." What is the fix?', [], [
      ['-A phone alarm for the father', 'Helpful only when there is something to give.'],
      ['-A sticker chart', 'Memory is not the problem.'],
      ['-Three doses a day, to spread the risk of a miss', 'More doses, more misses.'],
      ['+A second labeled supply that lives at his home', 'Right. It removes the step that failed. Ask the insurer for a second bottle or split the fill.'],
    ]),
    step('Month 2. No seizures. The mother asks about a missed dose rule.', [['Seizures', '0'], ['Dose', '900 mg twice a day']], [
      ['-"Double the next one."', 'Doubling adds side effects and does not repair the gap.'],
      ['+"Give it when you remember; if the next is near, skip; never two. Written in both homes."', 'Right. One written rule, two refrigerator doors.'],
      ['-"It does not matter with this drug."', 'It matters more than with most: the half-life is short.'],
      ['-"Call us for every late dose."', 'Nobody will, and nobody needs to.'],
    ]),
    step('Month 5. Seizure-free. Amara wants to do it alone.', [['Seizures since the change', '0'], ['Age', '11']], [
      ['-Hand it all over', 'A sudden hand-over often fails in the early teens.'],
      ['-Say no until 18', 'She will need years of practice before then.'],
      ['+She takes it, an adult watches, and they review in 3 months', 'Right. One step at a time.'],
      ['-Ask her younger brother to check', 'A sibling is not a carer.'],
    ]),
  ], 'When control breaks in a child, ask who gives each dose in each home before you change the drug. A full refill record can hide an empty weekend.', ['lev', 'kids', 'pdc']),
];

/* ───────────── 2. stepping a dose ───────────── */
const DS = 'dose-steps';
const steps: Topic = {
  id: DS, name: 'Stepping a dose', short: 'Dose steps', pillar: 'plan', hue: 270, icon: 'TrendingUp',
  oneLiner: 'Write the next step, its date and its trigger on the day you start, or the first dose becomes the last.',
  bigIdeas: [
    'The benefit curve flattens early. The harm curve often keeps climbing. Half a dose gives most of the effect.',
    'A step is due after the drug reaches steady level AND the measure has had time to answer.',
    'Steer by one thing: a symptom, a number, or a target dose proven in a trial. Say which.',
    'Most delay is ours. In type 2 diabetes the second drug came 1.6 to 2.9 years after the number crossed the line.',
    'A child outgrows a dose without anybody changing it. Every weight is a dose check.',
    'Every start is also a trial: decide now what result means keep and what result means stop.',
  ],
  tools: ['inertia-clock', 'outgrow', 'respond-or-not'],
  facts: [
    F('The words', '- Titration: changing the dose in steps toward an effect or a limit.\n- Dose-response curve: effect against dose. Plateau: where more dose adds almost nothing.\n- Therapeutic window: doses between enough effect and too much harm.\n- Target dose: the dose that a trial used and proved.\n- Clinical inertia: the goal is missed, a step is available, and none is taken.\n- Cap: the largest dose allowed, whatever the weight.\n- N-of-1 trial: one person, on and off the drug in planned periods, with the same measure each time.\n- Half-life: time for the level to fall by half; steady after about 5 of them.', ['lev', 'inert']),
    F('Why half a dose does most of the work', 'In 354 blood pressure trials, half the standard dose lowered systolic pressure by 7.1 mm Hg and the full dose by 9.1: 78% of the effect. Symptoms rose much more steeply for some classes: thiazides 2.0% at half dose and 9.9% at full dose; calcium channel blockers 1.6 and 8.3%; ACE inhibitors 3.9% at both. This is the case for two drugs at a low dose. Which drugs to choose for pressure: [[bp-drugs]].', ['law']),
    F('The same shape for statins', 'Each doubling of a statin dose lowers LDL by only 5 to 7% more. Going from 10 to 80 mg is three doublings, about 15 to 21%. A second drug of another class usually adds more than the last two doublings.', ['six']),
    F('Start low or start full?', 'Start low when harm shows itself early and depends on dose: sedation, low pressure, nausea, slow pulse. Start low in frail older adults and with poor kidney function. Start full when a low start only delays benefit or feeds relapse, and when the first harm is not dose related. A healthy adult who needs levothyroxine can start at the full 1.6 mcg/kg a day; an older person or one with heart disease starts lower.', ['levo', 'beers']),
    F('How long to wait between steps', 'Two clocks run. The drug clock: about 5 half-lives to a steady level. The measure clock: how fast the number itself moves. The slower clock decides.\n- Levetiracetam: 2 weeks\n- Clonidine extended-release: 1 week\n- Levothyroxine: TSH 6 to 8 weeks after a change; in children 2 weeks after a change\n- A1c: 3 months\n- Fluoxetine: steady only after 3 to 4 weeks, because its active product lasts 4 to 16 days\nThe dates by test are in [[recheck-when]].', ['lev', 'cloni', 'levo', 'fluox']),
    F('Two worked ladders in children', '- Levetiracetam for seizures, age 4 to under 16: start 10 mg/kg twice a day; add 20 mg/kg a day (10 mg/kg per dose) every 2 weeks; usual target 30 mg/kg twice a day; maximum 3,000 mg a day. Up to 20 kg use the liquid.\n- Clonidine extended-release for ADHD, 6 years and older: 0.1 mg at bedtime; add 0.1 mg a day each week; maximum 0.4 mg a day, split in two doses. Down again by no more than 0.1 mg every 3 to 7 days.', ['lev', 'cloni']),
    F('What to steer by', '- A symptom: pain, attacks, sleep. Agree on a score and a diary before the first dose.\n- A number: A1c, LDL, TSH. Stop stepping when the goal is met.\n- A target dose: heart failure drugs go up to the trial dose even when the person feels well ([[hfref]]).\nMixing them up is a common mistake: a heart failure drug left at the starting dose because "the pressure is fine", or a pain drug pushed up because a table says so.', ['lev', 'inert']),
    F('Inertia, measured', 'In 81,573 people with type 2 diabetes in the UK, the median time from the first high A1c on one drug to a second drug was 2.9 years above 7.0%, 1.9 years above 7.5% and 1.6 years above 8.0%. The mean A1c when the step came was 8.7%. In a Boston cohort, people seen every 1 to 2 weeks reached an A1c under 7% in a median of 4.4 months, against 24.9 months with visits every 3 to 6 months. Doubling the visit gap added 35% to the time.', ['inert', 'visits']),
    F('How to beat it', 'Three reasons repeat: "nearly there", "let us give it more time", and a visit full of other things. Fixes:\n- Write the ladder at the start: dose now, next dose, date, trigger number.\n- Let a nurse or pharmacist run the written ladder between visits.\n- Let the person step at home where that is safe, as with basal insulin ([[insulin]]).\n- At a visit without a step, write why. "Two readings were at goal at home" is a reason. "Busy day" is not.', ['inert', 'visits']),
    F('A child outgrows the dose', 'By the WHO median, a boy gains 25% between his 5th and 7th birthday (18.3 to 22.9 kg) and 49% between his 1st and 3rd (9.6 to 14.3 kg). A dose fixed in mg falls by the same math: 30 mg/kg becomes 24 after a 25% gain. Check mg/kg at every weight, and change the dose when it leaves the range or when control slips. A child who does well on a "too small" dose may no longer need the drug: ask that question first.', ['who-growth', 'lev']),
    F('Caps, and children with extra weight', 'mg/kg stops at the adult maximum. For levetiracetam, 30 mg/kg twice a day reaches the 3,000 mg a day cap at 50 kg. In a heavier teen, the milligrams per kg fall as weight rises, and that is correct. Read every weight-based order twice: is it per dose or per day, and what is the cap? Order in mg AND mL with the strength, since a new bottle can have another strength.', ['lev']),
    F('Stepping down', 'A step up that brought nothing is reversed at the next visit; otherwise doses only ever grow. Step down also when the goal is passed with room to spare, when weight falls, when eGFR falls, and when the person’s aims change. Change one drug at a time, with a date to look again. How fast to come down: [[stopping-drugs]].', ['five', 'gaba']),
    F('Is it working in this person?', 'Trials report an average. For a drug that acts on a steady symptom and leaves the body fast, test it in the person: fix the measure, two or more weeks on, the same time off, on again. A real responder gets worse off and better on, twice. One better week after a start proves little, since people start drugs in their worst week and drift back toward their usual ([[trend-noise]]). It does not suit drugs that must not stop suddenly.', ['samson']),
  ],
  traps: [
    'Doubling a dose on the flat part of the curve and calling it stepping up.',
    'Stepping before steady state, then blaming the overshoot on the person.',
    'Reading "30 mg/kg twice a day" as 30 mg/kg a day, or the reverse.',
    'Leaving a child on the same mL for three years because the seizures, the pulse or the itch "were fine last time".',
    'Going past the adult maximum because the mg/kg math said so.',
  ],
};
const qSteps: Question[] = [
  Q(DS, 1, 'In 354 trials, half the standard dose of a blood pressure drug lowered systolic pressure by 7.1 mm Hg and the full dose by 9.1. Which conclusion fits best?', ['Half a dose gives half the effect', 'The curve is flat, so doubling adds little', 'Full doses should always come first', 'Side effects must fall by the same share as the effect'], 1, 'Half the dose gave 78% of the effect, so the curve flattens early and the second half adds 2 mm Hg. It is not a straight line. Symptoms do not follow the same curve: for thiazides they rose from 2.0 to 9.9%, while for ACE inhibitors they did not change.', ['law']),
  Q(DS, 2, 'A 6-year-old boy, 20 kg, starts levetiracetam for focal seizures. Which order matches the label?', ['200 mg twice a day, up by 200 mg per dose every 2 weeks', '600 mg twice a day from the first day, with no change until he outgrows it', '200 mg once a day, up each month', '100 mg twice a day, up every 3 days', '1,500 mg twice a day at the top step'], 0, 'Start at 10 mg/kg twice a day (200 mg) and add 20 mg/kg a day, which is 200 mg per dose, every 2 weeks, toward 30 mg/kg twice a day (600 mg). Starting at 600 mg skips the ladder and makes sleepiness and irritability more likely. The 1,500 mg dose is the cap for a child of 50 kg or more.', ['lev']),
  Q(DS, 3, 'A girl has taken 270 mg of a liquid twice a day since she weighed 18 kg (15 mg/kg per dose). She now weighs 27 kg. What is her dose per kg?', ['15 mg/kg', '12 mg/kg', '10 mg/kg', '22 mg/kg'], 2, '270 divided by 27 is 10 mg/kg per dose. Her weight rose by half, so the dose per kg fell by a third. Nobody changed an order, which is why the check belongs at every weight. 12 would fit a weight of 22.5 kg.', ['who-growth', 'lev']),
  Q(DS, 4, 'TSH is 6.8 mIU/L 10 days after an adult’s levothyroxine was raised. What do you do?', ['Raise the dose again', 'Go back to the old dose and test 2 weeks after that change', 'Add liothyronine', 'Keep the dose and test 6 to 8 weeks after the change'], 3, 'With a half-life of 6 to 7 days the drug needs about 5 weeks to level off, and TSH follows later still. A test at 10 days shows a moving target. Raising again on this number leads to overtreatment two months later.', ['levo']),
  Q(DS, 5, 'In the UK cohort of 81,573 people with type 2 diabetes, how long was the median delay to a second drug once A1c had passed 7.5%?', ['About 3 months', 'About 6 months', 'About 2 years', 'About 5 years'], 2, 'It was 1.9 years, and the mean A1c at the time of the step was 8.7%. Guidelines expect a decision within about 3 months. The delay was longer, 2.9 years, when the bar was 7.0%, since small misses are easier to excuse.', ['inert']),
  Q(DS, 6, 'A 70 kg 14-year-old is ordered levetiracetam 30 mg/kg twice a day. What should the top dose be?', ['2,100 mg twice a day', '1,500 mg twice a day', '1,050 mg twice a day', '3,000 mg twice a day'], 1, 'The math gives 2,100 mg per dose, 4,200 mg a day, which passes the maximum of 3,000 mg a day. So it stops at 1,500 mg twice a day. 3,000 mg is the total for the day and not for each dose; that mix-up doubles the maximum.', ['lev']),
  Q(DS, 7, 'A woman feels better in the first week of a new drug for chronic back pain. What tells you best whether the drug works for her?', ['Her score falls in each "on" period and rises in each "off" period', 'She felt better in week 1, sooner than she expected, and slept well', 'Her neighbor improved on it', 'She wants to stay on it', 'The average effect in the trial was large'], 0, 'Repeated on and off periods with the same score separate the drug from chance, time and hope. People tend to start treatment in a bad week, so the next week is usually better whatever is given. A trial average does not say who responded.', ['samson']),
];
const fSteps = C(DS, [
  ['Titration', 'Changing a dose in steps toward an effect, a target dose or a limit.'],
  ['Clinical inertia', 'The goal is missed, a step is available, and none is taken.'],
  ['Half dose of a blood pressure drug: effect', '7.1 of 9.1 mm Hg, about 78% of the full-dose effect.'],
  ['Doubling a statin adds', 'Only 5 to 7% more LDL lowering.'],
  ['Two clocks before a step', 'Steady level (about 5 half-lives) and the time the measure needs. The slower one decides.'],
  ['Levetiracetam, 4 to under 16 y', '10 mg/kg twice a day, up 20 mg/kg/day every 2 weeks, to 30 mg/kg twice a day; max 3,000 mg/day.'],
  ['Clonidine ER for ADHD', '0.1 mg at bedtime, up 0.1 mg/day each week, max 0.4 mg/day.'],
  ['A dose fixed in mg after a 25% weight gain', 'mg/kg falls to 80% of what it was.'],
  ['Weight at which 30 mg/kg twice a day hits 3,000 mg/day', '50 kg.'],
  ['N-of-1 trial', 'One person, planned on and off periods, the same measure each time.'],
]);
const kSteps: CaseFile[] = [
  K(DS, 1, 'The dose that stood still', 'Mateo, 5, focal epilepsy, 18.5 kg. Pediatric clinic, over 3 years.', [
    step('Age 5. You start levetiracetam liquid, 100 mg/mL. Which order?', [['Weight', '18.5 kg'], ['Label start', '10 mg/kg twice a day']], [
      ['+About 180 mg (1.8 mL) twice a day, next step in 2 weeks', 'Right. mg, mL, strength and the date of the next step are all on the order.'],
      ['-180 mL twice a day', 'mg and mL were swapped. Writing both with the strength catches this.'],
      ['-About 180 mg (1.8 mL) once a day in the evening, next step in 3 months', 'The half-life in a child is about 5 hours. Twice a day is the plan.'],
      ['-1,500 mg twice a day', 'That is the cap for someone of 50 kg or more.'],
    ]),
    step('Week 4. On 20 mg/kg twice a day (370 mg) the seizures stop. His mother says he cries and hits more.', [['Seizures', '0'], ['Behavior', 'new anger', 'high']], [
      ['-Push on to 30 mg/kg twice a day as planned; the behavior will settle by itself', 'The aim is met. The target dose is a guide, not a duty.'],
      ['-Stop today', 'A sudden stop risks more seizures.'],
      ['+Hold here, name it as a known effect, and look again in 2 weeks', 'Right. Behavior symptoms came in 38% of children aged 4 to 16 on the drug and 19% on placebo.'],
      ['-Tell her that it is his age', 'It might be. The drug is just as likely.'],
    ]),
    step('Age 5 and a half. The mood has settled, and there are no seizures. What goes on the plan?', [['Weight', '19.4 kg'], ['Dose', '370 mg twice a day, 19 mg/kg']], [
      ['-"Come back if something happens."', 'Nothing will happen until the dose is too small.'],
      ['+"Weigh every 6 months; check mg/kg each time."', 'Right. A rule that runs without a crisis.'],
      ['-"Raise it by 10% on each birthday until he is ten."', 'Growth does not follow birthdays.'],
      ['-"Blood levels every month."', 'Not needed in a child who is well.'],
    ]),
    step('Age 7 and a half. The family moved and missed a year. One seizure last week. Still 370 mg.', [['Weight', '26.4 kg'], ['Dose now', '14 mg/kg', 'low'], ['Fills', 'on time']], [
      ['-Add a second drug', 'The first one is at half the usual target.'],
      ['-Change nothing after one seizure', 'You know the cause. It will come again.'],
      ['-Go straight to 1,000 mg twice a day, to be on the safe side', 'That is 38 mg/kg, above the usual top.'],
      ['+Bring it back to about 20 mg/kg: 530 mg twice a day', 'Right. The dose that worked, for the boy he is now. 5.3 mL.'],
    ]),
    step('Age 8. No seizures for 6 months. The father asks how long he must take it.', [['Weight', '28 kg'], ['Dose', '530 mg, 19 mg/kg']], [
      ['-"For life."', 'Many children stop a seizure drug one day.'],
      ['-"Stop when the bottle is empty."', 'Never a sudden stop with this drug.'],
      ['+"We plan that with neurology when he has been free long enough; then slowly down."', 'Right. The end of a drug belongs in the plan too.'],
      ['-"Let us leave the dose alone from now on; as he grows it will fade out of his body all by itself."', 'That is a slow stop without a plan and without anybody watching.'],
    ]),
  ], 'Growth lowers a dose every month without an order. Tie the mg/kg check to the scale and write mg, mL and strength each time.', ['lev', 'who-growth']),
  K(DS, 2, 'Nearly there', 'Ms. Osei, 49, night-shift nurse aide, type 2 diabetes. Primary care, over 14 months.', [
    step('Month 0. A1c 8.1% after 4 months on a full dose of metformin. She takes it. What do you write?', [['A1c', '8.1%', 'high'], ['Goal', 'under 7%'], ['PDC', '96%']], [
      ['-"Try harder with food and walking for now; come back in 6 months and we will see then"', 'This sentence is how 1.6 years go by.'],
      ['+A second drug today, with the next step, its date and its trigger', 'Right. One full decision and the next one already written.'],
      ['-"Repeat the A1c in 3 months"', 'It is already the second high value.'],
      ['-Three new drugs today', 'If she feels ill you will not know why.'],
    ]),
    step('Month 1. The visit slot is in month 6. How do you close the gap?', [['Next opening', '5 months']], [
      ['-Wait for it', 'Visits every 3 to 6 months went with 24.9 months to goal in one cohort, against 4.4 with frequent contact.'],
      ['-Ask her to come to urgent care for the next step', 'No one there owns the plan.'],
      ['+A pharmacist runs the written ladder by phone every 2 weeks', 'Right. The contact does not need to be a doctor visit.'],
      ['-Raise all doses now to be safe', 'That is guessing ahead.'],
    ]),
    step('Month 3. She is at the second dose step with some nausea.', [['A1c', '7.4%', 'high'], ['Nausea', 'mild, 3 days after a step']], [
      ['+Stay at this dose for 4 more weeks, then step', 'Right. A pause with a date is not inertia.'],
      ['-Stop the drug', 'Mild nausea after a step usually fades.'],
      ['-Step now, since the ladder says so', 'The ladder has a rung called "wait".'],
      ['-Call 7.4% close enough and close the plan for this year', 'It may be fine, but decide it with her and write down why.'],
    ]),
    step('Month 8. She asks if she can come off one tablet.', [['A1c', '6.4%'], ['Weight', '-7 kg'], ['Lows', '0']], [
      ['-No: never change a winning team', 'Doses that only go up end as a long list.'],
      ['+Yes: lower one drug, test A1c in 3 months', 'Right. There is room to spare. One change, one date.'],
      ['-Yes: stop everything', 'You would not learn which one she needs.'],
      ['-Not yet: test first for another cause of a low A1c', 'She lost weight and takes two drugs. The cause is known.'],
    ]),
    step('Month 14. A1c 6.8% on the smaller plan.', [['A1c', '6.8%'], ['Goal', 'under 7%']], [
      ['-Put the tablet back', 'She is at goal.'],
      ['-No more A1c tests', 'Beta cells fade over years.'],
      ['+Keep it, A1c twice a year, trigger 7.5% written down', 'Right. The next step is ready before it is needed.'],
      ['-Lower a second drug today as well, while the A1c is still under the goal', 'Possible, but she is 0.2 from her goal. Little room.'],
    ]),
  ], 'Inertia is beaten by a written next step with a date and an owner. Stepping down is part of the same plan.', ['inert', 'visits']),
];

/* ───────────── 3. what to check while it runs ───────────── */
const DM = 'drug-monitoring';
const monitor: Topic = {
  id: DM, name: 'What to check while it runs', short: 'Drug checks', pillar: 'plan', hue: 200, icon: 'FlaskConical',
  oneLiner: 'A test is worth ordering when it can change something you will do. Fix the test, the date and the limit on the day you start.',
  bigIdeas: [
    'Three phases: baseline before the first dose, close checks early, wide checks once steady.',
    'Every test needs a limit written beside it: at this value we repeat, lower, hold or stop.',
    'Early harm is about the drug. Late harm is usually about something new: kidney function, another drug, age, pregnancy.',
    'A normal result ends nothing. The next date matters more than the last value.',
    'Look at the trend: three falling platelet counts inside the normal range are a warning.',
    'Some tests are habit. A routine statin CK or digoxin level in a person who is well changes nothing.',
  ],
  tools: ['monitor-ring', 'lab-stop', 'drift-dose'],
  facts: [
    F('The words', '- Baseline: the value before the first dose. Without it you cannot tell the drug from the past.\n- Trough: the level just before the next dose. Lithium is read 12 hours after the last dose.\n- ULN: upper limit of the normal range. "3 x ULN" for ALT is about 120 U/L when the limit is 40.\n- TPMT and NUDT15: enzymes that clear azathioprine; low activity means toxic levels at a usual dose.\n- eGFR: estimated kidney filtration from creatinine, age and sex. Creatinine clearance (CrCl): the older estimate by Cockcroft and Gault.\n- Shared care: a written split of who orders, who reads and who acts.', ['lius', 'azaus', 'nkf']),
    F('Four questions before you order', '- What harm am I looking for, and how fast can it come?\n- Which test shows it before the person feels it?\n- What value would make me act, and what would I do?\n- Who reads the result, and what if it never comes?\nIf the third question has no answer, leave the test out. If the fourth has none, the monitoring exists only on paper.', ['statin', 'dig']),
    F('Immune drugs', '- Methotrexate: blood count, liver and kidney tests. UK 2025: week 2, monthly for 3 to 6 months, then every 3 months in adults without extra risk. Act on white cells under 3.5, neutrophils under 1.6, platelets under 140 (all x10⁹/L), ALT over 100 U/L, MCV over 105 fL, creatinine up more than 30%, or eGFR under 60.\n- Azathioprine: US label weekly in month 1, twice a month in months 2 and 3, then monthly. UK: every 3 months once steady. Check TPMT and NUDT15 first. With allopurinol the dose must fall to a quarter or a third: do not combine without a specialist.\n- Hydroxychloroquine: an eye check every year after 5 years; from year 1 with a dose over 5 mg/kg a day, tamoxifen, or eGFR under 60.', ['mtx', 'bsr', 'bsr2', 'azaus', 'azauk', 'hcq'], { varies: true, updated: 'Updated 2025' }),
    F('Brain drugs', '- Lithium: level 12 hours after a dose, one week after a start or change, then weekly until steady, every 3 months in year 1, then every 3 to 6 months. Kidney, calcium and thyroid every 3 to 6 months (UK). US target for maintenance 0.8 to 1.0 mEq/L.\n- Valproate: liver tests often in the first 6 months, blood count and clotting before; once steady yearly liver tests, blood count and weight (UK).\n- Carbamazepine: sodium at 2 weeks, then monthly three times. Before the first dose test HLA-B*15:02 in people with Han Chinese or Thai ancestry.\n- Antipsychotics: weight at 4, 8 and 12 weeks, then every 3 months; glucose, lipids and blood pressure at 3 months, then glucose and pressure yearly. This 2004 schedule was not written for children, who gain faster: check them more often.', ['liuk', 'lius', 'valus', 'valuk', 'cbz', 'apa'], { varies: true }),
    F('Heart, thyroid and metabolic drugs', '- Amiodarone: thyroid, liver, potassium and magnesium every 6 months, ECG yearly. Thyroid tests go on for 12 months after the last tablet, since the half-life is about 53 days (26 to 107).\n- Statin: lipids and ALT at 2 to 3 months, lipids yearly. CK only with muscle symptoms.\n- Digoxin: creatinine and electrolytes yearly. No routine level; if one is needed, sample 6 hours or more after a dose.\n- Metformin: eGFR and blood count yearly, B12 every 2 to 3 years (US label).\n- Levothyroxine in adults: TSH 6 to 8 weeks after a change, then every 6 to 12 months.', ['amio', 'amiouk', 'statin', 'dig', 'metf', 'levo'], { varies: true }),
    F('Children on long-term drugs', '- Levothyroxine: TSH and free T4 at 2 and 4 weeks after the start, 2 weeks after a change, then every 3 to 12 months until growth ends. Dose per kg falls with age: 10 to 15 mcg/kg a day under 3 months, 4 to 5 at 6 to 12 years.\n- Stimulants: pulse, blood pressure, height and weight. On average about 2 cm and 2.7 kg less over 3 years. A pause is an option when growth falls off; stop if there is no benefit after a month of dose changes ([[adhd-years]]).\n- Methotrexate: the 2025 British guideline is the first of its series to include children.\nFor every drug: weight at each visit, mg/kg again.', ['levo', 'mph', 'bsr'], { updated: 'Updated 2025' }),
    F('One odd result', 'First ask whether the sample is right: time of the dose, fist clenching, a cold, hard exercise two days before, a lab change. Then place the value:\n- Just outside and the person is well: repeat soon, with a date.\n- Past the limit or falling steadily: hold the drug, call the prescriber, look for the cause.\n- Any value plus symptoms (fever, bruising, jaundice, confusion, breathlessness): same day.\nExamples: statin ALT over 3 x ULN, stop and repeat in 1 month. Amiodarone ALT over 3 x, repeat in 2 weeks; over 5 x, stop.', ['statin', 'amiouk', 'mtx']),
    F('When the kidney slows', 'Four things to do at each new eGFR stage: lower, space out, stop, or watch more closely.\n- Metformin: rethink under 45, stop under 30.\n- Gabapentin, total mg a day by CrCl: 60 or more 900 to 3,600; 30 to 59 400 to 1,400; 15 to 29 200 to 700. Half-life climbs from 5 to 7 hours to 52 hours when CrCl is under 30.\n- NSAIDs: avoid under CrCl 30.\n- Lithium: not recommended under CrCl 30.\n- Apixaban for atrial fibrillation: 2.5 mg twice a day when two of three are true: age 80 or more, weight 60 kg or less, creatinine 1.5 mg/dL or more.', ['metf', 'gaba', 'beers', 'lius', 'apix']),
    F('Which kidney number for dosing?', 'Cockcroft-Gault: (140 minus age) x weight in kg / (72 x creatinine), times 0.85 for women. It came from 249 white men and an old creatinine method, but many labels still use its bands. The National Kidney Foundation advises race-free eGFR for dosing, turned back from "per 1.73 m²" to the person’s own body size. The two differ most in small, old or very large people. For a drug with a narrow window, work out both; if they fall in different bands, take the safer one and measure. Children: neither. Use the bedside Schwartz estimate and a pediatric dose table.', ['lev', 'nkf'], { varies: true, updated: 'Updated 2024' }),
    F('Interactions that arrive years later', 'A stable drug becomes unsafe when a second one joins:\n- Lithium: NSAIDs, thiazides, ACE inhibitors and ARBs raise the level.\n- Amiodarone: warfarin dose down by a third to a half, digoxin by about half. The effect builds over weeks and lasts months after the stop.\n- Azathioprine plus allopurinol: marrow failure.\n- Levothyroxine: iron and calcium block uptake; keep them 4 hours apart. Biotin distorts the TSH test: stop it 2 days before.\nAsk at every visit: "What is new, also from the store?"', ['lius', 'amio', 'azaus', 'levo']),
    F('If pregnancy is possible', 'Ask once a year, with no assumptions, also in teens. Then match drug and plan:\n- Valproate: major malformations in 9 to 11% and lower IQ in the child. Not for anyone who could become pregnant unless nothing else works, and then with reliable contraception.\n- Methotrexate: contraception and a planned stop before trying.\n- ACE inhibitors and ARBs: harm to the fetus; stop as soon as pregnancy is known.\n- Do not stop seizure, thyroid or asthma drugs out of fear: call first. Contact the specialist the same day.', ['valus', 'lisi']),
    F('Vaccines on immune drugs', 'Check the vaccine record BEFORE the first dose of an immune drug: live vaccines may be off the table afterwards. The 2025 British guideline has adults hold methotrexate for up to 2 weeks after an influenza or COVID vaccine if the disease allows; the dose waits, not the vaccine. Yearly influenza vaccine for the person and the household.', ['bsr', 'bsr2'], { updated: 'Updated 2025' }),
    F('Make it run without memory', '- One list of everybody on methotrexate, azathioprine, lithium and amiodarone, sorted by "last test".\n- Link the refill to the test: no test in the window, a short refill and a call. Never a sudden stop of a seizure drug or lithium because of a late test.\n- Bundle: most of these tests fit into one blood draw every 3 months ([[recheck-when]]).\n- Give the person the dates and the danger signs in writing. They catch what the system drops.', ['mtx', 'liuk']),
  ],
  traps: [
    'A lithium level drawn 2 hours after the tablet. It reads high and says nothing; the sample belongs at 12 hours.',
    'Stopping a statin for a CK of 300 after a weekend of moving furniture.',
    'Accepting "within normal limits" while platelets go 310, 230, 160.',
    'Starting trimethoprim or an NSAID for a small problem in someone on methotrexate or lithium.',
    'Checking everything for 3 months and nothing after that. Kidney function changes in year 6.',
  ],
};
const qMonitor: Question[] = [
  Q(DM, 1, 'A 44-year-old woman on stable methotrexate has these platelet counts, 3 months apart: 305, 228, 162 x10⁹/L. She feels well. What is the best step?', ['File them: all three are normal', 'Repeat in 3 months as planned, since the act limit is 140', 'Repeat within days and look for a cause', 'Transfuse platelets', 'Double the folic acid and wait'], 2, 'Each value is above the UK act limit of 140, but the fall is steep and steady. A repeat within days, with kidney function and a look at new drugs, finds a problem before she bleeds. Waiting 3 more months at this slope would end near 100. Folic acid prevents some side effects but does not explain or treat a falling count.', ['mtx']),
  Q(DM, 2, 'When should blood for a lithium level be drawn in a person who takes the whole dose at 9 PM?', ['9 AM', '11 PM', 'Any time once steady', '3 PM'], 0, 'Targets such as 0.8 to 1.0 mEq/L refer to 12 hours after the last dose, so 9 AM. At 11 PM the drug is still being absorbed and the level reads high. At 3 PM, 18 hours have passed and it reads low, which invites a wrong increase.', ['lius', 'liuk']),
  Q(DM, 3, 'A 71-year-old man has taken amiodarone for 4 years. Which schedule fits the UK advice?', ['Drug level every month', 'ECG every month, and blood tests only if the ECG changes', 'Thyroid tests only if he has symptoms', 'Thyroid and liver tests every 6 months, ECG yearly'], 3, 'Thyroid, liver, potassium and magnesium are due every 6 months and the ECG once a year. Thyroid trouble often comes without clear symptoms at first, so waiting for them is late. Drug levels are not part of routine care.', ['amiouk']),
  Q(DM, 4, 'A man on metformin has eGFR 41 mL/min/1.73 m² at his yearly test; last year it was 52. What now?', ['No change until 30', 'Weigh benefit and risk, usually lower the dose, and test more often', 'Stop it today, since any eGFR under 45 makes the drug unsafe to go on', 'Switch to a slow-release form'], 1, 'The US label asks you to reassess when eGFR falls under 45 and to stop under 30. He has lost 11 points in a year, so the question is also why. Stopping at 41 throws away a useful drug, and a slow-release form does not change how the kidney clears it.', ['metf']),
  Q(DM, 5, 'A 52-year-old woman on azathioprine for 3 years develops gout. Which plan is dangerous?', ['Allopurinol at the usual dose with azathioprine unchanged', 'A call to her specialist first', 'A short steroid course for the attack, with no new long-term drug', 'A blood count before any change'], 0, 'Allopurinol blocks the path that clears azathioprine, so its active products build up and the marrow can fail. The label lowers azathioprine to a quarter or a third of the dose if the pair cannot be avoided. The other options either treat the attack another way or make the change safer.', ['azaus']),
  Q(DM, 6, 'A 10-year-old starts an antipsychotic for severe irritability. What matters most in the first 12 weeks?', ['A yearly glucose', 'A monthly drug level', 'Weight at each early visit, at least at weeks 4, 8 and 12', 'A liver biopsy', 'Weight only if the parents worry that clothes no longer fit'], 2, 'Most weight gain comes in the first weeks, and children gain faster than adults. The 2004 adult schedule already asks for weeks 4, 8 and 12. A yearly glucose is too late to change the course, and parents often notice only when clothes no longer fit.', ['apa']),
  Q(DM, 7, 'Work out creatinine clearance by Cockcroft-Gault: woman, 78 years, 52 kg, creatinine 1.1 mg/dL.', ['About 58 mL/min', 'About 41 mL/min', 'About 26 mL/min', 'About 35 mL/min'], 3, '(140 - 78) x 52 / (72 x 1.1) = 40.7, times 0.85 for a woman = 34.6 mL/min. 41 forgets the factor for women. The creatinine looks nearly normal, which is why small older people are often given doses meant for healthy kidneys.', ['lev', 'nkf']),
];
const fMonitor = C(DM, [
  ['Three phases of drug checks', 'Baseline, close checks early, wide checks once steady.'],
  ['When is a lithium level drawn?', '12 hours after the last dose.'],
  ['Methotrexate act limits (UK)', 'White cells under 3.5, neutrophils under 1.6, platelets under 140, ALT over 100, MCV over 105, creatinine up 30%, eGFR under 60.'],
  ['Test before azathioprine', 'TPMT and NUDT15. Allopurinol with it: dose down to a quarter or a third.'],
  ['Hydroxychloroquine eye checks', 'Yearly after 5 years; from year 1 with over 5 mg/kg/day, tamoxifen or eGFR under 60.'],
  ['Amiodarone checks', 'Thyroid, liver, K and Mg every 6 months; ECG yearly; thyroid for 12 months after the stop.'],
  ['Metformin and eGFR', 'Rethink under 45, stop under 30. B12 every 2 to 3 years.'],
  ['Cockcroft-Gault', '(140 - age) x kg / (72 x creatinine), x 0.85 for women.'],
  ['Routine CK on a statin?', 'No. Only with muscle symptoms.'],
  ['Valproate in pregnancy', 'Major malformations 9 to 11%, lower IQ.'],
]);
const kMonitor: CaseFile[] = [
  K(DM, 1, 'Year six', 'Mr. Dube, 66, lithium for bipolar disorder, well for 6 years. Family clinic and psychiatry share his care. Over 2 years.', [
    step('Year 6. Level 0.9 on the same dose for years. The blood test is 7 months late. What is the problem?', [['Lithium, 12 h', '0.9 mEq/L'], ['eGFR', '58'], ['eGFR, year 1', '84']], [
      ['-None: the level is in range', 'The level is fine. The kidney has lost 26 points.'],
      ['+The kidney trend, and a recall that failed', 'Right. Two repairs: the plan for the kidney, and the list that lets nobody drop out.'],
      ['-The level is too low', '0.8 to 1.0 is the US maintenance target.'],
      ['-He should have called for the test himself; note it in the chart', 'A system that rests on his memory has no system.'],
    ]),
    step('You book blood every 3 months. Psychiatry lowers the dose a little. Month 4: he hurts his knee and buys ibuprofen.', [['Ibuprofen', '600 mg three times a day, 8 days'], ['He feels', 'shaky, thirsty']], [
      ['-Say that ibuprofen is fine in a short course', 'NSAIDs raise lithium within days.'],
      ['-Wait for the next planned test, which is due in only two months', 'Tremor and thirst after a new drug are today’s question.'],
      ['+Same-day lithium level and creatinine; stop the ibuprofen', 'Right. New drug, new symptoms, narrow window.'],
      ['-Give propranolol for the tremor', 'A drug to treat a drug. See the cascade chapter.'],
    ]),
    step('The level is above target and the psychiatrist takes over the next days. He recovers. What goes on the chart?', [['Lithium', '1.4 mEq/L', 'high'], ['eGFR', '49', 'low']], [
      ['+An alert: no NSAID; call before any new blood pressure or water tablet', 'Right. It also goes on a card in his wallet.'],
      ['-"Allergic to ibuprofen"', 'It is an interaction. A false allergy hides the reason.'],
      ['-A note in the text of today’s visit, with the level and the name of the drug he bought', 'The next prescriber will not find it.'],
      ['-Nothing: he has learned from it', 'The next one to write the drug may not have.'],
    ]),
    step('Year 7. eGFR 47, then 44, on a lower dose with a level of 0.7. What now?', [['eGFR', '44', 'low'], ['Mood', 'well']], [
      ['-Stop lithium today', 'A sudden stop carries a high risk of relapse. It needs a plan.'],
      ['-Carry on as now until eGFR reaches 30, and ask a kidney doctor to look at him then', 'Years of slope tell you where this goes.'],
      ['-Change the eGFR formula', 'The slope stays.'],
      ['+Joint review: kidney, psychiatry and Mr. Dube weigh staying against a slow change', 'Right. Both paths carry risk; he should hear both.'],
    ]),
    step('He chooses to stay with a low dose for now. Which tests, how often?', [['Level', '0.7'], ['eGFR', '45', 'low']], [
      ['-Level once a year and the kidney test every 6 months, as in the years when he was stable', 'Too wide with an eGFR of 45.'],
      ['+Level, kidney, thyroid and calcium every 3 months, with a named person who chases', 'Right. The interval follows the risk now, not the risk in year 1.'],
      ['-All tests weekly', 'It will not last and adds nothing.'],
      ['-Only when he feels ill', 'He felt fine at 58 as well.'],
    ]),
  ], 'Late harm comes from change around a steady drug: a slower kidney, a store-bought tablet, a lost recall. Recheck the limits, not only the level.', ['lius', 'liuk']),
  K(DM, 2, 'Blue folder', 'Lin, 13, juvenile arthritis, starts methotrexate once a week. Clinic visits over 18 months.', [
    step('Before the first dose. What must be in the folder?', [['Weight', '41 kg'], ['Vaccines', 'one dose missing']], [
      ['+Blood count, liver and kidney tests, vaccine record, weekly-day rule in writing', 'Right. A baseline, the vaccines while there is still time, and a day of the week.'],
      ['-An X-ray of every sore joint, a drug level, and a signed form from the school nurse', 'Not what makes this drug safe.'],
      ['-Nothing: children tolerate it well', 'Most do. The first tests are for those who do not.'],
      ['-A drug level', 'Weekly low doses are not followed by level.'],
    ]),
    step('The family asks which day. How do you write it?', [], [
      ['-"Take weekly."', 'Weekly turns into daily by mistake far too easily.'],
      ['+"Every FRIDAY, 6 tablets of 2.5 mg = 15 mg. One strength only."', 'Right. Day, count, strength and total.'],
      ['-"15 mg as directed."', 'Directed by whom, when?'],
      ['-"3 tablets of 5 mg or 6 of 2.5"', 'Two strengths in one home lead to errors.'],
    ]),
    step('Week 6. ALT 74 U/L (limit 40). She had a cold last week. She is well.', [['ALT', '74 U/L', 'high'], ['Blood count', 'normal'], ['Dose', 'Friday; blood drawn Saturday']], [
      ['-Stop for good', 'A small rise, one day after the dose, with a cold.'],
      ['-Ignore it: a cold explains the number, and she feels well', 'It needs a date.'],
      ['+Repeat in 1 to 2 weeks, drawn just before a dose', 'Right. ALT rises for a day or two after the tablet. Same test, better timing.'],
      ['-Order a liver biopsy', 'Far too early.'],
    ]),
    step('The repeat is 31. Month 9: fever 39.2 °C, mouth sores, and it is Friday.', [['Temperature', '39.2 °C', 'high'], ['Mouth', 'three sores']], [
      ['-Take the dose, call on Monday', 'Fever and sores may mean that the marrow is down.'],
      ['+Skip today’s dose, blood count the same day', 'Right. The dose can wait; the count cannot.'],
      ['-Take half the dose', 'Half a dose is still a dose on a low marrow.'],
      ['-Give trimethoprim-sulfamethoxazole for the fever and go on', 'It adds to the harm of methotrexate on the marrow.'],
    ]),
    step('The count is normal and it was a virus. Month 18: she is 14 and has a boyfriend. What do you bring up?', [['Joints', 'quiet'], ['Tests', 'every 3 months, on time']], [
      ['-Nothing: she would be embarrassed', 'She may be. The drug can harm a pregnancy.'],
      ['-Speak to her mother only, by phone, and leave it to her to pass it on at home', 'It is her body, and she can talk alone with you.'],
      ['-Stop the drug to be safe', 'Her arthritis would come back.'],
      ['+Alone with her: this drug harms a pregnancy, contraception, whom to call', 'Right. Calm, private, and repeated each year.'],
    ]),
  ], 'The folder holds the baseline, the day, the dates and the limits. In a teen it also holds a yearly private talk about pregnancy.', ['bsr', 'mtx']),
];

/* ───────────── 4. stopping medicines ───────────── */
const SD = 'stopping-drugs';
const stopping: Topic = {
  id: SD, name: 'Stopping medicines', short: 'Stopping', pillar: 'plan', hue: 325, icon: 'Scissors',
  oneLiner: 'Every drug on the list needs a reason that is true today. Take the weakest one away first, one at a time, with a date to look back.',
  bigIdeas: [
    'Starting has a ritual: reason, dose, consent. Stopping needs the same.',
    'Before you treat a new symptom, ask which drug came just before it.',
    'Many drugs can stop today. A short list must come down slowly, because the body pushed back against them.',
    'What returns after a stop may be rebound and not the disease. Know when it peaks and when it ends.',
    'One change at a time, the most harmful or least useful first.',
    'People agree more easily to a trial off a drug than to a stop.',
  ],
  tools: ['cascade-hunt', 'pill-table', 'stop-how'],
  facts: [
    F('The words', '- Polypharmacy: many drugs at once, usually counted as five or more. A count, not a verdict.\n- Deprescribing: planned lowering or stopping of a drug whose harm now outweighs its benefit.\n- Prescribing cascade: a side effect is read as a new disease and gets its own drug.\n- Rebound: the symptom comes back stronger than before for a time after a stop.\n- Relapse: the disease itself returns.\n- Anticholinergic burden: the summed effect of all drugs that block acetylcholine: dry mouth, constipation, urine retention, confusion.\n- Time to benefit: how long until a preventive drug pays off ([[targets]]).', ['five', 'think', 'acb']),
    F('How many people, how many drugs', 'Among US adults aged 62 to 85, 30.6% took five or more prescription drugs in 2005 to 2006 and 35.8% in 2010 to 2011; 15.1% had a combination with a risk of a major interaction. Children too: of 634,671 on Medicaid in 2019 with at least one long-term drug, about half took two or more at once.', ['qato', 'kidpoly']),
    F('Five steps', '- List every drug with its reason, store-bought ones and drops included.\n- Judge the overall risk of harm in this person: number of drugs, age, kidneys, falls, memory.\n- For each drug: is the reason still true, is the benefit still ahead, is there harm, is it a burden?\n- Rank: most harm and least benefit first, easiest to stop next.\n- Stop one, watch, write it down, and tell everybody who prescribes.', ['five']),
    F('Cascades to know', 'A panel of 38 clinicians from six countries settled on nine that matter in older people. In plain words:\n- Calcium channel blocker, swollen ankles, water tablet\n- Water tablet, leaking urine, bladder drug\n- Antipsychotic, stiffness, Parkinson drug\n- Benzodiazepine, foggy memory, dementia drug\n- Benzodiazepine, agitation, antipsychotic\n- SSRI or SNRI, poor sleep, sleeping tablet\n- NSAID, higher pressure, pressure drug\n- Bladder drug, confusion, dementia drug\n- Alpha blocker, dizziness, dizziness drug', ['think']),
    F('How often, how harmful', 'Of 41,086 older adults with high blood pressure, 1.4% of those new on a calcium channel blocker got a loop diuretic within 90 days, against 0.7% on another new pressure drug and 0.5% on no new drug. Those caught in the cascade had more emergency visits and admissions (hazard ratio 1.21, 1.02 to 1.43). People on a cholinesterase inhibitor for dementia were more likely to get a bladder drug: 4.5 against 3.1% (hazard ratio 1.55, 1.39 to 1.72). The two drugs work against each other.', ['ccb', 'ccb2', 'gill']),
    F('Drugs to question in older adults', 'From the 2023 Beers Criteria, age 65 and over:\n- Aspirin: do not start it to prevent a first event\n- PPI: not beyond 8 weeks without a reason\n- First-generation antihistamines such as diphenhydramine\n- Sulfonylureas as first or second choice\n- Benzodiazepines; three or more drugs that act on the brain\n- NSAIDs with CrCl under 30\nThe European STOPP/START list has 190 items: 133 to stop and 57 to start, since underuse is an error as well. A 2025 AGS list names what to offer instead.', ['beers', 'stopp', 'alt'], { varies: true, updated: 'Updated 2025' }),
    F('Anticholinergic sum', 'Add the points of all drugs. In the Anticholinergic Cognitive Burden scale, 3 points: oxybutynin, amitriptyline, diphenhydramine, hydroxyzine, paroxetine, quetiapine, olanzapine. 2 points: carbamazepine, cyclobenzaprine. 1 point: furosemide, metoprolol, digoxin, warfarin, trazodone. A sum of 3 or more is the usual flag. Two small drugs from two prescribers add up without anybody seeing it.', ['acb']),
    F('Can it stop today?', 'Usually yes: statin, aspirin for a first event, vitamins, bisphosphonate, most antihistamines, metformin.\nComes down slowly:\n- Beta blocker with coronary disease: 1 to 2 weeks\n- Clonidine: no more than 0.1 mg every 3 to 7 days\n- Gabapentin: at least 1 week\n- Seizure drugs: with neurology\n- Steroid tablets taken longer than 3 to 4 weeks\n- SSRI or SNRI: over weeks to months ([[depression-course]])\nBenzodiazepines and opioids: only by the written national guidance (ASAM 2025, CDC 2022), never in one step.', ['meto', 'cloni', 'gaba', 'lev', 'steroid', 'nice']),
    F('Steroid tablets', 'After less than 3 to 4 weeks no taper is needed, at any dose. After longer courses the adrenal glands sleep. Come down to a physiologic dose (4 to 6 mg prednisone a day in adults), then slowly on, or test an early-morning cortisol: over 10 mcg/dL (300 nmol/L) the axis has recovered; under 5 (150) it has not. Until then the person needs the sick-day rule ([[sick-days]]). Children count here too, with high-dose inhaled steroids.', ['steroid'], { updated: 'Updated 2024' }),
    F('Coming off a PPI', 'Keep it for Barrett esophagus, severe esophagitis, a past bleeding ulcer, or long NSAID use with a bleeding risk. Everybody else on it for 4 to 8 weeks who feels well can lower the dose, take it on demand, or stop. Warn about rebound: after 8 weeks of esomeprazole 40 mg, 44% of HEALTHY volunteers had acid symptoms in the 4 weeks after stopping, against 15% on placebo. Bridge with an antacid, and look back at 4 and 12 weeks.', ['ppi', 'rebound']),
    F('How to say it', '- "Your body has changed since we started this. Let us see whether you still need it."\n- "We try 4 weeks without it. If you feel worse, it comes back."\n- Say what may return, when it peaks, and when to call.\n- Ask what the drug means to the person: for some it is hope.\nWritten information works: in D-PRESCRIBE, a pharmacist gave patients a brochure and wrote to the prescriber. At 6 months 43% were off the drug, against 12% with usual care.', ['dpres', 'five']),
    F('Near the end of life', 'Prevention that pays off in years is the first to go. In 381 people with a life expectancy of 1 month to 1 year, those who stopped their statin had better quality of life (7.11 against 6.85 of 10); deaths within 60 days were 23.8% against 20.3%, not significantly different, though the trial could not prove "no worse". STOPPFrail lists 25 such drugs for frail people whose death within a year would surprise nobody. Drugs for comfort stay. More in [[serious-illness]].', ['kutner', 'frail']),
    F('Children: what never got stopped', '- Acid drugs in infants: a healthy baby who spits up needs none. With real symptoms, try a hydrolyzed formula first. In older children a PPI trial is 4 to 8 weeks, then decide.\n- Montelukast: boxed warning since 2020 for changes in mood and behavior. Ask at each visit; if it brings nothing, stop.\n- Inhaled steroid: step down after 3 good months ([[asthma-steps]]).\n- Clonidine and guanfacine: slowly. Stimulants can pause.\n- Antihistamine "every day since that rash": try without.\nPut an end date on every child’s prescription.', ['reflux', 'monte', 'cloni']),
  ],
  traps: [
    'Taking three drugs away at one visit. When something goes wrong, you will not know which one it was.',
    'Reading PPI rebound in week 2 as proof that the drug is needed for life.',
    'Stopping a beta blocker in one step because the pulse is 54.',
    'Looking only for too much. Every review should also ask what is missing.',
    'Stopping a drug in the clinic and leaving it on the pharmacy’s auto-refill.',
  ],
};
const qStop: Question[] = [
  Q(SD, 1, 'A 74-year-old woman starts amlodipine. Six weeks later her ankles swell and she is given furosemide. Then she leaks urine and gets oxybutynin. What is the best next step?', ['Raise the furosemide', 'Add a compression stocking and go on', 'Swap the oxybutynin for a bladder drug that clouds less', 'Order an echocardiogram and wait', 'Change the amlodipine, then stop the other two'], 4, 'This is a double cascade: each drug treats the last one’s side effect. Going back to the first link removes the reason for the other two. A second bladder drug or more furosemide lengthens the chain. An echocardiogram is fair if there are other signs of heart failure, but it should not delay the obvious.', ['think', 'ccb']),
  Q(SD, 2, 'A 45-year-old man stops omeprazole after 6 months for heartburn that settled long ago. In week 2 the burning is worse than it ever was. What do you tell him?', ['This is probably rebound; use an antacid and look again at week 4', 'He needs the drug for life', 'Double the omeprazole for 8 weeks', 'He needs an endoscopy tomorrow, since the pain is worse than before treatment'], 0, 'The stomach makes extra acid after a PPI: 44% of healthy volunteers had symptoms in the 4 weeks after 8 weeks of treatment. It fades. Restarting at once confirms a need that may not exist. Endoscopy belongs to alarm signs such as bleeding, weight loss or trouble swallowing.', ['rebound', 'ppi']),
  Q(SD, 3, 'Which of these can stop on the day of the visit without a taper?', ['Metoprolol in a man with angina', 'Levetiracetam in a girl with epilepsy who is seizure-free', 'A statin in a woman with weeks to live', 'Clonidine in a boy with ADHD'], 2, 'A statin has no rebound of its own, and its benefit lies years ahead. Stopping a beta blocker in coronary disease can bring on angina or an infarct, a seizure drug can bring seizures, and clonidine a surge in pressure. Those three come down in steps.', ['meto', 'lev', 'cloni', 'kutner']),
  Q(SD, 4, 'A man takes prednisone 40 mg a day for 7 days for an asthma attack. How does it end?', ['Taper over 4 weeks', 'Morning cortisol first, then decide', 'Half the dose for 7 more days', 'Stop on day 7 without a taper'], 3, 'Courses under 3 to 4 weeks need no taper, whatever the dose, according to the 2024 European and US endocrine guideline. A taper only adds steroid days, and a cortisol test is for people who come down after long courses.', ['steroid']),
  Q(SD, 5, 'An 81-year-old woman takes oxybutynin, amitriptyline for sleep and furosemide. She is newly confused. What is her anticholinergic score?', ['3', '7', '5', '9'], 1, 'Oxybutynin 3, amitriptyline 3, furosemide 1: seven points. A sum of 3 or more is the usual flag. 5 would leave out half of one strong drug, and 9 would count furosemide as strong. The confusion may be a drug effect, and the fix is to take one strong drug away before anybody writes a dementia drug.', ['acb']),
  Q(SD, 6, 'In D-PRESCRIBE, what brought 43% of older adults off an inappropriate drug within 6 months, against 12%?', ['A ban by the insurer', 'A geriatrician visit each month, with a new drug list each time', 'A brochure from the pharmacist and a letter to the prescriber', 'An alert in the chart'], 2, 'The patient got written information and the prescriber got an evidence-based letter, both from the community pharmacist. The difference was 31 points (23 to 38), so about one in three brochures led to a stop. Alerts alone are often clicked away.', ['dpres']),
  Q(SD, 7, 'A thriving 3-month-old spits up after most feeds and cries in the evening. He has been on famotidine for 6 weeks without change. What fits?', ['Add a PPI', 'Stop the drug and explain normal spitting up', 'Raise the dose for his weight', 'Continue until his first birthday'], 1, 'A healthy baby who grows and spits up has reflux without disease and needs no acid drug. Six weeks without a change is a failed trial. Raising the dose or adding a PPI treats a normal finding. If there were feeding trouble or poor growth, a hydrolyzed formula would come before acid drugs.', ['reflux']),
];
const fStop = C(SD, [
  ['Deprescribing', 'Planned lowering or stopping of a drug whose harm now outweighs its benefit.'],
  ['Prescribing cascade', 'A side effect is taken for a new disease and treated with another drug.'],
  ['The most studied cascade', 'Calcium channel blocker, ankle swelling, loop diuretic.'],
  ['Rebound or relapse?', 'Rebound: soon, stronger, fades. Relapse: the disease itself, later, stays.'],
  ['PPI rebound: how common, how long?', '44% of healthy volunteers (15% on placebo) in the 4 weeks after stopping.'],
  ['Steroid tablets under 3 to 4 weeks', 'No taper needed.'],
  ['Beta blocker in coronary disease', 'Come down over 1 to 2 weeks.'],
  ['Clonidine: how fast down?', 'No more than 0.1 mg every 3 to 7 days.'],
  ['Which drug goes first?', 'Most harm and least benefit; then the easiest to stop. One at a time.'],
  ['D-PRESCRIBE', 'Brochure plus pharmacist letter: 43 against 12% off the drug at 6 months.'],
]);
const kStop: CaseFile[] = [
  K(SD, 1, 'Fourteen boxes on the table', 'Mrs. Lindqvist, 82, lives alone, two falls this year. Home visit, then 6 months.', [
    step('She has 14 drugs in a bread box. Which question goes through the whole list?', [['Drugs', '14', 'high'], ['Falls this year', '2', 'high'], ['Blood pressure standing', '102/60 mm Hg', 'low'], ['CrCl', '38 mL/min', 'low']], [
      ['+"What is this one for, and is that still true?"', 'Right. Drug by drug, with her.'],
      ['-"Which is the most expensive one here, and who pays?"', 'Useful to know, but it does not find the harm.'],
      ['-"Which ones do you like?"', 'Ask it too, but later.'],
      ['-"Who prescribed this?"', 'A search for the guilty. It helps later, for the letters.'],
    ]),
    step('No reason today: omeprazole since a hospital stay in 2021, aspirin without any vessel disease, three vitamins. Risky: diphenhydramine at night, glipizide, amlodipine plus furosemide "for the ankles". What goes first?', [['A1c', '6.3%'], ['Night walks to the toilet', '3']], [
      ['-All seven today', 'If she falls next week, nobody will know why.'],
      ['-The vitamins, since they are easy', 'Easy, but they do not make her fall.'],
      ['+Diphenhydramine', 'Right. It fogs, it dries, it does not help sleep for long, and it can stop today. Glipizide is next: A1c 6.3% leaves room, and a low sugar makes people fall.'],
      ['-Omeprazole', 'On the list, but not what makes her fall.'],
    ]),
    step('Week 3. Two bad nights, then better. Glipizide stopped in week 2: morning glucose 118 to 134. Now the ankles.', [['Fasting glucose', '118 to 134 mg/dL'], ['Ankles', 'swollen in the evening, soft'], ['Lungs, neck veins', 'normal']], [
      ['-Double the furosemide', 'She is already low when she stands.'],
      ['+Lower and then stop amlodipine; furosemide follows if the ankles thin', 'Right. The first link of the chain. Pressure at home twice a week.'],
      ['-Stop furosemide only', 'The ankles will fill, and somebody will restart it.'],
      ['-Stockings every morning, and no change to any of the drugs until the ankles are thin', 'She cannot get them on alone, and the cause stays.'],
    ]),
    step('Week 9. Ankles thin, furosemide gone, one night walk. Omeprazole was stopped 10 days ago and her stomach burns.', [['Standing pressure', '124/70 mm Hg'], ['Drugs', '8']], [
      ['-Restart omeprazole for good, since she clearly needs it', 'Day 10 is the middle of rebound.'],
      ['-Refer for endoscopy', 'No bleeding, no weight loss, no trouble swallowing.'],
      ['-Tell her to bear it', 'She will buy it herself.'],
      ['+An antacid when needed, and a call in 3 weeks', 'Right. Say out loud: "This is the stomach overshooting. It passes."'],
    ]),
    step('Month 6. Eight drugs, no falls. What makes it last?', [['Falls', '0'], ['Drugs', '8']], [
      ['+A new list to her, the pharmacy and every prescriber, with the reason for each stop', 'Right. Auto-refills cancelled as well. Without the reason, half of it comes back at the next admission.'],
      ['-A detailed note in your own chart, with the date of each stop, for the next time she comes to the clinic', 'The hospital will not see it.'],
      ['-Trust her to tell others', 'She has forgotten two of the names already.'],
      ['-Take two more away to be sure', 'What is left has a reason. Look at it once a year.'],
    ]),
  ], 'Harm first, one at a time, back to the first link of each chain, and a written reason for each stop.', ['five', 'beers', 'ccb', 'rebound']),
  K(SD, 2, 'Still on it since kindergarten', 'Jonah, 10, asthma and "allergies". New to your clinic, over 7 months.', [
    step('He takes a low-dose inhaled steroid, montelukast for 5 years, cetirizine every day, and famotidine "from when he was a baby". What do you do first?', [['Asthma', 'well for 8 months'], ['Drugs', '4'], ['Sleep', 'nightmares, "always had them"', 'high']], [
      ['-Stop everything: he is well', 'He may be well because of one of them.'],
      ['+Write down for each: started when, for what, what happened after', 'Right. Four stories, four decisions.'],
      ['-Change nothing: he is well, and the drugs have been safe for years', 'Four drugs, one with a boxed warning, and nobody has looked.'],
      ['-Test for allergies', 'It does not answer whether he needs them.'],
    ]),
    step('Nobody recalls a benefit from montelukast. The nightmares began the same winter. Which goes first?', [['Montelukast', '5 years'], ['Mood', 'irritable, no low mood']], [
      ['-The inhaled steroid', 'The one that protects him.'],
      ['-Cetirizine', 'Harmless for now. It can wait.'],
      ['+Montelukast, today, with a sleep and cough diary', 'Right. Possible harm, no known benefit, and no taper needed. FDA put the boxed warning on it in 2020.'],
      ['-All but the inhaled steroid at once, to save time', 'If the cough comes back you will not know why.'],
    ]),
    step('Week 4. The nightmares have stopped. His mother is upset: "Five years!" No cough.', [['Night cough', '0'], ['Nightmares', '0']], [
      ['-"That was surely chance."', 'You do not know that, and she will not believe it.'],
      ['+"I am sorry. It may well have been the drug. I am putting it in his chart and reporting it."', 'Right. Honest, with an action: a report to FDA MedWatch.'],
      ['-"The last doctor made a mistake by giving him this drug, and you have every right to complain about it."', 'It was a common choice then.'],
      ['-Test by starting it again', 'No benefit to win.'],
    ]),
    step('Next, famotidine and then cetirizine, 4 weeks apart. In May his nose runs without cetirizine.', [['Stomach', 'no symptoms off the drug'], ['May', 'sneezing, itchy eyes']], [
      ['-Cetirizine daily all year again, since it worked before', 'It is a season, not a year.'],
      ['-Nothing: he must get through it', 'Itchy eyes at school are worth treating.'],
      ['-Montelukast in May', 'Not for a runny nose, and not for him.'],
      ['+A nose spray or cetirizine from April to June, with an end date', 'Right. The need is real and has a calendar.'],
    ]),
    step('Month 7, October. One drug left. The mother asks about stopping the inhaler too.', [['Asthma', 'no attack for 15 months'], ['Month', 'October']], [
      ['+Step down, not off, and not at the start of the virus season', 'Right. Timing is part of a stop. The steps are in the asthma chapter.'],
      ['-Stop it: he is well', 'Stopping the steroid fully raises the risk of attacks.'],
      ['-Never touch it', 'A lower dose can be tried after 3 good months.'],
      ['-Double it for the winter', 'He is well controlled.'],
    ]),
  ], 'Children collect drugs too. Ask of each when it began, for what, and what it changed; stop one at a time and give what stays an end date.', ['monte', 'reflux', 'five']),
];

export const DOMAIN: Domain = {
  sources,
  topics: [taking, steps, monitor, stopping],
  questions: [...qTaking, ...qSteps, ...qMonitor, ...qStop],
  flashcards: [...fTaking, ...fSteps, ...fMonitor, ...fStop],
  cases: [...kTaking, ...kSteps, ...kMonitor, ...kStop],
  notConfirmed: [
    'Claxton 2001, Coleman 2012, Fischer 2010, the Cochrane 2014 review, MI FREEE, SAMSON, the 2022 statin muscle meta-analysis, Khunti 2013, Morrison 2011, D-PRESCRIBE, Reimer 2009 and the cascade cohorts were read as abstracts.',
    'The 2025 British guideline on DMARD monitoring was read through society news and one clinical summary. The act limits shown for methotrexate and azathioprine come from the NHS pages that are being updated to it.',
    'Monitoring intervals for amiodarone, digoxin, lithium, statins, valproate and carbamazepine follow UK pages, because US labels give few dates.',
    'Standard teaching, not quoted from a source here: the short rise of ALT after a methotrexate dose, trimethoprim with methotrexate, contraception on methotrexate, the bedside Schwartz estimate in children, half-life rules beyond the labels quoted, the flag of 3 points for anticholinergic burden, and which drugs can stop in one day apart from those with a cited taper.',
    'The nine cascades were read from the paper’s retention table; the final list is a picture in the open copy.',
    'The drug section of the 2018 children’s reflux guideline was not readable. The text here uses its diagnosis and formula sections.',
    'Benzodiazepine and opioid tapers are not taught here. The guidance named (ASAM 2025, CDC 2022) was not opened for this page.',
    'Refill records, level curves, symptom diaries, laboratory results and drug lists in the tools are generated teaching models, not patient data.',
  ],
};
