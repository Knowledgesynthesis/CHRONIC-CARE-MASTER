import type { CaseFile, CaseStep, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Several conditions at once: the shared week, heart-kidney-sugar, mind and body, later life, serious illness.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `ol-${id}`, label, year, url, ...(note ? { note } : {}) });
/** "@" points at a source of another domain. */
const ref = (list: string[]) => list.map((s) => (s[0] === '@' ? s.slice(1) : `ol-${s}`));
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: ref(src), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: ref(src) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
/** A case step. The first letter of a choice marks it: "+" correct, "-" not. */
const step = (prompt: string, rows: D[], choices: [string, string][]): CaseStep => ({
  prompt, ...(rows.length ? { data: rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) })) } : {}),
  choices: choices.map(([t, feedback]) => ({ text: t.slice(1), feedback, ...(t[0] === '+' ? { correct: true } : {}) })),
});
const K = (topic: string, n: number, title: string, setting: string, steps: CaseStep[], takeaway: string, src: string[]): CaseFile => ({ id: `case-${topic}-${n}`, topic, title, setting, steps, takeaway, src: ref(src) });

const AB = 'abstract only';
const sources: Source[] = [
  S('boyd', 'Boyd CM and others. Clinical practice guidelines and quality of care for older patients with multiple comorbid diseases. JAMA 2005', 2005, 'https://doi.org/10.1001/jama.294.6.716', AB),
  S('barnett', 'Barnett K and others. Epidemiology of multimorbidity: a cross-sectional study of 1.75 million people in Scotland. Lancet 2012', 2012, 'https://doi.org/10.1016/S0140-6736(12)60240-2', AB),
  S('mcc', 'CDC. Trends in multiple chronic conditions among US adults, by life stage, 2013 to 2023. Prev Chronic Dis 2025', 2025, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12007472/'),
  S('workload', 'Buffel du Vaure C and others. Potential workload in applying clinical practice guidelines for patients with chronic conditions. BMJ Open 2016', 2016, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4809109'),
  S('russell', 'Russell LB and others. Time requirements for diabetes self-management: too much for many? J Fam Pract 2005', 2005, 'https://pubmed.ncbi.nlm.nih.gov/15623407/', AB),
  S('ng56', 'NICE guideline NG56. Multimorbidity: clinical assessment and management', 2016, 'https://www.nice.org.uk/guidance/NG56/chapter/Recommendations'),
  S('ppc', 'Tinetti ME and others. Patient priorities-aligned decision-making and health care burden among older adults. JAMA Intern Med 2019', 2019, 'https://doi.org/10.1001/jamainternmed.2019.4235', AB),
  S('ttb-statin', 'Yourman LC and others. Time to benefit of statins for primary prevention, ages 50 to 75. JAMA Intern Med 2021', 2021, 'https://doi.org/10.1001/jamainternmed.2020.6084', AB),
  S('ttb-bone', 'Deardorff WJ and others. Time to benefit of bisphosphonates in postmenopausal osteoporosis. JAMA Intern Med 2022', 2022, 'https://doi.org/10.1001/jamainternmed.2021.6745', AB),
  S('ttb-bp', 'Chen T and others. Time to clinical benefit of intensive blood pressure lowering at 60 years and older. JAMA Intern Med 2022', 2022, 'https://doi.org/10.1001/jamainternmed.2022.1657', AB),
  S('beers', 'American Geriatrics Society 2023 updated Beers Criteria. J Am Geriatr Soc 2023', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12478568'),
  S('beers-afp', 'Beers criteria: summary of the 2023 update. Am Fam Physician 2024', 2024, 'https://www.aafp.org/afp/2024/0400/practice-guidelines-inappropriate-medication-use-older-adults', 'summary'),
  S('ckm', '2026 AHA/ACC guideline for the prevention, detection, evaluation and management of cardiovascular-kidney-metabolic syndrome', 2026, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13399222'),
  S('ckm-top', 'American Heart Association. Top things to know: 2026 CKM guideline', 2026, 'https://professional.heart.org/en/-/media/PHD-Files-2/Science-News/2/2026-CKM-Guidelines/Top-Things-to-Know-Guideline-CKM-Syndrome.pdf?sc_lang=en'),
  S('ckm-neph', 'American Heart Association. Take-home messages for nephrologists: 2026 CKM guideline', 2026, 'https://professional.heart.org/en/-/media/PHD-Files-2/Science-News/t/Top-Take-Home-Messages-for-Nephrologists-CKM-Guideline.pdf?sc_lang=en'),
  S('kdigo', 'KDIGO 2024 clinical practice guideline for chronic kidney disease: recommendations and practice points', 2024, 'https://kdigo.org/wp-content/uploads/2026/05/KDIGO-2024-CKD-Guideline-Summary-Recommendations-and-Practice-Points.pdf'),
  S('kdigo-full', 'KDIGO 2024 clinical practice guideline for the evaluation and management of chronic kidney disease', 2024, 'https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf'),
  S('heatmap', 'National Kidney Foundation. CKD heat map card: checks a year by G and A stage', 2023, 'https://www.kidney.org/sites/default/files/622-9567_2310_ckd_changepack_heatmap.pdf'),
  S('kfre', 'Tangri N and others. Multinational assessment of equations for predicting risk of kidney failure. JAMA 2016', 2016, 'https://doi.org/10.1001/jama.2015.18202', AB),
  S('kfre-eq', 'MetricGate. Kidney failure risk equation: formula and worked example', 2026, 'https://metricgate.com/docs/kidney-failure-risk-equation-kfre/', 'calculator document used for the coefficients; its sex term is not centered, which is corrected here'),
  S('kfre-corr', 'Corrigendum: Recalibrating the kidney failure risk equation for a Mediterranean European population', 2025, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11988877', 'read for the form of the equation'),
  S('ckdepi', 'Inker LA and others. New creatinine- and cystatin C-based equations to estimate GFR without race. N Engl J Med 2021', 2021, 'https://doi.org/10.1056/NEJMoa2102953', AB),
  S('child-gfr', 'NIDDK. eGFR equations for children, adolescents and young adults', 2024, 'https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/glomerular-filtration-rate-equations/children-adolescents-young-adults'),
  S('empa-slope', 'EMPA-KIDNEY group. Effects of empagliflozin on progression of chronic kidney disease. Lancet Diabetes Endocrinol 2024', 2024, 'https://doi.org/10.1016/S2213-8587(23)00321-2', AB),
  S('dapackd', 'Heerspink HJL and others. Dapagliflozin in patients with chronic kidney disease (DAPA-CKD). N Engl J Med 2020', 2020, 'https://doi.org/10.1056/NEJMoa2024816', AB),
  S('flow', 'Perkovic V and others. Semaglutide in chronic kidney disease and type 2 diabetes (FLOW). N Engl J Med 2024', 2024, 'https://doi.org/10.1056/NEJMoa2403347', AB),
  S('fidelio', 'Bakris GL and others. Finerenone in chronic kidney disease and type 2 diabetes (FIDELIO-DKD). N Engl J Med 2020', 2020, 'https://doi.org/10.1056/NEJMoa2025845', AB),
  S('confidence', 'Agarwal R and others. Finerenone with empagliflozin in chronic kidney disease and type 2 diabetes (CONFIDENCE). N Engl J Med 2025', 2025, 'https://doi.org/10.1056/NEJMoa2410659', AB),
  S('renaal', 'Brenner BM and others. Losartan in type 2 diabetes and nephropathy (RENAAL). N Engl J Med 2001', 2001, 'https://doi.org/10.1056/NEJMoa011161', AB),
  S('escape', 'ESCAPE trial group. Strict blood-pressure control and progression of renal failure in children. N Engl J Med 2009', 2009, 'https://doi.org/10.1056/NEJMoa0902066', AB),
  S('mezuk', 'Mezuk B and others. Depression and type 2 diabetes over the lifespan: a meta-analysis. Diabetes Care 2008', 2008, 'https://doi.org/10.2337/dc08-0985', AB),
  S('anderson', 'Anderson RJ and others. The prevalence of comorbid depression in adults with diabetes. Diabetes Care 2001', 2001, 'https://doi.org/10.2337/diacare.24.6.1069', AB),
  S('rutledge', 'Rutledge T and others. Depression in heart failure: a meta-analytic review. J Am Coll Cardiol 2006', 2006, 'https://doi.org/10.1016/j.jacc.2006.06.055', AB),
  S('acs', 'Lichtman JH and others. Depression as a risk factor after acute coronary syndrome: AHA scientific statement. Circulation 2014', 2014, 'https://doi.org/10.1161/CIR.0000000000000019', AB),
  S('distress', 'Perrin NE and others. Prevalence of diabetes-specific emotional distress in type 2 diabetes. Diabet Med 2017', 2017, 'https://doi.org/10.1111/dme.13448', AB),
  S('katon', 'Katon WJ and others. Collaborative care for patients with depression and chronic illnesses. N Engl J Med 2010', 2010, 'https://doi.org/10.1056/NEJMoa1003955', AB),
  S('walker', 'Walker ER and others. Mortality in mental disorders and global disease burden implications. JAMA Psychiatry 2015', 2015, 'https://doi.org/10.1001/jamapsychiatry.2014.2502', AB),
  S('space', 'Krebs EE and others. Opioid vs nonopioid medications for chronic back pain or hip or knee osteoarthritis pain (SPACE). JAMA 2018', 2018, 'https://doi.org/10.1001/jama.2018.0899', AB),
  S('cdcpain', 'CDC clinical practice guideline for prescribing opioids for pain. MMWR 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9639433/'),
  S('lonely', 'Holt-Lunstad J and others. Loneliness and social isolation as risk factors for mortality. Perspect Psychol Sci 2015', 2015, 'https://doi.org/10.1177/1745691614568352', AB),
  S('pinquart', 'Pinquart M. Anxiety in children and adolescents with chronic physical health conditions: an updated meta-analysis, 2025', 2025, 'https://s4me.info/threads/anxiety-in-children-and-adolescents-with-chronic-physical-health-conditions-an-updated-meta-analysis-2025-pinquart.44787', 'abstract quoted on a forum page'),
  S('cfs', 'Rockwood K, Theou O. Using the Clinical Frailty Scale in allocating scarce health care resources. Can Geriatr J 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7458601'),
  S('cfs-site', 'Dalhousie University. Clinical Frailty Scale: official page', 2024, 'https://www.dal.ca/sites/gmr/our-tools/clinical-frailty-scale.html', 'link only'),
  S('gait', 'Studenski S and others. Gait speed and survival in older adults. JAMA 2011', 2011, 'https://doi.org/10.1001/jama.2010.1923', AB),
  S('tug', 'Podsiadlo D, Richardson S. The timed Up and Go. J Am Geriatr Soc 1991', 1991, 'https://doi.org/10.1111/j.1532-5415.1991.tb01616.x', AB),
  S('recover', 'Boyd CM and others. Recovery of activities of daily living in older adults after hospitalization for acute medical illness. J Am Geriatr Soc 2008', 2008, 'https://doi.org/10.1111/j.1532-5415.2008.02023.x', AB),
  S('steadi', 'CDC. STEADI pocket guide: preventing falls in older patients', 2024, 'https://www.cdc.gov/steadi/media/pdfs/steadi-pocketguide-508.pdf'),
  S('ortho', 'CDC. STEADI: measuring orthostatic blood pressure', 2024, 'https://cdc.gov/steadi/media/pdfs/steadi-assessment-measuringbp-508.pdf'),
  S('exercise', 'Sherrington C and others. Exercise for preventing falls in older people living in the community. Cochrane 2019', 2019, 'https://doi.org/10.1002/14651858.CD012424.pub2', AB),
  S('home', 'Clemson L and others. Environmental interventions for preventing falls. Cochrane 2023', 2023, 'https://doi.org/10.1002/14651858.CD013258.pub2', AB),
  S('psychotropic', 'Campbell AJ and others. Psychotropic medication withdrawal and home exercise to prevent falls. J Am Geriatr Soc 1999', 1999, 'https://doi.org/10.1111/j.1532-5415.1999.tb03843.x', AB),
  S('stride', 'Bhasin S and others. A multifactorial strategy to prevent serious fall injuries (STRIDE). N Engl J Med 2020', 2020, 'https://doi.org/10.1056/NEJMoa2002183', AB),
  S('uspstf-falls', 'US Preventive Services Task Force. Falls prevention in community-dwelling older adults, 2024', 2024, 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/falls-prevention-community-dwelling-older-adults-interventions'),
  S('uspstf-bone', 'US Preventive Services Task Force. Osteoporosis to prevent fractures: screening, 2025', 2025, 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/osteoporosis-screening'),
  S('bhof', 'LeBoff MS and others. The clinician’s guide to prevention and treatment of osteoporosis (BHOF). Osteoporos Int 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9546973/'),
  S('alendronate', 'Fosamax (alendronate) prescribing information, FDA', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/020560s073lbl.pdf'),
  S('fit', 'Black DM and others. Alendronate and fracture in women with existing vertebral fractures (FIT). Lancet 1996', 1996, 'https://doi.org/10.1016/s0140-6736(96)07088-2', AB),
  S('flex', 'Black DM and others. Continuing or stopping alendronate after 5 years (FLEX). JAMA 2006', 2006, 'https://doi.org/10.1001/jama.296.24.2927', AB),
  S('aff', 'Black DM and others. Atypical femur fracture risk versus fragility fracture prevention with bisphosphonates. N Engl J Med 2020', 2020, 'https://doi.org/10.1056/NEJMoa1916525', AB),
  S('deno', 'Cummings SR and others. Vertebral fractures after discontinuation of denosumab. J Bone Miner Res 2018', 2018, 'https://doi.org/10.1002/jbmr.3337', AB),
  S('achieve', 'Lin FR and others. Hearing intervention to reduce cognitive decline in older adults (ACHIEVE). Lancet 2023', 2023, 'https://doi.org/10.1016/S0140-6736(23)01406-X', AB),
  S('moca', 'Nasreddine ZS and others. The Montreal Cognitive Assessment. J Am Geriatr Soc 2005', 2005, 'https://pubmed.ncbi.nlm.nih.gov/15817019/', AB),
  S('minicog', 'Borson S and others. The Mini-Cog. Int J Geriatr Psychiatry 2000', 2000, 'https://pubmed.ncbi.nlm.nih.gov/11113982/', AB),
  S('driver', 'Merck Manual Professional. Functional assessment of the older driver', 2025, 'https://www.merckmanuals.com/professional/geriatrics/the-older-driver/functional-assessment-of-the-older-driver'),
  S('fldrive', 'Florida Highway Safety and Motor Vehicles. License renewal for older drivers', 2026, 'https://flhsmv.gov/driver-licenses-id-cards/mature-driver/driver-license-renewal-requirements-options-older-drivers'),
  S('vax', 'CDC. Adult immunization schedule: notes', 2026, 'https://www.cdc.gov/vaccines/hcp/imz-schedules/adult-notes.html'),
  S('murray', 'Murray SA and others. Illness trajectories and palliative care. BMJ 2005', 2005, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC557152'),
  S('lunney', 'Lunney JR and others. Patterns of functional decline at the end of life. JAMA 2003', 2003, 'https://doi.org/10.1001/jama.289.18.2387', AB),
  S('temel', 'Temel JS and others. Early palliative care for metastatic non-small-cell lung cancer. N Engl J Med 2010', 2010, 'https://doi.org/10.1056/NEJMoa1000678', AB),
  S('christakis', 'Christakis NA, Lamont EB. Extent and determinants of error in doctors’ prognoses. BMJ 2000', 2000, 'https://doi.org/10.1136/bmj.320.7233.469', AB),
  S('surprise', 'Downar J and others. The surprise question for predicting death in seriously ill patients. CMAJ 2017', 2017, 'https://doi.org/10.1503/cmaj.160775', AB),
  S('wright', 'Wright AA and others. End-of-life discussions, patient mental health and medical care near death. JAMA 2008', 2008, 'https://doi.org/10.1001/jama.300.14.1665', AB),
  S('detering', 'Detering KM and others. The impact of advance care planning on end of life care in elderly patients. BMJ 2010', 2010, 'https://doi.org/10.1136/bmj.c1345', AB),
  S('kutner', 'Kutner JS and others. Discontinuing statin therapy in advanced, life-limiting illness. JAMA Intern Med 2015', 2015, 'https://doi.org/10.1001/jamainternmed.2015.0289', AB),
  S('hospice', 'Medicare. Hospice care coverage', 2026, 'https://www.medicare.gov/coverage/hospice-care'),
  S('aca2302', 'Concurrent care for children under section 2302 of the Affordable Care Act: review (PMC7874853)', 2021, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7874853'),
  S('feudtner', 'Feudtner C and others. Pediatric palliative care patients: a prospective multicenter cohort study. Pediatrics 2011', 2011, 'https://doi.org/10.1542/peds.2010-3225', AB),
  S('polst', 'National POLST form: a portable medical order, 2025', 2025, 'https://polst.org/wp-content/uploads/2026/01/National-POLST-Form.pdf'),
  S('remap', 'Childers JW and others. REMAP: a framework for goals of care conversations. J Oncol Pract 2017', 2017, 'https://pubmed.ncbi.nlm.nih.gov/28445100/', AB),
  S('spikes', 'Baile WF and others. SPIKES: a six-step protocol for delivering bad news. Oncologist 2000', 2000, 'https://doi.org/10.1634/theoncologist.5-4-302', AB),
  S('fan', 'Puspawati NLPD and others. Hand-held fan airflow relieves dyspnea in lung cancer. Asia Pac J Oncol Nurs 2017', 2017, 'https://doi.org/10.4103/apjon.apjon_14_17', 'abstract only; 21 people'),
  S('betterb', 'Higginson IJ and others. Mirtazapine for severe breathlessness (BETTER-B). Lancet Respir Med 2024', 2024, 'https://doi.org/10.1016/S2213-2600(24)00187-5', AB),
  S('grief', 'American Psychiatric Association. Prolonged grief disorder', 2025, 'https://www.psychiatry.org/patients-families/prolonged-grief-disorder'),
  S('fivem', 'American Family Physician. Prioritizing the 5Ms in geriatric care, 2024', 2024, 'https://www.aafp.org/afp/2024/0600/editorial-holistic-approach-geriatric-care'),
  S('minicog-score', 'Mini-Cog: instructions for administration and scoring', 2020, 'https://chai-prod-champ.bioinf.unc.edu/files/Mini-Cog.pdf'),
  S('uspstf-cog', 'US Preventive Services Task Force. Screening for cognitive impairment in older adults, 2020 (Am Fam Physician)', 2020, 'https://www.aafp.org/afp/2020/0615/od1'),
  S('kreicbergs', 'Kreicbergs U and others. Talking about death with children who have severe malignant disease. N Engl J Med 2004', 2004, 'https://doi.org/10.1056/NEJMoa040366', AB),
  S('fldnro', 'Florida Department of Health. Do not resuscitate order: questions and answers', 2025, 'https://www.floridahealth.gov/about/patient-rights-and-safety/do-not-resuscitate/faq-page.html'),
  S('flproxy', 'Florida Senate. Staff analysis of SB 312 (2026): present law on surrogates, proxies and do-not-resuscitate orders', 2026, 'https://flsenate.gov/Session/Bill/2026/312/Analyses/2026s00312.hp.PDF', 'the bill itself died in committee in March 2026'),
];


/* ───────────── 1. many-conditions ───────────── */
const many: Topic = {
  id: 'many-conditions', name: 'Several conditions in one week', short: 'Many at once', pillar: 'together', hue: 142, icon: 'Layers',
  oneLiner: 'Guidelines are written for one disease. A person with five of them has one week to live it all in.',
  bigIdeas: [
    'Half of US adults live with two or more long-term conditions. This is the usual patient, not the special one.',
    'Each guideline is right on its own. Added together they can ask for more hours than a part-time job.',
    'Ask what matters most before asking which target is missed.',
    'Rank treatments by what they add for this person: absolute benefit, time until it shows, and cost in hours and harm.',
    'Change one thing at a time, so that you know what did what.',
    'One named person holds the whole plan.',
  ],
  tools: ['week-of-care', 'clash-finder', 'priority-rank'],
  facts: [
    F('The words', '- Multimorbidity: two or more long-term conditions, none of them the main one.\n- Comorbidity: another condition beside an index disease.\n- Treatment burden: the work of being a patient (pills, checks, visits, diet, forms) and what it does to life.\n- Capacity: what the person has to do that work with: time, money, health, help.\n- Absolute benefit: events avoided per 100 people like this one, over a stated time.\n- Time to benefit: how long until a treatment pays off.\n- Drug-disease conflict: a drug for one condition that harms another.', ['ng56']),
    F('How many people', 'United States, 2023, two or more of 12 chronic conditions:\n- All adults: 51 in 100\n- 18 to 34 years: 27 in 100\n- 35 to 64 years: 53 in 100\n- 65 and older: 79 in 100', ['mcc'], { updated: 'New 2025' }),
    F('Not only the old, not only the body', 'In 1.75 million people in Scotland more people under 65 than over 65 had several conditions. In the poorest areas it started 10 to 15 years earlier. With five or more physical conditions the odds of a mental health condition were 6.7 times those of a person with none; with one condition, about 2 times.', ['barnett']),
    F('What the guidelines add up to', 'A 79-year-old woman with COPD, type 2 diabetes, osteoporosis, high blood pressure and osteoarthritis would leave with 12 medicines a day at 406 dollars a month (2005), plus diet and exercise rules, some of which collide. Most of the guidelines did not say what to do when conditions meet.', ['boyd']),
    F('The hours', 'Following every guideline takes, for a man of 45 to 64:\n- 3 conditions: about 50 to 71 hours a month and 6 to 13 medicines\n- 6 conditions: about 81 hours a month and 18 medicines\nFor type 2 diabetes on tablets alone, recommended self-care takes more than 2 hours a day. Food and exercise take most of it.', ['workload', 'russell']),
    F('Whom to plan for', 'NICE (UK): plan across conditions for every adult on 15 or more regular medicines, and consider it from 10. Also think of it when a person finds the care hard to manage, sees several services, has both a physical and a mental condition, falls, or uses unplanned care often. The US has no such medicine count.', ['ng56'], { varies: true }),
    F('Five steps', '- Say what the visit is for: a better life, not a new drug.\n- Find the burden: what the illness does, what the treatment does.\n- Ask for goals and priorities.\n- Go through each treatment: likely gain, likely harm, burden.\n- Agree on a plan: what starts, stops and changes, who coordinates, when to look again. Give a copy.', ['ng56']),
    F('Ask what matters most', 'Turn a value into a goal that can be checked: "walk to church and back by Easter". Then ask which treatment helps it and which gets in the way. In a study of 366 older adults, care built on such goals lowered the burden score by 5 points, and medicines were stopped in 52 of 100 people against 34. The groups were not randomized.', ['ppc']),
    F('Rank by absolute benefit and time', 'Years until 1 in 100 people avoids an event:\n- Bisphosphonate in postmenopausal osteoporosis, any nonvertebral fracture: about 1 year\n- Statin at 50 to 75 without heart disease: about 2.5 years\n- Systolic goal under 140 at 60 and older: just under 3 years\nA treatment whose benefit arrives after the likely life span adds only its burden. See [[serious-illness]].', ['ttb-bone', 'ttb-statin', 'ttb-bp']),
    F('Common collisions', '- NSAID for a painful knee: holds salt and water; avoid in heart failure with symptoms.\n- Sulfonylurea in later life: lows. The 2023 Beers list advises against the whole class.\n- Older antihistamines and other anticholinergic drugs: falls, confusion.\n- Sedative for sleep in a person who falls.\n- A steroid course for the lungs: glucose rises within hours ([[copd-attacks]]).\nOne drug can also serve several conditions: see [[heart-kidney-sugar]].', ['beers', 'beers-afp']),
    F('One change at a time', 'Start, stop or change one treatment, name what should happen and by when, and look again on a date. Two changes on the same day leave you guessing which one caused the dizziness. How to stop safely: [[stopping-drugs]]. How to test whether a number has really moved: [[trend-noise]].', ['ng56']),
    F('Trim the work', 'Before adding, look for hours to give back:\n- once-daily drugs and combination pills\n- one day for all blood tests and visits; video where no examination is needed\n- drop home checks that change nothing (daily finger sticks on metformin alone)\n- 90-day supplies on one date\n- hand tasks to a pharmacist, nurse or family member who agrees', ['ng56', 'workload']),
    F('Children with several conditions', 'Asthma, obesity, ADHD and anxiety often travel together in one child. The parents do the work, and school hours are the price of visits. The same steps apply: ask the child as well as the parent what matters, bundle visits outside school, and name one coordinating clinician, usually the pediatrician. See [[complex-child]] and [[school-plan]].', ['ng56']),
  ],
  traps: [
    'Treating five guidelines instead of one person.',
    'Reading a missed target as a missed effort. Count the hours first.',
    'Adding a drug for a side effect of another drug.',
    'Changing three things at one visit and learning nothing from any of them.',
    'Quoting a relative risk. "A third fewer" may be 1 in 100 or 1 in 1,000.',
    'Assuming someone else holds the full medicine list.',
  ],
};
const manyQ: Question[] = [
  Q('many-conditions', 1, 'A 74-year-old woman with type 2 diabetes, COPD, heart failure, osteoarthritis and depression takes 16 regular medicines. She says: "I spend my week being sick." Which first step fits a multimorbidity approach best?', ['Ask which activity she most wants back', 'Check each condition against its targets', 'Send her to five specialty clinics', 'Stop the six cheapest medicines today'], 0, 'Goals and priorities come before targets, because they decide which targets are worth the work. Checking five guidelines or adding five clinics increases the burden she just described. Stopping several drugs at once, chosen by price, ignores benefit and hides which change did what.', ['ng56', 'ppc']),
  Q('many-conditions', 2, 'You read that following every guideline for three common conditions takes a middle-aged man a certain time. Which figure is closest?', ['About 5 hours a month', 'About 15 hours a month', 'About 60 hours a month', 'About 160 hours a month'], 2, 'The estimates ran from about 50 to 71 hours a month for three conditions and reached about 81 hours for six. Five or fifteen hours is what clinicians tend to guess. A figure of 160 hours would be a full-time job, which the study did not find.', ['workload']),
  Q('many-conditions', 3, 'A 70-year-old man with symptomatic heart failure and knee osteoarthritis asks for something stronger than acetaminophen tablets. Which choice collides with his heart?', ['Exercise therapy for the knee', 'Daily oral naproxen', 'A cane in the opposite hand', 'Weight loss with a dietitian'], 1, 'Oral NSAIDs hold salt and water and can bring on decompensation; the Beers list advises against them in symptomatic heart failure. Exercise, a cane and weight loss help the knee without touching the heart.', ['beers']),
  Q('many-conditions', 4, 'An 88-year-old woman with advanced dementia and frailty has a life expectancy of about a year. A statin for primary prevention is on her list. Which fact argues most strongly for stopping it?', ['Her LDL cholesterol is at goal', 'Statins raise glucose slightly', 'She takes it in the evening', 'Benefit takes about 2.5 years to reach 1 in 100'], 3, 'The time until 1 in 100 people avoids an event is about 2.5 years in people aged 50 to 75, longer than she is likely to live. A good LDL or the time of day says nothing about benefit in her time frame, and the small glucose rise is not the reason that matters.', ['ttb-statin']),
  Q('many-conditions', 5, 'You start duloxetine, stop a beta blocker and halve the diuretic at one visit. Two weeks later the patient is dizzy. What was the avoidable mistake?', ['Making three changes at once', 'Asking her to come back so soon', 'Using a drug with two purposes', 'Stopping any drug in later life'], 0, 'With three changes on one day no one can tell which caused the dizziness. An early review is good practice. A drug that serves two conditions (pain and mood) lowers the pill count, and stopping drugs is often right when done one at a time.', ['ng56']),
  Q('many-conditions', 6, 'Which statement about who lives with several conditions is supported by population data?', ['Almost all of them are over 65', 'It starts later in poorer areas', 'Mental illness becomes rarer with each added condition', 'About 1 in 4 US adults aged 18 to 34 has two or more'], 3, 'In 2023, 27 of 100 US adults aged 18 to 34 had two or more of 12 conditions. In Scotland the number of affected people was higher under 65 than over, onset was 10 to 15 years earlier in the poorest areas, and mental illness became more common with each added condition.', ['mcc', 'barnett']),
  Q('many-conditions', 7, 'A 10-year-old with asthma, obesity and ADHD misses 14 half-days of school a year for visits to three clinics. Which change gives the most back with the least risk?', ['Skip the asthma reviews this year', 'Bundle visits and name one coordinator', 'Move all care to the emergency room', 'Let each clinic write its own plan'], 1, 'Bundled visits and one coordinating clinician cut lost school time without dropping care that works. Skipping asthma reviews removes a treatment that prevents attacks. Emergency care and three separate plans add burden and gaps.', ['ng56']),
];
const manyC = C('many-conditions', [
  ['Multimorbidity', 'Two or more long-term conditions in one person, without calling one of them the main disease'],
  ['Treatment burden', 'The work of being a patient (medicines, checks, visits, diet, paperwork) and its effect on daily life'],
  ['Time to benefit', 'How long a treatment must be taken before a stated number of people avoid an event'],
  ['Share of US adults with 2 or more chronic conditions, 2023', '51 in 100 overall; 27 in 100 at 18 to 34; 79 in 100 at 65 and older'],
  ['Hours a month if every guideline is followed for 3 conditions', 'About 50 to 71 hours'],
  ['NICE medicine counts that call for a multimorbidity review', '15 or more regular medicines: do it. 10 to 14: consider it'],
  ['The five steps', 'Purpose, burden, goals, review of each treatment, agreed plan with a coordinator and a date'],
  ['Time to benefit of a statin for primary prevention, age 50 to 75', 'About 2.5 years for 1 in 100 to avoid a major heart event'],
  ['Drug class for joint pain to avoid in symptomatic heart failure', 'NSAIDs: they hold salt and water'],
]);
const manyK: CaseFile[] = [
  K('many-conditions', 1, 'Rosa and the seven pill times', 'Primary care, over 9 months', [
    step('Rosa, 76, a retired seamstress in Lake Worth, has type 2 diabetes, high blood pressure, COPD, knee arthritis and low mood. She takes 14 medicines at 7 times of day. A1c is 7.9%. She has stopped going to her sewing group.', [['Medicines', '14 a day', 'high'], ['A1c', '7.9%', 'high'], ['Hours of care a week', '17 (her own diary)', 'high']], [
      ['-Add a drug to bring A1c under 7%', 'That adds work and risk of lows for a small late gain, and leaves her real complaint untouched.'],
      ['+Ask what she most wants to do again', 'She says: two afternoons a week with the sewing group. Now every treatment can be judged against that.'],
      ['-Refer her to endocrinology and lung clinics', 'Two more clinics may each add their own list. First find out what the visits are for.'],
      ['-Tell her to be more careful with timing', 'Seven pill times is a design fault in the plan, not in her.'],
    ]),
    step('You go through the list together. She takes glipizide, and twice this month she was shaky before lunch.', [['Lunch glucose', '58 mg/dL', 'low'], ['Creatinine clearance', '52 mL/min', 'low']], [
      ['-Keep glipizide and add a snack rule', 'The rule adds work to protect her from a drug she may not need.'],
      ['-Stop metformin, glipizide and the inhaler', 'Three changes, two of them drugs that help her.'],
      ['+Stop glipizide and check A1c in 3 months', 'A sulfonylurea in later life brings lows; the Beers list advises against the class. One change, one date.'],
      ['-Double the breakfast to match the dose', 'That treats the drug with food and adds weight.'],
    ]),
    step('Three months later: no lows, A1c 8.0%. She now has four pill times, but her knee keeps her from the bus. She has bought ibuprofen and takes it daily.', [['Blood pressure', '148/82 mm Hg', 'high'], ['Weight', '+1.8 kg', 'high'], ['Potassium', '5.1 mEq/L', 'high']], [
      ['-Add a blood pressure drug today', 'The rise has an explanation in her bag. Treating it with a new drug is a prescribing cascade.'],
      ['+Stop ibuprofen; start knee exercise and a topical gel', 'NSAIDs hold salt and strain the kidney. Exercise works for the knee and for the sewing group.'],
      ['-Restrict fluids to 1 liter and weigh her every morning', 'She does not have heart failure. This adds burden without a reason.'],
      ['-Repeat the tests in a year', 'Weight, pressure and potassium are all moving. Remove the cause now.'],
    ]),
    step('Month 9: blood pressure 132/76, walking to the bus with a cane. She is at the sewing group once a week and wants the second afternoon, which clashes with her clinic days.', [['Pill times', '3 a day'], ['Clinic days', '4 a month', 'high'], ['Hours of care a week', '8']], [
      ['-Ask her to choose health over sewing', 'The group is the goal the plan serves.'],
      ['-Cancel all visits for six months', 'COPD and mood still need a look.'],
      ['+Put labs, lung check and mood review on one day', 'One coordinated morning every three months gives her three afternoons a month back.'],
      ['-Add a home nurse three times a week for checks', 'More visits at home are still visits.'],
    ]),
  ], 'The number that improved most was hours. Removing one risky drug, one NSAID and three clinic days did more for her goal than any added treatment.', ['ng56', 'beers', 'ppc']),
  K('many-conditions', 2, 'Three plans for one ten-year-old', 'Pediatric clinic, over one school year', [
    step('Malik, 10, has persistent asthma, ADHD and obesity (BMI above the 95th percentile). His mother works two jobs. In September he has three plans from three clinics and 6 missed half-days already.', [['Rescue inhaler days last month', '9', 'high'], ['Controller doses taken', 'about half', 'low'], ['Missed half-days', '6', 'high']], [
      ['+Ask Malik and his mother what is hardest right now', 'He says: "I run out of breath in soccer." She says: "The mornings." Both answers point at the same treatment.'],
      ['-Start with the weight, since it drives the other two', 'A new diet plan in the busiest month will fail, and it is not what either of them named.'],
      ['-Send all three specialists a letter', 'Letters do not decide what comes first.'],
      ['-Raise the asthma controller dose', 'Half the current dose is not being taken. More on paper changes nothing.'],
    ]),
    step('Mornings: the stimulant, the inhaler and breakfast collide between 6:40 and 7:00.', [['Morning tasks', '5'], ['Adults at home', '1']], [
      ['-Tell his mother to get up and wake him an hour earlier', 'Sleep is one of the few things that helps all three conditions.'],
      ['-Drop the controller until summer', 'Fall is peak season for attacks.'],
      ['-Give all medicines at school', 'Possible for some drugs, but the controller also belongs at weekends.'],
      ['+Tie the controller to toothbrushing, morning and night', 'One habit he already has carries the new one. See the page on asthma steps for once-daily or combined choices.'],
    ]),
    step('January: rescue use 1 day a month. He plays soccer. Weight has gone up with height; he eats most of his food after school when the stimulant wears off.', [['Rescue inhaler days last month', '1'], ['Height', 'steady on his curve'], ['Afternoon appetite', 'large', 'high']], [
      ['-Stop the stimulant for good to fix the appetite', 'It would trade a working treatment for a late hunger that can be planned for.'],
      ['+Plan a real meal at 4 pm and keep the soccer', 'It meets the hunger with food instead of snacks and protects the thing he loves.'],
      ['-Start a calorie log for him', 'More paperwork for one busy parent, and it makes food a test at age 10.'],
      ['-Add a weekly weigh-in at the clinic', 'Another half-day off school with no added help.'],
    ]),
    step('June: the family asks for the plan for next year.', [['Missed half-days', '8 for the year'], ['Asthma attacks', '0']], [
      ['-Three plans again, one from each clinic', 'That is where the year began.'],
      ['-No plan: he is doing well', 'The September peak comes back every year.'],
      ['+One page: asthma, ADHD, food, and whom to call', 'One coordinator (you), one page, visits in school vacations.'],
      ['-Discharge him from the asthma clinic for good now', 'He is well because the treatment works.'],
    ]),
  ], 'Ask the child and the parent, start with the treatment both care about, and hang new tasks on old habits.', ['ng56', '@aa-gina26']),
];


/* ───────────── 2. heart-kidney-sugar ───────────── */
const hks: Topic = {
  id: 'heart-kidney-sugar', name: 'Heart, kidney and sugar as one disease', short: 'Heart-kidney', pillar: 'together', hue: 12, icon: 'HeartPulse',
  oneLiner: 'Fat tissue, vessels, kidney and heart fail along one path. Four drug classes work on several stops of it.',
  bigIdeas: [
    'CKM syndrome is one course with stages 0 to 4. The aim is to move a person back a stage, not only to slow the next one.',
    'Kidney disease needs two numbers: eGFR and urine albumin. One without the other misses people.',
    'The slope matters more than one eGFR. Draw it, then ask what bends it.',
    'A small fall in eGFR after an SGLT2 inhibitor or an ACE inhibitor is the drug working. Over 30% is a reason to look.',
    'The kidney failure risk equation turns four facts into a chance of dialysis, and that chance decides who is referred.',
    'Children have their own equation. The adult one is wrong for them.',
  ],
  tools: ['ckm-stage', 'ckd-grid', 'kidney-slope', 'kfre'],
  facts: [
    F('The words', '- CKM: cardiovascular-kidney-metabolic syndrome.\n- CKD: abnormal kidney structure or function for 3 months or more.\n- eGFR: estimated filtration, mL/min/1.73 m².\n- UACR: urine albumin-to-creatinine ratio, mg/g; shows leak through the filter.\n- Slope: eGFR lost per year.\n- Hyperfiltration: high pressure inside the filter, an early harm in diabetes and obesity.\n- CAC: coronary calcium score.\n- PREVENT: US equations for 10- and 30-year risk of heart attack, stroke and heart failure.\n- KFRE: kidney failure risk equation.\n- CAKUT: kidney and urinary tract malformations present from birth.', ['kdigo-full', 'ckm']),
    F('One path', 'Excess or badly working fat tissue releases fat and inflammatory signals. Insulin works less well, pressure and triglycerides rise, the kidney filter runs under high pressure and leaks albumin, vessels stiffen and the heart muscle thickens. Each damaged organ then loads the others.', ['ckm']),
    F('CKM stages', '- 0: no risk factor.\n- 1: excess or dysfunctional fat: BMI 25 or more (23 with Asian ancestry), waist 88 cm in women or 102 cm in men (80 and 90), or prediabetes.\n- 2: triglycerides 150 mg/dL or more, blood pressure 130/80 or more, metabolic syndrome, type 2 diabetes, or moderate-to-high risk CKD.\n- 3: silent heart disease (CAC 100 or more, pre-heart failure), very high risk CKD, or a 10-year PREVENT risk of 20% or more.\n- 4: clinical heart or vessel disease. 4a without, 4b with kidney failure.', ['ckm'], { updated: 'New 2026' }),
    F('How often to look', '- Everyone: weight, waist and blood pressure once a year.\n- Stage 0: lipids, glucose and eGFR every 5 years.\n- Stage 1: every 2 to 3 years.\n- Stage 2 and up: every year, with eGFR AND urine albumin.\n- Advanced CKD: eGFR and UACR every 3 to 6 months.', ['ckm', 'ckm-neph'], { updated: 'New 2026' }),
    F('CKD in two letters', 'G by eGFR: G1 90 or more, G2 60 to 89, G3a 45 to 59, G3b 30 to 44, G4 15 to 29, G5 under 15.\nA by UACR: A1 under 30 mg/g (3 mg/mmol), A2 30 to 300, A3 over 300.\nG1 and G2 count as CKD only with another sign of damage, such as albumin, blood, scars on imaging. Confirm over 3 months: one bad day is not CKD.', ['kdigo-full']),
    F('The equations', 'Adults: CKD-EPI 2021 from creatinine, age and sex, without race. Add cystatin C when muscle mass is unusual.\nChildren: bedside 2009 equation, 41.3 x height in meters / creatinine in mg/dL. It was built mainly on ages 8 to 15 with CKD. From 1 to 25 years the U25 equation changes its constant with age and sex.\nOver 2 years of age an eGFR under 90 is low.', ['ckdepi', 'child-gfr', 'kdigo']),
    F('When a change is real', '- eGFR: a change over 20% on the next test needs a reason.\n- After an ACE inhibitor, ARB, SGLT2 inhibitor or finerenone: over 30% needs a reason.\n- UACR: a doubling.\nBelow these limits, repeat before you act. See [[trend-noise]].', ['kdigo']),
    F('Drugs that serve several organs', '- ACE inhibitor or ARB at the highest tolerated dose: CKD with diabetes, or UACR 30 or more.\n- SGLT2 inhibitor from eGFR 20: CKD with type 2 diabetes, UACR 200 or more, or heart failure. Consider it at UACR 30 to 199.\n- Finerenone from eGFR 25: type 2 diabetes with UACR still 30 or more.\n- GLP-1 drug: type 2 diabetes with UACR still 100 or more; put it first with obesity, high A1c or fatty liver.\n- Statin: from 50 years with CKD.\nDoses: [[dm-drugs]] and [[hfref]].', ['ckm-neph', 'kdigo'], { updated: 'Updated 2026' }),
    F('What they bought in trials', '- Dapagliflozin in CKD: 9 against 15 in 100 had kidney failure, halved eGFR or kidney or heart death over 2.4 years. Number needed to treat 19.\n- Semaglutide in diabetes with CKD: 19 against 23 in 100 over 3.4 years.\n- Finerenone in diabetes with CKD: 18 against 21 in 100 over 2.6 years.\n- Losartan in diabetic kidney disease: kidney failure 28% less often.\n- Finerenone and empagliflozin started together: about 30% less albumin than either alone after 6 months.', ['dapackd', 'flow', 'fidelio', 'renaal', 'confidence']),
    F('The first dip', 'In EMPA-KIDNEY eGFR fell 6% in the first 2 months, because pressure inside the filter drops. After that the yearly loss halved, from 2.75 to 1.37 mL/min. The lines cross after a year or two. The dip alone is no reason to stop. Neither is falling under the starting limit of 20: go on until dialysis if tolerated.', ['empa-slope', 'kdigo', 'ckm-neph']),
    F('Potassium', '- ACE inhibitor or ARB: creatinine and potassium 2 to 4 weeks after the start and each step.\n- Finerenone: after 4 weeks, then about every 4 months. KDIGO starts at 4.8 mEq/L or less and holds it over 5.5. The US label allows a start up to 5.0.\n- High potassium: first look at diet, NSAIDs, trimethoprim and acidosis; add a diuretic, an SGLT2 inhibitor or a binder before giving up the drug.', ['kdigo', '@dt-kerendia'], { varies: true }),
    F('Kidney failure risk and referral', 'The four-variable KFRE uses age, sex, eGFR and UACR, for G3 to G5.\n- 5-year risk of 3 to 5%: refer to nephrology.\n- 2-year risk over 10%: kidney team.\n- 2-year risk over 40%: plan access and transplant.\nIt was checked in 721,357 people. Outside North America the baseline risk is lower and is corrected. Do not use it in children.', ['kfre', 'kfre-eq', 'kfre-corr', 'kdigo'], { varies: true }),
    F('Children', 'The usual cause is CAKUT, not diabetes. Refer a child with UACR 30 mg/g or more, lasting blood in the urine, or any lasting fall in eGFR. In children on ramipril, a 24-hour blood pressure in the low-normal range cut kidney end points from 42 to 30 in 100. The CKM stage table is written for adults; in an adolescent with obesity look for the same path early: blood pressure, glucose, lipids, liver enzymes and urine albumin. See [[bp-children]] and [[child-weight]].', ['kdigo', 'escape', 'ckm']),
  ],
  traps: [
    'Checking creatinine and forgetting the urine albumin.',
    'Stopping an SGLT2 inhibitor for a 10% dip in eGFR.',
    'Calling one low eGFR during a stomach bug chronic kidney disease.',
    'Using the adult equation in a 9-year-old: it reads far too high.',
    'Leaving a person with G3b A3 to a yearly check.',
    'Dropping the ACE inhibitor at the first potassium of 5.2 instead of finding the cause.',
  ],
};
const hksQ: Question[] = [
  Q('heart-kidney-sugar', 1, 'A 58-year-old man with type 2 diabetes starts empagliflozin at eGFR 48. Six weeks later eGFR is 44 (8% lower). He feels well. What now?', ['Stop it and add it to his allergies', 'Continue, and recheck at the usual time', 'Halve the dose for a month', 'Order a kidney ultrasound and blood tests this week'], 1, 'A small early fall is the drug lowering pressure inside the filter; in EMPA-KIDNEY it averaged 6%, then the yearly loss halved. A fall over 30% would need a reason. Stopping gives up the long gain, half a dose has no evidence, and imaging answers a question no one has.', ['empa-slope', 'kdigo']),
  Q('heart-kidney-sugar', 2, 'eGFR 41, UACR 420 mg/g, confirmed over 4 months. How is this written, and how often is it checked?', ['G3a A2, once a year', 'G3b A2, high risk, twice a year', 'G4 A3, every month', 'G3b A3, three times a year'], 3, 'An eGFR of 30 to 44 is G3b and a UACR over 300 is A3, very high risk, checked about three times a year. G3a starts at 45. G4 is under 30.', ['kdigo-full', 'heatmap']),
  Q('heart-kidney-sugar', 3, 'A 9-year-old boy, 130 cm tall, has a creatinine of 0.9 mg/dL. What does the bedside equation give?', ['About 60 mL/min/1.73 m²', 'About 90 mL/min/1.73 m²', 'About 120 mL/min/1.73 m²', 'It cannot be worked out without weight'], 0, '41.3 x 1.30 / 0.9 = 60, which is clearly low for a child, though 0.9 looks normal on an adult report. Weight is not in the equation. Reading 120 is what the adult equation would suggest.', ['child-gfr']),
  Q('heart-kidney-sugar', 4, 'A 45-year-old woman has a BMI of 33, blood pressure 122/76, normal lipids, A1c 5.9%, eGFR 98 and UACR 8 mg/g. Which CKM stage is she in?', ['Stage 0', 'Stage 2', 'Stage 1', 'Stage 3'], 2, 'Excess fat tissue with prediabetes and no other metabolic or kidney finding is stage 1. Stage 2 needs raised triglycerides, blood pressure of 130/80 or more, diabetes, metabolic syndrome or CKD. Stage 0 requires a normal BMI and waist.', ['ckm']),
  Q('heart-kidney-sugar', 5, 'A 66-year-old with type 2 diabetes takes the full dose of losartan and dapagliflozin. eGFR 52, UACR 260 mg/g, potassium 4.4 mEq/L, BMI 26, A1c 6.8%. Which addition fits best?', ['An ACE inhibitor on top of the full dose of losartan', 'A second SGLT2 inhibitor', 'Finerenone, with potassium at 4 weeks', 'Nothing until UACR passes 1,000 mg/g'], 2, 'Albumin is still 30 or more on an ARB and an SGLT2 inhibitor, eGFR is over 25 and potassium is normal, so a nonsteroidal MRA is next. With obesity or a high A1c a GLP-1 drug would come first. An ACE inhibitor with an ARB adds potassium and kidney injury without gain, and waiting gives away years.', ['ckm-neph', 'kdigo']),
  Q('heart-kidney-sugar', 6, 'The KFRE gives a 71-year-old woman a 5-year risk of kidney failure of 4% and a 2-year risk of 1%. What follows?', ['Referral to nephrology is reasonable now', 'Plan a fistula this month', 'She needs no further kidney checks', 'Start the transplant work-up and education now'], 0, 'A 5-year risk of 3 to 5% is the KDIGO line for referral. Access and transplant planning belong to a 2-year risk over 40%, and the team approach to over 10%. A low 2-year risk does not end monitoring.', ['kdigo', 'kfre']),
  Q('heart-kidney-sugar', 7, 'A patient on lisinopril has a potassium of 5.4 mEq/L. He takes ibuprofen most days and uses a potassium-based salt substitute. First move?', ['Stop lisinopril for good', 'Stop ibuprofen and the salt substitute, then recheck', 'Add spironolactone', 'Keep everything as it is and repeat the test in a year'], 1, 'Two removable causes sit in the history, and removing them may keep a drug that protects heart and kidney. Stopping lisinopril for good gives that up. Spironolactone raises potassium further, and a year is far too long.', ['kdigo']),
];
const hksC = C('heart-kidney-sugar', [
  ['CKM syndrome', 'Linked disease of fat tissue, metabolism, kidney, heart and vessels, staged 0 to 4'],
  ['CKD', 'Abnormal kidney structure or function lasting 3 months or more'],
  ['G3b and A3', 'eGFR 30 to 44; UACR over 300 mg/g'],
  ['CKM stage 3', 'Silent heart or vessel disease, very high risk CKD, or 10-year PREVENT risk of 20% or more'],
  ['Bedside equation for children', '41.3 x height (m) / creatinine (mg/dL)'],
  ['Fall in eGFR that needs a reason', 'Over 20% on the next test; over 30% after a drug that lowers filter pressure'],
  ['EMPA-KIDNEY: dip and slope', '6% dip in 2 months, then yearly loss halved from 2.75 to 1.37 mL/min'],
  ['KFRE lines', '5-year risk 3 to 5%: refer. 2-year over 10%: kidney team. 2-year over 40%: plan dialysis or transplant'],
  ['Lowest eGFR to start: SGLT2 inhibitor, finerenone', '20 and 25'],
  ['UACR in a child that calls for referral', '30 mg/g or more'],
]);
const hksK: CaseFile[] = [
  K('heart-kidney-sugar', 1, 'Eight years on Dwayne’s slope', 'Family medicine, 8 years', [
    step('Dwayne, 54, a bus driver in Riviera Beach with type 2 diabetes for 9 years. He takes metformin and amlodipine. His lab report says "creatinine normal range".', [['Creatinine', '1.3 mg/dL'], ['eGFR', '65'], ['UACR', 'never measured', 'high']], [
      ['-Tell him the kidneys are fine', 'eGFR alone misses the leak that comes first.'],
      ['+Order a urine albumin-to-creatinine ratio', 'It comes back at 340 mg/g, and 310 on the repeat. He is G2 A3, not "fine".'],
      ['-Refer for a kidney biopsy', 'Diabetes of 9 years with albumin and no other sign seldom needs one.'],
      ['-Repeat the creatinine at his next check in 3 years', 'That would lose the best years for treatment.'],
    ]),
    step('He starts losartan. Three weeks after the full dose:', [['eGFR', '58 (was 65)', 'low'], ['Potassium', '4.7 mEq/L']], [
      ['+Continue and add an SGLT2 inhibitor', 'An 11% fall is within the expected range, potassium is fine, and the next drug adds its own protection.'],
      ['-Stop losartan because eGFR fell by 7 points', 'The limit for concern is 30%.'],
      ['-Halve the dose', 'The kidney gain was shown at the full tolerated dose.'],
      ['-Add lisinopril', 'An ACE inhibitor with an ARB brings potassium and injury, not protection.'],
    ]),
    step('Year 2: UACR 180 on losartan and empagliflozin. BMI 36, A1c 8.4%.', [['eGFR', '55'], ['UACR', '180 mg/g', 'high'], ['A1c', '8.4%', 'high'], ['BMI', '36', 'high']], [
      ['-Accept it: the albumin is falling', 'It is still six times normal, and two other problems are untreated.'],
      ['-Add a sulfonylurea', 'It lowers A1c only, adds weight and brings lows to a man who drives a bus.'],
      ['+Add a GLP-1 drug with proven heart and kidney benefit', 'With obesity and a high A1c this comes before finerenone.'],
      ['-Send him to a dialysis education class with his family', 'His 2-year risk of kidney failure is far under 1%.'],
    ]),
    step('Year 5: he collapses with stomach flu, vomiting for two days, and has taken all his pills.', [['eGFR', '31', 'low'], ['Blood pressure', '94/58 mm Hg', 'low']], [
      ['-Record it as CKD stage G3b', 'One value on a sick day is acute injury until shown otherwise.'],
      ['+Pause the named drugs, give fluids, set a restart date', 'He restarts 48 hours after eating normally. A week later eGFR is 52. See the sick-day page.'],
      ['-Stop losartan and the SGLT2 inhibitor for good after this', 'A pause without a restart date is how protection is lost.'],
      ['-Go on with everything as before', 'Low pressure, vomiting and these drugs together injure the kidney.'],
    ]),
    step('Year 8: he asks how he is doing.', [['eGFR', '50'], ['UACR', '45 mg/g', 'high'], ['Slope since year 1', '-1.2 a year']], [
      ['-Tell him he has lost 15 points and is failing', 'It leaves out that 7 of them were the first dip and that the slope is close to normal ageing.'],
      ['-Say that he can come off the drugs now', 'The slope is this flat because of them.'],
      ['-Offer to repeat all tests monthly', 'More tests do not bend the line.'],
      ['+Show him the line and what bent it', 'At this slope he would be over 90 before dialysis is near. He sees his own work in the picture.'],
    ]),
  ], 'Measure albumin, add one protective drug at a time, expect the dip, pause for sick days with a restart date, and show the person the slope.', ['ckm-neph', 'empa-slope', 'kdigo']),
  K('heart-kidney-sugar', 2, 'A normal creatinine that was not', 'Pediatrics, from age 6 to 14', [
    step('Noor, 6, comes for a school check. She was treated for urine infections as a toddler. She is 112 cm tall.', [['Creatinine', '0.8 mg/dL (report: normal)'], ['Blood pressure', '112/74 mm Hg', 'high'], ['Urine', 'protein 1+', 'high']], [
      ['-Reassure: creatinine is in range', 'The printed range belongs to adults.'],
      ['+Work out eGFR with her height', '41.3 x 1.12 / 0.8 = 58. That is low for any child over 2.'],
      ['-Use the adult equation', 'It gives a value over 100 and hides the disease.'],
      ['-Repeat the dipstick next year', 'High pressure and protein with old infections need an answer now.'],
    ]),
    step('Ultrasound: one small scarred kidney. UACR 210 mg/g. eGFR 57 again after 3 months.', [['eGFR', '57', 'low'], ['UACR', '210 mg/g', 'high']], [
      ['+Refer to pediatric nephrology', 'UACR of 30 or more, or any lasting fall in eGFR, is reason enough in a child.'],
      ['-Follow it in clinic once a year', 'A growing child with G3a A2 and high pressure needs a kidney team.'],
      ['-Use the KFRE to decide', 'The adult risk equation is not made for children.'],
      ['-Start a strict low-protein diet', 'Children with CKD need normal protein to grow.'],
    ]),
    step('Age 9: on ramipril. Clinic pressure is at the 60th percentile, but the 24-hour average is at the 90th.', [['24-hour average pressure', '90th percentile', 'high'], ['UACR', '95 mg/g', 'high']], [
      ['-Accept it: the clinic reading is fine', 'The trial that slowed kidney loss used 24-hour values.'],
      ['+Aim for the low-normal range over 24 hours', 'In ESCAPE that cut kidney end points from 42 to 30 in 100 children over 5 years.'],
      ['-Stop ramipril: albumin is falling', 'It is falling because of it.'],
      ['-Repeat the clinic reading monthly for half a year', 'It will keep saying the same reassuring thing.'],
    ]),
    step('Age 14: eGFR 49, growing on her curve, playing volleyball. She asks if she can take ibuprofen for cramps.', [['eGFR', '49', 'low'], ['Potassium', '4.6 mEq/L']], [
      ['-Yes, it is sold without prescription', 'NSAIDs and an ACE inhibitor strain a scarred kidney.'],
      ['-Tell her mother about the risk and leave Noor out of it', 'She will manage this for 70 years. She asked the right question.'],
      ['-No, and no other advice', 'A ban without an alternative gets broken at school.'],
      ['+Explain why not, and plan heat and acetaminophen', 'She learns one rule for life, and about family planning on ramipril at the next visit alone.'],
    ]),
  ], 'In a child, creatinine means nothing without height. Find the scar early, treat the 24-hour pressure, and teach the owner of the kidney.', ['child-gfr', 'kdigo', 'escape']),
];


/* ───────────── 3. mind-body ───────────── */
const mb: Topic = {
  id: 'mind-body', name: 'Mind and body together', short: 'Mind + body', pillar: 'together', hue: 262, icon: 'Brain',
  oneLiner: 'Low mood makes the body harder to treat, and the sick body lowers the mood. Break the loop where the person can reach it.',
  bigIdeas: [
    'The link runs both ways, and from mood to body it is often the stronger one.',
    'Fatigue, poor sleep and loss of appetite belong to both. Ask for the two that do not: low mood and loss of interest.',
    'Distress about a condition is not depression. It needs a change in the plan, not a tablet.',
    'A care manager with a list, a weekly case talk and a rule for changing treatment beats good intentions.',
    'In long-lasting pain, treat function. The pain score follows, or does not.',
    'A child with a chronic condition worries more than other children. Ask the child alone.',
  ],
  tools: ['two-way', 'whose-symptom', 'care-manager'],
  facts: [
    F('The words', '- Two-way link: each condition raises the chance of the other.\n- Distress: worry, anger or exhaustion about living with a condition.\n- Burnout: giving up the daily tasks after long distress.\n- Collaborative care: primary care, a care manager and a consulting psychiatrist share one list of patients.\n- Registry: that list, with scores and dates.\n- Treat to target: change the treatment when the score has not halved.\n- Behavioral activation: planning small, rewarding activities before the mood is ready.\n- Pacing: spreading activity evenly instead of a good day followed by a crash.', ['katon', 'distress']),
    F('Diabetes and depression', '- People with depression: 1.6 times the risk of later type 2 diabetes.\n- People with type 2 diabetes: 1.15 times the risk of later depression.\n- At any one time, depression is twice as common with diabetes: about 1 in 10 by interview, 3 in 10 by questionnaire.\nA high questionnaire score is where the talk starts: see [[depression-diagnosis]].', ['mezuk', 'anderson']),
    F('Heart and depression', '- Heart failure: 1 in 5 has depression; 11 in 100 in NYHA class I, 42 in 100 in class IV. Death and further events are twice as common.\n- After a heart attack or unstable angina: the American Heart Association calls depression a risk factor for a poor outcome.\nTreating depression lifts mood. That it lengthens life after a heart attack has not been shown.', ['rutledge', 'acs']),
    F('Why the loop closes', 'Low mood cuts movement, sleep, meals, medicines taken and visits kept. Stress hormones and inflammation rise. In return, breathlessness, pain, lows and bad news feed fear and withdrawal. Both sides end in the same place: less activity, less contact.', ['mezuk', 'rutledge']),
    F('Shared symptoms', 'Fatigue, sleep, appetite, slowness and poor concentration come with heart failure, anemia, thyroid disease, high glucose, kidney failure, beta blockers and depression alike. Three questions sort them:\n- Is there low mood or loss of interest?\n- What came first?\n- Does it follow the body (breath, swelling, glucose) or the day?\nTest hemoglobin, TSH, glucose, kidney function once, then stop testing.', ['anderson', 'rutledge']),
    F('Distress or depression?', 'More than 1 in 3 people with type 2 diabetes report diabetes distress. It is tied to the condition: "I am sick of numbers". It eases when the plan gets lighter. Depression spreads into everything, also what has nothing to do with the condition. Someone can have both.', ['distress']),
    F('Serious mental illness and the body', 'Across 148 studies people with mental disorders died at 2.2 times the rate of others, a median of 10 years early. Two thirds of the deaths were natural causes, much of it heart disease, diabetes and lung disease. Measure weight, blood pressure, glucose and lipids from the first antipsychotic prescription, and treat what you find. Tobacco: [[quit-smoking]].', ['walker']),
    F('Drugs that cross over', '- Weight and glucose up: olanzapine, clozapine, mirtazapine, long steroid use.\n- Mood or sleep worse: oral steroids, interferon.\n- Falls and low sodium in later life: SSRIs and SNRIs.\n- One drug for two problems: duloxetine for depression with nerve pain or arthritis pain; bupropion for depression with smoking.\nDoses: [[depression-treatment]].', ['beers', '@md-canmat', '@dt-option']),
    F('Collaborative care, with numbers', 'Nurses worked with primary care for 214 people with depression and poorly controlled diabetes or heart disease. After a year, against usual care: A1c 0.6 points lower, LDL 7 mg/dL lower, systolic pressure 5 mm Hg lower, and a clearly better depression score. What made the difference: more treatment changes, made on time.', ['katon']),
    F('What the care manager does each week', '- Opens the list and sorts it by who is not improving and who has not been reached.\n- Calls those first.\n- Repeats the PHQ-9 at least every 4 weeks at the start.\n- Flags anyone without a halved score by 8 to 12 weeks for a change.\n- Same day: anyone with thoughts of suicide. See [[mood-safety]].', ['katon', '@md-canmat']),
    F('Pain that lasts', 'Over 3 months: nonopioid treatment comes first (movement, physical therapy, cognitive behavioral therapy, weight, topical or oral drugs that suit the person). In back pain and arthritis, a year of opioids gave no better function than other drugs, slightly worse pain and twice the side effects. Set one goal in the person’s words ("stand long enough to cook"), score function, pace the activity, treat sleep and mood at the same time.', ['cdcpain', 'space']),
    F('Loneliness counts', 'Isolation, loneliness and living alone each go with a 26 to 32% higher chance of dying, about the size of known risk factors. Ask: "Whom could you call at 2 in the morning?" Then offer something with a time and a place: a group, a ride, a phone friend.', ['lonely']),
    F('Children and teenagers', 'Across studies, children with a long-term condition have somewhat more anxiety than their peers (0.31 standard deviations); most with thalassemia, chronic headache and hearing loss. Parents and teachers see more of it than the child tells. Screen for anxiety from 8 years and depression from 12, see the child alone, and ask about teasing, needles and missed school. See [[anxiety-children]] and [[depression-youth]].', ['pinquart']),
  ],
  traps: [
    'Putting every tired day down to the heart, or every breathless one to nerves.',
    'Giving an antidepressant for exhaustion with finger sticks.',
    'Scoring a PHQ-9 and leaving the next one to chance.',
    'Calling the people who answer the phone, not the ones who need the call.',
    'Raising a pain drug when function has not changed.',
    'Asking a teenager about mood with a parent in the room.',
  ],
};
const mbQ: Question[] = [
  Q('mind-body', 1, 'A 52-year-old man with type 2 diabetes says: "I am so sick of the numbers. I stopped testing." He enjoys his grandchildren, sleeps well and laughs with you. PHQ-9 is 5. What fits best?', ['Major depression', 'Bipolar disorder, depressed phase', 'Early dementia', 'Diabetes distress'], 3, 'His exhaustion is tied to the condition, while interest, sleep and pleasure are intact, so this is distress, found in more than 1 in 3 people with type 2 diabetes. A lighter plan helps more than a tablet. Depression would reach into the rest of his life.', ['distress']),
  Q('mind-body', 2, 'Which pair of findings best separates depression from the fatigue of heart failure?', ['Poor sleep and tiredness', 'Low mood and loss of interest', 'Poor appetite and slowness', 'Weight change and restlessness'], 1, 'Low mood and loss of interest are the two symptoms that a failing heart does not cause by itself. Sleep, tiredness, appetite, slowness and weight all change in both conditions.', ['rutledge']),
  Q('mind-body', 3, 'What does the evidence say about the link between depression and type 2 diabetes?', ['It runs from diabetes to depression only', 'It is explained by weight gain from antidepressants alone', 'It runs both ways, stronger from depression to diabetes', 'It disappears once A1c is controlled'], 2, 'Pooled cohorts gave a relative risk of 1.60 for diabetes after depression and 1.15 for depression after diabetes. The first direction being the stronger surprises many. The cohorts excluded people who already had the other condition.', ['mezuk']),
  Q('mind-body', 4, 'A care manager has one hour. Whom does she call first?', ['A woman whose PHQ-9 fell from 18 to 7 and who was called 2 weeks ago', 'A man with PHQ-9 17 at week 8, unchanged, last call 5 weeks ago', 'A man who phones every week to chat', 'A woman who starts treatment next month'], 1, 'The list exists to find people who are not improving and have not been reached. A halved score needs a routine check. Regular callers are already in contact, and the last person has no treatment to adjust yet.', ['katon']),
  Q('mind-body', 5, 'A 60-year-old woman with chronic back pain asks for an opioid because "nothing else is strong enough". What did a year-long trial against nonopioid drugs show?', ['Better function with opioids', 'Same function and somewhat worse pain with opioids', 'Same function and fewer side effects with opioids', 'Better sleep but clearly worse function with opioids'], 1, 'In SPACE function was the same (3.4 against 3.3 of 10), pain was slightly worse on opioids (4.0 against 3.5) and drug side effects were about twice as many. That is why nonopioid treatment comes first for lasting pain.', ['space', 'cdcpain']),
  Q('mind-body', 6, 'A 34-year-old man with schizophrenia starts olanzapine. Which plan does most for the length of his life?', ['Weight, pressure, glucose and lipids now and at 3 months, with treatment', 'A yearly check of prolactin and a bone scan every second year from now on', 'An ECG each month', 'Brain imaging each year'], 0, 'Two thirds of early deaths in mental illness are natural, and olanzapine raises weight and glucose fast. Finding and treating these saves years. The other tests answer rarer questions.', ['walker']),
  Q('mind-body', 7, 'A 13-year-old girl with type 1 diabetes has more high readings since fall. With her mother present she says that all is well. Best next step?', ['Raise all insulin doses', 'Accept her answer until the next visit', 'Ask her mother, while she listens, what is going wrong', 'See her alone and ask about mood, food and school'], 3, 'Children tell less with a parent in the room, and adults see more anxiety than the child reports. Mood, eating and school explain many rising numbers at this age. Raising insulin without knowing whether it is taken is risky.', ['pinquart']),
];
const mbC = C('mind-body', [
  ['Distress', 'Worry, anger or exhaustion about living with a condition; eases when the plan gets lighter'],
  ['Collaborative care', 'Primary care, care manager and consulting psychiatrist treating one shared list of patients to a target'],
  ['Behavioral activation', 'Planning small rewarding activities before the mood is ready for them'],
  ['Risk of type 2 diabetes after depression', '1.6 times'],
  ['Depression in heart failure', '1 in 5; 42 in 100 in NYHA class IV'],
  ['The two symptoms that point to depression rather than body illness', 'Low mood and loss of interest'],
  ['Mental disorders: years of life lost', 'Median 10 years; two thirds of deaths are natural'],
  ['Collaborative care at 1 year, Katon 2010', 'A1c 0.6 points, LDL 7 mg/dL and systolic 5 mm Hg lower, with better mood'],
  ['Opioids against nonopioids for a year in back pain and arthritis', 'Same function, slightly worse pain, twice the side effects'],
]);
const mbK: CaseFile[] = [
  K('mind-body', 1, 'Whose fatigue is it?', 'Primary care with a care manager, 1 year', [
    step('Elena, 63, heart failure with an EF of 35%, type 2 diabetes, widowed in spring. "I am tired all day." No swelling, weight stable, breath as usual.', [['Weight', 'unchanged'], ['Hemoglobin', '12.9 g/dL'], ['TSH', 'normal'], ['Glucose', '110 to 160 mg/dL']], [
      ['-Double the diuretic', 'No fluid to remove. It would add weakness.'],
      ['+Ask about low mood and loss of interest', 'She has stopped singing in the choir and cries at night. PHQ-9 is 16.'],
      ['-Repeat the echocardiogram', 'Nothing in the body has changed.'],
      ['-Tell her that grief takes a year and will pass', 'Grief and depression can come together, and the second one can be treated.'],
    ]),
    step('She says that at times she would rather not wake up.', [['PHQ-9', '16', 'high'], ['Lives', 'alone']], [
      ['-Note it for the next visit', 'This answer needs its follow-up question now.'],
      ['-Change the subject to protect her', 'Asking does not put the idea in anyone’s head.'],
      ['+Ask directly about suicide and make a safety plan', 'She has no plan and no intent, and names her sister as the first call. You give her 988.'],
      ['-Send her to the emergency room at once by ambulance', 'Without plan or intent, a safety plan and a call within days is the right level.'],
    ]),
    step('She starts sertraline and joins the care manager’s list. Week 5: PHQ-9 is 14.', [['PHQ-9', '14', 'high'], ['Doses taken', '6 of 7 days'], ['Sodium', '139 mEq/L']], [
      ['-Stop: it does not work', 'Too early, and at the starting dose.'],
      ['-Wait until month 6', 'A small change at 4 to 6 weeks is the signal to adjust, not to wait.'],
      ['-Add a sleeping pill at night and keep the dose', 'It adds falls and leaves the mood as it is.'],
      ['+Raise the dose and plan choir on Thursdays', 'Dose and activity together. The care manager calls her on Friday to ask how it went.'],
    ]),
    step('Month 4: PHQ-9 is 6. She walks daily. A1c went from 8.1 to 7.4% with no new drug.', [['PHQ-9', '6'], ['A1c', '7.4%']], [
      ['-Stop sertraline: she is well', 'Stopping right after recovery brings relapse.'],
      ['+Go on for 6 to 12 months and set a review date', 'The plan now covers what early relapse looks like and whom she calls.'],
      ['-Take her off the list and drop contact', 'Move her to monthly, then quarterly contact.'],
      ['-Raise the diabetes drugs now to make use of the momentum', 'Nothing calls for more treatment today.'],
    ]),
  ], 'Same symptom, new owner: nothing in the body had changed, but the choir had stopped. Mood treatment moved the A1c.', ['rutledge', 'katon', '@md-canmat']),
  K('mind-body', 2, 'The stomach aches on Mondays', 'Pediatrics, one school year', [
    step('Jonah, 11, with well-controlled epilepsy, has had stomach aches for 6 weeks, worst on Monday mornings. Growth is normal. No blood, no fever, no weight loss.', [['Missed school days', '9', 'high'], ['Last seizure', '14 months ago'], ['Weight', 'on his curve']], [
      ['-Order a scan and an endoscopy', 'No warning sign asks for them, and each test tells him that something is wrong.'],
      ['-Tell him that it is all in his head and will pass', 'The pain is real. He will stop talking.'],
      ['+See him alone and ask about school', 'In September he had an aura in class, and a boy filmed him. He fears it every Monday.'],
      ['-Change his seizure drug', 'He has been free of seizures for 14 months.'],
    ]),
    step('An anxiety screen is high. His parents had not known about the film.', [['Anxiety screen', 'above the cut', 'high'], ['Mood', 'no low mood']], [
      ['-Keep him home with schoolwork until he feels safe again', 'Each day at home makes the next Monday harder.'],
      ['+Tell the school, stop the bullying, plan his return', 'The school acts on the film the same day. He goes back for mornings from Wednesday.'],
      ['-Start an SSRI today', 'Therapy with a school plan comes first for mild to moderate anxiety.'],
      ['-Move him to another school', 'A last step, not a first one.'],
    ]),
    step('He starts cognitive behavioral therapy. In week 3 he has a stomach ache at 7:10 and wants to stay home.', [['Days at school this week', '3 of 5']], [
      ['+Go for the first lesson, with a pass to rest', 'A small, safe step teaches the body that Monday is survivable.'],
      ['-Let him stay home this once', 'Relief at home feeds the fear.'],
      ['-Take away his phone until he goes', 'Punishment for fear adds shame.'],
      ['-Book an urgent visit with a stomach specialist', 'The pattern has not changed: Monday, 7:10.'],
    ]),
    step('May: he has missed no day in 8 weeks, and he gave a class talk about seizures.', [['Missed days', '0 in 8 weeks'], ['Anxiety screen', 'below the cut']], [
      ['-Close the file on this', 'New school in August, new class, same fear.'],
      ['-Repeat all the blood tests', 'Nothing to look for.'],
      ['-Stop the seizure drug to celebrate', 'That is a separate decision with his neurologist.'],
      ['+Write a plan for the first week of middle school', 'Who knows, what to do in an aura, whom to tell if someone films. Screen again in October.'],
    ]),
  ], 'The body spoke for the fear. Seeing the child alone found the cause, and going to school was the treatment.', ['pinquart', '@ax-aacap']),
];

/* ───────────── 4. later-life ───────────── */
const late: Topic = {
  id: 'later-life', name: 'Frailty, falls, memory and bones', short: 'Later life', pillar: 'together', hue: 32, icon: 'Footprints',
  oneLiner: 'Age is a number on a form. Reserve is what decides whether a person gets up again after an illness.',
  bigIdeas: [
    'Frailty is lost reserve. The same infection costs a fit person a week and a frail person their independence.',
    'Walking speed over 4 meters tells more about the coming years than most blood tests.',
    'Falls have causes you can remove: weak legs, drugs, a drop in pressure, poor sight, a loose rug.',
    'Goals loosen as reserve falls. A tight target that brings lows or falls is a harm.',
    'The first fracture is the warning. Treat the bone, not only the break.',
    'A sudden change in thinking or walking is an illness until shown otherwise, not age.',
  ],
  tools: ['reserve-lab', 'walk-test', 'fall-house', 'bone-years'],
  facts: [
    F('The words', '- Frailty: low reserve in many body systems, so that a small stress causes a large loss.\n- ADL: basic daily activities (bathing, dressing, toilet, moving, eating).\n- IADL: the harder ones (money, medicines, shopping, transport).\n- Gait speed: usual walking pace in meters per second.\n- TUG: Timed Up and Go, seconds to stand up, walk 3 meters, turn, come back and sit.\n- Orthostatic hypotension: pressure that falls on standing.\n- Delirium: sudden, changing confusion with poor attention, caused by illness or a drug.\n- T-score: bone density in SDs from a young adult.\n- FRAX: calculator for 10-year fracture risk.\n- Drug holiday: a planned pause of a bone drug that stays in bone.', ['cfs', 'tug', 'bhof']),
    F('Frailty in one picture', 'Think of function as a height above a line called independence. Illness and bed rest push everyone down. A fit person starts high and climbs back. A frail person starts near the line, falls further, climbs slowly and often stops short.\nPeople who left the hospital with a new loss of daily activities, one year later:\n- 41 in 100 had died\n- 29 were alive but not back\n- 30 were back at their old level\nPeople who left at their old level: 18, 15 and 67.', ['recover']),
    F('Clinical Frailty Scale', 'Nine levels, from a talk and a look: 1 very fit, 2 fit, 3 managing well, 4 very mild frailty, 5 mild, 6 moderate, 7 severe, 8 very severe, 9 terminally ill.\n- Score how the person was two weeks ago, not today in bed.\n- With dementia: mild 5, moderate 6, severe 7.\n- Not for younger people with a lifelong or single-system disability: it would misjudge them.\nThe chart with pictures belongs to Dalhousie University: use the official page.', ['cfs', 'cfs-site']),
    F('Walk and stand up', '- Over 5 seconds for 4 meters (slower than 0.8 m/s) suggests frailty.\n- TUG over 12 seconds does too, and marks a raised risk of falling.\n- Each 0.1 m/s faster goes with a 12% lower chance of dying.\n- At 75, 10-year survival ran from 19 to 87 in 100 for men and 35 to 91 for women from the slowest to the fastest walkers.\nUse the usual pace, with the usual cane or walker.', ['ng56', 'gait']),
    F('Find the person who will fall', '1 in 4 people aged 65 and older falls each year, and most do not tell. Ask every year: Have you fallen? Do you feel unsteady? Do you worry about falling? Any yes: test gait, leg strength and balance, and measure pressure lying and standing.\nOrthostatic test: lie 5 minutes, then stand and measure at 1 and 3 minutes. Positive: 20 mm Hg lower systolic or 10 lower diastolic, or dizziness.\nLook again after 30 to 90 days.', ['steadi', 'ortho']),
    F('What prevents falls', '- Exercise that trains balance and strength: 23% fewer falls, from 850 to 655 per 1,000 people a year. The best proven step.\n- Clearing home hazards: 38% fewer falls, but only in people at raised risk. In unselected people it did nothing.\n- A program with many parts led by nurses: serious injuries 4.9 against 5.3 per 100 people a year, not a sure difference.\nUSPSTF: exercise for everyone from 65 at raised risk (grade B).', ['exercise', 'home', 'stride', 'uspstf-falls'], { updated: 'Updated 2024' }),
    F('Drugs that make people fall', 'After a fall the Beers list asks you to avoid, unless nothing safer exists: benzodiazepines, Z-drugs, opioids, antipsychotics, antidepressants, seizure drugs and anticholinergics. Three or more brain-active drugs together: avoid.\nIn a small trial (93 people), slowly stopping psychotropic drugs cut falls by two thirds. Many went back on them, so taper with a plan. See [[stopping-drugs]].', ['beers', 'psychotropic']),
    F('Goals loosen: the five Ms', 'Mind, mobility, medications, multicomplexity, what matters most. Go through them once a year and after each hospital stay.\n- Glucose: aim to avoid lows first. See [[glucose-goals]].\n- Prevention: weigh time to benefit against likely years. See [[many-conditions]].\n- Weight: loss without trying is a warning at this age. Ask about teeth, mood, money and swallowing.', ['fivem', 'ng56'], { varies: true }),
    F('Memory', 'Signals: missed bills, repeated questions, medicine mix-ups, getting lost, a worried family.\n- Mini-Cog, 3 minutes: 3 words (1 point each) and a clock (2 points). Under 3 of 5 is a positive screen; under 4 finds more.\n- MoCA, 30 points: under 26 is below normal (90 in 100 with mild impairment found, 87 in 100 healthy people passed).\nThen look for what can be treated: drugs, depression, hearing, thyroid, vitamin B12, sleep. USPSTF: evidence too thin for screening people without signals. Dementia types and the amyloid antibodies lecanemab and donanemab: see Neuro Master.', ['minicog-score', 'minicog', 'moca', 'uspstf-cog'], { varies: true }),
    F('Driving', 'Ask about new dents, getting lost and near misses; ask a passenger too. Office tests that call for a road test: Trail Making B over 180 seconds, or a 10-foot walk there and back over 9 seconds. Most states want 20/40 vision with glasses.\nFlorida: from 80, renewal every 6 years with a vision test. Offer a driving evaluation by an occupational therapist, and plan rides before the keys go: stopping often starts isolation.', ['driver', 'fldrive'], { varies: true }),
    F('Bones: whom to scan, whom to treat', 'Scan (USPSTF 2025): women from 65, and younger women after menopause with raised risk. Men: evidence too thin; the bone foundation scans men from 70.\nTreat (US bone foundation) with any of:\n- hip or spine fracture\n- T-score of -2.5 or lower\n- T-score between -1 and -2.5 with a 10-year FRAX risk of 3% for hip or 20% for major fracture\nEveryone: 1,000 to 1,200 mg calcium a day from food first, 800 to 1,000 units of vitamin D, strength training, no smoking.', ['uspstf-bone', 'bhof'], { varies: true, updated: 'Updated 2025' }),
    F('Bone drugs and the holiday', '- Alendronate 70 mg once a week: full glass of water, upright and fasting for 30 minutes. Not with creatinine clearance under 35.\n- Benefit: with an earlier spine fracture, new spine fractures fell from 15 to 8 in 100 over 3 years and hip fractures halved.\n- Pause after 5 years of tablets or 3 years of infusions if risk is no longer high. Those who stopped at 5 years had the same rate of other fractures over the next 5 and somewhat more painful spine fractures (5 against 2 in 100).\n- Reason to pause: atypical thigh fractures climb with years of use. Thigh or groin pain: X-ray.\n- Denosumab has no holiday. A late dose or a stop brings spine fractures: move straight to another drug.', ['alendronate', 'fit', 'flex', 'aff', 'deno', 'bhof'], { updated: 'Label 2026' }),
    F('Hearing, sight, vaccines', '- Hearing: aids help people talk and stay in company. In ACHIEVE they did not slow memory loss overall in 3 years; they did in the group with more risk factors for decline.\n- Sight: a yearly eye check, good light, glasses that fit.\n- Vaccines: influenza yearly, pneumococcal from 50, zoster two doses from 50, RSV one dose at 75 (50 to 74 at raised risk).\nTimetables: Prevention Pro.', ['achieve', 'steadi', 'vax']),
  ],
  traps: [
    'Scoring frailty on the third day of pneumonia instead of two weeks before it.',
    'Calling a fall "mechanical" and closing the chart.',
    'Measuring pressure only in the chair.',
    'Keeping a tight A1c in a person who cannot feel a low.',
    'Fixing the hip and sending the person home without a bone drug.',
    'Giving denosumab a "holiday" as if it were alendronate.',
  ],
};
const lateQ: Question[] = [
  Q('later-life', 1, 'An 84-year-old man is in the hospital on day 3 of pneumonia. He needs help with everything. Before he fell ill he shopped, cooked and walked to his club. Which moment do you score on the Clinical Frailty Scale?', ['His state this morning', 'His state two weeks ago', 'His expected state at discharge', 'His best state in the past 5 years'], 1, 'The scale describes the baseline, about two weeks before the illness, when he was managing well. Scoring him in bed would call him severely frail and could cost him treatments he can benefit from. Discharge is a guess and five years ago is too old.', ['cfs']),
  Q('later-life', 2, 'A 79-year-old woman walks 4 meters at her usual pace in 6.4 seconds. What is her speed, and what does it mean?', ['1.6 m/s: normal for her age', '0.9 m/s: just above the line', '0.4 m/s: she can no longer live alone', '0.63 m/s: below 0.8, look for frailty'], 3, '4 meters divided by 6.4 seconds is 0.63 m/s, slower than the 0.8 m/s line (5 seconds for 4 meters). It is a reason to assess frailty, falls and strength, not a verdict on where she can live. Dividing the other way round gives 1.6, a common slip.', ['ng56', 'gait']),
  Q('later-life', 3, 'Which offer has the best evidence for fewer falls in people over 65 who live at home?', ['Balance and strength exercise', 'High-dose vitamin D for everyone', 'Grab bars in every home', 'A leaflet on safe shoes'], 0, 'Exercise lowered falls by 23% across many trials. Removing home hazards works, but in people at raised risk, not in every home. The Task Force advises against vitamin D for fall prevention in people without a deficiency, and a leaflet alone changes little.', ['exercise', 'home', 'uspstf-falls']),
  Q('later-life', 4, 'An 81-year-old woman fell twice this month, both times on the way to the bathroom at night. She takes zolpidem, sertraline, gabapentin and hydrochlorothiazide. Pressure: 138/76 lying, 112/70 after 1 minute standing. What is the best first plan?', ['Head CT and a walker', 'Bed rails and fewer fluids', 'Reduce zolpidem step by step and find the cause of the pressure drop', 'Stop all four drugs today and measure the pressure again in a month'], 2, 'The drop of 26 mm Hg is orthostatic hypotension, and three of her drugs act on the brain, which the Beers list advises against after a fall. A slow taper and a search for the cause (diuretic, fluids, timing) attack both. Stopping everything at once brings rebound and relapse. Bed rails raise the height of the fall.', ['ortho', 'beers']),
  Q('later-life', 5, 'A 72-year-old woman has taken alendronate for 5 years. She never had a fracture; hip T-score is -2.1. What now?', ['A pause is reasonable, with a review in 2 to 3 years', 'Continue for life', 'Switch to denosumab injections for the next 5 years or more', 'Double the weekly dose'], 0, 'After 5 years without a fracture and with a T-score above -2.5 she is no longer at high risk, so a holiday is right: the drug stays in bone. More years add little and raise the chance of an atypical thigh fracture. Denosumab would start a drug that cannot be paused.', ['flex', 'bhof', 'alendronate']),
  Q('later-life', 6, 'A 77-year-old woman on denosumab moves to another state and misses her injection by 5 months. What is the main danger?', ['Kidney stones', 'A jaw infection', 'Several spine fractures', 'High calcium in the blood'], 2, 'The effect of denosumab ends within months and bone loss rebounds; the odds of several spine fractures at once are nearly four times higher with an earlier one. That is why it is given on time or replaced by another drug, usually a bisphosphonate. The other harms are not the ones a late dose brings.', ['deno', 'bhof']),
  Q('later-life', 7, 'A daughter says that her 80-year-old father, sharp last week, has been drowsy and muddled since yesterday and sees people in the room. What is the most likely problem?', ['Alzheimer disease that came on late', 'Delirium from an illness or a drug', 'Normal ageing', 'Late-onset schizophrenia'], 1, 'A change over a day with drowsiness and visions is delirium: look for infection, a new drug, retention, pain, low sodium. Alzheimer disease creeps over years, ageing does not cause confusion, and new schizophrenia at 80 is rare and does not make people drowsy.', ['fivem', 'cfs']),
];
const lateC = C('later-life', [
  ['Frailty', 'Low reserve in many body systems, so that a small stress causes a large loss of function'],
  ['Gait speed that suggests frailty', 'Slower than 0.8 m/s: over 5 seconds for 4 meters'],
  ['Timed Up and Go cut-off', 'Over 12 seconds'],
  ['Clinical Frailty Scale: which moment is scored?', 'The state about two weeks before the present illness'],
  ['Orthostatic hypotension', 'A fall of 20 mm Hg systolic or 10 diastolic within 3 minutes of standing'],
  ['Three yearly questions about falls', 'Fallen in the past year? Unsteady? Worried about falling?'],
  ['Best proven way to prevent falls', 'Balance and strength exercise: 23% fewer falls'],
  ['Mini-Cog positive screen', 'Under 3 of 5 points (3 words, clock worth 2)'],
  ['When to treat bone', 'Hip or spine fracture, T-score -2.5 or lower, or -1 to -2.5 with FRAX hip 3% or major 20%'],
  ['Bisphosphonate holiday', 'After 5 years of tablets or 3 of infusions, if fracture risk is no longer high. Never for denosumab'],
]);
const lateK: CaseFile[] = [
  K('later-life', 1, 'Walter and the long corridor', 'Primary care and hospital, over 10 months', [
    step('Walter, 82, a retired postman with COPD and high blood pressure, lives alone on the second floor. At his yearly visit he says: "I hold on to the furniture now."', [['4-meter walk', '6.1 seconds (0.66 m/s)', 'low'], ['Timed Up and Go', '15 seconds', 'high'], ['Falls this year', '1'], ['Weight', '-4 kg in a year', 'low']], [
      ['-Tell him that this is normal at 82 and that he should hold on to the rails', 'Slow is common, not normal. It is the part you can change.'],
      ['+Offer strength and balance training and check drugs and pressure', 'The Task Force backs exercise here. Lying to standing pressure falls by 24 mm Hg.'],
      ['-Order a wheelchair', 'It would take away the walking he has left.'],
      ['-Advise a nursing home', 'He runs his household. Nobody has asked him.'],
    ]),
    step('His tamsulosin was doubled last month, and he takes diphenhydramine from the drugstore to sleep.', [['Pressure lying', '142/78 mm Hg'], ['Pressure after 1 minute standing', '118/70 mm Hg', 'low']], [
      ['+Stop diphenhydramine and bring tamsulosin back to the old dose', 'One removes confusion and falls risk, the other the drop on standing. Check both in 4 weeks.'],
      ['-Add salt tablets', 'A new treatment for a drug effect.'],
      ['-Tell him to sit on the edge of the bed, stand up slowly, and change nothing else', 'Good advice, but the cause stays in his cabinet.'],
      ['-Swap diphenhydramine for zolpidem', 'The same fall under another name.'],
    ]),
    step('Month 5: influenza, then 6 days in the hospital. At discharge he needs help to bathe and cannot manage stairs.', [['4-meter walk', '10 seconds', 'high'], ['Weight', '-3 kg more', 'low']], [
      ['-Home as before; he will recover by himself with time', 'With a new loss of daily activities only 30 in 100 are back at their old level after a year.'],
      ['-Bed rest until he is stronger', 'Rest is what took his legs.'],
      ['+Rehabilitation now, meals, and a visit within a week', 'The first weeks decide how much comes back.'],
      ['-Move him to long-term care at once', 'A final decision at his lowest point.'],
    ]),
    step('Month 10: he climbs one flight with a rest and goes to a tai chi class.', [['4-meter walk', '5.4 seconds (0.74 m/s)'], ['Falls since discharge', '0'], ['Bathing', 'alone']], [
      ['-Stop the class: the goal is reached', 'Strength leaves within weeks when training stops.'],
      ['-Raise the goal: aim for the walking speed of a 60-year-old man', 'A number is not his goal. The stairs to his flat are.'],
      ['-Repeat all tests each month', 'Nothing would be decided by them.'],
      ['+Keep the class, book vaccines, name a health care surrogate', 'The next infection will come. Now there is reserve, and someone who can speak for him.'],
    ]),
  ], 'Reserve is built before the illness and lost during bed rest. Measure walking speed, clear the drug list, train, and start rehabilitation in the first week.', ['recover', 'exercise', 'beers', 'ortho']),
  K('later-life', 2, 'The wrist that was a warning', 'Primary care, over 9 years', [
    step('Carmen, 66, breaks her wrist when she slips off a curb. The cast is off. She asks if she needs anything else.', [['Earlier bone scan', 'none'], ['Mother', 'hip fracture at 78'], ['Height', '3 cm less than at 40', 'low']], [
      ['-No: wrists break when people fall, and hers has healed', 'A break from standing height at 66 is a sign of weak bone.'],
      ['-Start calcium tablets only', 'They do not replace a scan or a treatment.'],
      ['+Order a bone density scan and look at the spine', 'Hip T-score is -2.7, and the X-ray shows an old wedge fracture she never noticed.'],
      ['-Repeat the wrist X-ray yearly', 'The wrist has healed. The skeleton has not been looked at.'],
    ]),
    step('She has two reasons for treatment. Creatinine clearance is 68, vitamin D normal, dental work done.', [['Hip T-score', '-2.7', 'low'], ['Spine', 'one old fracture', 'high']], [
      ['+Alendronate 70 mg weekly, with teaching', 'Water, upright, fasting for 30 minutes. In women with a spine fracture new ones fell from 15 to 8 in 100 over 3 years.'],
      ['-Wait for a second fracture', 'She has had two.'],
      ['-Estrogen as the first choice at the age of 66', 'The Beers list advises against starting estrogen at this age, and safer bone drugs exist.'],
      ['-Vitamin D in a high yearly dose', 'It does not treat osteoporosis with two fractures.'],
    ]),
    step('Year 5: no fractures. Hip T-score is -2.6. She has read about thigh fractures and wants to stop.', [['Hip T-score', '-2.6', 'low'], ['Thigh pain', 'none']], [
      ['-Stop: 5 years is the limit for everyone', 'The pause is for people who are no longer at high risk. She still is.'],
      ['+Go on, explain both risks in numbers, review yearly', 'For women like her the drug prevents far more hip fractures than the thigh fractures it causes. A spine fracture and -2.6 keep her in the high-risk group.'],
      ['-Switch to a double weekly dose for a shorter time instead', 'There is no such plan.'],
      ['-Take alendronate every second month', 'Untested, and she will forget it.'],
    ]),
    step('Year 7: a new doctor changed her to denosumab. Year 9: she calls. The pharmacy lost the order, and her dose is 3 months late.', [['Months since last dose', '9', 'high'], ['New back pain', 'since Tuesday', 'high']], [
      ['-Tell her a short break is good for bone', 'That is true for alendronate. After denosumab bone loss rebounds.'],
      ['-Send her to a chiropractor', 'New back pain in this setting is a fracture until shown otherwise.'],
      ['-Book the usual yearly visit', 'Each month without cover adds risk.'],
      ['+X-ray the spine now and restart cover this week', 'One new wedge fracture, caught before the next. A yearly infusion or an on-time reminder follows, never a gap.'],
    ]),
  ], 'The first low-energy fracture starts treatment. After 5 years ask again how high the risk is. Denosumab is never simply stopped.', ['bhof', 'fit', 'aff', 'deno']),
];

/* ───────────── 5. serious-illness ───────────── */
const end: Topic = {
  id: 'serious-illness', name: 'When time gets short', short: 'Short time', pillar: 'together', hue: 285, icon: 'Heart',
  oneLiner: 'Honest talk, good symptom care and fewer treatments that no longer help. Start early, for adults and for children.',
  bigIdeas: [
    'Palliative care starts at any stage and goes along with treatment. Hospice is one part of it, for the last months.',
    'The shape of the illness tells you when to plan: a short steep fall, a stair of crises, or a long slow slope.',
    'Doctors guess too long. Say a range, and say what could make it shorter or longer.',
    'Feelings come first, facts second. Answer the tear before the question.',
    'Each treatment must earn its place again: does it help within the time that is left?',
    'A dying child knows more than adults think. No parent in a national study regretted having talked.',
  ],
  tools: ['three-paths', 'the-talk', 'what-to-stop'],
  facts: [
    F('The words', '- Palliative care: relief of symptoms and support for person and family, at any stage, beside other treatment.\n- Hospice: a team and a benefit for the last months, when comfort is the main aim.\n- Goals of care: what the person hopes for and will not accept.\n- Advance directive: legal paper written while well (living will, naming a surrogate).\n- Surrogate, proxy: the person who speaks when the patient cannot; in Florida a surrogate is chosen by the patient and a proxy comes from a legal list.\n- POLST: a portable medical order set for someone who is seriously ill.\n- DNR: an order not to attempt CPR. It limits nothing else.\n- Trajectory: the usual course of function over time.', ['hospice', 'polst', 'flproxy']),
    F('Palliative care early', 'In newly found metastatic lung cancer, palliative visits from the start lowered depression from 38 to 16 in 100. People lived a median of 11.6 months against 8.9, with less aggressive treatment at the end. Ask for the team when symptoms, decisions or family strain exceed what you can handle, not when "nothing more can be done".', ['temel']),
    F('Hospice in the United States', 'Medicare covers it when two doctors expect 6 months or less if the illness runs its usual course. Two periods of 90 days come first, then 60-day periods without limit as long as the person still qualifies. The person accepts comfort care in place of treatment meant to cure, and can change their mind at any time. It covers team, drugs for comfort, equipment and support for the family, mostly at home.', ['hospice'], { varies: true }),
    F('Three paths', '- Cancer: good function for a long time, then a steep fall over weeks to months.\n- Organ failure (heart, lungs, kidney, liver): slow decline with sudden crises. Each could be the last, and most are not.\n- Frailty and dementia: long low function, slowly dwindling; an infection or a hip fracture often ends it.\nThe path decides the plan: for the first, watch for the turn; for the second, plan after each crisis; for the third, plan while the person can still speak.', ['murray', 'lunney']),
    F('When to start the talk', 'At a hospital stay, a second one within months, new oxygen, weight loss, new help with daily activities, a new line of cancer treatment, or when the person asks.\nThe surprise question ("Would I be surprised if this person died within a year?") opens your eyes, not a chart: it finds 67 of 100 who will die and is right in only 37 of 100 it flags.', ['surprise']),
    F('Saying how long', 'Doctors sending people to hospice were about right in 20 of 100 cases and too hopeful in 63. The average person lived a fifth of the guess. So:\n- ask first how much they want to know\n- give a range in words: hours to days, days to weeks, weeks to months, months to years\n- say what would change it\n- hope and plan together: "I hope we get to the summer. I want to be ready if we do not."', ['christakis']),
    F('Words that work', 'SPIKES for bad news: setting, what they see (perception), how much they want (invitation), knowledge in small pieces, emotion answered, summary with a next step.\nREMAP for a change of goals: reframe why the plan no longer works, expect emotion, map what matters, align, propose a plan that fits.\nName the feeling ("This is not what you hoped to hear"), then be quiet. Do not ask "Do you want everything done?" Nobody can say no to that.', ['spikes', 'remap']),
    F('What the talk changes', 'People with advanced cancer who had talked with their doctor about the end: 4 against 12 in 100 went to intensive care and 2 against 11 in 100 were on a ventilator in the last week. They were not more depressed or worried. In a trial in people over 80, planning ahead raised the share whose wishes were known and followed from 30 to 86 in 100, and their families had less stress.', ['wright', 'detering']),
    F('Papers in Florida', '- Name a health care surrogate while well, every adult, from 18.\n- Without one, the law gives a proxy in this order: guardian, spouse, adult children, parent, brothers and sisters, other relatives, a close friend.\n- Do-not-resuscitate order: state form 1896, valid only on yellow paper, signed by the clinician and the patient or representative. No witness.\n- Florida has no POLST law: a 2026 bill died in committee. In states that use POLST the form orders CPR or not, and full, selective or comfort treatment.', ['flproxy', 'fldnro', 'polst'], { varies: true, updated: 'Checked 2026' }),
    F('Symptoms', '- Breathlessness: treat the cause, sit up, cool air on the face from a hand-held fan, calm. Mirtazapine did not help in 225 people and brought more side effects.\n- Pain: ask at each visit where and what it stops. An opioid never travels without a bowel plan. Choice and dose with the palliative team.\n- Nausea: look for drugs, constipation, high calcium first.\n- Confusion: look for retention, infection, drugs. Light, glasses, a familiar face.\n- Dry mouth: sips, swabs, lip balm.\n- Loss of appetite: food for pleasure. Pressing someone to eat does not lengthen life and hurts both.', ['fan', 'betterb', 'hospice']),
    F('What to stop, what to keep', 'Stop what pays off later than the time left: statins, tight glucose control, bone drugs, cancer screening, vitamins. In a trial of 381 people with a short life expectancy, stopping the statin gave slightly better quality of life and no more heart events (13 against 11). Deaths within 60 days were 24 against 20 in 100, too close to call.\nKeep what controls symptoms: diuretics in heart failure, inhalers, seizure drugs, pain relief. Taper what must not stop suddenly: [[stopping-drugs]]. Shocks from a defibrillator can be turned off: [[hf-devices]].', ['kutner', 'ttb-statin', 'ttb-bone']),
    F('The people who stay behind', 'Ask the caregiver: How do you sleep? Who relieves you? What scares you at night? See [[caregivers]].\nAfter a death call within two weeks. Grief comes in waves and grows quieter. Prolonged grief disorder is longing so strong that life stands still, at least a year after the loss in adults, 6 months in children. It meets 4 to 15 in 100 bereaved adults, and targeted therapy helps.', ['grief', 'hospice']),
    F('Children', 'Who they are: 41 in 100 have a genetic or congenital condition, 20 in 100 cancer. 30 in 100 die within a year; many live for years. 9 medicines on average.\n- Under 21 on Medicaid or CHIP: hospice AND treatment aimed at the disease (Affordable Care Act, section 2302).\n- 73 in 100 have brothers or sisters: tell them the truth in simple words and give them a task.\n- Ask the child what matters, what worries, who should be there.\n- 27 in 100 parents who had not talked about death with their child regretted it. None of 147 who had did.', ['feudtner', 'aca2302', 'kreicbergs']),
  ],
  traps: [
    'Waiting for the last week to call the palliative team.',
    'Saying "there is nothing more we can do". There is always symptom care.',
    'Giving a number of months without a range.',
    'Reading a DNR order as "do not treat".',
    'Refilling a statin for a person with weeks to live.',
    'Telling the parents of a child on Medicaid that hospice means ending treatment.',
  ],
};
const endQ: Question[] = [
  Q('serious-illness', 1, 'A 64-year-old woman with newly found metastatic lung cancer starts treatment. Her family asks why you suggest palliative care "already". Which answer fits the evidence?', ['It replaces the cancer treatment once that has failed', 'It lowers depression and goes along with treatment', 'Insurance requires it from stage IV', 'It is meant for the last two weeks'], 1, 'In a trial of early palliative care beside standard treatment depression fell from 38 to 16 in 100 and median survival was longer (11.6 against 8.9 months). It replaces nothing. No insurer asks for it, and the last two weeks are far too late for most of the gain.', ['temel']),
  Q('serious-illness', 2, 'A 10-year-old boy on Medicaid has a relapsed brain tumor. His parents want home hospice and also want to continue the oral trial drug. What is right?', ['He must stop the drug to enter hospice', 'He may enter only after turning 18', 'He can have both under federal law', 'Hospice will pay only in the last 7 days'], 2, 'Section 2302 of the Affordable Care Act lets anyone under 21 on Medicaid or CHIP have hospice and disease treatment together. The rule about giving up treatment meant to cure belongs to Medicare adults. There is no 7-day rule.', ['aca2302', 'hospice']),
  Q('serious-illness', 3, 'An 83-year-old man with heart failure had three hospital stays this year. After each he returned to a slightly lower level. Which path is this, and when do you plan?', ['Organ failure; after each crisis', 'Cancer; when the steep fall begins', 'Frailty; only after memory is lost', 'No pattern; planning is not possible'], 0, 'Decline with sudden crises and partial recovery is the organ failure path. Any crisis could be the last, so the calm weeks after one are the time to plan. The cancer path is steady and then steep, and in the frailty path planning must come before memory goes.', ['murray']),
  Q('serious-illness', 4, 'You think a patient has about 5 months to live. What does research on prognoses suggest?', ['Your guess is probably right to the week', 'The true time is probably longer', 'Do not mention time at all', 'The true time is probably shorter'], 3, 'Doctors were too hopeful in 63 of 100 cases; people lived about a fifth of the guess on average. Give a range, lean short, and prepare for less. Silence leaves the family without a chance to plan, if they want to know.', ['christakis']),
  Q('serious-illness', 5, 'A daughter bursts into tears when you say that her mother’s cancer has grown. What do you say next?', ['The response rate of third-line treatment is 9%.', 'Please try to be strong for her.', 'I can see how hard this is to hear.', 'Would you like us to do everything?'], 2, 'Emotion comes before information: name it, then wait. Numbers do not land in tears. "Be strong" closes the door, and "everything" is a question that nobody can answer with no and that says nothing about goals.', ['spikes', 'remap']),
  Q('serious-illness', 6, 'A 70-year-old man at home with weeks to live from pancreatic cancer and COPD takes atorvastatin, aspirin for prevention, an inhaler, a bowel regimen and morphine. Which list should stop?', ['Inhaler and morphine', 'Atorvastatin and aspirin', 'Bowel regimen and inhaler', 'All five at once'], 1, 'Preventive drugs need years to pay off. Stopping a statin in this setting gave slightly better quality of life without more heart events. The inhaler, morphine and bowel regimen control symptoms today and stay.', ['kutner', 'ttb-statin']),
  Q('serious-illness', 7, 'An ambulance crew in Florida meets a dying woman at home. Her son shows a do-not-resuscitate order printed on white paper, signed by her doctor. What is the problem?', ['It lacks two witnesses', 'It lacks a notary stamp', 'It must be signed again each month', 'It is valid only on yellow paper'], 3, 'The state form is honored only when printed on yellow paper; that is why a copy on yellow paper belongs on the refrigerator. No witness, notary or monthly renewal is needed.', ['fldnro', 'flproxy']),
];
const endC = C('serious-illness', [
  ['Palliative care', 'Relief of symptoms and support for person and family at any stage, beside treatment of the disease'],
  ['Hospice under Medicare', 'Expected life of 6 months or less; two 90-day periods, then 60-day periods; comfort in place of cure'],
  ['Three trajectories', 'Cancer: late steep fall. Organ failure: crises and partial recovery. Frailty and dementia: long dwindling'],
  ['Surprise question', 'Would I be surprised if this person died within a year? Finds 67 of 100; right in 37 of 100 flagged'],
  ['REMAP', 'Reframe, Expect emotion, Map what matters, Align, Propose a plan'],
  ['SPIKES', 'Setting, Perception, Invitation, Knowledge, Emotion, Summary'],
  ['Doctors’ prognoses near the end of life', '20 in 100 about right, 63 in 100 too long'],
  ['Concurrent care (ACA 2302)', 'Under 21 on Medicaid or CHIP: hospice together with treatment of the disease'],
  ['Florida do-not-resuscitate order', 'State form 1896 on yellow paper, signed by the clinician and the patient or representative'],
  ['Prolonged grief disorder', 'Disabling longing at least 1 year after the loss in adults, 6 months in children'],
]);
const endK: CaseFile[] = [
  K('serious-illness', 1, 'James and the third hospital stay', 'Heart failure clinic and home, over 14 months', [
    step('James, 78, a retired bus mechanic with an EF of 25%, is home from his third hospital stay in a year. He is on full treatment. "Each time I leave a piece of me there."', [['Hospital stays this year', '3', 'high'], ['Weight', '-6 kg', 'low'], ['Blood pressure', '92/58 mm Hg', 'low']], [
      ['-Talk about it at the next crisis', 'In a crisis he may not be able to speak.'],
      ['+Ask what he understands and what matters to him now', 'He knows that he is failing. He wants to sleep in his own bed and see his grandson finish school in 5 months.'],
      ['-Reassure him that new heart drugs come out every year', 'It ends the talk that he has just opened.'],
      ['-Hand him a form to sign at home', 'A form without a talk gets signed or lost, not understood.'],
    ]),
    step('He asks: "Will I be there in May?"', [['Your honest estimate', 'months, maybe a year']], [
      ['-"Certainly, with a positive attitude"', 'Doctors’ guesses already run too long, and this one is a promise.'],
      ['-"Nobody can know that"', 'True and of no use. He asked for your best judgment.'],
      ['-"You have 4 months"', 'A single number is almost always wrong and will be counted down.'],
      ['+"I hope so. It may be months, and it could be shorter. Let us plan for both"', 'A range, a hope and a plan. The school agrees to a small ceremony in March, just in case.'],
    ]),
    step('He names his daughter as surrogate and does not want CPR. He still wants treatment for infections and fluid. He has an implanted defibrillator.', [['Defibrillator', 'active']], [
      ['+Yellow state form, a chart note, and a talk about shocks', 'The order covers CPR only. He decides to have the shocks turned off when he enters hospice.'],
      ['-Stop all heart drugs and hospital care, since he chose no CPR', 'No CPR does not mean no treatment. The drugs keep him out of water.'],
      ['-Leave the defibrillator out of it', 'Then it may shock him in his last hours in front of his family.'],
      ['-Ask his son to decide instead', 'He has chosen his daughter, and he can still speak.'],
    ]),
    step('He was at the graduation in May. In August he is breathless at rest and sleeps most of the day. Statin, aspirin and vitamins are still on the list.', [['Pills a day', '15', 'high'], ['Daily activities', 'needs help with 5 of 6', 'low']], [
      ['-Keep all 15 pills, so that nobody gets the sense of giving up on him', 'Swallowing 15 pills is work with no return now.'],
      ['-Stop all pills today', 'Without the diuretic he would drown in fluid.'],
      ['+Hospice at home; keep the diuretic, stop what pays off in years', 'Seven pills remain. A fan, a raised bed and a nurse on call at night.'],
      ['-A fourth hospital stay for tests', 'He told you which bed he wants.'],
    ]),
    step('He dies at home in September. His wife looks after his garden and does not answer the phone.', [['Weeks since the death', '2']], [
      ['-Leave her in peace', 'Silence is what most widows get.'],
      ['+Call again, visit if needed, name the hospice grief group', 'She talks for 20 minutes. She will come in November, when the first holidays start.'],
      ['-Prescribe a sleeping pill by phone and see her in 3 months', 'It dulls the first weeks and adds a fall risk.'],
      ['-Diagnose prolonged grief disorder', 'Not before a year has passed, and two weeks of tears are grief.'],
    ]),
  ], 'Plan after the crisis, give a range, keep what relieves, stop what comes too late, and call the one who stays behind.', ['murray', 'christakis', 'kutner', 'fldnro']),
  K('serious-illness', 2, 'Amara wants to know', 'Children’s hospital and home, over 8 months', [
    step('Amara, 9, has a leukemia that has come back for the second time. Her parents ask you not to tell her. She asks the nurse at night: "Is my blood still bad?"', [['Insurance', 'Medicaid'], ['Brother', 'Kofi, 6']], [
      ['-Tell her everything tonight, without the parents, since she has asked', 'It breaks the trust that you will need for months.'],
      ['+Ask the parents what they fear, and what she has already guessed', 'They fear that she will give up. You tell them that no parent in a national study regretted having talked.'],
      ['-Tell the nurse to change the subject', 'She will learn that the question is forbidden, not the answer.'],
      ['-Say that her blood is fine', 'A lie that the next test result will expose.'],
    ]),
    step('The parents agree. You sit with them at her bed.', [['Age', '9 years'], ['Her question', '"Will I get well?"']], [
      ['-"Do not worry about that"', 'She already does, alone.'],
      ['-A drawing of all the cell types', 'Facts without an answer.'],
      ['-"You must fight harder"', 'It makes the illness her fault.'],
      ['+"The medicine has not worked. We are trying another. What do you think about?"', 'She says that she is afraid of needles, and of Kofi getting her room. Both can be answered.'],
    ]),
    step('A new drug starts by mouth. She wants to be at home with her dog. The parents think that hospice means the end of treatment.', [['Hospital nights last month', '19', 'high'], ['Transfusions', 'weekly']], [
      ['+Home hospice and the new drug together', 'Under 21 on Medicaid the law allows both. Transfusions go on as long as they help her play.'],
      ['-Wait with hospice until the drug fails', 'It would cost the weeks in which she feels well enough for the dog.'],
      ['-Stop the drug so that hospice can start', 'That is the Medicare rule for adults.'],
      ['-Keep her in the hospital to be safe', 'Safe from what? She told you where she wants to be.'],
    ]),
    step('Month 5: the drug has stopped working. Kofi has started to wet the bed and says that he made her ill by shouting at her.', [['Kofi, days missed at school', '6', 'high']], [
      ['-Send him to his aunt until it is over', 'Children who are sent away fill the gap with worse pictures.'],
      ['-Tell the parents to ignore it', 'It is a call for help.'],
      ['+Tell him the truth simply, and that nothing he did caused it', 'He gets a task: he reads to her at 5 each day. The school counselor sees him weekly.'],
      ['-Say that Amara is only going to sleep, and for a very long time', 'He may become afraid of sleep.'],
    ]),
    step('Month 8: Amara dies at home, her dog on the bed. Three months later her mother asks: "Did we do right to tell her?"', [['Months since the death', '3']], [
      ['-"You should not think about that any more. It is over now"', 'She will, and now alone.'],
      ['-"It would have made no difference"', 'It did make one.'],
      ['-Offer a pill for the evenings', 'She asked a question.'],
      ['+"She asked, and you answered. She told you what she needed"', 'She had chosen the music, and given Kofi the room. You arrange to talk again in a month and to watch both of them: in a child prolonged grief can be named from 6 months.'],
    ]),
  ], 'Children ask when they are ready. Answer with the parents, bring hospice in beside treatment, and look after the brother.', ['kreicbergs', 'aca2302', 'feudtner', 'grief']),
];

export const DOMAIN: Domain = {
  sources,
  topics: [many, hks, mb, late, end],
  questions: [...manyQ, ...hksQ, ...mbQ, ...lateQ, ...endQ],
  flashcards: [...manyC, ...hksC, ...mbC, ...lateC, ...endC],
  cases: [...manyK, ...hksK, ...mbK, ...lateK, ...endK],
  notConfirmed: [
    'Several conditions: most trial results in this part were read as abstracts; each source marked "abstract only" shows it.',
    'The kidney failure risk equation: the coefficients come from a calculator document, the centering values from a published correction and the 2016 paper. The journal appendix with the full equation was not open.',
    'That mammography and colon screening pay off only after many years, and the weights in the week planner, are common teaching, not quoted from a source here.',
    'The constants of the CKD-EPI 2021 equation were typed from memory and checked against known results; the paper was read as an abstract.',
    'The anxiety figure for children with chronic conditions (2025 meta-analysis) was read from an abstract quoted on a forum page.',
    'The checks a year by G and A stage come from the National Kidney Foundation card; the KDIGO figure itself is a picture that could not be read.',
    'The weekly hours in the week planner are rough teaching values, scaled to a study of guideline workload; they are not measured times for each task.',
    'The kidney, mood, reserve and trajectory curves are teaching models anchored to the cited trials and cohorts, not forecasts for one person.',
  ],
};
