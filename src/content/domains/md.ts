import type { CaseFile, CaseStep, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Depression and safety.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `md-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `md-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `md-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
/** A case step. The first letter of a choice marks it: "+" correct, "-" not. */
const step = (prompt: string, rows: D[], choices: [string, string][]): CaseStep => ({
  prompt, ...(rows.length ? { data: rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) })) } : {}),
  choices: choices.map(([t, feedback]) => ({ text: t.slice(1), feedback, ...(t[0] === '+' ? { correct: true } : {}) })),
});
const K = (topic: string, n: number, title: string, setting: string, steps: CaseStep[], takeaway: string, src: string[]): CaseFile => ({ id: `case-${topic}-${n}`, topic, title, setting, steps, takeaway, src: src.map((s) => `md-${s}`) });

const sources: Source[] = [
  S('phq9', 'Kroenke K and others. The PHQ-9: validity of a brief depression severity measure. J Gen Intern Med 2001', 2001, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1495268', 'abstract only'),
  S('levis9', 'Levis B and others. Accuracy of PHQ-9 for screening to detect major depression: individual participant data meta-analysis. BMJ 2019', 2019, 'https://doi.org/10.1136/bmj.l1476', 'abstract only'),
  S('levis2', 'Levis B and others. Accuracy of the PHQ-2 alone and with the PHQ-9. JAMA 2020', 2020, 'https://doi.org/10.1001/jama.2020.6504', 'abstract only'),
  S('mcid', 'Lowe B and others. Monitoring depression treatment outcomes with the PHQ-9. Med Care 2004', 2004, 'https://doi.org/10.1097/00005650-200412000-00006', 'abstract only'),
  S('uspstf-a', 'US Preventive Services Task Force. Screening for depression and suicide risk in adults. 2023', 2023, 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/screening-depression-suicide-risk-adults'),
  S('uspstf-y', 'US Preventive Services Task Force. Screening for depression and suicide risk in children and adolescents. 2022', 2022, 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/screening-depression-suicide-risk-children-adolescents'),
  S('msd', 'MSD Manual Professional. Depressive disorders', 2026, 'https://www.msdmanuals.com/professional/psychiatric-disorders/mood-disorders/depressive-disorders', 'used for the DSM-5-TR criteria, which are not open'),
  S('msd-child', 'MSD Manual Professional. Depressive disorders in children and adolescents', 2026, 'https://msdmanuals.com/professional/pediatrics/mental-disorders-in-children-and-adolescents/depressive-disorders-in-children-and-adolescents'),
  S('grief', 'American Psychiatric Association. Prolonged grief disorder', 2025, 'https://psychiatry.org/Patients-Families/Prolonged-Grief-Disorder'),
  S('bipolar', 'Review of recognizing bipolar disorder in primary care (PMC2902192)', 2010, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2902192', 'review article'),
  S('canmat', 'Lam RW and others. CANMAT 2023 update on clinical guidelines for management of major depressive disorder in adults. Can J Psychiatry 2024', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11351064/', 'drug tables are pictures and were not readable'),
  S('vadod', 'VA/DoD clinical practice guideline for the management of major depressive disorder. 2022', 2022, 'https://www.healthquality.va.gov/guidelines/MH/mdd/VADoDMDDCPGFinal508.pdf'),
  S('nice', 'NICE. Depression in adults: treatment and management (NG222)', 2022, 'https://www.nice.org.uk/guidance/NG222/chapter/recommendations'),
  S('vadose', 'VA Academic Detailing Service. Depression in primary care: quick reference guide', 2020, 'https://www.pbm.va.gov/PBM/AcademicDetailingService/Documents/508/IB10-1494DEP-ProviderDepressioninPrimaryCareQRG_508Ready.pdf', 'dose table from 2020'),
  S('citalopram', 'Citalopram label. DailyMed', 2026, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e22fe468-5d9e-4ec7-a69b-4988e0b8acbd'),
  S('bupropion', 'Bupropion XL label. DailyMed', 2026, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=aa3d3e5b-74a3-47f6-b9aa-d6e248e950e5'),
  S('venlafaxine', 'Venlafaxine extended-release label. DailyMed', 2026, 'https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=7f224c88-9425-9ef0-01bc-dcf3bdafbd89'),
  S('mirtazapine', 'Mirtazapine label. DailyMed', 2026, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9675333e-3064-c8cb-a4b4-6c74d9a82f17'),
  S('escitalopram', 'Escitalopram label, May 2026. DailyMed', 2026, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=155e973a-f4ff-4e5a-b937-09f1e106fe39'),
  S('fluoxetine', 'Fluoxetine label. DailyMed', 2024, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f917063a-226e-0978-e053-6294a90aeb4b'),
  S('spravato', 'Spravato (esketamine) label, September 2026. FDA', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/211243s026lbl.pdf', 'patient section read; the dose section was not readable'),
  S('weight', 'Petimar J and others. Weight change across common antidepressants. Ann Intern Med 2024', 2024, 'https://doi.org/10.7326/M23-2742', 'abstract only'),
  S('cipriani', 'Cipriani A and others. Efficacy and acceptability of 21 antidepressants. Lancet 2018', 2018, 'https://doi.org/10.1016/S0140-6736(17)32802-7', 'abstract only'),
  S('exercise', 'Noetel M and others. Effect of exercise for depression: network meta-analysis. BMJ 2024', 2024, 'https://doi.org/10.1136/bmj-2023-075847', 'abstract only'),
  S('stard', 'Rush AJ and others. Outcomes in depressed outpatients requiring one or several treatment steps (STAR*D). Am J Psychiatry 2006', 2006, 'https://doi.org/10.1176/ajp.2006.163.11.1905', 'abstract only'),
  S('stard2', 'Pigott HE and others. Reanalysis of STAR*D with the planned outcome measure. BMJ Open 2023', 2023, 'https://doi.org/10.1136/bmjopen-2022-063095'),
  S('impact', 'Unutzer J and others. Collaborative care of late-life depression in primary care (IMPACT). JAMA 2002', 2002, 'https://doi.org/10.1001/jama.288.22.2836', 'abstract only'),
  S('archer', 'Archer J and others. Collaborative care for depression and anxiety problems. Cochrane Database Syst Rev 2012', 2012, 'https://doi.org/10.1002/14651858.CD006525.pub2', 'abstract only'),
  S('escape', 'Reif A and others. Esketamine nasal spray versus quetiapine for treatment-resistant depression (ESCAPE-TRD). N Engl J Med 2023', 2023, 'https://doi.org/10.1056/NEJMoa2304145', 'abstract only'),
  S('saint', 'Cole EJ and others. Stanford neuromodulation therapy: a double-blind randomized trial. Am J Psychiatry 2022', 2022, 'https://doi.org/10.1176/appi.ajp.2021.20101429', 'abstract only'),
  S('antler', 'Lewis G and others. Maintenance or discontinuation of antidepressants in primary care (ANTLER). N Engl J Med 2021', 2021, 'https://doi.org/10.1056/NEJMoa2106356', 'abstract only'),
  S('geddes', 'Geddes JR and others. Relapse prevention with antidepressant drug treatment: a systematic review. Lancet 2003', 2003, 'https://doi.org/10.1016/S0140-6736(03)12599-8', 'abstract only'),
  S('recur', 'Burcusa SL, Iacono WG. Risk for recurrence in depression. Clin Psychol Rev 2007', 2007, 'https://pmc.ncbi.nlm.nih.gov/articles/2169519'),
  S('henssler', 'Henssler J and others. Incidence of antidepressant discontinuation symptoms: meta-analysis. Lancet Psychiatry 2024', 2024, 'https://doi.org/10.1016/S2215-0366(24)00133-0', 'abstract only'),
  S('taper', 'Zaccoletti D and others. Comparison of antidepressant deprescribing strategies: network meta-analysis. Lancet Psychiatry 2026', 2026, 'https://doi.org/10.1016/S2215-0366(25)00330-X', 'abstract only'),
  S('mhra', 'MHRA (UK). Antidepressants: new safety measures, October 2026', 2026, 'https://www.gov.uk/drug-safety-update/antidepressants-new-safety-measures-for-all-patients-to-improve-communication-of-the-risk-of-suicidal-thoughts-and-behaviours-and-persistent-sexual-dysfunction'),
  S('teen9', 'Richardson LP and others. Evaluation of the PHQ-9 for detecting major depression among adolescents. Pediatrics 2010', 2010, 'https://doi.org/10.1542/peds.2010-0852', 'abstract only'),
  S('glad1', 'Zuckerbrot RA and others. GLAD-PC part I: identification, assessment and initial management. Pediatrics 2018', 2018, 'https://doi.org/10.1542/peds.2017-4081'),
  S('glad2', 'Cheung AH and others. GLAD-PC part II: treatment and ongoing management. Pediatrics 2018', 2018, 'https://doi.org/10.1542/peds.2017-4082', 'abstract only; details from the AAFP review and the CHOP pathway'),
  S('aafp', 'Depression in children and adolescents: evaluation and treatment. Am Fam Physician 2019', 2019, 'https://www.aafp.org/pubs/afp/issues/2019/1115/p609.html'),
  S('chop', 'Children’s Hospital of Philadelphia. Depression pathway: medication management', 2025, 'https://www.chop.edu/clinical-pathway/risk-diagnosis-depression-medication-management-recommendations'),
  S('tads', 'TADS team. Fluoxetine, cognitive behavioral therapy and their combination for adolescents with depression. JAMA 2004', 2004, 'https://doi.org/10.1001/jama.292.7.807', 'abstract only'),
  S('tads36', 'TADS team. Long-term effectiveness and safety outcomes. Arch Gen Psychiatry 2007', 2007, 'https://doi.org/10.1001/archpsyc.64.10.1132', 'abstract only'),
  S('bridge', 'Bridge JA and others. Clinical response and risk in pediatric antidepressant treatment: meta-analysis. JAMA 2007', 2007, 'https://doi.org/10.1001/jama.297.15.1683', 'abstract only'),
  S('tordia', 'Brent D and others. Adolescents with SSRI-resistant depression (TORDIA). JAMA 2008', 2008, 'https://doi.org/10.1001/jama.299.8.901', 'abstract only'),
  S('hetrick', 'Hetrick SE and others. New generation antidepressants for depression in children and adolescents. Cochrane Database Syst Rev 2021', 2021, 'https://doi.org/10.1002/14651858.CD013674.pub2', 'abstract only'),
  S('box26', 'EurekAlert. Review calls for removal of the antidepressant boxed warning, December 9, 2026', 2026, 'https://www.eurekalert.org/news-releases/1154897', 'news summary of the journal article'),
  S('nimh5', 'NIMH. Five action steps to help someone having thoughts of suicide', 2024, 'https://www.nimh.nih.gov/health/publications/5-action-steps-to-help-someone-having-thoughts-of-suicide'),
  S('nimhfaq', 'NIMH. Frequently asked questions about suicide', 2023, 'https://www.nimh.nih.gov/health/publications/suicide-faq/index.shtml'),
  S('gould', 'Gould MS and others. Evaluating iatrogenic risk of youth suicide screening programs. JAMA 2005', 2005, 'https://doi.org/10.1001/jama.293.13.1635', 'abstract only'),
  S('asq', 'Horowitz LM and others. Ask Suicide-Screening Questions (ASQ). Arch Pediatr Adolesc Med 2012', 2012, 'https://doi.org/10.1001/archpediatrics.2012.1276', 'abstract only'),
  S('asqpath', 'NIMH ASQ toolkit. Suicide risk screening pathway, outpatient', 2024, 'https://www.nimh.nih.gov/research/research-conducted-at-nimh/asq-toolkit-materials/youth-outpatient/suicide-risk-screening-pathway-outpatient-flowchart-description'),
  S('bssa', 'NIMH ASQ toolkit. Brief suicide safety assessment, youth outpatient', 2024, 'https://www.nimh.nih.gov/sites/default/files/documents/research/research-conducted-at-nimh/asq-toolkit-materials/youth-outpatient/bssa_outpatient_youth_asq_nimh_toolkit.pdf'),
  S('aap', 'American Academy of Pediatrics. Blueprint for youth suicide prevention: screening in clinical practice', 2023, 'https://www.aap.org/en/patient-care/blueprint-for-youth-suicide-prevention/strategies-for-clinical-settings-for-youth-suicide-prevention/screening-for-suicide-risk-in-clinical-practice/'),
  S('cssrs', 'Posner K and others. The Columbia-Suicide Severity Rating Scale. Am J Psychiatry 2011', 2011, 'https://doi.org/10.1176/appi.ajp.2011.10111704', 'abstract only'),
  S('plan', 'Stanley B, Brown GK. Safety planning intervention. Cogn Behav Pract 2012', 2012, 'https://www.rcpsych.ac.uk/docs/default-source/improving-care/nccmh/suicide-prevention/monthly-clinic/safety-planning-intervention_stanley_brown-2012.pdf'),
  S('stanley', 'Stanley B and others. Safety planning with follow-up versus usual care in the emergency department. JAMA Psychiatry 2018', 2018, 'https://doi.org/10.1001/jamapsychiatry.2018.1776', 'abstract only'),
  S('chung', 'Chung DT and others. Suicide rates after discharge from psychiatric facilities. JAMA Psychiatry 2017', 2017, 'https://doi.org/10.1001/jamapsychiatry.2017.1044', 'abstract only'),
  S('988', '988 Suicide and Crisis Lifeline. What to expect', 2026, 'https://988lifeline.org/get-help/what-to-expect/'),
  S('kff', 'KFF. The restored 988 option for LGBTQ young people', 2026, 'https://www.kff.org/lgbtq/as-hhs-restores-the-lgbtq-988-suicide-and-crisis-line-under-pressure-from-congress-questions-remain/'),
];

/* ───────────── 1. finding and diagnosing ───────────── */
const T1 = 'depression-diagnosis';
const dx: Topic = {
  id: T1, name: 'Finding and diagnosing depression', short: 'Diagnosis', pillar: 'mood', hue: 262, icon: 'Brain',
  oneLiner: 'A score finds people to talk to. The conversation makes the diagnosis, and one question about past highs changes the treatment.',
  bigIdeas: [
    'Depression is a cluster: at least five of nine symptoms, most of the day, nearly every day, for two weeks, with low mood or lost interest among them.',
    'PHQ-9 of 10 or more is a positive screen. In an ordinary clinic about half or more of positives do not have major depression.',
    'Ask about past mania or hypomania before any antidepressant. Bipolar disorder often reaches a clinic as depression.',
    'Thyroid, blood count, B12, medicines, alcohol, sleep and grief all belong in the same first visit.',
    'Follow the number over time: 5 points is a real change, half is a response, under 5 is remission.',
  ],
  tools: ['phq-reader', 'mood-or-mimic', 'screen-math'],
  facts: [
    F('Words to know', '- Major depressive episode: five or more of nine symptoms in the same 2 weeks, with distress or lost function.\n- Core symptoms: low mood, and loss of interest or pleasure (anhedonia). One must be present.\n- Major depressive disorder: one or more such episodes and never a manic or hypomanic one.\n- Persistent depressive disorder: low mood on most days for 2 years (1 year in children), never clear for more than 2 months.\n- Mania: abnormally high or irritable mood with high energy and little need for sleep. Hypomania: the shorter, milder form.\n- Prolonged grief disorder: intense yearning that persists long after a death.', ['msd', 'vadod', 'grief']),
    F('The nine symptoms', 'Mood and thinking: low mood, lost interest, worthlessness or guilt, poor concentration, thoughts of death.\nBody: appetite or weight change, sleep too short or too long, tiredness, and movement slowed or restless enough for others to see.\nThe episode must not be explained by a substance, a medicine or another illness.', ['msd', 'vadod']),
    F('How it arises', 'No single cause. Inherited risk, early adversity, loss, illness, pain, poor sleep and isolation add up. The low mood then removes activity, contact and sleep, which feeds the low mood. Treatment can break this loop at several points: behavior, thinking, sleep, relationships or brain signaling.', ['canmat']),
    F('Who to screen', 'US: every adult, including during pregnancy, after birth and over 65 (grade B, 2023), and every adolescent from 12 to 18 (grade B, 2022). No interval is set. Canada: people with risk factors, only where follow-up care exists. A screen without a plan for the positives does not help.', ['uspstf-a', 'uspstf-y', 'canmat'], { varies: true }),
    F('PHQ-2, then PHQ-9', 'The PHQ-2 asks the two core symptoms, 0 to 3 each.\n- At 2 or more: finds 91 of 100 with major depression, clears 67 of 100 without.\n- At 3 or more: finds 72, clears 85.\nPHQ-2 of 2 or more followed by PHQ-9 of 10 or more keeps 82% sensitivity and 87% specificity and spares 57% of people the long form.', ['levis2']),
    F('Reading a PHQ-9', '0 to 4 minimal, 5 to 9 mild, 10 to 14 moderate, 15 to 19 moderately severe, 20 to 27 severe. At 10 or more the pooled sensitivity is 88% and specificity 85%.\nA score is a symptom count. It does not test for distress, duration, mania, grief or illness: you do.', ['phq9', 'levis9']),
    F('Item 9 stands alone', 'Any answer above 0 on the last item (thoughts of death or self-harm) needs a direct conversation the same day, whatever the total. A person can score 6 and be at risk. How to ask: [[mood-safety]].', ['phq9', 'canmat']),
    F('Bipolar disorder: ask first', 'Ask: “Have you ever had several days of unusual energy, needing far less sleep, when others noticed you were not yourself?”\n- Clues: first episode young, a close relative with bipolar disorder, many short episodes, sleeping and eating too much, feeling “too good” within days on an antidepressant, three failed antidepressants.\n- In one family practice study 28% of 649 people on antidepressants met criteria.\n- A screening questionnaire misses about 4 in 10 in primary care, so a negative form does not end the question.', ['bipolar']),
    F('Grief is not an illness', 'Grief comes in waves tied to the person who died; warmth and humor break through, and self-worth stays. Depression is constant and turns against the self. Both can be present: treat the depression. Prolonged grief disorder needs at least 1 year since the death (6 months in children and teens) with daily yearning and at least 3 of 8 listed symptoms.', ['grief', 'msd']),
    F('Medical look-alikes', '- Tests worth doing once: blood count, electrolytes, TSH, B12 and folate.\n- Look for: hypothyroidism, anemia, chronic pain, sleep apnea, Parkinson disease (slow, little facial movement), early dementia.\n- Review medicines and alcohol or drug use.\n- In an older adult depression can look like dementia, and early dementia can start as depression: test memory again after treatment.', ['msd', 'vadod']),
    F('The body speaks first', 'Many people, more so in some cultures and in older age, report pain, tiredness, stomach trouble or poor sleep and never say “sad”. Ask about interest and energy in their own language, with a trained interpreter and not a relative. A translated PHQ exists for most languages.', ['canmat', 'msd']),
    F('After birth, and in the young', 'Depression that starts in pregnancy or within 4 weeks of delivery carries the peripartum specifier. Delusions, confusion or no need for sleep after a birth is an emergency. More: OBGYN Master. Children may be irritable and not sad: [[depression-youth]].', ['msd', 'msd-child']),
  ],
  traps: [
    'Diagnosing from the score. A PHQ-9 of 13 is a reason to talk, not a diagnosis.',
    'Starting an antidepressant without a question about past high-energy spells.',
    'Reading only the total and missing item 9.',
    'Calling every sadness after a death depression, or calling every depression after a death grief.',
    'Writing “moderate-severe”. The band from 15 to 19 is “moderately severe”.',
    'Blaming every tired teenager or older adult on mood before checking sleep, thyroid and blood count.',
  ],
};
const dxQ: Question[] = [
  Q(T1, 1, 'A 34-year-old scores 14 on a PHQ-9 in the waiting room. What does this result establish?', ['Major depressive disorder of moderate severity', 'A positive screen that needs an interview', 'A need for medication today', 'Persistent depressive disorder', 'Nothing, since the form is self-reported'], 1, 'A score of 10 or more is a positive screen. Diagnosis needs duration, distress, a check for mania, grief, substances and illness. It does not by itself call for a drug, and persistent depressive disorder needs 2 years.', ['phq9', 'levis9']),
  Q(T1, 2, 'Major depression affects 10 of 100 adults in your clinic. PHQ-9 at 10 or more has sensitivity 88% and specificity 85%. Of 100 people screened, about how many positives are false?', ['1 to 2', '4 to 5', '8 to 9', '13 to 14', '85'], 3, 'Ninety people have no depression and 15% of them test positive: 13.5. True positives are 8.8, so only about 4 in 10 positives are true. Eight to nine is the number of true positives, the usual slip.', ['levis9']),
  Q(T1, 3, 'A 22-year-old with 5 weeks of low mood, sleeping 12 hours, is about to start sertraline. Which question changes the plan most?', ['Do you exercise on most days of the week?', 'Any spells of high energy on little sleep?', 'Does food taste the same as before?', 'Are you worse in the morning than the evening?', 'Do you drink coffee after noon?'], 1, 'Past mania or hypomania makes this bipolar depression, and an antidepressant alone may set off a high. Young onset and long sleep are clues. Taste, coffee and time of day do not change the first treatment choice.', ['bipolar', 'escitalopram']),
  Q(T1, 4, 'A 70-year-old man’s wife died 7 weeks ago. He weeps in waves, laughs at old photographs, eats with his daughter and feels he was a good husband. Best next step?', ['Start mirtazapine at night', 'Diagnose prolonged grief disorder', 'Refer for memory testing', 'Support and a return visit', 'Admit for observation'], 3, 'Waves of sadness with preserved warmth and self-worth fit grief. Prolonged grief disorder needs at least a year in adults. Support and a return visit catch the minority who develop depression.', ['grief', 'msd']),
  Q(T1, 5, 'A 48-year-old woman has 3 months of low energy, slowed thinking, weight gain and constipation. PHQ-9 is 12. Which test is most likely to change the diagnosis?', ['TSH', 'Brain MRI', 'Morning cortisol', 'Vitamin D', 'EEG'], 0, 'Hypothyroidism causes low energy, slowing, weight gain and constipation, and raises PHQ scores. TSH belongs in the first set with blood count, electrolytes, B12 and folate. Imaging and EEG need a neurologic finding.', ['msd']),
  Q(T1, 6, 'PHQ-9 totals over 3 visits are 18, 16 and 12. Which statement is right?', ['No change at any visit', 'A response at visit 3', 'Remission at visit 3, so stop treatment', 'A real change, not yet a response', 'A relapse at visit 2'], 3, 'The drop from 18 to 12 is 6 points, more than the 5 that marks a real change. Response needs half (9 or less) and remission needs under 5. The 2-point step at visit 2 is within noise.', ['mcid', 'canmat']),
  Q(T1, 7, 'A man scores 6 on the PHQ-9. Five items are 0. He marks 1 on the last item. What now?', ['File it: the total is mild', 'Repeat the whole form with him in 2 weeks', 'Talk with him today about that answer', 'Start an SSRI', 'Ask his wife to watch him'], 2, 'Any answer above 0 on item 9 calls for a direct conversation the same day. The total does not measure safety. Waiting two weeks or speaking only to his wife leaves the question unasked.', ['phq9', 'canmat']),
];
const dxCards = C(T1, [
  ['Major depressive episode', 'Five or more of nine symptoms in the same 2 weeks, with low mood or lost interest among them, plus distress or lost function.'],
  ['Persistent depressive disorder', 'Low mood on most days for 2 years (1 year in children and teens), with no gap over 2 months.'],
  ['PHQ-9 bands', '0-4 minimal, 5-9 mild, 10-14 moderate, 15-19 moderately severe, 20-27 severe.'],
  ['PHQ-9 at 10 or more', 'Sensitivity 88%, specificity 85% against a semistructured interview.'],
  ['PHQ-2 at 2 or more, then PHQ-9', 'Same sensitivity as the PHQ-9 alone; 57% fewer people fill in the long form.'],
  ['PHQ-9: smallest change that matters', '5 points.'],
  ['Anhedonia', 'Loss of interest or pleasure in things once enjoyed. One of the two core symptoms.'],
  ['Clues to bipolar disorder in a depressed person', 'Young onset, family history, many episodes, long sleep and overeating, a sudden “high” on an antidepressant, three failed drugs.'],
  ['Grief or depression?', 'Grief: waves, tied to the loss, self-worth kept. Depression: constant, spread over everything, turned on the self.'],
  ['First blood tests', 'Blood count, electrolytes, TSH, B12, folate.'],
]);
const dxCases: CaseFile[] = [
  K(T1, 1, 'The tired bookkeeper', 'Rosa, 52, bookkeeper, asks for “something for energy”. Clinic in Lake Worth.', [
    step('First visit. PHQ-2 is 4. She says she is not sad, just exhausted.', [['PHQ-9', '15', 'high'], ['Item 9', '0'], ['Sleep', '9 h, wakes tired'], ['Weight', '+5 kg in 6 months', 'high']], [
      ['-Diagnose major depression from the score', 'The score is a positive screen. Weight gain and unrefreshing sleep need an explanation first.'],
      ['+Interview, then TSH, blood count and B12', 'Right. Duration, function, past highs, alcohol and medicines, plus the few tests that change the plan.'],
      ['-Tell her the form does not apply to her because she is not sad', 'Lost interest alone can be the core symptom, and many people describe only the body.'],
    ]),
    step('Week 1. Results are back.', [['TSH', '18 mIU/L', 'high'], ['Hemoglobin', '12.9 g/dL'], ['Snoring', 'loud, most nights']], [
      ['+Treat the thyroid and arrange a sleep study', 'Two treatable causes. Endo Master has the thyroid doses.'],
      ['-Start an SSRI and ignore the TSH, which is a stress effect here', 'A TSH of 18 is hypothyroidism until shown otherwise.'],
      ['-Repeat the TSH in one year', 'She has symptoms now.'],
    ]),
    step('Month 3. Thyroid is corrected, and she uses CPAP.', [['TSH', '2.4 mIU/L'], ['PHQ-9', '11', 'high'], ['Change', '4 points down']], [
      ['-Call it a response and see her once a year from now on', 'Response is half the starting score, here 7 or less.'],
      ['-Stop following the score', 'Depression can remain after the medical cause is fixed.'],
      ['+Interview again: does an episode remain?', 'Right. A 4-point drop is less than the 5 that marks a real change. She still has six symptoms, for months now.'],
    ]),
    step('She has never had a high-energy spell. She prefers talking to tablets.', [['PHQ-9', '11', 'high'], ['Severity', 'moderate']], [
      ['+Cognitive behavioral therapy with a PHQ-9 each visit', 'A first-line choice for moderate depression, and hers.'],
      ['-Refuse therapy until at least one drug has been tried and has failed', 'Therapy is first line. No drug has to fail first.'],
      ['-Refer for ECT', 'That is for severe, urgent or resistant illness.'],
    ]),
  ], 'The score opened the door. The thyroid, the sleep and then the depression each needed their own treatment.', ['phq9', 'msd', 'mcid', 'canmat']),
  K(T1, 2, 'The student who felt fantastic', 'Dev, 19, engineering student, third low spell since age 15.', [
    step('He asks for “the pill my roommate takes”.', [['PHQ-9', '17', 'high'], ['Item 9', '0'], ['Sleep', '11 h'], ['Mother', 'takes lithium']], [
      ['-Escitalopram 10 mg daily, with a review in 6 weeks', 'Young, recurrent, sleeping long, and a mother on lithium: ask before you prescribe.'],
      ['+Ask about past spells of high energy', 'Right. The mother’s lithium and the early start both point to bipolar disorder.'],
      ['-Reassure him that students are tired', 'A score of 17 with a third episode is not ordinary tiredness.'],
    ]),
    step('He remembers “one amazing week” last spring.', [['Sleep then', '3 h, not tired', 'low'], ['Spending', '$2,400 on two guitars', 'high'], ['Friends', 'said he was “not himself”']], [
      ['+Treat as possible bipolar disorder: refer soon, hold the SSRI', 'Several days, little need for sleep, and others noticed. This is hypomania by history.'],
      ['-Call it normal happiness in a young man who had a good week after his exams', 'Normal happiness does not remove the need for sleep.'],
      ['-Use a questionnaire and stop if negative', 'In primary care the form misses about 4 in 10.'],
    ]),
    step('Week 3. The psychiatrist confirms bipolar II disorder. His father asks why no antidepressant.', [['PHQ-9', '16', 'high']], [
      ['-“They never work in young people.”', 'Not true, and not the reason.'],
      ['+“Alone, it can tip his mood too high. A mood stabilizer comes first.”', 'Clear and correct.'],
      ['-“We are waiting for a blood test to prove it, and then he can have the tablet.”', 'No blood test diagnoses bipolar disorder.'],
    ]),
    step('Month 6. On treatment, he is back in class.', [['PHQ-9', '4'], ['Sleep', '8 h'], ['Visits', 'monthly']], [
      ['-Stop follow-up in your clinic', 'You see him for years. Early signs are often seen in primary care.'],
      ['+Agree on early signs of a high and of a low', 'Short sleep without tiredness is his. A written plan makes the next episode shorter.'],
      ['-Add an SSRI to protect against winter', 'This risks a switch and has no support here.'],
    ]),
  ], 'One question about sleep and energy changed the diagnosis, the drug and the next ten years.', ['bipolar', 'phq9', 'escitalopram']),
];

/* ───────────── 2. choosing and starting treatment ───────────── */
const T2 = 'depression-treatment';
const tx: Topic = {
  id: T2, name: 'Choosing and starting treatment', short: 'Starting', pillar: 'mood', hue: 280, icon: 'Pill',
  oneLiner: 'Most first-line drugs work about equally well. The person’s own list of what they cannot live with picks the drug.',
  bigIdeas: [
    'Mild: therapy, activity and close follow-up first. Moderate: therapy or a drug. Severe: both.',
    'Side effects come in days, benefit in weeks. Say so before the first tablet.',
    'Look at 2 weeks, 4 weeks and 8 weeks. Under 20% better at 4 weeks means change something.',
    'Part better and well tolerated: add. Not better or not tolerated: switch.',
    'A care manager, a registry and a weekly case review more than double response in older adults.',
  ],
  tools: ['first-eight-weeks', 'antidepressant-match', 'stepped-trials'],
  facts: [
    F('Words to know', '- SSRI: blocks serotonin reuptake (sertraline, escitalopram, citalopram, fluoxetine, paroxetine).\n- SNRI: blocks serotonin and norepinephrine reuptake (venlafaxine, duloxetine).\n- CBT: cognitive behavioral therapy. IPT: interpersonal therapy. Behavioral activation: planned return to rewarding activity.\n- Adjunct: a second drug added to an antidepressant that partly works.\n- Treatment-resistant: no adequate response to at least two proper trials.\n- rTMS: magnetic pulses to the scalp, awake. ECT: a brief seizure under anesthesia.', ['canmat', 'vadod', 'vadose']),
    F('Match treatment to severity', '- Mild: guided self-help, therapy, exercise. UK guidance advises against routine drugs as the first step for less severe depression.\n- Moderate: therapy or a drug, by preference and access.\n- Severe: drug plus therapy.\n- Psychotic, not eating or drinking, or life at risk: urgent psychiatry. ECT is a first choice here.', ['canmat', 'nice'], { varies: true }),
    F('Therapy has a dose too', 'CBT, IPT and behavioral activation are first line, 12 to 16 sessions for most people. Twice a week works better than once a week for CBT and IPT. Six sessions in four months is an undertreated depression.', ['canmat']),
    F('Exercise', 'Supervised, low to moderate effort, 30 to 40 minutes, 3 to 4 times a week, for at least 9 weeks. In 218 trials walking or jogging, yoga and strength work all helped, more with more effort. The certainty is low, but the other benefits are sure.', ['canmat', 'exercise']),
    F('First-line drugs: start and maximum (adults)', '- Sertraline: 50 mg, up to 200 mg.\n- Escitalopram: 10 mg, up to 20 mg.\n- Citalopram: 20 mg, up to 40 mg. Over 60, or with liver disease: 20 mg.\n- Fluoxetine: 20 mg, up to 80 mg.\n- Venlafaxine XR: 75 mg (or 37.5 mg for the first 4 to 7 days), up to 225 mg.\n- Duloxetine: 30 mg, then 60 mg. Above 60 mg adds nothing.\n- Bupropion XL: 150 mg in the morning, 300 mg from day 5, up to 450 mg.\n- Mirtazapine: 15 mg at night, up to 45 mg.\nStep at 1-week intervals or longer, fluoxetine at 2 weeks. Older adults: about half the start dose.', ['vadose', 'citalopram', 'venlafaxine', 'bupropion', 'mirtazapine']),
    F('Choose by what matters to the person', '- Sex life: bupropion, mirtazapine, vortioxetine.\n- Weight: bupropion. Weight differences between SSRIs are under half a kilogram at 6 months.\n- Poor sleep and appetite: mirtazapine (sleepiness 54% against 18% on placebo).\n- Over 65: an SNRI such as duloxetine may work better than an SSRI.\n- Often forgets tablets: fluoxetine, because it leaves the body slowly.\n- Something that worked before, or for a close relative: start there.', ['canmat', 'weight', 'mirtazapine', 'vadose']),
    F('When not to use which', '- Bupropion: never with a seizure disorder, anorexia or bulimia (past or present).\n- Citalopram: not with long QT, low potassium or magnesium, slow heart rate, recent heart attack or other QT-lengthening drugs.\n- Venlafaxine: check blood pressure before and during. It rises with dose.\n- All with serotonin action: more bleeding with aspirin, NSAIDs or anticoagulants, and never within 14 days of an MAOI.\n- Mirtazapine: fever or sore throat needs a blood count.', ['bupropion', 'citalopram', 'venlafaxine', 'escitalopram', 'mirtazapine']),
    F('Low sodium in older adults', 'SSRIs and SNRIs can drop sodium, most often over 60 to 65 and with a thiazide. Check sodium before, consider a check after starting, and check at once for new confusion, falls, headache or nausea.', ['canmat', 'escitalopram']),
    F('The first eight weeks', 'Serotonin reuptake is blocked early, so stomach upset and restlessness come first; mood follows over 2 to 8 weeks. The delay is expected.\n- Week 1 to 2: side effects, safety, are the tablets taken? Week 1 if aged 18 to 25 or if there is any concern.\n- Week 4: under 20% better? Raise the dose, or switch if it is not tolerated.\n- Week 8: half better is a response, PHQ-9 under 5 is remission. About half respond and a third remit on the first drug.', ['canmat', 'nice', 'fluoxetine']),
    F('Next steps', 'First check: right diagnosis, tablets taken, dose, alcohol, sleep, thyroid.\n- Switch: no gain or not tolerated.\n- Add: partial gain. First choices are aripiprazole or brexpiprazole at low dose. Watch for restlessness (akathisia), weight and glucose.\n- Add therapy at any step.\n- Refer after two proper trials.', ['canmat', 'vadod']),
    F('STAR*D, twice', 'STAR*D (2006) reported remission of 37%, 31%, 14% and 13% over four steps and 67% in total. The total assumed no one left the study. A 2023 reanalysis with the planned scale found 25%, 21%, 13% and 10%, and 35% in total. Both agree: each further step works less often.', ['stard', 'stard2'], { updated: 'Reanalysis 2023' }),
    F('After two failed trials', '- rTMS: 5 days a week for 4 to 6 weeks, no anesthesia, no memory loss. An accelerated 5-day form cut scores by 52% against 11% with sham in 29 people.\n- Esketamine nasal spray: in a certified clinic, watched for at least 2 hours. Remission at week 8 was 27% against 18% with quetiapine. Since 2025 it can be used without an oral drug.\n- ECT: among the most effective treatments known. Memory effects are the main cost.', ['canmat', 'saint', 'escape', 'spravato'], { updated: 'Updated 2025' }),
    F('Collaborative care', 'The primary care team treats, a care manager calls and repeats the PHQ-9, and a psychiatrist reviews the list weekly and advises on those not improving. In adults over 60, 45% halved their symptoms at 12 months against 19% with usual care. Cochrane counts 79 trials in favor. More on running a list: [[team-panel]]. Pregnancy and the year after birth have their own plan: OBGYN Master.', ['impact', 'archer', 'canmat']),
  ],
  traps: [
    'Leaving someone on a starting dose for months. Check the dose before you call a drug a failure.',
    'Calling a drug a failure at 2 weeks, or waiting until 12 weeks to change anything.',
    'Bupropion for a patient with bulimia, or citalopram 40 mg at age 72.',
    'Not warning about early nausea and restlessness. The person stops on day 4 and never calls.',
    'New confusion in an older adult on an SSRI and a thiazide, and no sodium sent.',
  ],
};
const txQ: Question[] = [
  Q(T2, 1, 'A 45-year-old with moderate depression had bulimia in her twenties. She wants a drug that spares weight and sex life. Which one is ruled out?', ['Sertraline', 'Vortioxetine', 'Mirtazapine', 'Bupropion', 'Fluoxetine'], 3, 'Bupropion would fit both wishes, but past or present anorexia or bulimia is a contraindication because of seizures. Mirtazapine is allowed though it adds weight. Vortioxetine meets most of her wishes.', ['bupropion', 'canmat']),
  Q(T2, 2, 'A 72-year-old takes citalopram 20 mg and is 30% better at 6 weeks. What is the best next step?', ['Raise citalopram to 40 mg', 'Stop, since it has failed', 'Change drug or add therapy', 'Wait 3 more months at this dose', 'Add an MAOI'], 2, 'Over 60 the citalopram limit is 20 mg because of QT prolongation. A 30% gain is partial, so doing nothing for 3 months wastes time. An MAOI with an SSRI is dangerous.', ['citalopram', 'canmat']),
  Q(T2, 3, 'PHQ-9 was 20 at the start. After 4 weeks of sertraline 50 mg, taken daily and well tolerated, it is 18. What now?', ['Raise the dose', 'Wait 4 more weeks at 50 mg', 'Stop and try no treatment', 'Order a genetic panel first', 'Add lithium'], 0, 'A 10% drop is under the 20% early improvement that predicts response. It is tolerated, so optimize the dose first. More time at the same dose has a low chance of success, and adding a second drug comes after a full dose.', ['canmat', 'vadose']),
  Q(T2, 4, 'Nine days after starting escitalopram with hydrochlorothiazide, an 81-year-old is confused and unsteady. Which result do you expect?', ['Potassium 6.1', 'Glucose 210', 'TSH 0.01', 'Sodium 121', 'Calcium 12.4'], 3, 'SSRIs cause low sodium, above all in older adults and with a thiazide. Thiazides lower potassium, so 6.1 does not fit. Thyroid and calcium disease do not appear in nine days from this pair.', ['canmat', 'escitalopram']),
  Q(T2, 5, 'Which statement about the main antidepressants in adults is best supported?', ['Escitalopram works twice as often as sertraline does', 'None beats placebo', 'All beat placebo and differ little', 'SNRIs work within 3 days', 'Older drugs do not work'], 2, 'In 522 trials every drug beat placebo (odds ratios 1.37 to 2.13), and differences between active drugs were small. That is why side effects and preference decide. No oral drug here works in 3 days.', ['cipriani']),
  Q(T2, 6, 'A man’s PHQ-9 went from 19 to 9 on venlafaxine XR 225 mg. He tolerates it but still lacks drive. Best plan?', ['Stop it, wait a month and start over', 'Add a low-dose adjunct or therapy', 'Double the dose to 450 mg', 'Accept 9 as good enough', 'Swap to paroxetine'], 1, 'He has a response but not remission, on the top dose, with good tolerance: add rather than switch. Stopping gives up a 10-point gain. Leftover symptoms are one of the strongest predictors of relapse.', ['canmat', 'venlafaxine']),
  Q(T2, 7, 'A woman has failed two adequate trials. She asks about esketamine. Which is true?', ['She can take it home', 'She needs an oral antidepressant with it by law', 'It requires anesthesia', 'It is approved from age 12', 'She will be watched for 2 hours after each dose'], 4, 'It is given in a certified clinic with at least 2 hours of monitoring because of sedation, dissociation and blood pressure. Since 2025 it may be used with or without an oral drug. The label covers adults only.', ['spravato', 'escape']),
];
const txCards = C(T2, [
  ['Early improvement', 'A drop of 20% or more within 2 to 4 weeks. Without it by week 4, response at 8 to 12 weeks is unlikely.'],
  ['Dose of psychotherapy', '12 to 16 sessions of CBT, IPT or behavioral activation.'],
  ['Citalopram maximum', '40 mg. Over 60, with liver disease or as a CYP2C19 poor metabolizer: 20 mg.'],
  ['Bupropion is contraindicated in', 'Seizure disorder, anorexia or bulimia (past or present).'],
  ['Antidepressants with few sexual side effects', 'Bupropion, mirtazapine, vortioxetine.'],
  ['Switch or add?', 'Little gain or poor tolerance: switch. Partial gain and well tolerated: add.'],
  ['First-line adjuncts', 'Low-dose aripiprazole or brexpiprazole. Watch restlessness, weight, glucose.'],
  ['Serotonin drug + thiazide + older adult', 'Think low sodium. Check it for any new confusion or fall.'],
  ['STAR*D remission in total', '67% as reported in 2006; 35% in the 2023 reanalysis.'],
  ['Collaborative care, three parts', 'A care manager, a registry with repeated scores, and a psychiatrist who reviews the list.'],
]);
const txCases: CaseFile[] = [
  K(T2, 1, 'Eight weeks with Marcus', 'Marcus, 41, warehouse lead, first episode, no past highs.', [
    step('Visit 1. He chooses a tablet; the therapy wait is 10 weeks.', [['PHQ-9', '18', 'high'], ['Item 9', '0'], ['BP', '128/82'], ['Worry', 'sex life']], [
      ['+Sertraline 50 mg, warn of early nausea, list him for therapy', 'Good. If sex problems appear there is a plan. Bupropion was also a fair choice.'],
      ['-Sertraline 200 mg to work faster', 'More side effects and no faster benefit.'],
      ['-No treatment until therapy opens, since talking first is always better than tablets', 'Ten weeks is long at this severity.'],
    ]),
    step('Day 10, phone call. Loose stools, poor sleep, “worse than before”.', [['Doses missed', '0'], ['Thoughts of death', 'none']], [
      ['-Stop for good: he cannot tolerate SSRIs, so write it on his allergy list', 'Most early effects fade in 1 to 2 weeks.'],
      ['+Explain, move the tablet to the morning, call again in a week', 'He was warned, so he trusts the explanation.'],
      ['-Add a second antidepressant now', 'Too early for anything new.'],
    ]),
    step('Week 4.', [['PHQ-9', '16', 'high'], ['Change', '11%'], ['Side effects', 'gone']], [
      ['-Stay at 50 mg until week 12', 'Under 20% better at 4 weeks rarely becomes a response.'],
      ['+Raise to 100 mg', 'Tolerated and not working enough: more dose.'],
      ['-Declare treatment resistance', 'That needs two proper trials.'],
    ]),
    step('Week 8.', [['PHQ-9', '8'], ['Change', '56%'], ['Sex', 'delayed orgasm']], [
      ['-Stop, since he is well', 'He has a response, not remission, and stopping now invites relapse.'],
      ['-Tell him to live with it, because every antidepressant does this to everyone', 'This is a leading reason people stop tablets without telling you.'],
      ['+Add therapy, and discuss bupropion', 'Response without remission plus a problem he named on day one.'],
    ]),
    step('Week 16. He chose bupropion XL with a sertraline step down. Therapy has begun.', [['PHQ-9', '3'], ['Work', 'full time']], [
      ['+Remission: mark the date and plan 6 to 12 more months', 'The clock for stopping starts today, not on day one.'],
      ['-Discharge him', 'The next months carry the highest relapse risk.'],
      ['-Monthly blood tests', 'Not needed for these drugs.'],
    ]),
  ], 'Warn early, look at week 4, change something if the drop is under 20%, and aim for remission, not “better”.', ['canmat', 'vadose', 'nice']),
  K(T2, 2, 'Mrs. Okafor and the falls', 'Grace Okafor, 78, widow, takes chlorthalidone. Her daughter brings her.', [
    step('She has depression, poor appetite and 5 kg of weight loss.', [['PHQ-9', '16', 'high'], ['Sodium', '138'], ['QTc', '450 ms'], ['Sleep', '4 h', 'low']], [
      ['-Citalopram 40 mg each morning, with a sodium in 2 weeks', 'Twice the limit for her age.'],
      ['-Bupropion XL 300 mg', 'It can cut appetite and sleep further.'],
      ['+Mirtazapine 7.5 mg at night, sodium in 2 weeks', 'Sleepiness and appetite are side effects she can use. Half the usual start at her age.'],
    ]),
    step('Week 2.', [['Sodium', '136'], ['Sleep', '7 h'], ['PHQ-9', '14', 'high']], [
      ['+Go to 15 mg and add a weekly walk with a neighbor', 'Small dose step, plus activity and company.'],
      ['-Stop for lack of effect', 'Two weeks is too early.'],
      ['-Double to 45 mg', 'Too big a step. Go to 15 mg first.'],
    ]),
    step('Week 9. Another clinic added escitalopram. She fell in the kitchen.', [['Sodium', '124', 'low'], ['Confusion', 'new', 'high']], [
      ['-Blame age, order a walker and ask her daughter to clear the rugs', 'New confusion with a new SSRI needs a sodium.'],
      ['+Emergency care today; escitalopram and chlorthalidone are the suspects', 'Sodium of 124 with confusion is urgent.'],
      ['-Salt tablets at home and a visit in a month', 'Unsafe with confusion.'],
    ]),
    step('Month 5. Home, one antidepressant, new pressure plan.', [['PHQ-9', '4'], ['Sodium', '139'], ['Weight', '+4 kg']], [
      ['+One list for all her clinics, and calls from the care manager', 'The harm came from two prescribers who did not see each other.'],
      ['-Never use any antidepressant again in someone of her age with a pressure tablet', 'Mirtazapine worked.'],
      ['-Stop mirtazapine now that she is well', 'She has only just reached remission.'],
    ]),
  ], 'In older adults choose the side effect that helps, start at half, and know the sodium.', ['mirtazapine', 'citalopram', 'canmat', 'vadose', 'impact']),
];

/* ───────────── 3. response, remission, relapse ───────────── */
const T3 = 'depression-course';
const co: Topic = {
  id: T3, name: 'Response, remission, relapse', short: 'Course', pillar: 'mood', hue: 246, icon: 'Repeat',
  oneLiner: 'Getting well is half the work. The date of remission starts the clock for everything that follows.',
  bigIdeas: [
    'Aim for remission (PHQ-9 under 5). Leftover symptoms are the best warning of relapse.',
    'After remission stay on the drug for 6 to 12 months; 2 years or more when the risk is high.',
    'Of people who feel well enough to stop, 56 of 100 relapse in a year against 39 who stay on.',
    'Slow taper plus therapy protects as well as staying on. Slow taper alone does not clearly do so.',
    'Trouble within days, with dizziness and shocks: discontinuation. Low mood after weeks: relapse.',
  ],
  tools: ['phase-curve', 'taper-or-relapse', 'keep-or-stop'],
  facts: [
    F('Words to know', '- Response: score down by half or more.\n- Remission: PHQ-9 of 4 or less; DSM adds 2 months almost free of symptoms.\n- Partial remission: better, but symptoms remain.\n- Recovery: remission that has lasted, usually about 8 weeks or more.\n- Relapse: the same episode returns before recovery.\n- Recurrence: a new episode after recovery. Canada’s guideline uses the last two words as one.\n- Discontinuation symptoms: body and mood symptoms from lowering a drug.', ['canmat', 'recur'], { varies: true }),
    F('Why it comes back, and how often', 'An episode can leave poor sleep, habits of withdrawal, and damaged work or relationships behind, and stress then finds an easier target. Leftover symptoms and early-life abuse are the two best-proven risks.\nAfter a first episode at least half of people have another in their lifetime. After two episodes about 80% have a third. These come from older clinic groups, so community figures may be lower.', ['recur']),
    F('The phases', '- Acute: 8 to 16 weeks, until remission.\n- Continuation: the first 6 to 12 months after remission, same drug and same dose.\n- Maintenance: 2 years or more, for people at high risk.\nOlder texts say 4 to 9 months; the 2023 Canadian update moved from “6 to 9” to “6 to 12”. US VA and UK advice: at least 6 months.', ['canmat', 'vadod', 'nice'], { varies: true, updated: 'Updated 2023' }),
    F('Who should stay on longer', 'Two or more earlier episodes, leftover symptoms, a long or severe or psychotic episode, childhood abuse, continuing illness or stress, little support. Offer 2 years or more and review the reason every 6 months.', ['canmat', 'nice', 'vadod']),
    F('Does the drug still protect?', '- 31 trials: relapse 18% on the drug, 41% on placebo, mostly over 12 months.\n- ANTLER, 478 people in UK general practice, well after long use: 39% relapsed by 52 weeks staying on, 56% stopping (hazard ratio 2.06, 1.56 to 2.70).\nRead it both ways: 17 of 100 are spared a relapse, and 44 of 100 stop without one.', ['geddes', 'antler']),
    F('Measure at every visit', 'PHQ-9 every 2 to 4 weeks until remission, then at each visit: at 1, 3, 6 and 12 months, and in the weeks after any dose change. Look at single items: a total of 4 with sleep at 3 still needs sleep treatment.', ['canmat', 'mcid', 'nice']),
    F('How to stop', '- Choose a quiet stretch of life, with a follow-up plan.\n- Cut by a proportion of the current dose, wait 1 to 2 weeks or longer at each step, and use smaller cuts (about 25%) as the dose gets low.\n- Expect weeks to months, longer after years of use.\n- Paroxetine and venlafaxine need the slowest plan. Fluoxetine often tapers itself.\n- Bad symptoms: go back to the last good dose, then slower.\nStop slowly, always.', ['nice', 'canmat', 'vadose']),
    F('Very slow “hyperbolic” tapers', 'Low doses still occupy much of the serotonin transporter, so equal milligram cuts feel larger near the end. That is the argument for ever-smaller steps. Canada’s guideline finds too little trial evidence to advise them for all; UK advice to cut by proportion moves the same way.', ['canmat', 'nice'], { varies: true }),
    F('Slow taper plus therapy', 'A 2026 network meta-analysis of 76 trials (17,379 people): against sudden stopping, relapse was halved by staying on (relative risk 0.51) and by a slow taper with psychological support (0.52). A slow taper alone was not clearly better than sudden stopping (0.81, 0.56 to 1.18).', ['taper'], { updated: 'New 2026' }),
    F('Discontinuation symptoms', 'Flu-like feelings, poor sleep, nausea, imbalance, brief “electric shocks”, irritability. They start within days and mostly settle in 1 to 2 weeks; some people have months.\nAny symptom: 31% after the drug and 17% after placebo, so about 15% are due to the drug. Severe: about 3%.\nHigh risk: paroxetine, venlafaxine. Low: fluoxetine, bupropion, mirtazapine, vortioxetine.', ['henssler', 'canmat', 'nice']),
    F('Discontinuation or relapse?', 'Discontinuation: days after a cut, new body symptoms, gone within a day or so of going back up. Relapse: weeks to months later, the person’s own old pattern, slow to answer. If unsure, go back one step and look again in a week.', ['canmat', 'nice']),
    F('Staying well', 'Eight sessions of relapse-prevention therapy (CBT or mindfulness-based) over 2 to 3 months, then a few boosters. A one-page plan: my early signs, what helps, who I call. Work: part-time return, regular hours and a talk with the manager beat a long absence.', ['nice', 'canmat']),
    F('Side effects that outlast the drug', 'Sexual problems can continue after an SSRI or SNRI is stopped. How often is unknown. The UK regulator had the leaflets changed in October 2026 to name this. Ask before, during and after treatment.', ['mhra'], { updated: 'New 2026' }),
  ],
  traps: [
    'Stopping treatment at “better”. A response is not remission.',
    'Counting 6 months from the first tablet. Count from the day of remission.',
    'Calling dizziness and shocks on day 3 a relapse, and restarting for years.',
    'Halving the dose of venlafaxine on Friday and stopping it on Monday.',
    'Renewing a prescription for 10 years without once asking why.',
  ],
};
const coQ: Question[] = [
  Q(T3, 1, 'PHQ-9 was 21. After 10 weeks it is 9. Which word fits?', ['Remission', 'Recovery', 'Response', 'No change', 'Relapse'], 2, 'A drop of 57% is a response. Remission needs 4 or less. The difference matters because leftover symptoms are the strongest sign that the episode may return.', ['canmat']),
  Q(T3, 2, 'A woman reached remission from her first episode 2 months ago and wants to stop her SSRI. Her best advice?', ['Stop today', 'Stay on it for life', 'Halve the dose now and keep it there', 'Take it on bad days only', 'Continue 4 to 10 more months'], 4, 'Guidelines advise 6 to 12 months after remission; she has had 2. Lifelong use has no reason after one episode without added risk. Taking it on bad days does not prevent relapse.', ['canmat', 'vadod']),
  Q(T3, 3, 'Three days after going from venlafaxine 75 mg to nothing, a man has dizziness, nausea and “zaps” in his head. Mood is fine. What is this?', ['Relapse', 'Discontinuation symptoms', 'A stroke until proven otherwise', 'Serotonin excess', 'Bipolar switch'], 1, 'Onset in days, body symptoms and a normal mood fit discontinuation, and venlafaxine is a high-risk drug. Go back to 75 mg and taper slowly. Relapse builds over weeks with the old low mood.', ['canmat', 'nice']),
  Q(T3, 4, 'ANTLER: relapse by 52 weeks was 39% staying on and 56% stopping. How many people must stay on for one year to spare one a relapse?', ['About 2', 'About 6', 'About 17', 'About 39', 'About 100'], 1, 'The absolute difference is 17 points, and 100 divided by 17 is 5.9, about 6. Seventeen is the number spared per 100, the usual mix-up.', ['antler']),
  Q(T3, 5, 'Which plan protects against relapse about as well as staying on the drug?', ['Sudden stop with a phone number to call', 'Fast taper over 2 weeks', 'Slow taper alone', 'Vitamin D', 'Slow taper with psychological support'], 4, 'In 76 trials a taper over more than 4 weeks with psychological support matched continuation. A slow taper alone was not clearly better than stopping suddenly, and fast tapers did worse.', ['taper']),
  Q(T3, 6, 'A man has had four episodes, the last with a hospital stay. He has been in remission for 11 months. What should you discuss?', ['Stopping next month', 'Every-other-day tablets', 'Maintenance for 2 years or more', 'Switching to a newer drug as a precaution', 'Yearly brain scans'], 2, 'Several episodes and a severe one place him at high risk, so 2 years or more is advised, with therapy adding protection. Changing a drug that works gains nothing.', ['canmat', 'nice']),
  Q(T3, 7, 'Of people who took placebo tablets and then stopped them in trials, how many reported discontinuation symptoms?', ['About 17%', 'None', 'About 2%', 'About 50%', 'About 80%'], 0, 'About 17% on placebo and 31% on the drug. So expectation and leftover illness explain part of it, and about 15% is due to the drug. That does not make the symptoms unreal.', ['henssler']),
];
const coCards = C(T3, [
  ['Response', 'Score down by 50% or more from the start.'],
  ['Remission', 'PHQ-9 of 4 or less, held for about 2 months by the DSM rule.'],
  ['Relapse and recurrence', 'Relapse: before recovery, the same episode. Recurrence: a new one after recovery.'],
  ['How long after remission?', '6 to 12 months. 2 years or more with risk factors.'],
  ['ANTLER in one line', 'Relapse in a year: 39 of 100 staying on, 56 of 100 stopping.'],
  ['Chance of another episode', 'At least 50% after one, about 80% after two.'],
  ['Discontinuation or relapse: timing', 'Days against weeks to months.'],
  ['Highest risk of discontinuation symptoms', 'Paroxetine and venlafaxine.'],
  ['Lowest risk of discontinuation symptoms', 'Fluoxetine, bupropion, mirtazapine, vortioxetine.'],
  ['How to size a taper step', 'A proportion of the current dose, smaller (about 25%) near the end, 1 to 2 weeks or more per step.'],
]);
const coCases: CaseFile[] = [
  K(T3, 1, 'Three years with Helen', 'Helen, 38, teacher, second episode. Sertraline 100 mg.', [
    step('Month 4. PHQ-9 has been under 5 for the first time.', [['PHQ-9', '4'], ['Start', '19'], ['Sleep item', '3', 'high']], [
      ['-Stop: she is well', 'Relapse risk is highest in the first months.'],
      ['+Mark remission today, treat the sleep, keep 100 mg', 'The total hides one bad item. Insomnia left over is a relapse risk.'],
      ['-Cut to 25 mg as a “maintenance dose” now that she is well again', 'The dose that got her well keeps her well.'],
    ]),
    step('Month 13. Nine months in remission. She wants to stop before trying for a baby.', [['PHQ-9', '2'], ['Episodes', '2'], ['Support', 'good']], [
      ['+Weigh risk, timing, therapy and taper together', 'It is her choice. Two episodes raise the risk; support and therapy lower it.'],
      ['-Forbid it', 'A plan made together is safer than a secret stop.'],
      ['-Stop today, since no antidepressant may be used once pregnancy is planned', 'Sudden stopping is the worst option.'],
    ]),
    step('Month 15. She is in mindfulness-based therapy and went from 50 to 25 mg five days ago.', [['Dizzy', 'yes', 'high'], ['Vivid dreams', 'yes', 'high'], ['PHQ-9', '5']], [
      ['-Restart 100 mg for relapse and tell her she will need it for life', 'Five days, body symptoms, near-normal score: not a relapse.'],
      ['+Explain, hold or step back to 50 mg, then smaller cuts', 'Discontinuation symptoms. They pass, and the plan slows.'],
      ['-Ignore the call', 'People left alone here either suffer or give up the plan.'],
    ]),
    step('Month 22. Off the drug for 4 months.', [['PHQ-9', '12', 'high'], ['Waking', '4 am, as in both episodes', 'high'], ['Body symptoms', 'none']], [
      ['-Wait for it to pass, as discontinuation symptoms can last for months', 'Four months later, with her old pattern, this is recurrence.'],
      ['-Try a new class of drug', 'Sertraline worked twice.'],
      ['+Restart sertraline and raise it to 100 mg over a few weeks', 'What worked before is the best guess now.'],
    ]),
    step('Month 36. In remission for a year, with a healthy pregnancy behind her.', [['PHQ-9', '2'], ['Episodes', '3']], [
      ['+Offer 2 years or more, review every 6 months', 'Three episodes. The reason is written down and revisited.'],
      ['-Repeat the same taper this month, since it went well at first', 'Three episodes put her in the high-risk group.'],
      ['-Stop reviewing, since she is stable', 'Long-term treatment still needs a yearly reason.'],
    ]),
  ], 'The date of remission, the count of episodes and the timing of symptoms answer most questions about stopping.', ['canmat', 'nice', 'taper', 'recur']),
  K(T3, 2, 'Eli after high school', 'Eli, 17, one episode at 16, treated with fluoxetine 20 mg and CBT.', [
    step('He has been well for 5 months. College starts in 3 months.', [['PHQ-9', '3'], ['Episodes', '1'], ['Grades', 'back to normal']], [
      ['-Stop now, so he can start college without tablets and side effects', 'Too early, and stopping just before a big change adds risk.'],
      ['+Continue to about a year after recovery, plan the handover', 'Youth guidance: a year past recovery. Then choose a calm term.'],
      ['-Double the dose for protection', 'He is in remission on 20 mg.'],
    ]),
    step('Month 8. First semester. He forgot a week of tablets.', [['Symptoms', 'none'], ['PHQ-9', '4']], [
      ['+Restart the same dose, set a phone alarm, book a call', 'Fluoxetine leaves slowly, so a missed week rarely causes symptoms.'],
      ['-Take seven tablets to catch up', 'Never.'],
      ['-Decide that he no longer needs it', 'A week without the drug proves little: it is still in his body.'],
    ]),
    step('Month 13. Quiet summer, a year well.', [['PHQ-9', '2'], ['Family', 'supportive']], [
      ['-Stop today and see him in a year', 'The months after stopping need visits.'],
      ['+Taper over weeks with CBT boosters and visits at 1, 2 and 3 months', 'Slow taper, support, and someone looking.'],
      ['-Continue for life, because depression in the teens always comes back', 'One episode, full recovery, good support.'],
    ]),
    step('Month 17. His mother calls: he is irritable and sleeps until noon.', [['PHQ-9', '11', 'high'], ['Two weeks', 'or more', 'high']], [
      ['-Tell her that this is college', 'He has gone from 2 to 11.'],
      ['-Speak only with his mother', 'He is 18 now. He speaks for himself, with her help if he agrees.'],
      ['+See him this week, ask about safety, restart what worked', 'Right. Early treatment shortens the episode.'],
    ]),
  ], 'In the young too: a year past recovery, a calm time to stop, and eyes on the months after.', ['aafp', 'glad2', 'canmat', 'taper']),
];

/* ───────────── 4. children and teenagers ───────────── */
const T4 = 'depression-youth';
const yo: Topic = {
  id: T4, name: 'Children and teenagers', short: 'Youth', pillar: 'mood', hue: 325, icon: 'Baby',
  oneLiner: 'A depressed teenager may look angry, absent or ill. Talk alone, involve the family, and see them often.',
  bigIdeas: [
    'Irritable mood counts as low mood in the young. Falling grades and lost friends are symptoms.',
    'Screen every year from 12 to 18. In teenagers a PHQ-9 cut-off of 11 separates best.',
    'Mild: active monitoring every 1 to 2 weeks for 6 to 8 weeks. Moderate or severe: therapy, a drug, or both.',
    'Fluoxetine from age 8, escitalopram from 12. Therapy with the drug works best and is safest.',
    'The boxed warning asks for visits, not for refusal: weekly for 4 weeks after starting or changing a dose.',
  ],
  tools: ['teen-visits', 'boxed-warning'],
  facts: [
    F('Words to know', '- PHQ-A: the PHQ-9 worded for ages 11 to 17, scored in the same bands.\n- Active monitoring: planned visits, support and safety checks without a drug or formal therapy.\n- Disruptive mood dysregulation disorder: constant irritability with severe outbursts about 3 times a week for 12 months, starting between 6 and 10.\n- Boxed warning: the strongest warning on a US drug label.\n- GLAD-PC: the North American guideline for depression at ages 10 to 21 in primary care.', ['aafp', 'msd-child', 'glad1']),
    F('How it looks by age', '- Young child: clingy, irritable, stomachaches, no joy in play, slipping back in skills.\n- School age: poor grades in a child who did well, withdrawing, fighting, headaches, “I’m stupid”.\n- Teen: irritable or empty, sleeping by day, dropping sport and friends, risk-taking, absence.\nThe same nine symptoms apply; irritability can replace sadness, and failure to gain weight counts.', ['msd-child', 'aafp']),
    F('How common', 'In a 2016 US survey about 5% of 12-year-olds and 17% of 17-year-olds reported a major depressive episode, and only about 40% were treated. Before puberty boys and girls are alike; after it girls are affected about twice as often. Three in four also have an anxiety disorder: [[anxiety-children]].', ['aafp', 'msd-child']),
    F('Screening', 'US: everyone from 12 to 18, yearly at the well visit. Under 12 the evidence is insufficient, so ask when there is a reason.\nIn 442 teens aged 13 to 17, PHQ-9 of 11 or more found 89.5% of cases and cleared 77.5% of others.', ['uspstf-y', 'glad1', 'teen9']),
    F('Alone, then together', 'See the teenager alone for part of every visit. Say first what stays private and what cannot: danger to self or others, and abuse. Then bring the parent in and let the teenager lead. State law decides consent and record access: check the rule and who can open the portal.\nAsk about bullying, online life, sleep, alcohol, cannabis, sexuality and gender, abuse, learning, and bipolar disorder in the family.', ['glad1', 'aafp', 'bipolar']),
    F('Match care to severity', '- Mild: visits or calls every 1 to 2 weeks for 6 to 8 weeks, with sleep, activity, school contact and a safety plan. Not lifted by then: start therapy.\n- Moderate or severe: CBT or IPT for adolescents (12 to 16 weekly sessions for IPT), fluoxetine or escitalopram, or both.\n- Psychotic, suicidal with a plan, or bipolar in question: child psychiatry now, not after a trial.', ['aafp', 'glad1', 'glad2']),
    F('TADS: which start is best', '439 teenagers, 12 weeks, share much improved:\n- Fluoxetine plus CBT: 71%\n- Fluoxetine: 61%\n- CBT: 43%\n- Placebo: 35%\nBy week 36: 86%, 81% and 81%. The drug brings the gain earlier; CBT adds safety. Suicidal events over 36 weeks: 8.4% with both, 14.7% with fluoxetine alone, 6.3% with CBT alone.', ['tads', 'tads36']),
    F('Doses', '- Fluoxetine, age 8 and up: label start 10 or 20 mg a day. A smaller child stays at 10 mg. Many pediatric clinics start at 5 to 10 mg. Usual 20 mg, maximum 60 mg.\n- Escitalopram, age 12 and up for depression: label 10 mg, step no sooner than 3 weeks, maximum 20 mg. Many start at 2.5 to 5 mg.\nGive each step at least 4 weeks unless there is harm. Follow weight and height on a drug. Other drugs are off-label in the US for depression in the young.', ['fluoxetine', 'escitalopram', 'chop'], { varies: true, updated: 'Label May 2026' }),
    F('The boxed warning in numbers', 'In 24 trials with 4,582 children, new suicidal thoughts or behavior were reported in about 4 of 100 on a drug and 2 of 100 on placebo. No one died. The label puts it at 14 extra per 1,000 under 18, 5 extra at 18 to 24, and fewer above 25. In the same kind of trials 11 more of 100 got better on a drug than on placebo.', ['escitalopram', 'box26', 'bridge']),
    F('Is the warning going away?', 'A review of December 9, 2026 asks the FDA to remove it, since prescribing fell without more therapy or closer visits. The FDA had not changed it by late December 2026. The UK went the other way in October 2026, with a boxed warning in every leaflet for all ages.', ['box26', 'mhra'], { varies: true, updated: 'December 2026' }),
    F('Visits after a start or a dose change', 'Weekly for 4 weeks, every 2 weeks for the next 4, then monthly. Some can be calls. Ask each time about new restlessness, agitation, sleeplessness, sudden anger, a sudden high, and thoughts of suicide. Tell the parents the same list.', ['chop', 'escitalopram']),
    F('If it fails, and how long if it works', 'After 8 weeks with little gain: check doses taken, sleep, bullying, substances and the diagnosis. TORDIA: a switch plus CBT helped 55%, a switch alone 41%. A second SSRI did as well as venlafaxine with fewer side effects.\nWhen it works, continue for about a year after recovery, then taper in a calm term. Adding relapse-prevention CBT to fluoxetine cut relapse at 78 weeks from 62% to 36%. Average drug effects in the young are small, so review whether it truly helps.', ['tordia', 'chop', 'aafp', 'hetrick']),
    F('School', 'A late start, fewer assignments, a named adult, a quiet room, and a stepwise return after absence. Ask for a 504 plan. Being at school part-time beats staying home until well. More: [[school-plan]].', ['aafp', 'glad1']),
  ],
  traps: [
    'Reading irritability as bad behavior, or as bipolar disorder without distinct highs.',
    'Starting an SSRI and booking the next visit in 6 weeks.',
    'Refusing an effective drug because of the box, with no therapy available either.',
    'Asking about mood and safety with a parent in the room.',
    'Promising full secrecy. Some things cannot stay private.',
    'Stopping after three good months in the middle of exams.',
  ],
};
const yoQ: Question[] = [
  Q(T4, 1, 'A 15-year-old has a PHQ-A of 8, goes to school, sees friends and has no thoughts of suicide. Symptoms began 3 weeks ago. Best plan?', ['Fluoxetine 20 mg', 'Recheck the score at next year’s well visit', 'Support, and visits every 1 to 2 weeks', 'Inpatient care', 'Escitalopram and CBT together'], 2, 'Mild depression is managed with active monitoring for 6 to 8 weeks. A drug or combination is for moderate or severe illness or when it does not lift. A year without contact is not monitoring.', ['aafp', 'glad1']),
  Q(T4, 2, 'Which drug is FDA-approved for depression in a 9-year-old?', ['Fluoxetine', 'Escitalopram', 'Sertraline', 'Venlafaxine', 'Bupropion'], 0, 'Fluoxetine is approved from age 8. Escitalopram is approved for depression from 12; its approval from age 7 is for generalized anxiety, which is the trap. The others have no pediatric depression approval.', ['fluoxetine', 'escitalopram']),
  Q(T4, 3, 'A mother has read the boxed warning. Which sentence is accurate?', ['It says that 4 in 100 children die on these drugs', 'It applies only under 12', 'It was withdrawn in 2026', 'New thoughts rose from about 2 to 4 in 100', 'It forbids these drugs before 18'], 3, 'The reports were of thoughts or behavior, about 4 of 100 against 2 of 100, with no deaths. The warning covers up to 24 years, is still on labels, and calls for monitoring, not refusal.', ['escitalopram', 'box26']),
  Q(T4, 4, 'In TADS at 12 weeks, which treatment helped the largest share of teenagers?', ['CBT alone', 'Fluoxetine alone', 'Placebo with visits', 'All equally', 'Fluoxetine with CBT'], 4, 'The combination helped 71%, fluoxetine 61%, CBT 43% and placebo 35%. By 36 weeks the groups drew close, so the main gain is speed, and suicidal events were fewer when CBT was included.', ['tads', 'tads36']),
  Q(T4, 5, 'You start fluoxetine 10 mg for a 13-year-old with moderate depression. When is the first follow-up?', ['Within 1 week', 'In 4 weeks', 'In 6 to 8 weeks', 'At the next refill', 'Only if she calls'], 0, 'Weekly contact for the first 4 weeks is the advised schedule, since agitation and new suicidal thoughts cluster early. The effect on mood takes 4 weeks or more, but safety cannot wait for it.', ['chop', 'escitalopram']),
  Q(T4, 6, 'A 16-year-old took fluoxetine 40 mg for 9 weeks, with every dose taken, and has not improved. Best next step?', ['Add risperidone', 'Switch to venlafaxine without therapy', 'Switch to a second SSRI and add CBT', 'Stop all treatment', 'Continue for 6 months more'], 2, 'In TORDIA a switch with CBT helped 55% against 41% for a switch alone. A second SSRI did as well as venlafaxine with less effect on blood pressure and skin.', ['tordia']),
  Q(T4, 7, 'A 10-year-old boy has been angry most of the time for two years, with big outbursts four times a week at home and school. No distinct highs. Which diagnosis fits best?', ['Bipolar I disorder in its childhood form', 'Prolonged grief disorder', 'Normal development', 'Disruptive mood dysregulation disorder', 'Hypomania'], 3, 'Constant irritability with outbursts at least 3 times a week for 12 months in two settings, starting between 6 and 10, is this disorder. Bipolar disorder needs distinct episodes of high mood and energy.', ['msd-child']),
];
const yoCards = C(T4, [
  ['Screening age for depression (US)', 'Every year from 12 to 18. Under 12: insufficient evidence.'],
  ['Best PHQ-9 cut-off in teenagers', '11 or more: sensitivity 89.5%, specificity 77.5%.'],
  ['Mood symptom that can replace sadness in the young', 'Irritability.'],
  ['Active monitoring', 'Support and visits every 1 to 2 weeks for 6 to 8 weeks, for mild depression.'],
  ['Fluoxetine in youth depression', 'From age 8. Start 10 mg (10 or 20 on the label), usual 20, maximum 60 mg.'],
  ['Escitalopram in youth depression', 'From age 12. Label start 10 mg, step at 3 weeks or more, maximum 20 mg.'],
  ['Boxed warning numbers', 'About 4 of 100 on a drug, 2 of 100 on placebo. Thoughts or behavior; no deaths.'],
  ['Visits after starting', 'Weekly for 4 weeks, every 2 weeks for 4 weeks, then monthly.'],
  ['TADS at 12 weeks', 'Both 71%, fluoxetine 61%, CBT 43%, placebo 35%.'],
  ['How long to continue in youth', 'About a year after recovery.'],
]);
const yoCases: CaseFile[] = [
  K(T4, 1, 'Maya stops swimming', 'Maya, 14, swimmer, well visit in Wellington. Her father says she is “rude and lazy”.', [
    step('Her PHQ-A is back before you enter.', [['PHQ-A', '16', 'high'], ['Item 9', '1', 'high'], ['Grades', 'A to C', 'low'], ['Sleep', '2 am to 11 am']], [
      ['-Ask her about item 9 with her father present', 'She will say no.'],
      ['+See her alone, explain privacy and its limits, ask directly', 'Right. The question comes today.'],
      ['-Treat her sleep with an earlier bedtime and see her again in a year', 'The score is moderately severe.'],
    ]),
    step('Alone: passing thoughts of not waking up, no plan, never tried. A group chat is mocking her.', [['Past highs', 'none'], ['Family', 'aunt with depression'], ['Substances', 'none']], [
      ['+Safety plan with her and her father, therapy referral, offer fluoxetine 10 mg', 'Moderate to severe: treat now. Tell her first what you will share.'],
      ['-Tell the father everything she said, word for word, as he has a right to it all', 'Share what safety needs, after telling her.'],
      ['-Active monitoring for 8 weeks', 'That is for mild depression.'],
    ]),
    step('Week 1, phone.', [['Restless', 'a little'], ['New thoughts', 'no'], ['Doses', '7 of 7']], [
      ['-Next contact in 6 weeks, when the drug has had time', 'Weeks 1 to 4 need weekly contact.'],
      ['-Stop the drug for mild restlessness', 'Mild and brief. Watch it.'],
      ['+Keep 10 mg, call in a week, involve the school', 'The bullying is a cause you can act on.'],
    ]),
    step('Week 5. CBT has started.', [['PHQ-A', '13', 'high'], ['Change', '19%'], ['Side effects', 'none']], [
      ['+Go to 20 mg and see weekly again', 'Four weeks at 10 mg, tolerated, too little gain. A dose change restarts the watch.'],
      ['-Change to venlafaxine, which has a second action', 'Not approved in the young, and more harm in trials.'],
      ['-Wait until week 12', 'She can have more help now.'],
    ]),
    step('Week 14.', [['PHQ-A', '4'], ['Swimming', 'twice a week'], ['Grades', 'B']], [
      ['-Stop the drug: she is well', 'Relapse is likely this early.'],
      ['+Continue for about a year, with CBT', 'Adding CBT for relapse cut it from 62% to 36% in one trial.'],
      ['-Stop CBT and keep only the drug', 'Therapy adds both safety and staying power.'],
    ]),
  ], '“Rude and lazy” was depression with bullying. Weekly contact made the drug safe to use.', ['aafp', 'chop', 'tads36', 'glad1']),
  K(T4, 2, 'Noah, 9, and the stomachaches', 'Noah, 9, third visit for stomach pain. Lives with his grandmother since spring.', [
    step('The examination and tests are normal.', [['Weight', 'flat for 5 months', 'low'], ['School', '14 days missed', 'high'], ['Mood', '“bored”']], [
      ['-Order an endoscopy and a food diary before you ask about anything else', 'Nothing points to the gut. Three normal visits point elsewhere.'],
      ['+Ask about play, friends, sleep, worries and the move', 'Children of this age describe the body, not the mood.'],
      ['-Tell him that nothing is wrong', 'The pain is real, and something is wrong.'],
    ]),
    step('He cries most evenings, no longer plays soccer, and says he is stupid. Five weeks now.', [['Symptoms', '6 of 9', 'high'], ['Safety', 'no thoughts of death'], ['Mother', 'in hospital, unwell']], [
      ['+Therapy with his grandmother, a school plan', 'At 9, therapy and the family come first.'],
      ['-Escitalopram 10 mg', 'Not approved for depression before 12.'],
      ['-Diagnose bipolar disorder', 'No distinct highs.'],
    ]),
    step('Week 8 of therapy. Little change.', [['School', '10 days missed', 'high'], ['Weight', '24 kg'], ['Sleep', 'poor']], [
      ['-Stop therapy, it failed', 'Keep it and add.'],
      ['-Fluoxetine 40 mg, as 8 weeks have already been lost', 'Far too high a start for 24 kg.'],
      ['+Add fluoxetine 5 to 10 mg, weekly contact for 4 weeks', 'Approved from 8. A small child often stays at 10 mg.'],
    ]),
    step('Month 5.', [['School', '1 day missed'], ['Soccer', 'back on the team'], ['Weight', '+2.1 kg']], [
      ['+Continue, plot weight and height, plan for a year', 'Fluoxetine can slow weight gain, so keep plotting.'],
      ['-Raise to 20 mg as routine', 'He is well at 10 mg.'],
      ['-Stop visits and let his grandmother call if needed later', 'The mother’s illness goes on, and so does his risk.'],
    ]),
  ], 'In a child, look for depression in stomachaches, lost play and missed school.', ['msd-child', 'fluoxetine', 'chop', 'aafp']),
];

/* ───────────── 5. asking and planning for safety ───────────── */
const T5 = 'mood-safety';
const sf: Topic = {
  id: T5, name: 'Asking about suicide and making a plan', short: 'Safety', pillar: 'mood', hue: 350, icon: 'Shield',
  oneLiner: 'Ask in plain words, listen, make a plan together, and call back within two days.',
  bigIdeas: [
    'Asking does not plant the idea. Trials and reviews agree.',
    'Use the word “suicide”. Vague questions get vague answers.',
    'A yes is the start of a conversation: how recent, how strong, any plan, any intent, what holds the person here.',
    'A safety plan has six parts, takes 20 to 45 minutes and belongs to the person. It is not a promise.',
    'The weeks after a crisis or a hospital stay carry the highest risk. That is when to call.',
    'US help line: 988 by call, text or chat, day and night.',
  ],
  tools: ['ask-directly', 'safety-plan', 'level-of-care'],
  facts: [
    F('Words to know', '- Suicidal ideation: thoughts of ending one’s life. Passive: wishing to be dead. Active: thinking of doing it.\n- Intent: the wish to act on the thoughts.\n- Warning sign: a change now, over hours to weeks.\n- Risk factor: something in the background that raises the lifetime chance.\n- Protective factor: something that holds a person here.\n- Safety plan: the person’s own written steps for a crisis.\nSay “died by suicide” and “suicide attempt”, not “committed” or “failed”.', ['nimhfaq', 'cssrs', 'plan']),
    F('Asking does not cause it', 'In a trial in US high schools, students asked about suicide were no more likely to report such thoughts two days later than those not asked (4.7% and 3.9%). Students with depression who were asked felt less distressed. NIMH says the same of the studies as a whole.', ['gould', 'nimh5']),
    F('How to ask', 'Alone, seated, phone away. Name what you see, then ask: “With all this going on, have you had thoughts of suicide?” Wait. Thank the person for telling you.\nThen: when, how often, how strong; any plan; any wish to act on it; any attempt before; what has kept you safe. Stay calm and curious, and do not argue or promise secrecy.', ['nimh5', 'bssa']),
    F('Screening tools', '- ASQ: four yes-or-no questions, and a fifth about right now if any is yes. In 524 young emergency patients it had 96.9% sensitivity and 87.6% specificity.\n- C-SSRS screen: grades thoughts from a wish to be dead up to intent with a plan. The top two levels carry the highest odds of an attempt.\nA screen finds people to talk to. No score predicts who will die, so none replaces the talk.', ['asq', 'cssrs']),
    F('Who to screen', 'American Academy of Pediatrics: everyone from 12; ages 8 to 11 when there is a reason; under 8 only an assessment if there are signs. At least once a year, at most once a month. The US Preventive Services Task Force finds the evidence insufficient for universal suicide screening at any age, and supports depression screening.', ['aap', 'uspstf-y', 'uspstf-a'], { varies: true }),
    F('Warning signs: act now', 'Talk of wanting to die or of being a burden; making a plan; saying goodbye or giving things away; no reason to live; more alcohol or drugs; agitation, rage or no sleep; pulling away.', ['nimhfaq']),
    F('Risk and protective factors', '- Raise risk: an earlier attempt, depression and other mental illness, substance use, chronic pain, suicide in the family, violence or abuse, firearms at home, recent discharge.\n- Hold people here: contact with family, friends and community, reasons to live, treatment that continues, skills for bad hours, a safer home.\nRisk factors tell you whom to ask. They cannot tell you who is safe.', ['nimhfaq', 'chung']),
    F('The six parts of a safety plan', '1. My warning signs.\n2. Things I can do on my own.\n3. People and places that take my mind off it.\n4. People I can ask for help.\n5. Professionals and crisis lines.\n6. Making my home safer.\nThe person’s own words, on paper and phone. Start at the top and move down when a step is not enough; in danger go straight to 5.', ['plan']),
    F('Does it work?', 'In nine US veterans’ emergency departments, a safety plan plus at least two calls went with fewer people showing suicidal behavior over 6 months: 3.0% against 5.3% (odds ratio 0.56, 0.33 to 0.95), and twice the odds of getting to a mental health visit. It was a comparison of hospitals, not a randomized trial. A “no-suicide contract” has no evidence behind it.', ['stanley', 'plan']),
    F('A safer home', 'Many crises are short. Distance and time between a person and danger save lives. Ask everyone at risk, and every parent: “How can we make the home safer until this passes?” Agree on who does what today, with a trusted adult in charge, and check by phone. For children and teens do this with the parent.', ['plan', 'bssa', 'asqpath']),
    F('Where to care for the person', '- Emergency now: thoughts at this moment with intent or a plan, a recent attempt, psychosis, or no one able to keep the person safe. Do not leave them alone. Call 911, or go together.\n- Same day to 72 hours: active thoughts without intent, support at home, and a plan that is made. Mental health visit ideally within 72 hours.\n- Clinic follow-up: passing thoughts, no plan or intent, good support. Safety plan, visit in 3 days, treat the illness.', ['asqpath', 'bssa', 'nimhfaq']),
    F('988', 'Call or text 988, or chat on its website. Free and confidential. Press 1 for veterans, 2 for Spanish (or text AYUDA), 3 for LGBTQ+ youth (or text PRIDE). The number replaced the older National Suicide Prevention Lifeline name in 2022. The option for LGBTQ+ youth was closed in July 2025 and restored on September 30, 2026; its long-term funding was not settled.', ['988', 'kff'], { updated: 'Restored Sept 2026' }),
    F('After the crisis', 'Risk stays high for months: in 100 studies the suicide rate after psychiatric discharge was highest in the first 3 months. So: call within 48 hours, see within 3 days to a week, and keep short friendly contacts going. Go over the plan each time. Watch the first 4 weeks after an antidepressant starts, changes or stops.', ['chung', 'bssa', 'asqpath', 'canmat']),
  ],
  traps: [
    'Asking “You’re not thinking of anything silly, are you?” It asks for a no.',
    'Asking a teenager in front of a parent.',
    'Accepting a signed promise as a safety plan.',
    'Reading a low PHQ-9 total as safe when item 9 is above 0.',
    'Sending the person home with a phone number and no call back.',
    'Using the old lifeline name. It is 988.',
  ],
};
const sfQ: Question[] = [
  Q(T5, 1, 'A colleague avoids asking a depressed 17-year-old about suicide, afraid of giving her the idea. Which answer fits the evidence?', ['Ask only if she brings it up herself', 'Ask her mother in place of her', 'Ask: it does not raise suicidal thoughts', 'Wait for a psychiatrist to do it', 'Ask only after an antidepressant is started'], 2, 'In a school trial those asked were no more likely to report such thoughts, and depressed students felt better for it. Waiting or asking a parent leaves the risk unseen.', ['gould', 'nimh5']),
  Q(T5, 2, 'Which question is best?', ['You wouldn’t hurt yourself, would you?', 'Have you had thoughts of suicide?', 'Are you safe?', 'Things aren’t that bad, are they?', 'Do you promise to call me first?'], 1, 'It is direct, neutral and open to a yes. The first and fourth ask for a no, “safe” is vague, and a promise is not an assessment.', ['nimh5', 'bssa']),
  Q(T5, 3, 'A 15-year-old answers yes to one of the first four ASQ questions and no to the fifth, about right now. What next?', ['A brief safety assessment today', 'An ambulance at once', 'Nothing, as the fifth was no', 'A repeat in one year', 'A blood test'], 0, 'This is a non-acute positive screen: a brief assessment the same day decides the next step. A yes to the fifth question would need urgent full evaluation. No positive screen is filed and forgotten.', ['asqpath']),
  Q(T5, 4, 'Which part comes first in a safety plan?', ['The number of the emergency department', 'Making the home safer', 'Calling a friend for help', 'My own warning signs', 'A signed promise'], 3, 'The plan starts with noticing the crisis early, then things to do alone, then people, then professionals, then the home. A promise is not part of it and has no evidence.', ['plan']),
  Q(T5, 5, 'When is the suicide rate highest after discharge from a psychiatric hospital?', ['After one year', 'It does not change', 'In the first 3 months', 'After 5 years', 'Only during the stay'], 2, 'It is highest in the first 3 months and stays raised for years. That is why calls and visits belong in the first days, not at a routine 6-week slot.', ['chung']),
  Q(T5, 6, 'A 50-year-old man has thoughts of suicide now, intends to act tonight, and lives alone. Best step?', ['A visit in 72 hours', 'A new antidepressant and a call next week', 'A safety plan by e-mail', 'Ask his neighbor to look in', 'Stay with him and arrange emergency care now'], 4, 'Present intent with a time and no one at home is an emergency. He is not left alone. The other steps suit lower levels of risk or come later.', ['asqpath', 'nimhfaq']),
  Q(T5, 7, 'A gay 18-year-old in Orlando asks whether 988 still has a line for him (December 2026). What is right?', ['No, it closed for good in 2025', 'Yes: press 3, or text PRIDE', 'Only through his doctor', 'Only on weekdays', 'Yes, but there is a fee'], 1, 'It was closed in July 2025 and restored on September 30, 2026. 988 is free and open to anyone, by call, text or chat.', ['988', 'kff']),
];
const sfCards = C(T5, [
  ['Does asking about suicide cause it?', 'No. Trials and reviews find no increase in thoughts or behavior.'],
  ['A direct question', '“Have you had thoughts of suicide?”'],
  ['ASQ', 'Four yes-or-no questions; any yes leads to a fifth about right now.'],
  ['Warning sign and risk factor', 'Warning sign: a change now. Risk factor: background that raises the lifetime chance.'],
  ['Six parts of a safety plan', 'Warning signs; things to do alone; distracting people and places; people who help; professionals and 988; a safer home.'],
  ['No-suicide contract', 'No evidence. Make a safety plan instead.'],
  ['Needs emergency care now', 'Thoughts now with intent or a plan, a recent attempt, psychosis, or no one to keep the person safe.'],
  ['Follow-up after a positive screen', 'Call within 48 hours, visit in 3 days, mental health visit ideally within 72 hours.'],
  ['988', 'US crisis line by call, text or chat. Press 1 veterans, 2 Spanish, 3 LGBTQ+ youth.'],
]);
const sfCases: CaseFile[] = [
  K(T5, 1, 'Asthma check, second question', 'Tariq, 16, comes for an asthma refill in October with his mother.', [
    step('His screening form is positive.', [['PHQ-A', '12', 'high'], ['Item 9', '1', 'high'], ['Asthma', 'well controlled']], [
      ['-Refill the inhaler and mail a leaflet', 'The form asked, and he answered. Someone has to respond today.'],
      ['+Ask his mother to step out, then ask him directly', 'Alone first, with the limits of privacy explained.'],
      ['-Ask him with his mother there to save time', 'Most teenagers will say no.'],
    ]),
    step('“Sometimes I think everyone would be better off.” Last time was Sunday. No plan, no intent, no attempt before.', [['Right now', 'no thoughts'], ['Holds him here', 'little sister, football']], [
      ['+Thank him, make a safety plan, bring his mother in with his consent', 'Six parts, his words, and a parent who knows her role.'],
      ['-Tell him he has everything to live for', 'It closes the talk.'],
      ['-Have him sign a promise, then let him go home with the refill', 'A promise is not a plan.'],
    ]),
    step('His mother asks what she should do tonight.', [['Home', 'mother, sister, uncle']], [
      ['-“Watch him every minute and take his phone away for the month.”', 'His phone is how he reaches friends and 988.'],
      ['+“Make the home safer today, and know his signs.”', 'Concrete, shared, and checked by your call.'],
      ['-“Nothing. He said he has no plan.”', 'Risk changes from day to day.'],
    ]),
    step('Two days later.', [['Call', 'answered'], ['Mood', 'the same'], ['Therapy', 'visit in 6 days']], [
      ['-Cancel your visit, as therapy is arranged', 'The gap before therapy is the risky part.'],
      ['+Keep your own visit this week and go over the plan', 'You bridge the gap.'],
      ['-Start two drugs by phone', 'No drug decision before you see him.'],
    ]),
    step('Month 4, in therapy.', [['PHQ-A', '5'], ['Item 9', '0'], ['Football', 'back']], [
      ['-Never mention it again, so as not to remind him', 'Asking does no harm. Silence does.'],
      ['+Ask again, and renew the plan with him', 'Known risk is looked at each visit.'],
      ['-End his therapy today', 'He finishes the course first.'],
    ]),
  ], 'A refill visit became the visit that mattered. Ask alone, plan together, call back.', ['asqpath', 'bssa', 'plan', 'aap']),
  K(T5, 2, 'Home from the hospital', 'Walter, 61, veteran, divorced, comes home after 9 days on a psychiatric ward.', [
    step('Friday. The discharge letter arrives. The first appointment is in 5 weeks.', [['Diagnosis', 'severe depression'], ['Lives', 'alone'], ['New drug', 'sertraline 100 mg']], [
      ['-Wait for the appointment', 'Five weeks covers much of the time of highest risk.'],
      ['+Call him today and see him early next week', 'The first days matter most.'],
      ['-Ask the front desk to send a reminder card for the visit in 5 weeks', 'A card about week 5 does not help in week 1.'],
    ]),
    step('He answers. “It is quiet here.” Thoughts are weaker than before, with no intent.', [['Safety plan', 'in a drawer'], ['Alcohol', 'none for 12 days']], [
      ['+Read the plan together, step by step, and renew it', 'A plan in a drawer does not work. He picks new people for part 3.'],
      ['-Tell him to try and be more positive about being home again', 'Kind, and of no use at 2 am.'],
      ['-Send an ambulance', 'Weaker thoughts, no intent, a plan and contact: not an emergency today.'],
    ]),
    step('Week 2 visit. His brother has taken charge of making the home safer.', [['PHQ-9', '15', 'high'], ['Item 9', '1', 'high'], ['Doses', 'all taken']], [
      ['-Stop asking, since it upsets him', 'He said it helps to be asked.'],
      ['-Discharge him to the specialist', 'They have not met him yet.'],
      ['+Weekly contact, veterans’ peer group, 988 then 1', 'Company, a routine, and a line with people who served.'],
    ]),
    step('Month 3.', [['PHQ-9', '8'], ['Item 9', '0'], ['Work', '2 days a week']], [
      ['+Keep monthly visits through the first year', 'The rate falls slowly after three months and stays above average for years.'],
      ['-Stop the drug, since he is better', 'He has a response, not remission.'],
      ['-No more talk of safety, now that item 9 is 0', 'Ask at each visit. It takes one minute.'],
    ]),
  ], 'The day of discharge starts the riskiest months. Call first, and keep calling.', ['chung', 'stanley', 'plan', '988']),
];

export const DOMAIN: Domain = {
  sources,
  topics: [dx, tx, co, yo, sf],
  questions: [...dxQ, ...txQ, ...coQ, ...yoQ, ...sfQ],
  flashcards: [...dxCards, ...txCards, ...coCards, ...yoCards, ...sfCards],
  cases: [...dxCases, ...txCases, ...coCases, ...yoCases, ...sfCases],
  notConfirmed: [
    'DSM-5-TR is not open. Its criteria are taken from the MSD Manual and the VA/DoD guideline.',
    'The drug tables in the CANMAT 2023 guideline are pictures. Start doses and maximums come from labels and a VA table of 2020.',
    'GLAD-PC part II (2018) was read as an abstract. Its monitoring interval comes from an AAFP review, the visit schedule and low start doses from the Children’s Hospital of Philadelphia pathway. No newer GLAD-PC version was found.',
    'STAR*D, ANTLER, TADS, TORDIA, IMPACT, ESCAPE-TRD, SAINT and the meta-analyses were read as abstracts, except the STAR*D reanalysis.',
    'The chance of another episode (at least 50% after one, about 80% after two) comes from a review of older clinic groups.',
    'Use of esketamine without an oral drug and the 2-hour watch were read in the patient section of the 2026 label. The dose schedule was not readable and is left out.',
    'Advice on part-time work and school, and the follow-up visits at 1, 3, 6 and 12 months, is common practice, not taken from one trial or guideline table.',
    'The three levels of care follow the NIMH pathway for young outpatients. Using them for adults is our reading of the same rules.',
    'The weights in the drug-matching tool and the balance tool are our own, set for teaching.',
    'In the relapse curve, the effect of each earlier episode and of stopping before 6 months is a teaching assumption around the trial averages.',
  ],
};
