import type { CaseFile, CaseStep, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Anxiety, panic, sleep and stress.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `ax-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `ax-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `ax-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
/** A case step. The first letter of a choice marks it: "+" correct, "-" not. */
const step = (prompt: string, rows: D[], choices: [string, string][]): CaseStep => ({
  prompt, ...(rows.length ? { data: rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) })) } : {}),
  choices: choices.map(([t, feedback]) => ({ text: t.slice(1), feedback, ...(t[0] === '+' ? { correct: true } : {}) })),
});
const K = (topic: string, n: number, title: string, setting: string, steps: CaseStep[], takeaway: string, src: string[]): CaseFile => ({ id: `case-${topic}-${n}`, topic, title, setting, steps, takeaway, src: src.map((s) => `ax-${s}`) });

const sources: Source[] = [
  S('gad', 'Merck Manual Professional. Generalized anxiety disorder (DSM-5-TR criteria)', 2026, 'https://www.merckmanuals.com/professional/psychiatric-disorders/anxiety-and-trauma-and-stressor-related-disorders/generalized-anxiety-disorder', 'secondary source for DSM-5-TR, which is closed'),
  S('gad-kid', 'Merck Manual Professional. Generalized anxiety disorder in children and adolescents', 2026, 'https://www.merckmanuals.com/professional/pediatrics/mental-disorders-in-children-and-adolescents/generalized-anxiety-disorder-in-children-and-adolescents', 'secondary source for DSM-5-TR, which is closed'),
  S('agora', 'Merck Manual Professional. Agoraphobia', 2026, 'https://www.merckmanuals.com/professional/psychiatric-disorders/anxiety-and-trauma-and-stressor-related-disorders/agoraphobia', 'secondary source for DSM-5-TR, which is closed'),
  S('panic', 'Merck Manual Professional. Panic attacks and panic disorder', 2026, 'https://www.merckmanuals.com/professional/psychiatric-disorders/anxiety-and-trauma-and-stressor-related-disorders/panic-attacks-and-panic-disorder', 'secondary source for DSM-5-TR, which is closed'),
  S('mimic', 'Merck Manual. Overview of anxiety disorders: medical conditions and drugs that cause anxiety', 2026, 'https://merckmanuals.com/home/mental-health-disorders/anxiety-and-trauma-and-stressor-related-disorders/overview-of-anxiety-disorders'),
  S('sep', 'DSM-5 diagnoses specific to children: table of anxiety and related disorders. BMC Psychiatry 2014', 2014, 'https://bmcpsychiatry.biomedcentral.com/articles/10.1186/1471-244X-14-S1-S1/tables/32', 'table only'),
  S('jama22', 'Szuhany KL, Simon NM. Anxiety disorders: a review. JAMA 2022', 2022, 'https://doi.org/10.1001/jama.2022.22744', 'abstract only'),
  S('gad7', 'Spitzer RL and others. A brief measure for assessing generalized anxiety disorder: the GAD-7. Arch Intern Med 2006', 2006, 'https://doi.org/10.1001/archinte.166.10.1092', 'abstract only'),
  S('gad7ma', 'Plummer F and others. Screening for anxiety disorders with the GAD-7 and GAD-2: meta-analysis. Gen Hosp Psychiatry 2016', 2016, 'https://doi.org/10.1016/j.genhosppsych.2015.11.005', 'abstract only'),
  S('gad7-25', 'Park SH, Park SK. Updated meta-analysis of the GAD-7 and GAD-2. J Affect Disord 2025', 2025, 'https://doi.org/10.1016/j.jad.2025.119913', 'abstract only'),
  S('mcid', 'Toussaint A and others. Sensitivity to change and minimal clinically important difference of the GAD-7. J Affect Disord 2020', 2020, 'https://doi.org/10.1016/j.jad.2020.01.032', 'abstract only; measured in a depression trial'),
  S('teen7', 'Mossman SA and others. The GAD-7 in adolescents with generalized anxiety disorder. Ann Clin Psychiatry 2017', 2017, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5765270'),
  S('uspstf', 'US Preventive Services Task Force. Screening for anxiety disorders in adults: evidence summary and recommendation', 2023, 'https://uspstf.ahrq.gov/uspstf/document/final-evidence-summary/anxiety-adults-screening'),
  S('uspstf-kid', 'US Preventive Services Task Force. Screening for anxiety in children and adolescents', 2022, 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/screening-anxiety-children-adolescents'),
  S('nice', 'NICE. Generalised anxiety disorder and panic disorder in adults: management (CG113)', 2020, 'https://nice.org.uk/guidance/cg113/chapter/1-guidance'),
  S('who', 'WHO mhGAP recommendations for generalized anxiety disorder and panic disorder. World Psychiatry 2024', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10785994/'),
  S('nma', 'Guaiana G and others. Pharmacological treatments in panic disorder in adults: network meta-analysis. Cochrane Database Syst Rev 2023', 2023, 'https://doi.org/10.1002/14651858.CD012729.pub3', 'abstract only'),
  S('relapse', 'Batelaan NM and others. Risk of relapse after antidepressant discontinuation in anxiety disorders, OCD and PTSD. BMJ 2017', 2017, 'https://doi.org/10.1136/bmj.j3927', 'abstract only'),
  S('cbt', 'Carpenter JK and others. CBT for anxiety and related disorders: placebo-controlled trials. Depress Anxiety 2018', 2018, 'https://doi.org/10.1002/da.22728', 'abstract only'),
  S('cbt-long', 'van Dis EAM and others. Long-term outcomes of CBT for anxiety-related disorders. JAMA Psychiatry 2020', 2020, 'https://doi.org/10.1001/jamapsychiatry.2019.3986', 'abstract only'),
  S('slee', 'Slee A and others. Pharmacological treatments for generalised anxiety disorder: network meta-analysis. Lancet 2019', 2019, 'https://doi.org/10.1016/S0140-6736(18)31793-8', 'abstract only'),
  S('expose', 'Craske MG and others. Maximizing exposure therapy: an inhibitory learning approach. Behav Res Ther 2014', 2014, 'https://doi.org/10.1016/j.brat.2014.04.006', 'abstract only'),
  S('escit', 'Lexapro (escitalopram) prescribing information, FDA', 2023, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/021365s041lbl.pdf'),
  S('sert', 'Zoloft (sertraline) prescribing information, FDA', 2023, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/019839s108%2C20990s062lbl.pdf'),
  S('dulox', 'Duloxetine delayed-release capsules label. DailyMed', 2020, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=903cdf86-c319-1d65-e053-2995a90ac6b7', 'repackager copy of the label, 2020'),
  S('dulox-kid', 'Strawn JR and others. Duloxetine for children and adolescents with generalized anxiety disorder. J Am Acad Child Adolesc Psychiatry 2015', 2015, 'https://doi.org/10.1016/j.jaac.2015.01.008', 'abstract only'),
  S('escit-kid', 'Strawn JR and others. Escitalopram in children and adolescents with generalized anxiety disorder. J Child Adolesc Psychopharmacol 2023', 2023, 'https://doi.org/10.1089/cap.2023.0004', 'abstract only'),
  S('buspi', 'Buspirone tablets label. DailyMed', 2026, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ef90af23-d97e-4094-971b-1d8114218b10'),
  S('hydrox', 'Hydroxyzine hydrochloride tablets label, FDA', 2014, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2014/088617Orig1s043%2C088618Orig1s043%2C088619Orig1s044lbl.pdf', '2014 version'),
  S('propr', 'Steenen SA and others. Propranolol for the treatment of anxiety disorders. J Psychopharmacol 2016', 2016, 'https://doi.org/10.1177/0269881115612236', 'abstract only'),
  S('benzo', 'FDA. Boxed Warning updated to improve safe use of benzodiazepines', 2020, 'https://www.fda.gov/drugs/drug-safety-and-availability/fda-requiring-boxed-warning-updated-improve-safe-use-benzodiazepine-drug-class'),
  S('breath', 'Fincham GW and others. Effect of breathwork on stress and mental health: meta-analysis. Sci Rep 2023', 2023, 'https://doi.org/10.1038/s41598-022-27247-y', 'abstract only'),
  S('sigh', 'Balban MY and others. Brief structured respiration practices enhance mood. Cell Rep Med 2023', 2023, 'https://doi.org/10.1016/j.xcrm.2022.100895', 'abstract only'),
  S('cams', 'Walkup JT and others. CBT, sertraline, or a combination in childhood anxiety (CAMS). N Engl J Med 2008', 2008, 'https://doi.org/10.1056/NEJMoa0804633', 'abstract only'),
  S('camels6', 'Ginsburg GS and others. Naturalistic follow-up of youths treated for pediatric anxiety disorders. JAMA Psychiatry 2014', 2014, 'https://doi.org/10.1001/jamapsychiatry.2013.4186', 'abstract only'),
  S('camels4', 'Ginsburg GS and others. Results from CAMELS: primary anxiety outcomes. J Am Acad Child Adolesc Psychiatry 2018', 2018, 'https://doi.org/10.1016/j.jaac.2018.03.017', 'abstract only'),
  S('space', 'Lebowitz ER and others. Parent-based treatment as efficacious as CBT for childhood anxiety (SPACE). J Am Acad Child Adolesc Psychiatry 2020', 2020, 'https://doi.org/10.1016/j.jaac.2019.02.014', 'abstract only'),
  S('afp22', 'Anxiety disorders in children and adolescents. Am Fam Physician 2022', 2022, 'https://www.aafp.org/pubs/afp/issues/2022/1200/anxiety-disorders-children-adolescents.pdf'),
  S('aacap', 'Walter HJ and others. AACAP clinical practice guideline: children and adolescents with anxiety disorders. 2020', 2020, 'https://doi.org/10.1016/j.jaac.2020.05.005', 'abstract only'),
  S('pedrx', 'Review of treatment of pediatric anxiety disorders with doses used in trials (PMC6526964)', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6526964'),
  S('refuse', 'Pharmacological and psychosocial treatment of school refusal: systematic review (PMC6909768)', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6909768'),
  S('refuse03', 'Fremont WP. School refusal in children and adolescents. Am Fam Physician 2003', 2003, 'https://www.aafp.org/pubs/afp/issues/2003/1015/p1555.pdf'),
  S('avoid', 'Merck Manual Professional. School avoidance', 2026, 'https://www.merckmanuals.com/professional/pediatrics/behavioral-concerns-and-problems-in-children/school-avoidance'),
  S('accom', 'Family accommodation in childhood anxiety and OCD: review (PMC4896065)', 2016, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4896065'),
  S('mute', 'Selective mutism: scoping review of diagnosis and treatment studies (PMC10533577)', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10533577/'),
  S('eins', 'Riemann D and others. The European Insomnia Guideline: 2023 update. J Sleep Res 2023', 2023, 'https://pure.knaw.nl/ws/files/1187620035/Riemann2023.pdf'),
  S('trauer', 'Trauer JM and others. Cognitive behavioral therapy for chronic insomnia. Ann Intern Med 2015', 2015, 'https://doi.org/10.7326/M14-2841', 'abstract only'),
  S('aasm21', 'Edinger JD and others. Behavioral and psychological treatments for chronic insomnia: AASM systematic review. J Clin Sleep Med 2021', 2021, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7853211'),
  S('spiel', 'Spielman AJ and others. Sleep restriction therapy (chapter, University of Pennsylvania copy)', 2011, 'https://www.med.upenn.edu/cbti/assets/user-content/documents/BTSD%20Spielman%20Chapter%20on%20SRT.pdf'),
  S('habit', 'Nurse-delivered sleep restriction therapy in primary care (HABIT trial report)', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11367301/'),
  S('aasm17', 'Sateia MJ and others. AASM guideline: pharmacologic treatment of chronic insomnia in adults. J Clin Sleep Med 2017', 2017, 'https://doi.org/10.5664/jcsm.6470', 'abstract only'),
  S('zolp', 'Zolpidem tartrate tablets label. DailyMed', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=91511d2f-7066-49a0-90ea-2940d955c85e'),
  S('zbox', 'FDA. Boxed warning for sleepwalking injuries with eszopiclone, zaleplon and zolpidem', 2019, 'https://www.fda.gov/drugs/drug-safety-and-availability/fda-adds-boxed-warning-risk-serious-injuries-caused-sleepwalking-certain-prescription-insomnia'),
  S('darid', 'Quviviq (daridorexant) prescribing information, FDA', 2023, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/214985s004lbl.pdf'),
  S('doxe', 'Silenor (doxepin 3 and 6 mg) label. DailyMed', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1bec1223-5239-4eb6-a9e8-62444106d2c0'),
  S('hours', 'Paruthi S and others. Recommended amount of sleep for pediatric populations: AASM consensus. J Clin Sleep Med 2016', 2016, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4877308'),
  S('melat', 'AASM health advisory: melatonin use in children and adolescents', 2022, 'https://aasm.org/advocacy/position-statements/melatonin-use-in-children-and-adolescents-health-advisory/'),
  S('cafda', 'FDA. Spilling the beans: how much caffeine is too much?', 2024, 'https://www.fda.gov/consumers/consumer-updates/spilling-beans-how-much-caffeine-too-much'),
  S('cafpk', 'Review of caffeine pharmacokinetics and effects (PMC10930107)', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10930107/'),
  S('cafpill', 'Abernethy DR, Todd EL. Impairment of caffeine clearance by low-dose oral contraceptives. Eur J Clin Pharmacol 1985', 1985, 'https://doi.org/10.1007/BF00544361', 'abstract only'),
  S('cafpreg', 'Knutti R and others. The effect of pregnancy on the pharmacokinetics of caffeine. Arch Toxicol Suppl 1982', 1982, 'https://doi.org/10.1007/978-3-642-68511-8_33', 'abstract only'),
  S('cafrct', 'Gardiner C and others. Dose and timing effects of caffeine on subsequent sleep: crossover trial. Sleep 2025', 2025, 'https://doi.org/10.1093/sleep/zsae230', 'abstract only; 23 young men'),
  S('cafma', 'Gardiner C and others. The effect of caffeine on subsequent sleep: meta-analysis. Sleep Med Rev 2023', 2023, 'https://doi.org/10.1016/j.smrv.2023.101764', 'abstract only'),
  S('twop', 'Borbély A. The two-process model of sleep regulation: beginnings and outlook. J Sleep Res 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9540767'),
];

/* ───────────── 1. finding anxiety disorders ───────────── */
const dx: Topic = {
  id: 'anxiety-diagnosis', name: 'Worry that lasts: finding anxiety disorders', short: 'Finding it', pillar: 'mood', hue: 262, icon: 'Brain',
  oneLiner: 'The shape of the fear over time names the disorder: constant, sudden, or tied to a cue.',
  bigIdeas: [
    'Anxiety is a normal alarm. It becomes a disorder when it lasts, is out of proportion, and takes away parts of life.',
    'Draw the day: a high flat line is generalized anxiety, spikes from nowhere are panic, spikes at a cue are a phobia or social anxiety.',
    'The GAD-7 finds and follows anxiety. It does not say which disorder it is.',
    'Ask about caffeine, medicines, thyroid symptoms, breathing and heart rhythm once, and test what the story points to.',
    'Children show fear as stomach aches, tears, anger and missed school. One physical symptom is enough for generalized anxiety in a child.',
  ],
  tools: ['anxiety-sorter', 'gad-reader', 'body-or-worry'],
  facts: [
    F('Words used on this page', '- Fear: the response to a threat that is here now.\n- Anxiety: the response to a threat that may come.\n- Worry: the chain of thoughts about what could go wrong.\n- Avoidance: staying away from what sets off the fear. It brings relief now and keeps the fear alive.\n- Safety behavior: a trick that makes a feared place bearable, such as always carrying water or sitting by the door.\n- Panic attack: a surge of fear that peaks within minutes.\n- Agoraphobia: fear of places where leaving is hard or help is far.\n- GAD-7: seven free questions on the last 2 weeks, scored 0 to 21.', ['mimic', 'agora', 'gad7', 'panic']),
    F('Normal alarm or disorder', 'Three questions separate them. Does it last or keep coming back? Is it larger than the threat? Does it stop the person from doing things they want or need to do? Anxiety before an exam that ends with the exam is not a disorder. About 1 in 3 US adults has an anxiety disorder at some point in life.', ['mimic', 'jama22']),
    F('Generalized anxiety disorder', '- Worry about several things, more days than not, for 6 months or longer.\n- The person finds it hard to stop.\n- Adults have 3 or more of 6: restless, tired, poor focus, irritable, tense muscles, poor sleep. Children need only 1.\n- It causes distress or gets in the way.\n- No substance, illness or other disorder explains it better.\nLifetime risk in the US is about 6 in 100.', ['gad', 'gad-kid', 'jama22']),
    F('The other anxiety disorders, by their cue', '- Panic disorder: attacks from nowhere, then a month of fear of the next one. See [[panic]].\n- Social anxiety disorder: fear of being judged, usually 6 months or longer. In a child it must show with peers, not only with adults. Lifetime risk about 13 in 100.\n- Specific phobia: one object or situation, usually 6 months or longer.\n- Agoraphobia: 2 or more of 5 settings (public transport, open spaces, enclosed places, lines or crowds, out alone) for 6 months or longer.\n- Separation anxiety disorder: 3 or more signs for at least 4 weeks in the young.\n- Selective mutism: a child who speaks at home is silent where speech is expected, for at least 1 month beyond the first month of school.', ['agora', 'afp22', 'sep', 'mute', 'jama22']),
    F('OCD and PTSD stand in their own groups', 'Obsessive-compulsive disorder has intrusive thoughts and rituals that take time. Post-traumatic stress disorder follows a trauma, with re-experiencing, avoidance and high alert. DSM-5 moved both out of the anxiety disorders. Ask about rituals and trauma in everyone who screens positive, because the therapy differs. Psych Master covers both.', ['cbt', 'sep']),
    F('GAD-7: the bands', '- 0 to 4 minimal, 5 to 9 mild, 10 to 14 moderate, 15 to 21 severe.\n- 10 or more: the usual cut-off for a full interview. The first study found 89% of people with generalized anxiety and cleared 82% of those without.\n- Later pooled studies are lower: sensitivity 81%, specificity 78% (43 studies, 2025).\n- A cut-off of 8 finds more cases of any anxiety disorder.\n- GAD-2 (the first two questions): 3 or more is positive.', ['gad7', 'gad7ma', 'gad7-25'], { updated: 'New meta-analysis 2025', varies: true }),
    F('GAD-7 over time', 'Repeat it at each visit with the same form. A change of about 4 points is the smallest that people tend to feel as real. That estimate comes from a trial of depression. A fall of half or more is the usual meaning of "response", and a score under 5 the usual meaning of "remission". A rise of 1 or 2 points is noise: see [[trend-noise]].', ['mcid']),
    F('A positive screen is a question, not an answer', 'With a sensitivity of 81% and a specificity of 78%, screen 100 adults of whom 10 have an anxiety disorder. About 8 of the 10 screen positive, and so do about 20 of the other 90. Roughly 2 in 7 positive screens are true. The interview makes the diagnosis.', ['gad7-25']),
    F('Who to screen', '- Adults up to 64, pregnancy and after birth included: yes (USPSTF grade B, 2023).\n- Age 65 and over: not enough evidence.\n- Ages 8 to 18: yes (grade B, 2022).\n- Age 7 and under: not enough evidence.\nNo one knows the best interval. For ages 8 to 18 the SCARED (41 items) suggests a disorder at 25 or more. In 40 adolescents with generalized anxiety a GAD-7 of 11 or more marked at least moderate illness.', ['uspstf', 'uspstf-kid', 'afp22', 'teen7'], { varies: true }),
    F('Body causes to ask about once', '- Hormones: an overactive thyroid; rarely an adrenal tumor or too much cortisol.\n- Heart: rhythm problems, heart failure.\n- Lungs: asthma, COPD, poor sleep from breathing problems.\n- Substances: caffeine, alcohol, cannabis, cocaine, amphetamines.\n- Medicines: steroids, stimulants, decongestants, some antihistamines, weight-loss products with guarana.\nTest what the story points to. A first onset late in life, weight loss, tremor at rest, fainting or attacks only with exertion raise the odds of a body cause.', ['mimic']),
    F('Depression travels with anxiety', 'Most people with generalized anxiety disorder have another disorder, most often major depression, a phobia, social anxiety or panic. Use a PHQ-9 with every positive GAD-7, ask about alcohol, and ask directly about thoughts of suicide. A yes needs same-day care: see [[mood-safety]] and 988. For depression itself see [[depression-diagnosis]].', ['gad']),
    F('When it starts and how it runs', 'Median age at onset: separation anxiety 7, generalized anxiety about 11 in studies of youth, social anxiety 13, panic disorder 20 to 24. Clinics still see many people whose generalized anxiety began in adult life. The course is long and goes up and down with stress. Ask an adult "when were you first like this?": the answer is often grade school.', ['pedrx', 'gad']),
    F('What to write down at the first visit', '- The feared outcome in the person\'s own words.\n- What they avoid, and what it costs: days off school or work, roads not driven, food not bought.\n- The first attack or the first year of worry.\n- Caffeine in milligrams, alcohol, sleep hours.\n- GAD-7 and PHQ-9 numbers.\nThese are the goals the next visits measure. See [[targets]].', ['mimic', 'gad']),
  ],
  traps: [
    'Calling a GAD-7 of 12 "generalized anxiety disorder". Panic, social anxiety, PTSD and depression raise it too.',
    'Ordering a new scan at every visit. Each normal test calms for days and teaches that the next symptom needs a test.',
    'Missing a thyroid problem because the person "has always been a worrier". New weight loss and tremor need a TSH.',
    'Asking a child "are you anxious?" and stopping at "no". Ask what they skip, and ask the parent and the school.',
    'Forgetting the four coffees and two energy drinks.',
    'Leaving out the question about suicide because the visit was "only" about worry.',
  ],
};
const dxQ: Question[] = [
  Q('anxiety-diagnosis', 1, 'A 34-year-old accountant has worried about money, her children, her work and her health on most days for 9 months. She cannot switch it off. She is tired, tense and sleeps badly. She has had no sudden attacks. TSH is normal and she drinks one coffee a day. Which diagnosis fits best?', ['Panic disorder', 'Social anxiety disorder', 'Agoraphobia', 'Generalized anxiety disorder', 'Normal stress'], 3, 'Worry about many topics on most days for over 6 months, hard to control, with three of the six symptoms, meets the picture of generalized anxiety disorder. Panic disorder needs sudden unexpected attacks, and social anxiety needs fear of being judged. Nine months of worry that costs sleep and energy is more than normal stress.', ['gad']),
  Q('anxiety-diagnosis', 2, 'A 9-year-old boy worries about storms, grades and his parents\' health on most days for 7 months. His only physical complaint is trouble falling asleep. School work is slipping. Does he meet the symptom count for generalized anxiety disorder?', ['No, he needs 3 of the 6 symptoms', 'Yes, a child needs only 1 of the 6', 'No, the diagnosis starts at age 12', 'Yes, but only if a parent has it too'], 1, 'In children one of the six associated symptoms is enough, while adults need three. The 6 months and the loss of function are the same at both ages. There is no lower limit of 12 years, and family history raises risk without being a criterion.', ['gad-kid']),
  Q('anxiety-diagnosis', 3, 'A clinic screens 100 adults with the GAD-7 at a cut-off with 81% sensitivity and 78% specificity. Ten of them have an anxiety disorder. About how many positive screens will there be, and how many are true?', ['10 positive, 10 true', '18 positive, 8 true', '28 positive, 8 true', '28 positive, 20 true', '50 positive, 8 true'], 2, 'Eight of the 10 with a disorder screen positive (81%). Of the 90 without one, 22% or about 20 also screen positive, which makes 28 in all. The common mistake is to read sensitivity as the chance that a positive screen is right: here that chance is 8 in 28.', ['gad7-25']),
  Q('anxiety-diagnosis', 4, 'A man with generalized anxiety disorder scored 14 on the GAD-7 in March. In May, 8 weeks after starting CBT, he scores 12. He asks if the therapy is working. What does the number say?', ['It is too small a change to call', 'He has responded', 'He is in remission and can stop', 'He is getting worse week by week'], 0, 'A drop of 2 points is under the 4 points usually taken as the smallest real change, so the number alone cannot answer. Response means a fall of about half, here to 7 or lower, and remission a score under 5. Ask what he now does that he avoided in March, and repeat the form at the next visit.', ['mcid']),
  Q('anxiety-diagnosis', 5, 'A 58-year-old woman with no past anxiety has 3 months of inner shaking, fast heartbeat, loose stools and an 11-pound (5 kg) weight loss. GAD-7 is 13. What is the best next step?', ['Start sertraline', 'Refer for CBT', 'Repeat the GAD-7 in a month', 'Start buspirone', 'Measure TSH'], 4, 'First anxiety at 58 with weight loss, tremor and loose stools points to an overactive thyroid, and one blood test answers it. Treating the score with a drug or therapy first would delay the real treatment. Repeating the questionnaire measures the symptom again without finding the cause.', ['mimic']),
  Q('anxiety-diagnosis', 6, 'A 15-year-old stops eating in the cafeteria, never raises her hand and has skipped two birthday parties. She talks easily at home. She says, "They will see me go red and think I am stupid." This has gone on for a year. Which disorder fits best?', ['Selective mutism', 'Separation anxiety disorder', 'Social anxiety disorder', 'Panic disorder'], 2, 'Fear of being judged by peers in several settings for a year, with avoidance, is social anxiety disorder. She speaks at school when she must, so selective mutism does not fit. Separation anxiety is fear about being away from a parent, and panic disorder needs attacks without a cue.', ['afp22', 'sep']),
  Q('anxiety-diagnosis', 7, 'Which group does the US Preventive Services Task Force NOT have enough evidence to screen for anxiety?', ['Adults of 30', 'Adults of 70', 'Children of 10', 'Pregnant adults'], 1, 'For people of 65 and over the evidence was insufficient (an I statement), partly because the questionnaires overlap with normal aging and illness. Adults up to 64, pregnancy included, and children from 8 to 18 have a grade B recommendation. An I statement does not forbid asking an older person who seems anxious.', ['uspstf', 'uspstf-kid']),
];
const dxCards = C('anxiety-diagnosis', [
  ['Generalized anxiety disorder: time and count', 'Worry about several things, more days than not, 6 months or longer, hard to control, with 3 of 6 symptoms (1 of 6 in a child).'],
  ['The six symptoms of generalized anxiety', 'Restless, tired, poor focus, irritable, tense muscles, poor sleep.'],
  ['GAD-7 bands', '0 to 4 minimal, 5 to 9 mild, 10 to 14 moderate, 15 to 21 severe.'],
  ['Smallest real change on the GAD-7', 'About 4 points.'],
  ['GAD-2 cut-off', '3 or more.'],
  ['Agoraphobia', 'Fear of 2 or more of 5: public transport, open spaces, enclosed places, lines or crowds, out alone. 6 months or longer.'],
  ['Separation anxiety disorder: how long?', 'At least 4 weeks in children and adolescents, with 3 or more signs.'],
  ['Safety behavior', 'A trick that makes a feared place bearable and keeps the fear alive, such as sitting by the exit.'],
  ['SCARED cut-off (41 items, ages 8 to 18)', '25 or more suggests an anxiety disorder.'],
  ['Common body and drug causes of anxiety', 'Overactive thyroid, rhythm problems, asthma, caffeine, steroids, stimulants, decongestants.'],
]);
const dxCases: CaseFile[] = [
  K('anxiety-diagnosis', 1, 'The stomach aches before school', 'Maya, 10, seen over 8 months in a pediatric clinic in Orlando. She lives with her father and grandmother.', [
    step('Maya has had stomach aches for 7 months. They come on Sunday evening and most school mornings. She has grown well, eats normally and sleeps poorly. Exam is normal. What do you do first?', [['Height and weight', 'steady on her curve'], ['Red flags (blood, fever, weight loss)', 'none'], ['Missed school days', '9 this term', 'high']], [
      ['-Book an abdominal ultrasound and stool tests this week', 'No finding points to the belly. A scan now teaches the family that the pain needs a picture.'],
      ['+Ask what she worries about, alone and with her father', 'Pain tied to school days in a growing child with a normal exam points to worry. Children often name the worry only when asked about details.'],
      ['-Give a note for two weeks at home', 'Time at home eases the pain and makes the return harder.'],
    ]),
    step('She worries about tests, about her grandmother dying, about hurricanes and about being late. "My brain does not stop." It is there on most days. She has no sudden attacks and likes playing with friends. The SCARED total comes back.', [['SCARED (child)', '34', 'high'], ['Usual cut-off', '25']], [
      ['+Name generalized anxiety disorder and explain it', 'Many worries, most days, 7 months, hard to stop, with poor sleep and missed school: one physical symptom is enough in a child.'],
      ['-Call it separation anxiety disorder', 'One of her worries is about her grandmother, but the worries spread over tests, weather and time.'],
      ['-Wait until she has three physical symptoms, as the criteria ask', 'Three are needed in adults. A child needs one.'],
    ]),
    step('Her father asks, "Could it be her body after all?" What is a sensible answer?', [['Heart rate', '82'], ['Caffeine', 'none'], ['Medicines', 'none'], ['Family', 'aunt with thyroid disease']], [
      ['-Order a full panel, an ECG and a CT to be safe', 'Broad tests in a well child find chance results and feed the worry.'],
      ['-Say that tests are never needed in anxiety', 'Tests have a place when the story points to them.'],
      ['+Offer a TSH because of the family history, then stop testing', 'One question, one test, one answer. Agreeing on the end point keeps testing from becoming reassurance.'],
    ]),
    step('TSH is normal. You refer her for CBT and agree what to measure. Which goal is most useful for the next visit?', [], [
      ['-No more worry', 'Worry is normal, and the goal cannot be reached or counted.'],
      ['+At school by the first bell on 4 of 5 days', 'It is clear, it matters to her, and it can be counted by the family and the school.'],
      ['-A SCARED of 0 at the next visit in 3 months', 'No child scores 0, and the number is a means, not the goal.'],
    ]),
    step('Four months later she has had 12 CBT sessions.', [['SCARED (child)', '19'], ['Missed days this term', '1'], ['Worry', '"I can tell it to wait"']], [
      ['-Stop all contact, she is cured', 'Anxiety in childhood often returns. The family should know the early signs.'],
      ['-Start a drug now to keep the gain through the next school year', 'She is well with therapy alone.'],
      ['+Plan a check after the summer break and list early signs', 'Return after a holiday is a common time for a slip. A plan made while well is quicker to use.'],
    ]),
  ], 'Time pattern first, one targeted test, then a goal that can be counted. A child needs one of the six symptoms for generalized anxiety disorder.', ['gad-kid', 'afp22', 'mimic', 'avoid']),
  K('anxiety-diagnosis', 2, 'Four coffees and a tremor', 'Mr. Okafor, 47, night warehouse lead in Tampa, followed over 5 months.', [
    step('He feels shaky and on edge, sleeps 5 hours and fears losing his job. GAD-7 is 13. What do you ask next?', [['GAD-7', '13', 'high'], ['Heart rate', '96'], ['Blood pressure', '138/84', 'high']], [
      ['-Whether anyone in the family is nervous', 'Useful later. It does not change the next step today.'],
      ['+Caffeine, alcohol, medicines and thyroid symptoms', 'A new shake with a fast pulse has cheap, common causes. Ask about them before naming a disorder.'],
      ['-Nothing: 13 is over the cut-off of 10, so start treatment today', 'The score says "look closer". It does not name the cause.'],
    ]),
    step('He drinks four 12-ounce coffees and two energy drinks on each shift, and takes a decongestant for a blocked nose. He has lost no weight. TSH is normal.', [['Caffeine', 'about 700 to 1,000 mg a night', 'high'], ['TSH', '1.8 mIU/L']], [
      ['+Step the caffeine down over 2 weeks and stop the decongestant', 'Both can cause this whole picture. Most adults are fine up to about 400 mg a day; he is at twice that.'],
      ['-Start escitalopram 10 mg and leave the caffeine alone until he feels calmer', 'The drug would work against a stimulant he still takes.'],
      ['-Add a drug for sleep', 'He would take one drug to be awake and one to undo it.'],
    ]),
    step('Six weeks later he drinks two coffees early in the shift. The shake is gone.', [['GAD-7', '9'], ['Heart rate', '74'], ['Sleep', '6.5 h']], [
      ['-Tell him the problem was only caffeine', 'A score of 9 leaves mild symptoms. The question is what remains.'],
      ['-Raise the alarm: 9 is close to 10', 'He fell 4 points, which is a real change in the right direction.'],
      ['+Ask what he still worries about and what he avoids', 'With the stimulant gone, the leftover picture shows whether a disorder is there too.'],
    ]),
    step('He says he has worried about everything "since eighth grade". He checks every shipment three times and lies awake over mistakes. PHQ-9 is 6. He has no thoughts of suicide.', [['Worry', 'most days, many years'], ['Symptoms', 'tense, tired, poor sleep'], ['PHQ-9', '6']], [
      ['+Generalized anxiety disorder: offer CBT or an SSRI', 'Long worry about many things, three symptoms, and a cost at work. The caffeine made it louder. It did not make it.'],
      ['-Obsessive-compulsive disorder', 'He double-checks because he worries about mistakes. There are no intrusive thoughts or rituals that must be done.'],
      ['-No diagnosis, because the caffeine explained the whole picture', 'The worry was there for 30 years before the night shift.'],
    ]),
  ], 'Clear the stimulants first, then look again. A body cause and an anxiety disorder can be present together.', ['mimic', 'cafda', 'mcid', 'gad']),
];

/* ───────────── 2. panic ───────────── */
const pn: Topic = {
  id: 'panic', name: 'Panic attacks and panic disorder', short: 'Panic', pillar: 'mood', hue: 5, icon: 'HeartPulse',
  oneLiner: 'A false alarm peaks in minutes and always ends. Fear of the next one is the disease.',
  bigIdeas: [
    'A panic attack peaks within about 10 minutes and passes whether the person runs or stays.',
    'Running away teaches the brain that running saved them. Staying teaches that nothing had to be escaped.',
    'One attack is common. Panic disorder is repeated attacks from nowhere plus a month of fear of the next one, or of changed behavior.',
    'Rule out the body once, properly, on the first visit. Then stop, and explain.',
    'SSRIs start at half the usual dose here. Benzodiazepines calm quickly and make the long run harder.',
  ],
  tools: ['panic-cycle', 'fear-ladder'],
  facts: [
    F('Words used on this page', '- Panic attack: a surge of fear with 4 or more of 13 symptoms, at its peak within minutes.\n- Limited-symptom attack: the same with fewer than 4.\n- Unexpected attack: no cue the person can name. Expected attack: a known cue.\n- Panic disorder: repeated unexpected attacks plus a month of fear or change.\n- Anticipatory anxiety: fear between attacks.\n- Interoceptive exposure: bringing on the feared body feeling on purpose, such as spinning in a chair, to learn it is safe.\n- Habituation: fear that falls while the person stays.\n- Spontaneous return: fear that comes back in part after a gap without practice.', ['panic', 'nma', 'expose']),
    F('The attack', 'It starts suddenly and peaks within 10 minutes. The 13 symptoms are mostly physical: pounding heart, sweating, shaking, short breath, choking, chest pain, nausea, dizziness, chills or heat, tingling, feeling unreal, fear of losing control, fear of dying. Four make a full attack. It may last minutes to an hour. It feels like dying, and it is not dangerous in itself.', ['nma', 'panic']),
    F('The disorder', '- Repeated unexpected attacks.\n- After at least one, a month or more of fear of another attack or what it means, or of changed behavior to avoid one.\n- No substance, illness or other disorder explains it.\nBetween 8 and 23 in 100 people have an attack in their life. About 2 to 3 in 100 have the disorder in a given year. It starts most often in the late teens or early adult years, and twice as often in women.', ['panic']),
    F('Why it repeats: the loop', 'A body signal (a skipped beat, a warm room) is read as danger. Fear releases adrenaline, which makes the signal stronger. That looks like proof. The person leaves, the attack ends as it would have anyway, and the brain credits the exit. Next time the alarm starts earlier and in more places.', ['expose', 'panic']),
    F('Agoraphobia grows out of the exits', 'Of people with agoraphobia, 30 to 50 in 100 also have panic disorder. Ask for the list: highway, bus, elevator, supermarket line, being home alone, going out alone. Ask what they carry or who must come. This list is the start of the fear ladder.', ['agora']),
    F('The first visit: rule out once', '- Always: history, pulse, blood pressure, oxygen, an ECG with a first attack that has chest pain or a racing heart.\n- By the story: TSH, blood count, glucose, pregnancy test, substance and medicine list.\n- Think of the heart or lungs first when the attack came with exertion, with fainting, at a first episode over 40, with one swollen leg or with low oxygen. Pulmonary embolism is on Cardio Master and fast rhythms on Emergency Master.\nNICE advises the least testing needed to exclude acute problems, no usual admission, and written information on the way out.', ['nice', 'mimic'], { varies: true }),
    F('What to say in the emergency department', '"Your heart is healthy. You had a panic attack. It is a false alarm from a real alarm system. It peaks in about 10 minutes and always ends. It can come back, and there is treatment that works. Here is who to call." Say what it IS. "Nothing is wrong" sends people home without a name for it, and back again next week.', ['nice', 'panic']),
    F('CBT and exposure', 'NICE: 7 to 14 hours in all, in weekly sessions, done within 4 months. It has three parts: explain the loop, bring on the feelings on purpose (run on the spot, breathe through a straw, spin), and go back to avoided places without the safety behaviors. Against placebo treatments the effect in panic is small to medium (g 0.39).', ['nice', 'jama22', 'expose']),
    F('Exposure that lasts', 'Staying until the fear has halved is one way. The newer idea is to test a prediction: "If I stay in line, I will faint within 5 minutes." The surprise that it does not happen is the lesson. To make it last, vary the place, the time and the company, drop the safety behaviors, and return after gaps. Fear that comes back in part after a break is expected and fades faster the second time.', ['expose'], { varies: true }),
    F('SSRI: start low, wait 12 weeks', '- Sertraline: 25 mg once a day for a week, then 50 mg. Steps of 25 to 50 mg no closer than a week apart. Maximum 200 mg.\n- The low start matters because the first weeks can bring jitters that feel like panic. Say so in advance.\n- NICE checks at 2, 4, 6 and 12 weeks and decides at 12.\n- No response: another SSRI, or imipramine or clomipramine. Venlafaxine is an SNRI option.\n- Go on for at least 6 months at the dose that works, then taper.\nCheck under-25s closely for thoughts of suicide: see [[mood-safety]].', ['sert', 'nice', 'nma']),
    F('Benzodiazepines: quick and costly', 'In trials of a few weeks they cut attacks and few people drop out. NICE says do not prescribe them for panic disorder. WHO limits them to severe acute anxiety for 3 to 7 days. Dependence can start within days to weeks, and a pill in the pocket becomes a safety behavior. For someone who already takes one every day, never stop at once: make a slow, shared plan with a prescriber who does this often. See [[stopping-drugs]].', ['nma', 'nice', 'who', 'benzo'], { varies: true }),
    F('What does not have support', 'Propranolol slows the pulse, and the trials (4 in panic, 130 people) are too small and weak to support routine use. Sedating antihistamines and antipsychotics are advised against in panic disorder. Breathing slowly can shorten an attack, but as a way to escape the feeling it can turn into one more safety behavior.', ['propr', 'nice']),
    F('Over the years', 'Without treatment the course rises and falls for years. Some people recover alone, most of all those who keep going to the feared places. After medicines stop, attacks often return. Give every person a relapse plan: name the first sign, go back to the ladder at once, call if two weeks pass.', ['panic', 'relapse']),
    F('Teenagers and children', 'Full panic disorder is rare before puberty: median onset is 20 to 24. In a teenager with attacks look for social anxiety, trauma, energy drinks, stimulant doses and asthma. Teach the 10-minute curve to the school nurse, so that the plan is "sit, breathe, go back to class" and not "call home".', ['pedrx', 'mimic', 'cafda']),
  ],
  traps: [
    'Diagnosing panic disorder after one attack. It takes repeated attacks and a month of fear or change.',
    'Repeating the ECG and troponin at the sixth identical visit instead of treating.',
    'Telling the person to avoid what sets it off. That is how agoraphobia grows.',
    'Starting sertraline at 50 to 100 mg. The early jitters look like panic and the person stops.',
    'Giving a benzodiazepine "just in case" at the start of exposure therapy.',
    'Calling breathlessness "panic" without oxygen saturation, or in a person with asthma without listening to the chest.',
  ],
};
const pnQ: Question[] = [
  Q('panic', 1, 'A 23-year-old woman has had five attacks of pounding heart, choking, tingling and fear of dying in 2 months. Each came without warning and passed in about 20 minutes. For the last 6 weeks she has not driven on the highway for fear of another. ECG and TSH are normal. What is the diagnosis?', ['Panic disorder', 'A single panic attack', 'Specific phobia of driving', 'Generalized anxiety disorder'], 0, 'Repeated unexpected attacks with at least 4 symptoms, followed by a month or more of fear and changed behavior, make panic disorder. She avoids the highway because of the attacks, so driving itself is not the feared object. Generalized anxiety is a steady worry about many topics without sudden peaks.', ['panic']),
  Q('panic', 2, 'During an attack in a supermarket a man leaves his cart and runs outside. The fear drops within 3 minutes. What does his brain learn?', ['That attacks end by themselves', 'That supermarkets are safe', 'That leaving saved him', 'Nothing, because it was brief'], 2, 'The quick relief rewards the escape, so the alarm goes off earlier next time and the place itself becomes a cue. He never finds out that the attack would have peaked and passed in the store. That lesson needs staying, which is what exposure practices.', ['expose', 'panic']),
  Q('panic', 3, 'You start sertraline for panic disorder in a 30-year-old. Which plan follows the label?', ['50 mg a day, up to 300 mg', '100 mg a day from the start', '25 mg as needed for attacks', '12.5 mg every other day for a month', '25 mg a day for a week, then 50 mg'], 4, 'For panic the label starts at 25 mg once a day and steps by 25 to 50 mg no more than weekly, to 200 mg at most. A higher start brings jitters that feel like panic. An SSRI does nothing for a single attack when taken as needed.', ['sert']),
  Q('panic', 4, 'A 19-year-old is in the emergency department with a first attack. Pulse 88, oxygen 99%, normal ECG and exam. The fear has passed. What is the best end to the visit?', ['Admit overnight for monitoring', 'Name it, explain the 10-minute curve, arrange follow-up', 'Prescribe alprazolam to carry for the next attack, and book no visit', 'Say that nothing is wrong and discharge', 'Order an echocardiogram and Holter for everyone'], 1, 'NICE advises only the tests needed to exclude an acute problem, no usual admission, and information with a path to care. "Nothing is wrong" gives no name and leads to more visits. A benzodiazepine is advised against in panic disorder and teaches that the attack needs a rescue.', ['nice']),
  Q('panic', 5, 'A woman finished exposure practice for elevators in June with almost no fear. She does not use one until October, and then the fear is back at half its old level. What do you tell her?', ['The therapy failed', 'She needs a benzodiazepine before each ride from now on', 'Partial return after a gap is expected; start again now', 'She should take the stairs for a month', 'The first diagnosis was wrong'], 2, 'New learning competes with the old fear and does not erase it, so some fear returns after time without practice. It falls faster than the first time once she practices again. The stairs would strengthen the fear, and a benzodiazepine would add a safety signal.', ['expose']),
  Q('panic', 6, 'After 12 weeks of sertraline 150 mg taken every day, a man with panic disorder still has three attacks a week. He declined CBT. What does NICE suggest?', ['Add a sedating antihistamine at bedtime', 'Stop drug treatment for good', 'Add quetiapine', 'Consider imipramine or clomipramine', 'Add propranolol'], 3, 'If an SSRI has not helped after a full 12-week course, imipramine or clomipramine is the next drug option, and CBT should be offered again. Sedating antihistamines and antipsychotics are advised against in panic disorder. The propranolol trials are too small to support it.', ['nice', 'propr']),
  Q('panic', 7, 'Which attack most needs a search for a cause other than panic?', ['At rest in class at 17, the fourth this month', 'In a crowded train at 28', 'While climbing stairs at 55, with near fainting', 'On waking at night at 24, with known panic disorder'], 2, 'A first episode at 55 brought on by exertion with near fainting points to the heart or lungs until shown otherwise. Attacks at rest, in crowds and out of sleep are all common in panic disorder. Age, exertion and fainting are the three clues to weigh.', ['mimic', 'panic']),
];
const pnCards = C('panic', [
  ['Panic attack', 'A surge of fear with 4 or more of 13 symptoms that peaks within about 10 minutes.'],
  ['Panic disorder', 'Repeated unexpected attacks, plus a month or more of fear of another or changed behavior.'],
  ['How common are attacks and the disorder?', 'Attack in a lifetime: 8 to 23 in 100. Disorder in a year: 2 to 3 in 100.'],
  ['Interoceptive exposure', 'Bringing on the feared body feeling on purpose to learn that it is safe.'],
  ['Spontaneous return of fear', 'Part of the fear comes back after a gap without practice. It is expected and fades faster the second time.'],
  ['Sertraline for panic: start, step, maximum', '25 mg a day, up by 25 to 50 mg no closer than weekly, maximum 200 mg.'],
  ['When does NICE decide if a drug for panic works?', 'At 12 weeks, after checks at 2, 4 and 6 weeks.'],
  ['How long to go on after the drug works in panic?', 'At least 6 months at the dose that works, then taper (NICE).'],
  ['CBT for panic: how much?', '7 to 14 hours in all, weekly, done within 4 months.'],
  ['WHO limit for benzodiazepines in anxiety', 'Severe acute anxiety only, for 3 to 7 days.'],
]);
const pnCases: CaseFile[] = [
  K('panic', 1, 'Six ECGs in ten weeks', 'Daniela, 27, line cook in Miami without insurance, seen over 14 months.', [
    step('Her sixth emergency visit in ten weeks for sudden pounding heart, chest tightness and fear of dying. She now sleeps at her sister\'s house and no longer takes the bus.', [['Pulse', '104', 'high'], ['Oxygen', '99%'], ['ECG', 'normal, as five times before'], ['TSH, blood count', 'normal']], [
      ['-Repeat the full chest pain work-up and add an echo', 'It has been normal five times and nothing in the story has changed. Another round delays treatment.'],
      ['-Tell her it is only stress', 'She hears that no one believes her. She needs the name and the plan.'],
      ['+Name panic disorder and explain the loop', 'Repeated unexpected attacks, over a month of fear, and changed behavior. A clear name ends the search.'],
    ]),
    step('She asks for "the pill my cousin has, alprazolam". What do you offer?', [['Preference', 'wants relief soon'], ['Access', 'community clinic with sliding fees']], [
      ['+Sertraline 25 mg and guided CBT self-help from the clinic', 'Both treat the disorder. A generic SSRI costs little, and guided self-help is a step NICE supports.'],
      ['-Alprazolam three times a day for 2 months while she waits for therapy', 'Fast relief, then dependence and a harder exposure phase. NICE advises against it for panic.'],
      ['-Propranolol before each bus ride', 'The evidence does not support it, and it becomes a safety behavior.'],
    ]),
    step('On day 6 she calls: she is jittery and has had one more attack. She has no thoughts of suicide.', [['Dose', '25 mg'], ['Sleep', 'worse for 4 nights']], [
      ['-Stop the drug: she is allergic', 'Jitters in the first weeks are common and pass. This is no allergy.'],
      ['+Stay at 25 mg another week and call her again', 'A slower climb gets most people through. The call matters: early worsening needs a check on safety.'],
      ['-Go to 100 mg to get ahead of it', 'A larger step makes the jitters worse.'],
    ]),
    step('Week 14: she takes 100 mg. She rides the bus with her sister, always by the door.', [['Attacks', '1 in 4 weeks'], ['GAD-7', '8 (was 17)']], [
      ['-Declare success, stop the exposure and see her in a year', 'The sister and the door are safety behaviors. The fear is still in charge of the seat.'],
      ['-Raise the drug to 200 mg', 'She has responded. What is left is learning, and that needs practice.'],
      ['+Next steps: same bus alone, then a seat in the middle', 'Dropping one safety behavior at a time tests the belief that they kept her safe.'],
    ]),
    step('Month 12: no attack for 8 months. She wants to stop the drug.', [['GAD-7', '3'], ['Life', 'new job, takes two buses']], [
      ['+Taper in a calm season, with a written relapse plan', 'She is past the 6 months NICE asks for. In trials about 36 in 100 relapsed within a year after stopping, against 16 in 100 who went on.'],
      ['-Stop today: she is cured', 'A sudden stop brings unpleasant symptoms and hides an early relapse.'],
      ['-Stay on it for life', 'One episode with a full response is a fair time for a trial off the drug. She decides with the numbers in hand.'],
    ]),
  ], 'Rule out once, name it, start low, climb the ladder without props, and plan the end of the drug before stopping it.', ['nice', 'sert', 'relapse', 'propr', 'expose']),
  K('panic', 2, 'The nurse\'s office pass', 'Tyrell, 16, junior and trumpet player in Jacksonville. He has asthma. Five months.', [
    step('He has "asthma attacks" in second period: tight chest, tingling hands, fear of passing out. Albuterol does not help. The attacks peak in 10 minutes.', [['Oxygen in an attack', '99%'], ['Chest', 'clear, no wheeze'], ['Peak flow in an attack', '96% of his best']], [
      ['-Double the inhaled steroid and add a second controller for 3 months', 'Clear chest, normal oxygen and normal peak flow in the middle of an attack: his airways are open.'],
      ['+Explain that these are panic attacks, and keep his asthma plan', 'Both conditions are real. The peak flow meter tells them apart on the day.'],
      ['-Tell him to use albuterol sooner', 'Albuterol can add a shake and a faster pulse, which feed the alarm.'],
    ]),
    step('Triggers? He drinks a large energy drink before school and sleeps 6 hours. He holds a pass to leave class for the nurse at any time, and uses it daily.', [['Caffeine', 'about 200 mg by 8 am', 'high'], ['Sleep', '6 h', 'low'], ['Pass used', '5 of 5 days', 'high']], [
      ['-Keep the pass as it is, because it helps him cope with the class', 'It is the exit. Each use makes the classroom look more dangerous.'],
      ['+Drop the drink, and shrink the pass to 5 minutes at the desk', 'Less fuel for the alarm, and a way to stay. Teenagers are advised to skip energy drinks altogether.'],
      ['-Offer home schooling until he is better', 'This is the largest exit of all.'],
    ]),
    step('He starts CBT. The therapist has him run in place and breathe through a straw. His mother calls, upset: "They are making him have attacks."', [], [
      ['+Explain: practicing the feeling on purpose takes away its power', 'Interoceptive exposure is a core part of panic treatment. A parent who knows why will support the homework.'],
      ['-Ask the therapist to use relaxation only, since these feelings scare him', 'Relaxation alone skips the lesson that the feeling is safe.'],
      ['-Stop CBT because of his asthma', 'Controlled asthma is no barrier. He uses his asthma plan as before.'],
    ]),
    step('Week 10: two short attacks, both sat out in class. Band tour is next month and he fears the bus.', [['Pass used', '0 in 3 weeks'], ['GAD-7', '6 (was 15)']], [
      ['-Skip the tour this year to protect his progress', 'Avoiding the bus would bring the fear back.'],
      ['-Give a benzodiazepine for the bus', 'It would take the credit for a ride he can do.'],
      ['+Practice on city buses first, with varied routes', 'Steps in different settings carry over to the new one.'],
    ]),
  ], 'Measure in the attack: oxygen and peak flow separate asthma from panic. Then close the exits kindly, one by one.', ['mimic', 'cafda', 'expose', 'panic']),
];

/* ───────────── 3. treatment over the long run ───────────── */
const rx: Topic = {
  id: 'anxiety-treatment', name: 'Treating anxiety over the long run', short: 'Treatment', pillar: 'mood', hue: 190, icon: 'Target',
  oneLiner: 'Therapy teaches, medicine quiets. Both take weeks, and stopping is a planned step.',
  bigIdeas: [
    'CBT with exposure and an SSRI or SNRI are both first choices for adults. The person\'s preference decides.',
    'Start at a low dose, step up over weeks, and judge at 4 to 12 weeks on a number and on life.',
    'Once well, stay on the drug for about 12 months. After stopping, 36 in 100 relapse within a year, against 16 in 100 who go on.',
    'Benzodiazepines work today and cost later. Keep them for days, not months.',
    'Slow breathing, exercise and relaxation help a little. They are good helpers and weak treatments on their own.',
  ],
  tools: ['anxiety-year', 'anx-dose', 'worry-time'],
  facts: [
    F('Words used on this page', '- CBT: cognitive behavioral therapy, a short, structured therapy that changes what the person does and tests what they predict.\n- Exposure: facing the feared thing in steps, without the usual escape.\n- Response: symptoms down by half or more.\n- Remission: few or no symptoms, such as a GAD-7 under 5.\n- Relapse: the illness returns after getting better.\n- SSRI and SNRI: drugs that raise serotonin, or serotonin and noradrenaline, between nerve cells.\n- Applied relaxation: learning to relax muscles fast, on a cue.\n- Effect size (g or SMD): 0.2 small, 0.5 medium, 0.8 large.', ['cbt', 'nice', 'relapse']),
    F('Step by step', '- Everyone: explain, agree on goals, cut caffeine, look at sleep, measure a GAD-7.\n- Mild: guided self-help or a group based on CBT, about 6 weeks.\n- Function is hurt, or step 2 did not help: CBT or a drug, by choice.\n- Still ill after two good tries, or at risk: specialist care, and often both together.\nThe steps are from NICE. US practice often starts at step 3, because therapy is hard to find or the person is already quite ill.', ['nice'], { varies: true }),
    F('CBT: dose and effect', '- Generalized anxiety: 12 to 15 weekly hours. Panic: 7 to 14 hours.\n- Against placebo treatments the odds of response are about 3 times as high (odds ratio 2.97; average effect g 0.56).\n- A year or more later the gain in generalized anxiety is smaller and still there (g 0.22).\n- Guided digital and group forms do about as well as face to face in WHO\'s review. Guided beats unguided.\nAsk at session 4: "What have you faced this week?" If the answer is always "we talked", it is not exposure.', ['nice', 'cbt', 'cbt-long', 'who']),
    F('What the drugs do on average', 'Against placebo the effect is medium in generalized anxiety (0.55) and social anxiety (0.67) and small in panic (0.30). On the 56-point Hamilton scale, duloxetine, pregabalin, venlafaxine and escitalopram take off 2.5 to 3 points more than placebo. Quetiapine takes off more, and many stop it for side effects.', ['jama22', 'slee']),
    F('SSRI doses for adults', '- Escitalopram (label for generalized anxiety): 10 mg once a day, up to 20 mg after a week or more. Older adults and liver disease: 10 mg.\n- Sertraline (label for panic, social anxiety, PTSD; not for generalized anxiety, though NICE puts it first): 25 mg for a week, then 50 mg, steps of 25 to 50 mg no closer than weekly, maximum 200 mg.\nCheck sodium in older adults and with diuretics. Bleeding risk rises with aspirin, NSAIDs and anticoagulants. Escitalopram lengthens the QT a little: about 4.5 ms at 10 mg.', ['escit', 'sert', 'nice'], { varies: true }),
    F('SNRI doses for adults', '- Duloxetine (label for generalized anxiety): 60 mg once a day, or 30 mg for the first week. From 65 years: 30 mg for 2 weeks, then 60 mg. More than 60 mg has shown no extra gain; 120 mg is the most studied.\n- Check blood pressure before and during. Avoid it in chronic liver disease or heavy drinking.\nVenlafaxine is the other SNRI with good evidence. Ask about falls in the first week.', ['dulox', 'slee']),
    F('How long to wait', 'Early jitters or nausea come in the first week or two, before any gain. Improvement usually takes 3 to 6 weeks. Judge a dose after 4 weeks and a drug after about 12. NICE: see the person every 2 to 4 weeks for 3 months, then every 3 months. Under 30: within a week of the start, and weekly risk checks in the first month. All antidepressants carry a boxed warning on suicidal thoughts in children, teenagers and young adults.', ['gad', 'nice', 'escit'], { varies: true }),
    F('When it works: about 12 months more', 'NICE advises at least a year for generalized anxiety and at least 6 months at the best dose for panic. In 28 trials with 5,233 people who had responded, 36 in 100 relapsed after a switch to placebo and 16 in 100 on the drug, within up to a year (odds ratio 3.11, 95% CI 2.48 to 3.89). No trial tells us what happens after one year.', ['nice', 'relapse']),
    F('Stopping the drug', 'Choose a calm season. Not the month of exams, a birth or a new job. Go down in steps over weeks, slower at the end. A symptom that starts within days of a step is most often the step itself. Worry that builds over weeks is more often a relapse. Book visits at 1, 3, 6 and 12 months. The method is in [[stopping-drugs]].', ['relapse', 'escit']),
    F('Buspirone', '- For generalized anxiety. No use in a single attack.\n- 7.5 mg twice a day, up by 5 mg a day every 2 to 3 days. Usual 20 to 30 mg a day in divided doses, maximum 60 mg.\n- Always with food or always without. No large amounts of grapefruit juice. Never within 14 days of an MAO inhibitor.\n- Many need the upper part of the range.\n- In two trials with 559 children of 6 to 17 it did no better than placebo.', ['buspi', 'gad']),
    F('Hydroxyzine', 'A sedating antihistamine for short-term relief. The adult label gives 50 to 100 mg four times a day, and older people start at the low end because it causes confusion. It has not been studied beyond 4 months. The label bars it in early pregnancy. NICE advises against sedating antihistamines in panic disorder.', ['hydrox', 'nice'], { varies: true }),
    F('Pregabalin: UK and Europe', 'NICE allows it for generalized anxiety when neither an SSRI nor an SNRI is tolerated. It works about as well as the SNRIs. It is a controlled drug in the UK, and there is a warning on use in pregnancy. In the US it has no approval for anxiety.', ['nice', 'slee'], { varies: true }),
    F('Benzodiazepines: the long-term price', 'Dependence can begin within days to weeks, even as prescribed. Long use brings drowsiness, forgetting and unsteady walking, and falls in older people. The FDA put abuse, addiction and dependence into the boxed warning in 2020. NICE keeps them for a crisis, WHO for 3 to 7 days. A person who takes one daily needs a slow, individual taper: see [[stopping-drugs]] and [[later-life]].', ['benzo', 'gad', 'nice', 'who'], { updated: 'Boxed warning since 2020' }),
    F('Helpers with a small effect', '- Slow breathing: trials show a small effect on anxiety (g 0.32) and stress (g 0.35), mostly in studies at some risk of bias. Five minutes a day of long out-breaths lifted mood a little more than meditation did in one month-long trial.\n- Exercise, relaxation and mindfulness: WHO recommends offering them.\n- Propranolol: not enough evidence for routine use in any anxiety disorder.', ['breath', 'sigh', 'who', 'propr']),
  ],
  traps: [
    'Leaving escitalopram at 5 mg for a year and calling the drug a failure.',
    'Changing the drug after 2 weeks, before it could work.',
    'Refilling an "as needed" benzodiazepine every month without asking how often it is needed.',
    'Therapy without exposure. Pleasant talks do not lower avoidance.',
    'Stopping the drug as soon as the person feels well.',
    'Reading every symptom after a dose cut as relapse, or every relapse as a stopping symptom. Look at the timing.',
  ],
};
const rxQ: Question[] = [
  Q('anxiety-treatment', 1, 'A 41-year-old man with generalized anxiety disorder has been well on escitalopram 10 mg for 3 months (GAD-7 was 16, now 4). He asks when he can stop. What do you advise?', ['Now, because he is in full remission', 'Never, because relapse is certain', 'After about 12 months of being well', 'As soon as he misses it'], 2, 'NICE advises at least a year on a drug that works in generalized anxiety. In trials, 36 in 100 relapsed after stopping against 16 in 100 who went on, so relapse is common but not certain. Being well at 3 months is the start of that year, not the end of treatment.', ['nice', 'relapse']),
  Q('anxiety-treatment', 2, 'Two weeks after starting sertraline 25 mg, then 50 mg, a woman of 36 feels a little sick and no calmer. She has no suicidal thoughts. What is the best plan?', ['Switch to an SNRI today', 'Stay on it and review in 2 to 4 weeks', 'Add lorazepam three times a day for a month', 'Stop: it does not work', 'Double the dose every day'], 1, 'Side effects come before benefit, and improvement usually takes 3 to 6 weeks. Two weeks is too early to judge or switch. Lorazepam three times a day would blur the picture and start a dependence problem.', ['gad', 'nice']),
  Q('anxiety-treatment', 3, 'In 100 people who stop an antidepressant that worked for anxiety, and 100 who go on, how many more relapse in the stopping group within a year?', ['About 3 more', 'About 60 more', 'About 36 more', 'None', 'About 20 more'], 4, 'Pooled trials show 36.4% against 16.4%, a gap of 20 in 100. The number 36 is the whole risk after stopping, and 3 is the odds ratio (3.11), which is not a count of people. So about 1 in 5 relapse because the drug was stopped.', ['relapse']),
  Q('anxiety-treatment', 4, 'A 70-year-old woman with generalized anxiety disorder will start duloxetine. Her liver tests and blood pressure are normal. Which start follows the label?', ['30 mg a day for 2 weeks, then 60 mg', '60 mg twice a day for 2 weeks, then stop', '120 mg once a day', '20 mg once a week'], 0, 'From 65 years the label starts at 30 mg for 2 weeks before the 60 mg target. A dose over 60 mg has shown no added gain in anxiety. Check blood pressure and ask about dizziness and falls in the first weeks.', ['dulox']),
  Q('anxiety-treatment', 5, 'A patient has had 10 sessions of "CBT" for social anxiety. They talk about childhood and feel supported. She still orders food only by app. What is missing?', ['A longer and deeper talk about her past', 'A benzodiazepine before sessions', 'Homework on sleep', 'Planned practice of feared situations'], 3, 'Exposure is the part that changes avoidance: ordering at the counter, asking a stranger the time, speaking up at work. Support is welcome but does not test her predictions. A benzodiazepine before practice makes the drug, and not her, the reason it went well.', ['cbt', 'expose']),
  Q('anxiety-treatment', 6, 'A 12-year-old with generalized anxiety cannot take SSRIs. The parents ask about buspirone. What does the evidence say?', ['It is the first choice under 18', 'It works within one hour', 'Two trials showed no gain over placebo', 'It is approved from age 7'], 2, 'Two 6-week trials with 559 children of 6 to 17 found no difference from placebo at adult doses, and the label says so. It acts over weeks and not in an hour. Escitalopram and duloxetine are the drugs with a US label for this disorder from 7 years.', ['buspi', 'escit', 'dulox']),
  Q('anxiety-treatment', 7, 'Six weeks after ending a careful taper of venlafaxine, a man is worrying more each week. GAD-7 was 3, then 7, and is now 12. The dizziness from the last step ended a month ago. What is this most likely to be?', ['A relapse', 'A symptom of the dose cut', 'A new allergy', 'Normal variation'], 0, 'Worry that builds over weeks, long after the short-lived symptoms of a dose cut have gone, points to relapse. Symptoms of a cut begin within days and fade. A rise of 9 points is more than twice the change that counts as real, so it is not noise.', ['relapse', 'mcid']),
];
const rxCards = C('anxiety-treatment', [
  ['Two first choices for generalized anxiety in adults', 'CBT (12 to 15 weekly hours) or an SSRI or SNRI. The person chooses.'],
  ['Escitalopram for generalized anxiety, adults', '10 mg once a day, up to 20 mg after a week or more. Older adults: 10 mg.'],
  ['Duloxetine for generalized anxiety, adults', '60 mg a day (30 mg for the first week if needed; from 65 years 30 mg for 2 weeks). No gain above 60 mg.'],
  ['Relapse within a year: stop against go on', '36 in 100 against 16 in 100.'],
  ['How long on the drug once well?', 'At least 12 months in generalized anxiety, at least 6 months in panic (NICE).'],
  ['Response and remission', 'Response: symptoms down by half or more. Remission: few or none, such as a GAD-7 under 5.'],
  ['Buspirone dose', '7.5 mg twice a day, up by 5 mg a day every 2 to 3 days, usual 20 to 30 mg a day, maximum 60 mg.'],
  ['Effect of slow breathing on anxiety', 'Small: about 0.3 of a standard deviation in pooled trials.'],
  ['When does an SSRI start to help anxiety?', 'Usually after 3 to 6 weeks. Judge the drug at about 12 weeks.'],
]);
const rxCases: CaseFile[] = [
  K('anxiety-treatment', 1, 'Two years with Rosa', 'Rosa, 52, home health aide in Hialeah who also cares for her mother. Followed for 2 years.', [
    step('She has worried on most days for years. She wants to know the options. She works six days a week and speaks Spanish at home.', [['GAD-7', '15', 'high'], ['PHQ-9', '8'], ['Blood pressure', '128/78']], [
      ['-Tell her that only medicine works', 'CBT and medicine are both first choices.'],
      ['+Offer Spanish CBT by video, a drug, or both, and let her choose', 'Preference predicts who stays with it. Guided digital CBT does about as well as in person.'],
      ['-Ask her to rest more, work five days a week and return in a year', 'She has a treatable illness and a full load at home.'],
    ]),
    step('She picks escitalopram: "I cannot do homework now." She starts 10 mg. At 4 weeks she sleeps better.', [['GAD-7', '11'], ['Side effects', 'mild nausea, gone']], [
      ['+Go to 20 mg and see her in 4 weeks', 'A real gain that is not enough. The label allows 20 mg after a week or more.'],
      ['-Leave 10 mg for a year', 'She is still in the moderate band. A step now may bring remission.'],
      ['-Switch to duloxetine', 'The drug is working. Finish the dose before changing the drug.'],
    ]),
    step('Week 12 on 20 mg.', [['GAD-7', '4'], ['Sodium', '139 mmol/L'], ['Life', 'back at choir']], [
      ['-Stop the drug: goal reached', 'Stopping right after remission carries the highest price.'],
      ['-Add a benzodiazepine for bad days, and stop the escitalopram next month', 'She is well. It would add risk for nothing.'],
      ['+Go on at 20 mg and set a date in 12 months to talk about stopping', 'A date turns "for ever" into a plan.'],
    ]),
    step('Month 15: her mother has just died. The date to stop has come.', [['GAD-7', '7'], ['Sleep', '5 h', 'low']], [
      ['-Taper now, because the date was agreed a year ago', 'The date was a guess. The season is wrong.'],
      ['+Wait about 3 months and support her grief', 'A calm season is part of the method. Grief is not a relapse and needs no new drug.'],
      ['-Raise the dose to 40 mg', 'The label stops at 20 mg.'],
    ]),
    step('Month 20: calm again, GAD-7 is 4. She tapers over 8 weeks. Three days after a step she feels dizzy.', [['GAD-7', '5'], ['Onset', '3 days after the step'], ['Worry', 'no more than before']], [
      ['-Call it a relapse, restart 20 mg and stay on it for life', 'Dizziness within days, with no more worry, is the step itself.'],
      ['+Hold this dose for 2 weeks, then use smaller steps', 'Timing gives the answer. A slower taper gets most people through.'],
      ['-Stop the rest at once to get it over with', 'A sudden stop makes it worse.'],
    ]),
  ], 'Choose together, step the dose to the goal, stay well for a year, and stop in a calm season with slow steps.', ['nice', 'escit', 'relapse', 'who']),
  K('anxiety-treatment', 2, 'Fifteen years of clonazepam', 'Mr. Levin, 74, retired teacher in Boca Raton, seen over 10 months by a new family doctor.', [
    step('He has taken clonazepam 0.5 mg twice a day since 2011 "for nerves". He fell twice this year. He asks for a refill.', [['Falls this year', '2', 'high'], ['GAD-7', '6'], ['Memory', '"names are slipping"']], [
      ['-Stop it today because of the falls, and give a leaflet about sleep and nerves', 'After years of daily use a sudden stop is dangerous. Never do this.'],
      ['+Refill, explain the link to falls, and open the talk about a slow taper', 'He needs trust and time. The harms at his age are falls, slow thinking and memory gaps.'],
      ['-Refill for a year and say nothing', 'He would not learn that his falls and the tablets may be linked.'],
    ]),
    step('A month later he agrees to try. What does the plan look like?', [], [
      ['-A fixed 2-week schedule that suits everyone', 'The FDA says that no single schedule suits all.'],
      ['-He halves the dose himself whenever he feels like it, and calls if it goes wrong', 'Uneven steps cause trouble and end the attempt.'],
      ['+Small steps over months, one pharmacy, visits each step, CBT alongside', 'Individual, slow and watched. Therapy gives him something in place of the tablet.'],
    ]),
    step('Month 5: at half the dose. He is sleeping poorly and asks for "something natural or over the counter".', [['Offers from the pharmacy', 'diphenhydramine'], ['GAD-7', '8']], [
      ['+Hold the dose, start CBT for insomnia, no diphenhydramine', 'Sleep guidelines suggest against diphenhydramine, and at 74 it brings confusion and falls.'],
      ['-Zolpidem 10 mg', 'The label dose from 65 years is 5 mg, and it adds to the same fall risk.'],
      ['-Go back to the full dose', 'A pause is enough. Going back up loses five months.'],
    ]),
    step('Month 10: a quarter of the first dose. No falls for 6 months. His wife says he is "back at the crossword". He wants to stay at this dose for the winter.', [['Falls', '0 in 6 months'], ['GAD-7', '5']], [
      ['-Insist on zero by January', 'Pressure ends more tapers than symptoms do.'],
      ['-Call it a failure', 'A quarter of the dose without falls is a large gain.'],
      ['+Agree, and set the next step for spring', 'The pace is his. A date keeps the door open.'],
    ]),
  ], 'A long-term benzodiazepine is reduced with the person, not taken from them: slowly, with therapy, counting falls and good days.', ['benzo', 'gad', 'aasm17', 'zolp']),
];

/* ───────────── 4. children ───────────── */
const kid: Topic = {
  id: 'anxiety-children', name: 'Anxious children and school refusal', short: 'Children', pillar: 'mood', hue: 325, icon: 'Baby',
  oneLiner: 'Brave steps, repeated daily, shrink fear. Kind rescues feed it.',
  bigIdeas: [
    'Each age has its fear. A disorder is a fear that is too strong for the age, lasts, and takes away school, sleep or friends.',
    'In the largest trial 81 in 100 improved on CBT plus sertraline, 60 on CBT, 55 on sertraline and 24 on placebo, after 12 weeks.',
    'Accommodation is what families do to spare the child. It works tonight and makes tomorrow harder.',
    'School refusal is an emergency of time. Every day at home makes the next morning harder.',
    'Treatment that works early lowers the risk later, but about half slip at some point. Plan check-ins.',
  ],
  tools: ['cams-arms', 'accommodate', 'school-return'],
  facts: [
    F('Words used on this page', '- Separation anxiety: distress on being parted from a caregiver. Normal from about 8 months to the preschool years.\n- Selective mutism: speaks freely at home, silent where speech is expected.\n- School refusal: a child who stays away from school because going causes distress, with parents who know. Truancy is hidden and driven by other rewards.\n- Accommodation: changes a family makes so that the child does not feel anxious.\n- SCARED: a 41-item questionnaire for ages 8 to 18; 25 or more suggests a disorder.\n- Response in CAMS: "much" or "very much" improved.', ['refuse', 'accom', 'mute', 'afp22', 'cams']),
    F('Fears by age, and when they are too much', '- 8 months to 3 years: strangers, parting.\n- 3 to 6 years: the dark, monsters, animals, storms.\n- 6 to 12 years: injury, school performance, news.\n- 12 to 18 years: being judged.\nThe median age at onset of a disorder follows the same line: separation 7, generalized 11, social 13, panic 20 to 24. Too much means: weeks to months, out of step with peers, and costing school, sleep or friends.', ['pedrx', 'afp22']),
    F('How common', 'About 1 in 12 US children of 3 to 17 has an anxiety disorder now. In teenagers about 1 in 4 has had one, and 1 in 17 a severe one. Social anxiety affects about 9 in 100 teenagers and separation anxiety about 8 in 100 at some point. Selective mutism affects about 1 to 2 in 100 and starts at 2 to 4 years, often seen only when school begins.', ['afp22', 'mute']),
    F('Screen from 8 years', 'USPSTF (2022) advises screening from 8 to 18. The SCARED has a child and a parent form, and they often differ: take the higher one as the reason to talk. A positive screen needs an interview with the child alone and with the parent. Ask about bullying, learning problems, trauma, attention and home. Under 8, act on what the family tells you.', ['uspstf-kid', 'afp22', 'refuse']),
    F('CBT for children', 'Twelve to 20 weeks, with extra sessions in the months after. The parts are: name the feeling, a ladder of brave steps, rewards for trying, and practice at home and school. For a child under about 7 the parents do most of the work. In selective mutism the ladder is made of sounds: whisper to a parent in the empty classroom, then with a teacher in the room, then to the teacher.', ['afp22', 'aacap', 'mute']),
    F('CAMS: the numbers', '488 children of 7 to 17 with separation, generalized or social anxiety, for 12 weeks. Much or very much improved:\n- CBT plus sertraline: 81 in 100\n- CBT alone: 60 in 100\n- sertraline alone: 55 in 100\n- placebo: 24 in 100\nCombined treatment beat each one alone. CBT caused less insomnia, tiredness and restlessness than sertraline. No child attempted suicide.', ['cams']),
    F('Accommodation', 'Sleeping in the child\'s bed, answering ten calls a day, ordering food for them, letting them skip the party, answering "are you sure?" forty times. Almost all families of anxious children do some of it, out of love. More of it goes with more trouble in daily life. SPACE is a treatment for parents alone: fewer accommodations, more support. In 124 children of 7 to 14 it did as well as CBT given to the child.', ['accom', 'space']),
    F('What support sounds like', 'Two halves: "I see that this is hard" plus "and I know you can do it". Only the first half is protection. Only the second is pressure. Change one accommodation at a time, tell the child in advance, and hold the new line for at least 2 weeks. The first days are often louder.', ['space', 'accom']),
    F('SSRIs and SNRIs: doses and label status', '- Escitalopram: label for generalized anxiety from 7 years. 10 mg once a day, up to 20 mg after 2 weeks or more.\n- Duloxetine: label for generalized anxiety from 7 years. 30 mg for 2 weeks, then 30 to 60 mg. Most studied: 120 mg.\n- Sertraline: off label for anxiety (the child label is OCD from 6 years). Trials started at 25 mg and went up to 200 mg over 8 weeks; the average in the combined arm was about 134 mg.\n- Fluoxetine: off label. 10 mg, up to 40 mg in a trial for social anxiety.\nThe US guideline puts SSRIs first and SNRIs second.', ['escit', 'dulox', 'sert', 'pedrx', 'aacap'], { varies: true, updated: 'Escitalopram label since 2023' }),
    F('Watching a child on an SSRI', '- Boxed warning: suicidal thoughts and behavior in the young. Ask directly at every visit. See the child or call within 1 to 2 weeks of the start and of each step.\n- Activation: restless, silly, sleepless or angry in the first weeks. Lower the dose and slow down.\n- Weight and height at each visit. Pulse and blood pressure with duloxetine.\n- Go on for 6 to 12 months after symptoms settle, then taper in a calm period, such as the start of summer.', ['escit', 'sert', 'dulox-kid', 'afp22']),
    F('What drugs add in generalized anxiety', 'Duloxetine over 10 weeks: 59 in 100 responded against 42 on placebo, and pulse rose by 6.5 beats a minute. Escitalopram over 8 weeks lowered the anxiety score by 1.4 points more than placebo: a true but small gain. Buspirone did not beat placebo. Benzodiazepines are not a treatment for a child\'s anxiety disorder.', ['dulox-kid', 'escit-kid', 'buspi', 'cams']),
    F('School refusal', '- 1 to 5 in 100 school-age children, most often at 5, 6, 10 and 11 years, and after an illness or a holiday.\n- Pains on school mornings that ease by noon and on weekends.\n- Look for the reason: anxiety, depression, bullying, learning problems, a sick parent.\n- The goal is an early return, in steps if needed. The longer the child is out, the harder it gets.\n- No sick notes unless there is a sickness that needs one. No screens or treats at home in school hours.\nThe plan is written with the school: see [[school-plan]].', ['refuse', 'refuse03', 'avoid']),
    F('What treatment does for attendance', 'CBT-type treatment raises attendance (g 0.54), while the anxiety itself often lags behind. So the child goes back still afraid, and the fear falls after. Count half-days attended, not feelings. Trials of drugs for school refusal are small and old, and none is clearly better than placebo.', ['refuse']),
    F('Years later', 'Six years after CAMS, 47 in 100 were free of their anxiety disorders. Of those who had responded, 48 in 100 relapsed at some point. Over four yearly visits 22 in 100 stayed well, 30 stayed ill and 48 went back and forth. Which treatment they had made no difference by then. Getting well early did.', ['camels6', 'camels4']),
  ],
  traps: [
    'Writing a two-week sick note for morning stomach aches.',
    'Homeschooling "until the anxiety is better".',
    'Telling the parents to stop every accommodation on Monday. Choose one.',
    'Taking a silent child for rude or slow. Ask how much they talk at home.',
    'Starting an SSRI without a visit or call in the first 2 weeks.',
    'Missing the bully, the reading problem or the ill parent behind the refusal.',
  ],
};
const kidQ: Question[] = [
  Q('anxiety-children', 1, 'An 8-year-old with separation anxiety disorder has never been treated. The family has access to a CBT therapist and would accept a drug. In CAMS, which treatment helped the most children by 12 weeks, and how many?', ['CBT alone, 81 in 100', 'Sertraline alone, 81 in 100', 'CBT plus sertraline, 81 in 100', 'CBT plus sertraline, 60 in 100'], 2, 'Combined treatment brought much improvement in 81 in 100, against 60 with CBT, 55 with sertraline and 24 with placebo. CBT alone is still a sound start in a mild or moderate illness, because it has fewer side effects. The combination is the choice when the illness is severe or one alone has not been enough.', ['cams']),
  Q('anxiety-children', 2, 'A 7-year-old asks "Are you sure you will come back?" thirty times every evening, and his mother answers each time. She asks what to do. Which advice follows the parent-based approach?', ['Answer once with support, then keep to that', 'Answer every time but faster', 'Promise a toy if he never asks', 'Ignore the question from tonight on, without a word'], 0, 'One warm answer that shows belief in him ("this is hard, and you can handle it") and then no more replaces the accommodation. Thirty answers teach that the question is dangerous. Sudden silence without warning is punishment, not support.', ['space', 'accom']),
  Q('anxiety-children', 3, 'An 11-year-old has missed 3 weeks of school with morning nausea that ends by 11 am. Growth, exam and basic tests are normal. The mother asks for a note for home tutoring for the rest of the term. What is the best reply?', ['Sign it: he needs rest', 'Sign for one more month', 'Start an antiemetic and wait', 'Refer to GI and keep him home until the scope', 'Decline, and plan a return this week'], 4, 'The pattern and the normal exam point to school refusal, and each week away makes the return harder. The main goal is an early return, in steps if needed. A note, a long wait or tutoring at home rewards staying away.', ['refuse03', 'refuse']),
  Q('anxiety-children', 4, 'Which drug has a US label for generalized anxiety disorder from the age of 7?', ['Sertraline', 'Escitalopram', 'Buspirone', 'Fluoxetine', 'Hydroxyzine extended release'], 1, 'Escitalopram has had this label since 2023, and duloxetine is the other one. Sertraline has a child label only for OCD, from 6 years, although it has the best known anxiety trial. Buspirone did no better than placebo in two trials with children.', ['escit', 'sert', 'buspi']),
  Q('anxiety-children', 5, 'Ten days after starting sertraline 25 mg, a 9-year-old is restless, giggly and awake until midnight. She has no suicidal thoughts and no family history of bipolar disorder. What is the best step?', ['Raise the dose to 50 mg', 'Add melatonin and go on', 'Diagnose bipolar disorder and start a mood drug', 'Lower or pause the dose and see her soon'], 3, 'New restlessness, silliness and poor sleep within weeks of an SSRI is most often activation, which settles when the dose comes down. Raising it makes it worse. Bipolar disorder is a diagnosis over time and not from ten days on a new drug.', ['sert', 'escit']),
  Q('anxiety-children', 6, 'A 5-year-old talks all day at home and has not said a word in kindergarten for 4 months. Hearing is normal. The teacher thinks she is stubborn. What is the most likely diagnosis?', ['Oppositional behavior', 'Hearing loss', 'Selective mutism', 'Normal settling in'], 2, 'Normal speech at home and silence in school for over 1 month, beyond the first month of school, is selective mutism, an anxiety disorder. She cannot speak there: it is not that she will not. Waiting longer is not kind, because each silent month makes silence the rule.', ['mute']),
  Q('anxiety-children', 7, 'A 12-year-old responded fully to CBT. His parents ask about the future. What do the CAMS follow-up studies show?', ['Responders never relapse', 'About half of responders relapse at some point', 'Only drug treatment protects against a later relapse', 'Most are ill all the time as adults'], 1, 'About 48 in 100 responders had relapsed when seen 6 years later, and 22 in 100 of all children stayed well at every yearly visit. The type of first treatment made no difference by then. This is a reason for check-ins and a short plan for early signs, not for gloom.', ['camels6', 'camels4']),
];
const kidCards = C('anxiety-children', [
  ['CAMS response at 12 weeks', 'CBT plus sertraline 81, CBT 60, sertraline 55, placebo 24 in 100.'],
  ['Accommodation', 'Changes the family makes so that the child does not feel anxious. It eases today and feeds the fear.'],
  ['SPACE', 'A treatment for parents alone: fewer accommodations, more support. As good as CBT in 124 children of 7 to 14.'],
  ['School refusal or truancy?', 'Refusal: distress, and the parents know. Truancy: hidden, for other rewards.'],
  ['First goal in school refusal', 'An early return, in steps if needed.'],
  ['Selective mutism: how long?', 'At least 1 month, beyond the first month of school.'],
  ['Escitalopram for generalized anxiety, 7 to 17 years', '10 mg once a day, up to 20 mg after 2 weeks or more.'],
  ['Duloxetine for generalized anxiety, 7 to 17 years', '30 mg for 2 weeks, then 30 to 60 mg a day.'],
  ['Activation', 'Restless, silly, sleepless or angry in the first weeks of an SSRI. Lower the dose.'],
  ['After CAMS: well at every yearly visit?', '22 in 100. About half went back and forth.'],
]);
const kidCases: CaseFile[] = [
  K('anxiety-children', 1, 'The parking lot', 'Leo, 7, second grade in Royal Palm Beach, two mothers, one baby sister. Seen over 12 weeks and again a year later.', [
    step('Since his sister\'s birth 2 months ago Leo cries at drop-off, sleeps in his mothers\' bed and calls from school. This week he did not leave the car on 3 days.', [['School days missed', '3 of 5', 'high'], ['Weekend symptoms', 'none'], ['Exam', 'normal']], [
      ['-Keep him home until he is calm, then try again with a fresh start next Monday', 'Calm comes from going, not from waiting.'],
      ['+Plan his return for tomorrow, with a person who meets him at the car', 'Three days missed is early. A short, warm handover by staff works better than a long goodbye.'],
      ['-Refer to psychiatry and wait 4 months', 'A referral is fine. The wait is not.'],
    ]),
    step('What is the first step on the ladder if a full day fails?', [], [
      ['+Two hours in class each morning, longer every two days', 'In the building, at the usual time, in his own class. The morning is the hard part, so start there.'],
      ['-Two hours of work at home on a tablet', 'He would learn that home is the place for school.'],
      ['-Afternoons only', 'This skips the morning, which is the part he fears.'],
    ]),
    step('Week 3: he attends full days. At night a parent still lies beside him for 90 minutes. The mothers want to stop everything at once.', [['Attendance', '100%'], ['SCARED (parent)', '31', 'high']], [
      ['-End the bed, the calls and the notes on the same night', 'Three changes at once bring three storms. The parents give in, and he learns to hold out.'],
      ['-Leave the nights as they are for ever, because school is what counts', 'He is ready for the next brave step.'],
      ['+Choose the bedtime, tell him in advance, shorten the stay each week', 'One accommodation, announced, held for 2 weeks: "This is hard, and you can do it."'],
    ]),
    step('Week 12: he sleeps alone on 6 of 7 nights.', [['SCARED (parent)', '17'], ['School', 'full weeks']], [
      ['-Start sertraline to be safe', 'He got well without it.'],
      ['+Set a check-in for the end of August', 'After a long break is when refusal returns.'],
      ['-Tell the family that it is over for good', 'About half of children who respond slip at some point. Saying so prepares them.'],
    ]),
    step('A year later, after a week of flu, he refuses on Monday. His mother calls at 7:30.', [['Fever', 'none for 3 days'], ['Exam by the nurse', 'well']], [
      ['-Give him until next Monday to recover', 'A second week at home turns a slip into a relapse.'],
      ['-Begin a new full assessment', 'The pattern is known. Act on it today.'],
      ['+Go today with last year\'s plan', 'The family knows how. Quick use of the old plan keeps it short.'],
    ]),
  ], 'Early return, one accommodation at a time, and a plan for the Monday after every break.', ['refuse03', 'avoid', 'space', 'camels6']),
  K('anxiety-children', 2, 'Amina finds her voice', 'Amina, 13, eighth grade in Orlando, honors student. Social anxiety, seen over 14 months.', [
    step('She eats lunch in the bathroom, takes zeros for oral reports and has no social media. She wants help. The SCARED is high.', [['SCARED (child)', '42', 'high'], ['PHQ-9', '9'], ['Suicidal thoughts', 'asked directly: none']], [
      ['+Offer CBT with exposure and discuss adding an SSRI', 'She is ill enough for either or both. In CAMS both together helped 81 in 100, and CBT alone 60.'],
      ['-Have the school excuse her from all oral reports until high school', 'It is an accommodation with a letterhead.'],
      ['-Hydroxyzine before every school day', 'It makes her sleepy and teaches nothing.'],
    ]),
    step('She starts CBT. After 10 sessions she eats in the cafeteria with one friend. Reports are still impossible.', [['SCARED', '34', 'high'], ['Sessions', '10']], [
      ['-Stop CBT because it failed', 'She gained 8 points and a lunch table.'],
      ['+Go on with CBT and add sertraline 25 mg', 'Partial response is the moment for the combination. The use is off label, and that is said and written down.'],
      ['-Start at 100 mg to save time', 'High starts bring activation.'],
    ]),
    step('When do you check on her after the first tablet?', [], [
      ['-In 3 months, when the refill is due and the drug has had time to work', 'The boxed warning is about the first weeks.'],
      ['-Only if the parents call', 'She may not tell them.'],
      ['+Within 1 to 2 weeks, asking about sleep, restlessness and suicidal thoughts', 'Early contact is the safety step of this drug at this age.'],
    ]),
    step('Week 16 on 100 mg: she gives a report to five classmates, then to the class.', [['SCARED', '18'], ['Weight and height', 'on her curves']], [
      ['+Go on for 6 to 12 months, then taper in a calm period', 'The aim is a stable year with practice in it. June is better than exam week.'],
      ['-Stop now: she did it', 'One report is a start. Stopping now risks the gain.'],
      ['-Raise to 200 mg, because the drug works and more may work better', 'She is well. More drug adds only side effects.'],
    ]),
    step('Month 14: she stopped the drug in June and starts high school in August. SCARED is 20. She turned down two parties in 3 weeks.', [['SCARED', '20'], ['New avoidance', '2 parties']], [
      ['-Restart sertraline at 100 mg today and see her in 3 months', 'The score is under the cut-off. The first tool is the ladder.'],
      ['+Two booster sessions and one small party this month', 'New avoidance is the earliest sign. It answers to practice.'],
      ['-Say that parties do not matter', 'Avoidance spreads from the small things.'],
    ]),
  ], 'Therapy first or together, slow dose steps with early contact, and booster sessions when avoidance creeps back.', ['cams', 'sert', 'afp22', 'camels4']),
];

/* ───────────── 5. sleep, caffeine and stress ───────────── */
const sl: Topic = {
  id: 'sleep-stress', name: 'Sleep, caffeine and the stress cycle', short: 'Sleep', pillar: 'mood', hue: 230, icon: 'Moon',
  oneLiner: 'Less time in bed, a fixed wake time and an early last coffee mend more nights than any pill.',
  bigIdeas: [
    'Two forces make sleep: pressure that builds while awake, and a clock that says when.',
    'Chronic insomnia is 3 or more bad nights a week for 3 months or longer, with a bad day after, in someone with time to sleep.',
    'What started it is often long gone. What keeps it going is time awake in bed, naps, sleeping in and fear of the night.',
    'CBT for insomnia (CBT-I) is the first treatment at any adult age. Its strongest part is a shorter window in bed.',
    'Half of a coffee is still in the blood about 5 hours later, and about 10 hours later at the end of pregnancy.',
  ],
  tools: ['sleep-window', 'two-process', 'caffeine-clock'],
  facts: [
    F('Words used on this page', '- Time in bed: from lights out to getting up.\n- Sleep latency: minutes to fall asleep. WASO: minutes awake after first falling asleep.\n- Sleep efficiency: time asleep divided by time in bed, in percent. 85% or more is usual in good sleepers.\n- Sleep pressure (process S): grows with every hour awake.\n- Body clock (process C): the daily wave of alertness.\n- Sleep window: the hours a person is allowed in bed during treatment.\n- Stimulus control: bed is for sleep, not for lying awake.\n- CBT-I: cognitive behavioral therapy for insomnia.', ['aasm21', 'spiel', 'twop']),
    F('Chronic insomnia disorder', '- Trouble falling asleep, staying asleep, or waking too early.\n- At least 3 nights a week for at least 3 months.\n- With daytime harm: tired, poor focus, low mood, mistakes.\n- With enough chance to sleep. A nurse with two jobs and 5 free hours has too little time, not insomnia.\nUp to 10 in 100 adults have it. Loud snoring with pauses, or an urge to move the legs, points to another sleep disorder: see Pulmonologic Master and Neuro Master.', ['eins', 'aasm21']),
    F('Two forces make sleep', 'Pressure (S) rises along a curve while awake and falls fast in deep sleep. The clock (C) pushes for wakefulness through the evening and lets go at night. Sleep comes when pressure is high and the clock lets go. A late nap spends the pressure. Sleeping in moves the clock later. Night workers sleep short days because the clock is calling them awake.', ['twop']),
    F('Why it lasts: three layers', '- Predisposing: a light sleeper, a worrier, a family trait.\n- Precipitating: a birth, a job loss, an illness, a trip.\n- Perpetuating: more hours in bed, naps, sleeping in, watching the clock, fear of the night.\nTreatment works on the third layer, because it is the only one still active. Insomnia and anxiety feed each other. Treat both. Do not wait for one to cure the other.', ['spiel', 'aasm21']),
    F('CBT-I: what is in it, what it does', '- Parts: sleep window, stimulus control, thoughts about sleep, relaxation, some hygiene.\n- In 20 trials people fell asleep 19 minutes faster, lay awake 26 minutes less, and gained 10 points in sleep efficiency.\n- Total sleep grew by only 8 minutes at first. The night gets solid before it gets long.\n- Remission is 33 points more frequent than in control groups.\n- Digital programs work; guided ones slightly better.', ['trauer', 'aasm21', 'eins']),
    F('The sleep window: the arithmetic', '- Keep a diary for 1 to 2 weeks.\n- Window = average time asleep, and never under 5 hours. Some clinics use 5.5 hours, or add 30 minutes for comfort.\n- Fix the wake time. Count back for the bedtime.\n- Each week work out the efficiency. 90% or more: add 15 to 30 minutes. 85 to 89%: leave it. Under 85%: take 15 to 30 minutes off, down to the floor.\n- Older adults: 85% and 80%.\nExample: 5 h 45 min asleep in 8 h 30 min in bed is 68%. Window 5 h 45 min, up at 6:30, bed at 00:45.', ['spiel'], { varies: true }),
    F('Who should not have a tight window', 'Epilepsy, sleepwalking and similar disorders, untreated breathing problems in sleep, and people whose sleepiness could kill: long-haul drivers, air traffic controllers, operators of heavy machines. Use care in bipolar disorder, where short sleep can set off mania. Warn everyone of 2 to 3 sleepy weeks, and of not driving when drowsy. In the HABIT trial (642 adults) nurses taught it in 4 sessions; the insomnia score was 3 points lower at 6 months (10.9 against 13.9), with no serious harm from it.', ['spiel', 'habit']),
    F('Stimulus control', '- To bed only when sleepy, not just tired.\n- Awake for what feels like 20 minutes: get up, do something dull in low light, come back when sleepy.\n- Bed for sleep (and sex), not for phone, food or work.\n- Up at the same time every day, weekends too.\n- No naps, or one before 3 pm of 20 minutes at most for safety.\nIt teaches the brain again that bed means sleep.', ['aasm21']),
    F('Sleep hygiene alone is weak', 'A leaflet with "cool, dark, no coffee" is not a treatment for chronic insomnia. In trials it is the control group, and the American review did not find it effective as a single therapy. Screens matter mostly because they push bedtime later, so agree on a time for the phone to leave the bedroom.', ['aasm21', 'habit']),
    F('Caffeine: dose', '- Most adults: up to about 400 mg a day.\n- 12 oz (355 mL): brewed coffee 113 to 247 mg, black tea 71, green tea 37, soda 23 to 83, energy drink 41 to 246.\n- In pregnancy the usual advice is under 200 mg a day: ask the prenatal team.\n- Children and teenagers: no energy drinks. In the young, too much brings a fast heartbeat, anxiety and poor sleep.', ['cafda']),
    F('Caffeine: time', '- Peak 15 to 120 minutes after the drink. Half-life about 5 hours, from 1.5 to 9.5 between people.\n- On the birth control pill: 7.9 hours against 5.4.\n- In the last weeks of pregnancy: 10.5 hours against 3 in the same study.\n- One 400 mg dose disturbed sleep even 12 hours before bed. A 100 mg dose 4 hours before bed did not (23 young men).\n- Pooled trials: 45 minutes less sleep; the last cup about 9 hours before bed.', ['cafpk', 'cafpill', 'cafpreg', 'cafrct', 'cafma'], { updated: 'Dose and timing trial 2025' }),
    F('Sleep medicines: who and how long', 'After or beside CBT-I, for the shortest time that helps. Europe: benzodiazepines and Z-drugs for 4 weeks at most; daridorexant for 3 months or longer; slow-release melatonin from 55 years for up to 3 months. The American guideline gives only weak advice for any drug, and suggests against trazodone, diphenhydramine, melatonin and valerian. None goes with alcohol.', ['eins', 'aasm17'], { varies: true }),
    F('Doses and warnings', '- Doxepin: 6 mg, from 65 years 3 mg, within 30 minutes of bed and not within 3 hours of a meal. For waking at night.\n- Zolpidem: women 5 mg, men 5 or 10 mg, from 65 years 5 mg. Maximum 10 mg, with 7 to 8 hours left. Boxed warning: sleepwalking and sleep-driving, even after one tablet. Once it happens, never again.\n- Daridorexant: 25 to 50 mg within 30 minutes of bed, with 7 hours left. Not in narcolepsy. It took 18 minutes (50 mg) or 12 minutes (25 mg) off the time awake against placebo.\nAll can leave a person slow behind the wheel the next morning.', ['doxe', 'zolp', 'zbox', 'darid']),
    F('Children and teenagers: hours', 'In 24 hours, on most days:\n- 4 to 12 months: 12 to 16 (with naps)\n- 1 to 2 years: 11 to 14 (with naps)\n- 3 to 5 years: 10 to 13 (with naps)\n- 6 to 12 years: 9 to 12\n- 13 to 18 years: 8 to 10\nA teenager\'s clock runs late, and the school bell does not. Fix the wake time first, get daylight in the morning, and keep weekend sleep-ins under about an hour.', ['hours', 'twop']),
    F('Melatonin in children', 'Habits come first: a fixed bedtime, a short routine, no screens in bed. If the family still wants to try melatonin, talk about the dose and the time with them. In the US it is a supplement. In one study the content ran from less than half to more than four times the label, worst in chewable tablets. Look for the USP Verified mark, and store it like a medicine, out of reach. Zolpidem is not for children: no benefit in a trial, and hallucinations in 7 in 100.', ['melat', 'zolp']),
  ],
  traps: [
    'Telling a person with insomnia to go to bed earlier. More time in bed means more time awake in bed.',
    'Setting a window from one bad night. Use at least a week of diary.',
    'Handing out the hygiene leaflet and calling it treatment.',
    'Zolpidem 10 mg for a woman or for anyone of 65 or over as a first dose.',
    'Missing the 4 pm energy drink in a teenager with "insomnia".',
    'Diphenhydramine for an older adult: confusion, falls, and little sleep gained.',
  ],
};
const slQ: Question[] = [
  Q('sleep-stress', 1, 'A two-week diary shows an average of 6 hours asleep in 9 hours in bed. What is the sleep efficiency, and what is the first sleep window for this 45-year-old office worker?', ['150%, window 9 h', '67%, window 6 h', '67%, window 9 h', '75%, window 4 h'], 1, 'Six divided by 9 is 67%, and the first window is the average time asleep: 6 hours, with a fixed wake time. Leaving 9 hours in bed keeps the 3 hours awake. A window of 4 hours is under the 5-hour floor.', ['spiel']),
  Q('sleep-stress', 2, 'After a week with a 6-hour window the diary shows 5 h 35 min asleep, an efficiency of 93%. She is sleepy at 4 pm but safe. What now?', ['Cut the window by 30 minutes', 'Keep it for 3 months', 'Stop, because she sleeps less', 'Add 15 to 30 minutes', 'Go straight back to 9 hours'], 3, 'At 90% or more the window grows by 15 to 30 minutes a week. Sleep is now solid and can be made longer. Going straight back to 9 hours would return her to where she began.', ['spiel']),
  Q('sleep-stress', 3, 'A woman in week 37 of pregnancy drinks a 200 mg coffee at 2 pm. With a half-life of 10 hours, about how much is left at midnight?', ['About 100 mg', 'About 50 mg', 'About 25 mg', 'None'], 0, 'Ten hours is one half-life, so half of 200 mg is left: 100 mg, about a fresh small cup at bedtime. With the usual 5 hours, two half-lives would pass and 50 mg would remain. Late pregnancy slows the breakdown of caffeine to about a third of its speed.', ['cafpreg', 'cafpk']),
  Q('sleep-stress', 4, 'Which first treatment do the European and American guidelines give for chronic insomnia in a healthy 60-year-old?', ['Zolpidem 10 mg', 'Trazodone 50 mg', 'Fast-release melatonin', 'A sleep hygiene leaflet', 'CBT for insomnia'], 4, 'CBT-I comes first at any adult age, because its gains last and it has few harms. Zolpidem 10 mg is a drug for a few weeks at most and above the usual first dose at older ages. Trazodone and fast-release melatonin are advised against, and hygiene alone does not treat chronic insomnia.', ['eins', 'aasm17', 'aasm21']),
  Q('sleep-stress', 5, 'A father gives his 6-year-old a 5 mg melatonin gummy each night. He asks if it is the amount on the label. What is the most accurate reply?', ['Yes, the FDA checks each batch', 'It may be far more or far less', 'It is always a little less', 'Gummies contain none'], 1, 'Melatonin is sold as a supplement, and in one study the content ran from under half to over four times the label. Chewable forms varied most. A USP Verified product is the safer pick, and a fixed bedtime routine often makes it unnecessary.', ['melat']),
  Q('sleep-stress', 6, 'A man takes zolpidem 5 mg and is found cooking at 3 am with no memory of it. He slept well otherwise. What do you do?', ['Halve the tablet', 'Give it only on weekends, when he can sleep in', 'Stop it and never restart this group', 'Change to zaleplon', 'Raise it to 10 mg'], 2, 'A complex sleep behavior is a boxed warning: the drug is stopped for good, because serious injuries and deaths have followed, even at low doses. Zaleplon and eszopiclone carry the same warning and are out too. A lower dose does not make it safe.', ['zbox', 'zolp']),
  Q('sleep-stress', 7, 'A long-haul truck driver has chronic insomnia. Which part of CBT-I should NOT be used in its usual form?', ['A fixed wake time', 'A tight sleep window', 'Leaving bed when awake', 'Work on worries about sleep'], 1, 'The first weeks of a tight window make people sleepier by day, which is dangerous at the wheel of a truck. The other parts carry no such risk. A gentle version, which trims time in bed slowly, may be possible with a sleep specialist.', ['spiel']),
];
const slCards = C('sleep-stress', [
  ['Chronic insomnia: how often, how long?', '3 or more nights a week for 3 months or longer, with daytime harm and enough chance to sleep.'],
  ['Sleep efficiency', 'Time asleep divided by time in bed, times 100.'],
  ['First sleep window', 'The average time asleep from 1 to 2 weeks of diary, never under 5 hours.'],
  ['When to widen, keep or cut the window', '90% or more: add 15 to 30 min. 85 to 89%: keep. Under 85%: take 15 to 30 min off.'],
  ['The two processes of sleep', 'S: pressure that builds while awake. C: the body clock.'],
  ['The three layers of insomnia', 'Predisposing, precipitating, perpetuating. Treat the third.'],
  ['Half-life of caffeine', 'About 5 h; about 8 h on the pill; about 10 h at the end of pregnancy.'],
  ['Caffeine limit for most adults', 'About 400 mg a day.'],
  ['Sleep a teenager needs', '8 to 10 hours.'],
  ['Zolpidem first dose', 'Women 5 mg, men 5 or 10 mg, from 65 years 5 mg, with 7 to 8 hours left.'],
]);
const slCases: CaseFile[] = [
  K('sleep-stress', 1, 'Nine hours in bed', 'Priya, 49, bookkeeper in Kissimmee. Insomnia for 2 years, seen over 6 months.', [
    step('It began when she lost her job. She has a new one, and still lies awake. She goes to bed at 9:30 "to catch up" and gets up at 6:30.', [['Time in bed', '9 h', 'high'], ['Time asleep (2-week diary)', '5 h 50 min'], ['Efficiency', '65%', 'low'], ['Snoring, leg urge', 'none']], [
      ['-Bed at 9:00 with a warm drink, to give her more chance', 'She already has 3 spare hours, all of them awake.'],
      ['-Zolpidem 10 mg', 'The first treatment is CBT-I, and the first dose in women is 5 mg.'],
      ['+Window 5 h 50 min: bed at 00:40, up at 6:30', 'The window equals her average sleep. The wake time stays, the bedtime moves.'],
    ]),
    step('Day 5: "I am exhausted, and I sleep." She asks if she may nap after work, before she drives home.', [['Asleep', '5 h 20 min'], ['Efficiency', '91%']], [
      ['+One nap of up to 20 minutes before the drive, for safety', 'Safety first. A short nap before 3 pm or before driving is a fair price.'],
      ['-Sleep in on Saturday until 9 to pay back what she lost', 'It moves the clock and spends the pressure for Saturday night.'],
      ['-Stop the treatment', 'Sleepy and solid is what week 1 looks like.'],
    ]),
    step('Week 3. What do you do with the window?', [['Asleep', '5 h 45 min'], ['Window', '6 h 05 min'], ['Efficiency', '95%']], [
      ['-Hold until she feels rested', 'At 90% or more the window grows. Waiting keeps her tired.'],
      ['+Add 15 to 30 minutes', 'Bedtime moves earlier in small steps, as long as the nights stay solid.'],
      ['-Give back all 9 hours', 'The empty hours would return with the clock-watching.'],
    ]),
    step('Week 9.', [['Window', '7 h 15 min'], ['Asleep', '6 h 35 min'], ['Efficiency', '91%'], ['GAD-7', '5 (was 10)']], [
      ['-Go on up to 9 hours as planned at the start', '9 hours was the problem. She needs what she sleeps.'],
      ['-Add a drug to reach 8 hours', 'She feels well. Eight is an average, not a duty.'],
      ['+Stay near here and let the day decide', 'Rested by day with solid nights is the goal.'],
    ]),
    step('Month 6: her father is ill, and she has slept badly for 8 nights.', [], [
      ['+Shorten the window for a week, keep the wake time', 'She knows the tool. Used early, it stops a bad week from becoming a bad year.'],
      ['-Go to bed at 9:00 this week to be strong for him', 'This is how it began two years ago.'],
      ['-Diphenhydramine every night', 'Guidelines suggest against it.'],
    ]),
  ], 'Match time in bed to time asleep, hold the wake time, widen slowly, and reuse the tool at the first bad week.', ['spiel', 'aasm21', 'aasm17', 'zolp']),
  K('sleep-stress', 2, 'Up at 1 am, bus at 6:40', 'Jordan, 15, sophomore and gamer in West Palm Beach. Five months.', [
    step('He falls asleep at 1 am and gets up at 6. On weekends he sleeps from 2 am to noon. He naps from 4 to 6 pm. Teachers say he is "checked out".', [['School-night sleep', '5 h', 'low'], ['Weekend sleep', '10 h'], ['Needed at 15', '8 to 10 h']], [
      ['-Chronic insomnia: start a tight sleep window of 5 hours from midnight to 5 am', 'He sleeps 10 hours when he may. The hours are late and few, not broken.'],
      ['+A late clock and too little time: ask about naps, drinks and screens', 'Sleeping well at the wrong hours is a timing problem. The fix is light, time and habits.'],
      ['-Zolpidem to reset him', 'Not for children: no benefit in a trial, with hallucinations in 7 in 100.'],
    ]),
    step('He drinks an energy drink of 200 mg caffeine at 6 pm "for homework".', [['Half-life', 'about 5 h'], ['Left at 11 pm', 'about 100 mg', 'high']], [
      ['-Move it to 8 pm, after dinner', 'Later is worse.'],
      ['-Swap it for two cups of coffee, which are natural', 'The same caffeine in another cup.'],
      ['+Stop the energy drinks, stepping down over a week', 'At 11 pm he has a cup of coffee in his blood. Teenagers are advised to skip these drinks.'],
    ]),
    step('What moves his clock earlier?', [], [
      ['+Up at 7 on weekends too, daylight at once, no nap', 'The wake time and morning light pull the clock. Without the nap, pressure is high at 10:30.'],
      ['-Bed at 9 pm from tonight', 'His clock is still wide awake at 9. He would lie there and learn to hate it.'],
      ['-Sleep until noon to repay the debt', 'Each noon morning pushes the clock later, like a flight west.'],
    ]),
    step('Month 2: asleep by 11, up at 6:15. His mother bought melatonin gummies, 10 mg.', [['School-night sleep', '7 h 15 min', 'low'], ['Weekend wake time', '7:30']], [
      ['-Tell her to double it to 20 mg, since it is natural and he still sleeps under 8 hours', 'The true dose is unknown, and he is improving without it.'],
      ['+Hold them; if he uses any, choose a USP Verified product with advice on dose and time', 'Habits did the work. Content of chewables runs from under half to over four times the label.'],
      ['-Say that it is dangerous poison', 'Not so. It is an unregulated supplement that needs care.'],
    ]),
    step('Month 5: finals week. He is back at 5 hours and asks for "something to focus".', [['School-night sleep', '5 h', 'low'], ['PHQ-9', '4']], [
      ['-A stimulant for 2 weeks', 'Tired is not ADHD.'],
      ['-Let him nap from 4 to 6 again', 'It takes the pressure he needs at 10:30.'],
      ['+Go back to the fixed wake time and protect 8 hours', 'The best study aid he has. The plan worked in month 2, and it will work again.'],
    ]),
  ], 'A teenager who sleeps well at the wrong hours needs a fixed wake time, morning light, no late caffeine and no late nap.', ['hours', 'cafda', 'cafpk', 'melat', 'zolp', 'twop']),
];

export const DOMAIN: Domain = {
  sources,
  topics: [dx, pn, rx, kid, sl],
  questions: [...dxQ, ...pnQ, ...rxQ, ...kidQ, ...slQ],
  flashcards: [...dxCards, ...pnCards, ...rxCards, ...kidCards, ...slCards],
  cases: [...dxCases, ...pnCases, ...rxCases, ...kidCases, ...slCases],
  notConfirmed: [
    'Anxiety: DSM-5-TR itself is closed. Its time and symptom counts were read in the Merck Manual, a BMC table and an AAFP review. The 6-month rule for social anxiety and phobias comes from a table in the AAFP review.',
    'The severity bands of the GAD-7 (5, 10, 15) are the standard published ones; the abstract of the first study does not print them.',
    'Most trials on these pages (CAMS, CAMELS, SPACE, relapse after stopping, CBT meta-analyses, network meta-analyses) were read as abstracts.',
    'The AACAP 2020 guideline was read as an abstract; the length of treatment in children comes from an AAFP review that cites it.',
    'The duloxetine label was a repackager copy from 2020, and the hydroxyzine label a version from 2014. Neither mentions later changes.',
    'Normal fears by age, the caffeine limit of 200 mg in pregnancy, the late body clock of teenagers, care with sleep restriction in bipolar disorder, the 20-minute rule, the nap limit and the advice on a weight check at each visit are usual teaching, not quoted from an opened guideline.',
    'The rise and fall times of sleep pressure in the two-process drawing (about 18 and 4 hours) are the commonly quoted values; the paper that was open does not state them.',
    'That buspirone is not advised in severe liver disease was not re-read in the label.',
    'Selective mutism, school refusal and accommodation plans rest on reviews and small trials. No trial has tested the exact steps in the return planner.',
    'All fear curves, diaries, body signals and yearly courses in the tools are generated teaching models anchored to the cited trials, not patient data.',
  ],
};
