import type { CaseFile, CaseStep, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Children: weight, attention, allergy, growth.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `cd-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `cd-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `cd-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
/** A case step. The first letter of a choice marks it: "+" correct, "-" not. */
const step = (prompt: string, rows: D[], choices: [string, string][]): CaseStep => ({
  prompt, ...(rows.length ? { data: rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) })) } : {}),
  choices: choices.map(([t, feedback]) => ({ text: t.slice(1), feedback, ...(t[0] === '+' ? { correct: true } : {}) })),
});
const K = (topic: string, n: number, title: string, setting: string, steps: CaseStep[], takeaway: string, src: string[]): CaseFile => ({ id: `case-${topic}-${n}`, topic, title, setting, steps, takeaway, src: src.map((s) => `cd-${s}`) });

const sources: Source[] = [
  S('aap-flow', 'American Academy of Pediatrics. Obesity evaluation and treatment algorithm. 2022', 2022, 'https://downloads.aap.org/AAP/PDF/Obesity/Treatment%20Flow_12.19.22.pdf'),
  S('aap-key', 'Key action statements of the AAP clinical practice guideline on obesity 2023 (Maine AAP summary)', 2023, 'https://www.maineaap.org/assets/resources/Summary_Key-Statements-11.17.pdf', 'summary of the guideline'),
  S('aap-refer', 'AAP obesity guideline 2023: treatment recommendations (Guideline Central)', 2023, 'https://guidelinecentral.com/guideline/2387442', 'summary of the guideline'),
  S('aap-full', 'Hampl SE and others. Clinical practice guideline for the evaluation and treatment of children and adolescents with obesity. Pediatrics 2023', 2023, 'https://renaissance.stonybrookmedicine.edu/system/files/Obesity%20guidelines%202023.pdf'),
  S('cdc-bmi', 'CDC. Child and teen BMI categories', 2024, 'https://cdc.gov/bmi/child-teen-calculator/bmi-categories.html'),
  S('ema-95', 'European Medicines Agency. Wegovy product information: table of CDC 95th percentile BMI by age and sex, 12 to 17.5 years', 2026, 'https://www.ema.europa.eu/documents/product-information/wegovy-epar-product-information_de.pdf'),
  S('cdc-85', 'CDC. BMI-for-age training: worked examples', 2005, 'https://stacks.cdc.gov/view/cdc/141887/cdc_141887_DS1.pdf'),
  S('uspstf', 'US Preventive Services Task Force. High body mass index in children and adolescents: interventions. 2024', 2024, 'https://uspstf.ahrq.gov/uspstf/index.php/recommendation/obesity-in-children-and-adolescents-screening'),
  S('stepteens', 'Weghuber D and others. Once-weekly semaglutide in adolescents with obesity (STEP TEENS). N Engl J Med 2022', 2022, 'https://doi.org/10.1056/NEJMoa2208601', 'abstract only'),
  S('wegovy', 'Wegovy (semaglutide) prescribing information, FDA 2026', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/215256s031,218316s00lbl.pdf'),
  S('scalekids', 'Fox CK and others. Liraglutide for children 6 to under 12 years of age with obesity (SCALE Kids). N Engl J Med 2024', 2024, 'https://doi.org/10.1056/NEJMoa2407379', 'abstract only'),
  S('surmount', 'Contemporary Pediatrics. Tirzepatide in adolescents with obesity (SURMOUNT-ADOLESCENTS), 2026', 2026, 'https://www.contemporarypediatrics.com/view/tirzepatide-cuts-bmi-18-5-in-adolescents-with-obesity', 'news summary of the JAMA paper'),
  S('qsymia', 'Qsymia (phentermine and topiramate) prescribing information, FDA 2026', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/022580s032lbl.pdf'),
  S('setmel', 'Imcivree (setmelanotide) label. DailyMed', 2026, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=70c3ccf7-4df0-4c75-ba07-fede9970c8d9'),
  S('teenlabs', 'Ryder JR and others. Ten-year outcomes after bariatric surgery in adolescents (Teen-LABS). N Engl J Med 2024', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11753263'),
  S('nchs', 'CDC, National Center for Health Statistics. Overweight, obesity and severe obesity in US children, August 2021 to August 2023', 2024, 'https://www.cdc.gov/nchs/data/hestat/hestat112.htm'),
  S('track', 'Simmonds M and others. Predicting adult obesity from childhood obesity: systematic review. Obes Rev 2016', 2016, 'https://doi.org/10.1111/obr.12334', 'abstract only'),
  S('aap-adhd', 'Wolraich ML and others. Clinical practice guideline for ADHD in children and adolescents. Pediatrics 2019', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7067282'),
  S('concerta', 'Concerta (methylphenidate extended-release) prescribing information, FDA 2026', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/021121s34s40s45lbl.pdf'),
  S('amph', 'Adderall XR, Vyvanse and related amphetamine labels, FDA 2026', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/021303s040,021977s052,208510s009,022063s007lbl.pdf'),
  S('fda-xr', 'FDA drug safety communication: extended-release stimulants and weight loss under 6 years. June 30, 2025', 2025, 'https://www.fda.gov/drugs/drug-safety-communications/fda-requires-expanded-labeling-about-weight-loss-risk-patients-younger-6-years-taking-extended'),
  S('atomox', 'Strattera (atomoxetine) prescribing information, FDA 2026', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/021411s053lbl.pdf'),
  S('vilox', 'Qelbree (viloxazine extended-release) label. DailyMed', 2026, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=aedf408d-0f84-418d-9416-7c39ddb0d29a'),
  S('guanf', 'Guanfacine extended-release label. DailyMed', 2026, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=36fd53a6-7006-4955-a3cd-b1c08cf84d6c'),
  S('centan', 'FDA review of centanafadine (Simtriyo), 2026', 2026, 'https://www.fda.gov/media/194782/download'),
  S('mta', 'Swanson JM and others. Young adult outcomes in the follow-up of the MTA study: symptoms and height. J Child Psychol Psychiatry 2017', 2017, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6168061/'),
  S('waxmonsky', 'Waxmonsky JG and others. Trial of interventions to improve growth in children with ADHD on stimulants. J Am Acad Child Adolesc Psychiatry 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7048642'),
  S('cortese', 'Cardiovascular effects of ADHD medicines: network meta-analysis of 102 trials. Lancet Psychiatry 2025', 2025, 'https://eprints.soton.ac.uk/500906', 'abstract only'),
  S('zhang', 'Zhang L and others. ADHD medications and long-term risk of cardiovascular diseases. JAMA Psychiatry 2024', 2024, 'https://eprints.soton.ac.uk/488997/1/jamapsychiatry_zhang_2023_oi_230086_1706192516.35527.pdf'),
  S('cdc-adhd', 'CDC. Data and statistics on ADHD', 2025, 'https://www.cdc.gov/adhd/data/index.html'),
  S('crash', 'Chang Z and others. ADHD medication and motor vehicle crashes. JAMA Psychiatry 2017', 2017, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5539840'),
  S('misuse', 'National Institute on Drug Abuse. School prevalence of stimulant therapy and misuse among teens. 2023', 2023, 'https://nida.nih.gov/news-events/news-releases/2023/04/school-prevalence-of-stimulant-therapy-for-adhd-associated-with-higher-rates-of-prescription-stimulant-misuse-among-teens', 'press release of a JAMA Network Open study'),
  S('leap', 'Du Toit G and others. Randomized trial of peanut consumption in infants at risk for peanut allergy (LEAP). N Engl J Med 2015', 2015, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4416404'),
  S('niaid', 'NIAID addendum guidelines for the prevention of peanut allergy: clinician summary', 2017, 'https://www.niaid.nih.gov/sites/default/files/peanut-allergy-prevention-guidelines-clinician-summary.pdf'),
  S('niaid-aafp', 'American Family Physician. Peanut allergy prevention: guidelines from NIAID. 2017', 2017, 'https://www.aafp.org/pubs/afp/issues/2017/0715/p130.html', 'summary of the guideline'),
  S('niaid-full', 'Togias A and others. Addendum guidelines for the prevention of peanut allergy in the United States. 2017', 2017, 'https://escholarship.org/content/qt4mj865qb/qt4mj865qb.pdf'),
  S('niaid-home', 'NIAID addendum guidelines, appendix D: feeding peanut to an infant at home', 2017, 'https://pubweb-prod.niaid.nih.gov/sites/default/files/addendum_guidelines_peanut_appx_d.pdf'),
  S('chop', 'Children’s Hospital of Philadelphia. Fall in food allergy diagnoses after early introduction guidelines. 2025', 2025, 'https://www.chop.edu/news/childrens-hospital-philadelphia-researchers-observe-significant-reduction-diagnosis-food', 'hospital news on a Pediatrics paper'),
  S('outmatch1', 'NIH. Omalizumab reduces allergic reactions to multiple foods (OUtMATCH stage 1). 2024', 2024, 'https://www.nih.gov/news-events/news-releases/antibody-reduces-allergic-reactions-multiple-foods-nih-clinical-trial', 'NIH news on the trial'),
  S('outmatch2', 'NIAID. Omalizumab treats multi-food allergy better than oral immunotherapy (OUtMATCH stage 2). 2025', 2025, 'https://www.niaid.nih.gov/news-events/omalizumab-treats-multi-food-allergy-better-oral-immunotherapy', 'NIH news on the trial'),
  S('palf', 'Allergic Living. Palforzia to end: what it means. February 2026', 2026, 'https://www.allergicliving.com/2026/02/06/palforzia-oit-to-end-what-it-means-for-food-allergy-patients/', 'news report quoting the company'),
  S('neffy', 'neffy (epinephrine nasal spray) prescribing information, FDA 2026', 2026, 'https://www.fda.gov/media/193790/download'),
  S('anaph', 'Golden DBK and others. Anaphylaxis: a 2023 practice parameter update. Ann Allergy Asthma Immunol 2024', 2024, 'https://www.aaaai.org/Aaaai/media/Media-Library-PDFs/Allergist%20Resources/Statements%20and%20Practice%20Parameters/Anaphylaxis-Practice-Paramaters-2023.pdf'),
  S('wao', 'World Allergy Organization. Anaphylaxis guidelines poster', 2020, 'https://www.worldallergy.org/media/PDFs/Anaphylaxis_Guidelines_Poster.pdf'),
  S('healthnuts', 'Natural history of peanut and egg allergy to age 6 years in HealthNuts. 2022', 2022, 'https://egginfo.co.uk/research/natural-history-peanut-and-egg-allergy-children-age-6-years-healthnuts-population-based', 'abstract, on an industry library page'),
  S('milk', 'Wood RA and others. The natural history of milk allergy in an observational cohort. J Allergy Clin Immunol 2013', 2013, 'https://core.ac.uk/download/345226942.pdf'),
  S('shek', 'Review quoting Shek LPC and others 2004: falling IgE and tolerance of egg and milk', 2013, 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3823325/', 'review of the original paper'),
  S('sens', 'Peanut allergy: sensitization, skin test and IgE cut-offs. Review (PMC4164910)', 2014, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4164910'),
  S('fatal', 'Umasunthar T and others. Incidence of fatal food anaphylaxis in people with food allergy. Clin Exp Allergy 2013', 2013, 'https://spiral.imperial.ac.uk/entities/publication/f7aacb3c-e9cd-4ee2-ab34-6ead52b11d51', 'abstract only'),
  S('thresh', 'Peanut eliciting doses ED01 and ED05: pooled analysis (PMC8168954)', 2021, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8168954'),
  S('fda-label', 'FDA. Food allergies: labeling and the nine major allergens', 2025, 'https://www.fda.gov/food/food-labeling-nutrition/food-allergies'),
  S('cross', 'Cross-reactivity between foods: table 2 (PMC11250430)', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11250430/table/T2', 'table only'),
  S('cdc-growth', 'CDC. Growth chart training: recommendations and rationale', 2024, 'https://www.cdc.gov/growth-chart-training/hcp/using-growth-charts/recommendations-and-rationale.html'),
  S('short', 'Barstow C, Rerucha C. Evaluation of short and tall stature in children. Am Fam Physician 2015', 2015, 'https://www.aafp.org/pubs/afp/issues/2015/0701/p43.html'),
  S('short25', 'Short and tall stature in children. Am Fam Physician 2025', 2025, 'https://www.aafp.org/afp/2025/0600/short-and-tall-stature-children'),
  S('puberty', 'Puberty disorders. Am Fam Physician 2025', 2025, 'https://www.aafp.org/afp/2025/1100/puberty-disorders'),
  S('turner', 'Gravholt CH and others. Clinical practice guidelines for the care of girls and women with Turner syndrome. 2024', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11759048/'),
  S('stadio', 'Voss LD and others. The reliability of height measurement. Arch Dis Child', 1990, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1793105', 'abstract only'),
  S('ics', 'Zhang L and others. Inhaled corticosteroids in children with persistent asthma: effects on growth. Cochrane 2014', 2014, 'https://doi.org/10.1002/14651858.CD009471.pub2'),
  S('camp', 'Kelly HW and others. Effect of inhaled glucocorticoids in childhood on adult height (CAMP). N Engl J Med 2012', 2012, 'https://doi.org/10.1056/NEJMoa1203229'),
];

/* ───────────── child-weight ───────────── */
const weight: Topic = {
  id: 'child-weight', name: 'Weight and health in children', short: 'Weight', pillar: 'child', hue: 32, icon: 'Scale',
  oneLiner: 'Measure kindly, test by age, and give enough hours of real help.',
  bigIdeas: [
    'In a child, BMI means nothing without age and sex. Above the 95th percentile, count in percent of the 95th.',
    'Obesity is a long-term condition with strong genes behind it, not a lack of will.',
    'Help is dosed in hours. Programs of 26 hours or more do about twice as much as the average program.',
    'From 12 years with obesity, offer a medicine beside the program. From 13 with severe obesity, offer a visit with a surgery center.',
    'How you talk is part of the treatment. Shame drives binge eating and missed visits.',
    'A growing child often needs time, not weight loss.',
  ],
  tools: ['bmi-map', 'program-dose', 'kid-talk'],
  facts: [
    F('The words', '- BMI: weight in kg divided by height in meters squared.\n- Percentile: how many of 100 children of the same age and sex in the reference are lower.\n- Percent of the 95th: the child’s BMI divided by the 95th percentile BMI for that age and sex, times 100.\n- IHBLT: intensive health behavior and lifestyle treatment, a family program with many hours of contact.\n- ALT: a liver enzyme in blood; it rises when fat inflames the liver.\n- Tracking: staying in the same group from childhood to adult life.\n- Weight bias: judging a person by body size.', ['aap-full', 'aap-key']),
    F('The classes', '- Overweight: 85th to under the 95th percentile\n- Class 1 obesity: from the 95th percentile\n- Class 2: from 120% of the 95th, or BMI 35, whichever is lower\n- Class 3: from 140% of the 95th, or BMI 40, whichever is lower\nClasses 2 and 3 together are severe obesity. Example: a girl of 12 with BMI 26.6 is at the 96th percentile. The CDC curves apply from 2 years.', ['aap-flow', 'cdc-bmi'], { varies: true }),
    F('How common', 'US 2021 to 2023: obesity in 14.9% of children aged 2 to 5, 22.1% at 6 to 11 and 22.9% at 12 to 19. Severe obesity in 7.0% overall. Of children with obesity, 55 in 100 still have it as teens; of teens with obesity, 80 in 100 have it as adults. Yet 70 in 100 adults with obesity were free of it when young.', ['nchs', 'track']),
    F('Why it happens', 'The brain defends body weight: hunger and energy use shift to pull weight back after a loss. Genes set much of that level. Cheap dense food, sweet drinks, short sleep, screens, stress, poverty and some drugs (steroids, many antipsychotics) push it up. Hormone disease explains under 1%. The clue is height: extra food makes a child tall for age, a hormone disease makes a child short ([[growth-watch]]).', ['aap-full']),
    F('Look for a rare cause when', '- Severe obesity starts before 5 years, above all with constant hunger or slow development: genetic testing.\n- The child is short or slowing down: thyroid, cortisol, growth hormone.\n- Weight jumped after a new drug or brain surgery.\nSetmelanotide is a drug for named causes only: from 2 years for POMC, PCSK1 or LEPR deficiency and Bardet-Biedl syndrome, from 4 years for obesity after damage to the hypothalamus.', ['aap-full', 'setmel'], { updated: 'Updated 2026' }),
    F('Tests by age', '- Blood pressure: every visit from 3 years ([[bp-children]])\n- 10 years and up with obesity: lipids, glucose or A1c, ALT\n- 10 years and up with overweight: lipids; the others when risk factors are there\n- 2 to 9 years with obesity: lipids may be checked\nAsk at each visit about snoring and pauses in sleep, hip or knee pain with a limp, headache with vision change, mood, teasing and eating.', ['aap-key', 'aap-full']),
    F('When to repeat', '- All normal: about 2 years\n- ALT from 52 IU/L in boys or 44 in girls: 3 to 6 months\n- A1c 6.0 to 6.4%: 3 to 6 months\n- A1c 5.7 to under 6.0% with a risk factor: 12 months\n- Abnormal lipids: 6 to 12 months\nDiabetes in youth is in [[dm-children]].', ['aap-flow']),
    F('The family program', 'At least 26 hours face to face over 3 to 12 months, whole family, food plus movement plus behavior skills. AAP: refer from 6 years, may offer from 2 to 5. US task force 2024 (from 6 years): all programs lower BMI by 0.7 against usual care (0.3 to 1.0). With 26 hours or more plus activity sessions, by 1.4 (0.6 to 2.2) and weight by 2.6 kg. In 18 trials, programs did not raise disordered eating.', ['aap-key', 'uspstf'], { updated: 'Updated 2024' }),
    F('Medicines: the results', 'BMI change against placebo, all beside a behavior program:\n- Semaglutide 2.4 mg, 12 to 17 years, 68 weeks: -16.1% against +0.6%. Weight down 5% or more: 73 against 18 of 100. Gut side effects 62 against 42 of 100, gallstones 4 against 0.\n- Tirzepatide, 12 to 17 years, 72 weeks, published in November 2026: -18.5% against +0.5%. Not approved for obesity under 18.\n- Liraglutide 3 mg, 6 to 11 years, 56 weeks: -5.8% against +1.6% (82 children).\nThe AAP offers drugs from 12 years and leaves 8 to 11 to judgment. The US task force found the drug evidence too thin to advise for or against.', ['stepteens', 'surmount', 'scalekids', 'aap-refer', 'uspstf'], { varies: true, updated: 'Updated 2026' }),
    F('Semaglutide from 12: how', 'Injection once a week: 0.25, 0.5, 1 and 1.7 mg, four weeks each, then 2.4 mg (or stay at 1.7). If a step is not tolerated, delay it by 4 weeks. The 7.2 mg dose and the tablets are for adults only. Measure pulse: a rise of 20 beats or more came in 54 of 100 teens against 39 on placebo. Stop 2 months before a planned pregnancy. Boxed warning: not with medullary thyroid cancer or MEN 2 in the family. The label warning on suicidal thoughts was removed in January 2026; still ask about mood.', ['wegovy'], { updated: 'Updated 2026' }),
    F('Phentermine and topiramate from 12: how', '- 3.75/23 mg each morning for 14 days, then 7.5/46 mg.\n- After 12 weeks: BMI down by less than 3%? Go to 11.25/69 for 14 days, then 15/92.\n- After 12 weeks on the top dose: down by less than 5%? Stop, with a dose every other day for a week.\nTopiramate harms a fetus: pregnancy test before the start and monthly, and reliable birth control. Height grew 1.3 to 1.4 cm a year slower, so plot it.', ['qsymia'], { updated: 'Updated 2026' }),
    F('Surgery', 'Offer referral from 13 years with class 2 or 3. In the Teen-LABS cohort (260 people, mean age 17 at surgery), BMI was still 20.0% lower after 10 years. Remission: type 2 diabetes 55%, high blood pressure 57%, high lipids 54%. Care goes on for life: vitamins, iron, bones, mood, alcohol.', ['aap-refer', 'teenlabs']),
    F('At home, without shame', '- Change the house, not the child: water instead of sweet drinks, meals together, screens out of the bedroom, a fixed bedtime, play every day.\n- Two questions about running short of food, for every family. Link to WIC, SNAP and school meals.\n- Say “a child with obesity”. Ask permission before you talk about weight. Praise actions, not numbers.\n- No calorie counting. Skipped meals, secret eating, vomiting, fast loss or daily weighing: check pulse and pressure, and refer to an eating disorder team.', ['aap-full', 'aap-key']),
  ],
  traps: [
    'Following the plain percentile in severe obesity: it sticks at 99 while BMI climbs. Use percent of the 95th.',
    'Waiting to see. The AAP asks for treatment at the time of diagnosis.',
    'Ordering thyroid tests for every child with obesity. A tall child with a normal speed of growth does not need them.',
    'Counting a pamphlet and one dietitian visit as a program.',
    'Praising fast weight loss in a teen without asking how it was done.',
    'Reading a hip or knee pain with a limp as “too much weight”. Think of a slipped growth plate and take an X-ray the same day.',
  ],
};
const weightQ: Question[] = [
  Q('child-weight', 1, 'A 14-year-old boy has a BMI of 33.4. The 95th percentile for his age and sex is 26.0. Which class is this?', ['Overweight', 'Class 1 obesity', 'Class 2 obesity', 'Class 3 obesity'], 2, '33.4 ÷ 26.0 = 128% of the 95th percentile. Class 2 runs from 120% (or BMI 35) to under 140% (or BMI 40). Class 1 ends at 120%, and class 3 would need a BMI of 36.4 here.', ['aap-flow']),
  Q('child-weight', 2, 'A healthy girl of 11 has a BMI at the 97th percentile, blood pressure is normal, no symptoms. Which blood tests does the AAP guideline ask for now?', ['None before puberty is over', 'Lipids, glucose or A1c, and ALT', 'TSH, free T4, morning cortisol and insulin', 'Lipids alone, the rest at 16'], 1, 'From 10 years with obesity, lipids, a glucose test and ALT are due, and about every 2 years if normal. Hormone tests are for children who are short or slowing down: under 1% have a hormone disease. Lipids alone fit overweight without risk factors.', ['aap-key', 'aap-full']),
  Q('child-weight', 3, 'A clinic offers four 30-minute dietitian visits over a year to children with obesity. What is the best prediction from the trials?', ['The same effect as a 26-hour program', 'More disordered eating than usual care', 'A BMI fall of about 5 points in one year', 'A smaller effect than 26 hours with activity'], 3, 'Four visits make 2 hours. Trials with 26 hours or more plus activity sessions lowered BMI by 1.4 against usual care, twice the average of all programs (0.7). A fall of 5 points is what drugs or surgery reach. Programs did not raise disordered eating in 18 trials.', ['uspstf']),
  Q('child-weight', 4, 'A 15-year-old on semaglutide had two days of vomiting after each injection since the step to 1 mg last week. Weight is down 4%. No belly pain. What fits the label?', ['Delay the next step by 4 weeks', 'Go up to 1.7 mg to get past it', 'Switch to the 7.2 mg weekly dose', 'Stop for good, the drug has failed'], 0, 'Gut effects cluster around each step, and the label allows a 4-week delay. Going up makes vomiting worse. The 7.2 mg dose is not for people under 18. Four percent this early is a response, not a failure.', ['wegovy']),
  Q('child-weight', 5, 'A teen has taken phentermine and topiramate 15/92 mg for 12 weeks. BMI is down 2% from the start. What next?', ['Stop today and see her in a year', 'Go on for another 12 weeks at the same dose', 'Taper over a week and choose another plan', 'Add a second tablet in the evening'], 2, 'The label says to stop when BMI has fallen by less than 5% after 12 weeks at the top dose. Stopping topiramate at once can bring on seizures, so give it every other day for a week. More time or more drug adds harm without a sign of benefit.', ['qsymia']),
  Q('child-weight', 6, 'A 3-year-old boy is at 145% of the 95th percentile. He is always hungry, wakes to eat, and walked at 20 months. What adds most now?', ['Tell the family to lock the kitchen', 'Genetic testing for a cause of early obesity', 'Referral to a surgery center', 'Phentermine and topiramate'], 1, 'Severe obesity before 5 years with constant hunger and slow development points to a genetic cause, and some of these now have a drug from age 2. Surgery referral starts at 13 and phentermine with topiramate at 12. A locked kitchen may become part of a care plan but is no diagnosis.', ['aap-full', 'setmel']),
  Q('child-weight', 7, 'Which opening fits best for a 13-year-old whose BMI has crossed the 95th percentile?', ['“You are obese and need to lose 20 pounds.”', '“Is it all right if we talk about your growth?”', '“Your mother should cook better, you know.”', '“Nothing to worry about, you will grow out of it.”'], 1, 'Asking permission and neutral words keep the talk open. A label or blame raises shame, which drives binge eating and missed visits. False comfort leaves the family without help, and most teens with obesity have it as adults.', ['aap-full', 'track']),
];
const weightC = C('child-weight', [
  ['Percent of the 95th percentile', 'BMI ÷ 95th percentile BMI for age and sex × 100. The number to follow in severe obesity.'],
  ['Class 2 obesity in a child', 'From 120% of the 95th percentile, or BMI 35, whichever is lower.'],
  ['Class 3 obesity in a child', 'From 140% of the 95th percentile, or BMI 40, whichever is lower.'],
  ['Tests from 10 years with obesity', 'Lipids, glucose or A1c, ALT. Normal: again in about 2 years.'],
  ['Dose of a family program', '26 hours or more over 3 to 12 months, face to face, whole family.'],
  ['Effect of 26 hours or more with activity', 'BMI 1.4 lower than usual care (0.6 to 2.2).'],
  ['Semaglutide steps from 12 years', '0.25, 0.5, 1, 1.7 mg weekly, 4 weeks each, then 2.4 mg.'],
  ['ALT that needs a repeat in 3 to 6 months', '52 IU/L or more in boys, 44 or more in girls.'],
  ['Age for surgery referral', 'From 13 years with class 2 or 3 obesity.'],
  ['One clue that hormones are the cause', 'Height slows. In simple obesity the child is tall for age.'],
]);
const weightK: CaseFile[] = [
  K('child-weight', 1, 'Three years with Maya', 'Family clinic in Orlando. Maya is 11. She lives with her father, two brothers and a grandmother.', [
    step('Year 0. Sports form. Her height is at the 75th percentile and growing steadily.', [['BMI', '26.0', 'high'], ['95th percentile', '24.1'], ['Blood pressure', '108/66']], [
      ['-Order TSH, free T4 and cortisol first, and talk about weight afterwards', 'She is tall and growing at a normal speed. That argues against a hormone disease.'],
      ['+Ask to talk about growth, then order lipids, A1c and ALT', 'BMI is 108% of the 95th: class 1. From 10 years these three are due, and permission opens the talk.'],
      ['-Tell her to lose 15 pounds by summer', 'A target like this invites skipped meals. She is still growing: a slower gain can be enough.'],
    ]),
    step('Two weeks later the results are back.', [['ALT', '61 IU/L', 'high'], ['A1c', '5.6%'], ['Triglycerides', '142 mg/dL', 'high']], [
      ['-Send her for a liver biopsy this month, before any program', 'Far too early. One raised value first needs a repeat.'],
      ['-Repeat everything in 2 years', 'Two years is for normal results.'],
      ['+Start the program, repeat ALT in 3 to 6 months', 'For a girl, 44 IU/L or more calls for a repeat in 3 to 6 months. Lipids can go with it.'],
    ]),
    step('The hospital program meets Tuesdays at 2 PM, 40 minutes away. Her father works until 5.', [['Program', '1 hour a week, 26 weeks'], ['They could attend', '1 of 3 sessions', 'low']], [
      ['+Find evening or video sessions that they can reach', 'One in three gives about 9 hours, a third of the dose. The barrier is the clock, not the will.'],
      ['-Write in the chart that the family declined the program', 'They did not decline. Written like this, the next clinician blames them.'],
      ['-Give a handout instead', 'A handout has no contact hours.'],
    ]),
    step('Year 1. She came to 24 evening hours. No sweet drinks at home now.', [['BMI', '26.3'], ['95th percentile', '25.2'], ['ALT', '38 IU/L']], [
      ['-Say kindly that the program failed, because her BMI went up', 'Her BMI rose by 0.3 while the 95th rose by 1.1. She went from 108% to 104%.'],
      ['+Show her the line: 108% down to 104%, and the liver is calm', 'Percent of the 95th tells the truth in a growing child.'],
      ['-Start semaglutide today', 'An option from 12 years with obesity, and fair to mention. But the plan is working, and nobody has asked her yet.'],
    ]),
    step('Year 3. Age 14. She has skipped breakfast and lunch for 2 months, weighs herself daily and feels dizzy.', [['BMI', '20.1'], ['Change in 4 months', '-5.5', 'low'], ['Pulse', '46', 'low'], ['Last period', '3 months ago']], [
      ['-Congratulate her: BMI is now normal, and that was the goal of these three years of work', 'A normal BMI after a fast fall can hide a dangerous illness.'],
      ['-See her again in 3 months', 'A pulse of 46 with dizziness needs action today.'],
      ['+Pressure lying and standing, ECG, labs today, and an urgent eating disorder team', 'Speed of loss, slow pulse and missed periods count more than the BMI itself.'],
    ]),
  ], 'Follow percent of the 95th, fit the program to the family’s clock, and know when loss becomes illness.', ['aap-flow', 'aap-full', 'uspstf']),
  K('child-weight', 2, 'Andre, 16, and the choice of a medicine', 'School-based clinic in Tampa. Andre plays the tuba, works weekends and has asked for help himself.', [
    step('He has done 30 hours of a program over a year. His mother has type 2 diabetes.', [['BMI', '41.2', 'high'], ['% of the 95th', '150%', 'high'], ['A1c', '5.9%', 'high'], ['Blood pressure', '134/82', 'high']], [
      ['-Repeat the 30-hour program first, then think of other steps', 'The hours were done. Class 3 obesity with prediabetes and high pressure needs more, now.'],
      ['+Talk through medicines and a surgery visit, side by side', 'From 12 years a medicine is offered, from 13 with class 2 or 3 a surgical visit. He decides with his mother.'],
      ['-Say that surgery is only for adults', 'The AAP asks for referral from 13 years.'],
    ]),
    step('He chooses semaglutide. No thyroid cancer in the family. What is the start?', [], [
      ['+0.25 mg once a week for 4 weeks', 'Then 0.5, 1 and 1.7 mg, four weeks each.'],
      ['-2.4 mg once a week from day 1, the full dose', 'Severe vomiting is likely. The steps are there to avoid it.'],
      ['-The tablet form each morning', 'The tablets are not for people under 18.'],
    ]),
    step('Month 5, on 1.7 mg.', [['BMI', '36.9'], ['Change', '-10%'], ['Pulse', '94 (was 76)', 'high'], ['Mood', 'good']], [
      ['-Ignore the pulse, it always happens', 'It is common, but it needs a look: rest, repeat, symptoms, caffeine.'],
      ['-Stop the drug at once and write it down as an allergy', 'A rise of 18 without symptoms is no reason to throw away a drug that works.'],
      ['+Repeat the pulse at rest, ask about palpitations, go on', 'A rise of 20 or more came in 54 of 100 teens on the drug. Keep measuring at each visit.'],
    ]),
    step('Month 9. Pain under the right ribs after meals for a week.', [['Temperature', '98.4 °F'], ['Weight', '-17%']], [
      ['+Hold the next dose, ultrasound of the gallbladder, lipase', 'Gallstones came in 4 of 100 teens on the drug and none on placebo. Fast loss adds to it. Lipase looks for pancreatitis.'],
      ['-Raise the dose to 2.4 mg', 'Not with new belly pain.'],
      ['-An antacid after meals and the next visit in 3 months as planned', 'It may help reflux, but it misses the likely cause.'],
    ]),
    step('Year 2. The stones were removed, he is back on treatment, A1c is 5.4%. He asks: “Can I stop now?”', [['BMI', '31.8']], [
      ['-Yes, the obesity is cured', 'Weight usually returns after stopping, because the brain defends the old weight.'],
      ['+Explain that weight tends to return, and plan it together', 'It is a long-term condition. Lowest dose that holds, the habits he likes, and a clear plan if weight climbs.'],
      ['-No, he must take the full dose for life, whatever happens', 'It is his choice. He may want to stop for cost, side effects or work.'],
    ]),
  ], 'Severe obesity in a teen: offer everything that works, step slowly, watch pulse and gallbladder, and plan for years.', ['aap-refer', 'wegovy', 'stepteens']),
];

/* ───────────── adhd-years ───────────── */
const adhd: Topic = {
  id: 'adhd-years', name: 'ADHD over the school years', short: 'ADHD', pillar: 'child', hue: 20, icon: 'Brain',
  oneLiner: 'Find the dose week by week, then watch school, sleep, pulse and growth for years.',
  bigIdeas: [
    'ADHD shows in at least two places and starts before 12 years. One bad classroom is not ADHD.',
    'Under 6 years, train the parents first. From 6, combine medicine with behavior and school support.',
    'Dose by response, not by weight. One step a week, with ratings from home and from school.',
    'The form of the drug follows the day: which hours need help, and when must it be gone?',
    'Stimulants cost a little height, some weight and a few heartbeats. Plot all three.',
    'Medicine helps while it is taken. The long course depends on school, family, sleep, mood and learning.',
  ],
  tools: ['stim-day', 'adhd-titrate', 'growth-on-stim'],
  facts: [
    F('The words', '- ADHD: lasting trouble with attention, or with moving and acting too fast, or both, beyond what fits the age, that harms daily life.\n- Setting: a place of life such as home, school or a sports team.\n- Stimulant: methylphenidate or an amphetamine. More dopamine and norepinephrine between nerve cells in the front of the brain.\n- Titration: raising a dose in steps until it works well with bearable side effects.\n- Effect size: difference from placebo in standard deviations. Stimulants about 1.0, the others about 0.7.\n- Parent training: a course where parents learn to praise, set clear rules and use calm consequences.\n- Rebound: a short time of irritability as a dose wears off.', ['aap-adhd', 'concerta']),
    F('Making the diagnosis', 'Evaluate from 4 to 18 years when learning, behavior or attention is a problem. Needed: symptoms in two or more settings, a start before 12 years, real harm, and no better explanation. Collect ratings from parents and teachers. Screen every child for anxiety, depression, learning and language problems, autism, tics, sleep apnea and, in teens, substance use. No blood test or scan makes the diagnosis.', ['aap-adhd']),
    F('How common', 'In 2024, 11.7% of US children aged 3 to 17 had current ADHD. In 2022, 78 of 100 had at least one other condition, and about 30 of 100 had no treatment.', ['cdc-adhd'], { updated: 'Updated 2025' }),
    F('What comes first, by age', '- 4 to under 6 years: parent training and classroom support. Methylphenidate if moderate to severe trouble stays.\n- 6 to 12 years: medicine together with parent training and classroom support.\n- 12 to 18 years: medicine with the teen’s agreement, plus training and school help.\nIn 2025 the FDA wrote on all extended-release stimulants: not for children under 6. Blood levels run higher and weight loss is larger.', ['aap-adhd', 'fda-xr'], { updated: 'Updated 2025', varies: true }),
    F('Stimulants: start, step, top', 'Morning doses; one step a week.\n- Methylphenidate 12-hour (Concerta): start 18 mg, step 18 mg. Top 54 mg at 6 to 12 years; 72 mg at 13 to 17, not over 2 mg/kg a day.\n- Mixed amphetamine salts ER (Adderall XR): 6 to 12 years start 10 mg (5 if careful), step 5 to 10, top 30. At 13 to 17 start 10, then 20 after a week if needed.\n- Lisdexamfetamine (Vyvanse): from 6 years start 30 mg, step 10 to 20, top 70.\nIf one family fails at a full dose or is not tolerated, try the other.', ['concerta', 'amph', 'aap-adhd']),
    F('Non-stimulants', '- Atomoxetine, under 70 kg: 0.5 mg/kg a day, after at least 3 days 1.2 mg/kg. Top 1.4 mg/kg or 100 mg. From 70 kg: 40, then 80, top 100 mg.\n- Viloxazine ER: 6 to 11 years start 100 mg, step 100 weekly; 12 to 17 start 200. Top 400 mg.\n- Guanfacine ER: start 1 mg, step 1 mg weekly to 0.05 to 0.12 mg/kg. Top 4 mg (6 to 12 years) or 7 mg (13 to 17). Not with a fatty meal.\nAtomoxetine and viloxazine carry a boxed warning on suicidal thoughts: ask at each early visit. Atomoxetine: stop for jaundice or dark urine.', ['atomox', 'vilox', 'guanf']),
    F('New in 2026: centanafadine', 'Approved in July 2026 from 6 years (brand Simtriyo), once a day. Children by weight: 20 to under 35 kg 140 mg, 35 to 50 kg 210 mg, over 50 kg 280 mg. At 13 to 17 years 280 mg. Not under 6 years or under 20 kg. It blocks the reuptake of norepinephrine, dopamine and serotonin. Long-term safety data are still short.', ['centan'], { updated: 'New 2026' }),
    F('Before the first dose', 'Ask the child about fainting, chest pain on effort and known heart disease. Ask the family about sudden death, long QT and cardiomyopathy. If all is clear, no ECG is needed as a routine. Write down pulse, blood pressure, height, weight, tics, sleep and appetite: without a starting value you cannot judge a side effect.', ['aap-adhd']),
    F('Heart and pressure', 'Average changes in children: systolic up 1 to 2 mmHg, diastolic up about 2, pulse up 3 to 6. In 5 to 15 of 100 children the rise is larger. Guanfacine and clonidine lower both. In a Swedish study of 10,388 people with heart disease and their matched controls, more than 5 years of use went with more cardiovascular disease (odds ratio 1.23), mostly high blood pressure (1.80). Check at each step, then every 3 to 6 months.', ['cortese', 'aap-adhd', 'zhang'], { updated: 'Updated 2025' }),
    F('Growth', 'Label data: about 2 cm and 2.7 kg less than expected after 3 years. In the MTA cohort at 25 years, the ADHD group was 1.29 cm shorter than classmates, and steady users 2.55 cm shorter than those who hardly used medicine. In a 30-month trial of 230 children, breaks, a 150 kcal drink or watching all let weight recover, and none sped up height. Breakfast before the dose and a late supper are free.', ['concerta', 'mta', 'waxmonsky']),
    F('Side effects and what to do', '- No appetite at lunch: eat before the dose, big snack at 4 PM, second supper.\n- Sleep: earlier dose or shorter form; keep a fixed bedtime ([[sleep-stress]]).\n- Rebound: a small short-acting dose in the afternoon, or a smoother form.\n- Flat, tearful, “not himself”: too much. Go down.\n- Tics: they come and go by themselves. Watch, or add or switch to guanfacine.\n- Painful erection over 4 hours: emergency.\n- Never stop guanfacine at once: pressure can jump. Go down 1 mg every 3 to 7 days.', ['concerta', 'guanf', 'aap-adhd']),
    F('Visits over the years', 'Weekly contact while the dose climbs, a visit at a month, then every 3 to 6 months. Each time: ratings from home and school, pulse, pressure, height, weight, sleep, appetite, mood. Once a year ask whether the medicine is still needed: a planned week without it in term time, with teacher ratings, answers better than a summer. School support is in [[school-plan]], adult care in [[growing-up]].', ['aap-adhd']),
    F('Teens: driving, sharing, stopping', 'In months with medicine, crashes were less frequent than in the same person’s months without: odds ratio 0.62 in men, 0.58 in women. Cover the hours at the wheel. Between 0 and more than 25 of 100 students, depending on the school, misuse prescription stimulants. So: a locked box, counted pills, and a rehearsed “no” when a friend asks. Selling or giving a pill away is a crime.', ['crash', 'misuse', 'amph']),
  ],
  traps: [
    'Dosing by weight and stopping at the first step that “sort of works”.',
    'Judging by parents alone: a morning dose may be gone when they see the child.',
    'Using an extended-release stimulant under 6 years.',
    'Raising the dose to make it last longer. Change the form or the time.',
    'Blaming every growth problem on the tablet and missing celiac disease or too little food.',
    'Calling it failure when nobody treated the anxiety, the reading disorder or the five hours of sleep.',
  ],
};
const adhdQ: Question[] = [
  Q('adhd-years', 1, 'A 4-year-old boy runs, climbs and hits at home and in preschool. The evaluation supports ADHD. What comes first?', ['Extended-release methylphenidate each morning', 'Atomoxetine 0.5 mg/kg', 'Parent training in behavior management', 'An ECG and a 3-month wait'], 2, 'From 4 to under 6 years the AAP puts parent training and classroom support first. If moderate to severe trouble stays, methylphenidate in a short form can follow. Extended-release stimulants carry a 2025 label limit under 6 years. An ECG is not routine with a clean history.', ['aap-adhd', 'fda-xr']),
  Q('adhd-years', 2, 'A 9-year-old takes 12-hour methylphenidate 18 mg. After a week, ratings at home and school are down by 15%. She eats and sleeps well. What next?', ['Go up to 36 mg', 'Stay at 18 mg for 3 months', 'Change to guanfacine', 'Add a noon dose of 18 mg'], 0, 'She tolerates it and it does too little: one step of 18 mg a week is the label schedule. Waiting 3 months costs her a term. It is too early to call the drug a failure, and a second 12-hour dose at noon would work into the night.', ['concerta', 'aap-adhd']),
  Q('adhd-years', 3, 'On amphetamine 20 mg a 10-year-old finishes his work, but his mother says: “He is like a robot, he cries at 4 PM and eats nothing.” What is the best step?', ['Add melatonin and carry on', 'Step down the dose', 'Raise to 25 mg', 'Add an antidepressant'], 1, 'A flat, tearful child who hardly eats has too much drug, however good the ratings. Go one step down, and change the family if there is no good dose. A higher dose makes it worse. New sadness that tracks the dose is a side effect first, not a new disease.', ['aap-adhd', 'amph']),
  Q('adhd-years', 4, 'An 11-year-old has been on methylphenidate for 3 years. Height went from the 50th to the 42nd percentile. She is well and eats breakfast and supper. What do you say?', ['The medicine must stop at once', 'Summer breaks will bring the height back', 'It is a sign of growth hormone deficiency', 'This fits the usual effect of about 2 cm'], 3, 'About 2 cm in 3 years matches the label data. In a 30-month trial, drug holidays helped weight, not height. Hormone testing is for a clear crossing of lines, a slow speed or a height far below the family. Stopping has its own price at school.', ['concerta', 'waxmonsky']),
  Q('adhd-years', 5, 'A 13-year-old on guanfacine ER 4 mg runs out during a two-week trip. Why does that matter?', ['Pulse and pressure can jump after a sudden stop', 'The drug causes craving when it is stopped at once', 'The liver can fail within a few days', 'Tics become permanent without it'], 0, 'Guanfacine lowers sympathetic drive. Stop it at once and pressure and pulse can rebound. The label says to go down by 1 mg every 3 to 7 days. It does not cause craving, and liver injury is the warning for atomoxetine.', ['guanf', 'aap-adhd']),
  Q('adhd-years', 6, 'A 17-year-old with ADHD got his license. He takes a 12-hour tablet at 7 AM on school days and drives friends home on Saturday nights. What helps most?', ['No change, driving is not a symptom', 'Forbid driving until he is 21', 'Plan cover for the hours he drives', 'Double the morning tablet on Saturday'], 2, 'In a large US study, crashes were less frequent in months with medicine (odds ratio 0.62 in men). The tablet from 7 AM is gone by night, so plan a dose for the drive. A doubled morning dose brings a higher peak, not a longer day.', ['crash', 'concerta']),
  Q('adhd-years', 7, 'Which family finding calls for a cardiology opinion before a stimulant?', ['Grandfather with a stent at 68', 'Mother with high cholesterol', 'Cousin with a heart murmur as a baby', 'Uncle who died suddenly at 24'], 3, 'Sudden death in a young relative can mean a long QT syndrome or cardiomyopathy. The AAP asks for this history before a stimulant. Coronary disease at 68 and high cholesterol do not change the start, and an innocent murmur in a cousin says little.', ['aap-adhd']),
];
const adhdC = C('adhd-years', [
  ['ADHD: three needs for the diagnosis', 'Two or more settings, onset before 12 years, real harm to daily life.'],
  ['First treatment at 4 to under 6 years', 'Parent training in behavior management, plus classroom support.'],
  ['Effect size', 'Difference from placebo in standard deviations: stimulants about 1.0, non-stimulants about 0.7.'],
  ['12-hour methylphenidate, 6 to 12 years', 'Start 18 mg, step 18 mg a week, top 54 mg.'],
  ['Lisdexamfetamine from 6 years', 'Start 30 mg, step 10 to 20 mg a week, top 70 mg.'],
  ['Atomoxetine under 70 kg', '0.5 mg/kg, after 3 days or more 1.2 mg/kg. Top 1.4 mg/kg or 100 mg.'],
  ['How to stop guanfacine ER', 'Down by 1 mg every 3 to 7 days.'],
  ['Growth after 3 years on methylphenidate', 'About 2 cm and 2.7 kg less than expected.'],
  ['FDA 2025 on extended-release stimulants', 'Not for children under 6 years: higher levels, more weight loss.'],
  ['What to check every 3 to 6 months', 'Ratings from home and school, pulse, blood pressure, height, weight, sleep, appetite, mood.'],
]);
const adhdK: CaseFile[] = [
  K('adhd-years', 1, 'Diego from second grade to middle school', 'Pediatric practice in Homestead. Diego is 7. His parents pick crops, and his aunt translates.', [
    step('The school wants “the pill”. Parents see the same trouble at home since he was 4. Vision and hearing are normal.', [['Parent ratings', 'high', 'high'], ['Teacher ratings', 'high', 'high'], ['Reading', '2 grades behind', 'low']], [
      ['-Prescribe the tablet that the school asks for and see him in a year', 'The diagnosis fits, but reading and follow-up are missing.'],
      ['+Diagnose ADHD, and ask the school for a reading evaluation', 'Two settings, early onset, real harm. A learning disorder is common beside it and medicine does not teach reading.'],
      ['-Wait until he is 8', 'Waiting costs a school year.'],
    ]),
    step('Parents agree to medicine and a parent course. Pulse, pressure and family history are clear. Weight 24 kg.', [['Pulse', '84'], ['Blood pressure', '98/58']], [
      ['+12-hour methylphenidate 18 mg, ratings weekly', 'Start low, step by 18 mg a week. A tablet at home means no noon dose in the school office.'],
      ['-54 mg from the start, because he is severe', 'Severity does not set the dose. Response does.'],
      ['-Atomoxetine, because it is not a stimulant', 'Possible, but the average effect is smaller (0.7 against 1.0) and it takes weeks.'],
    ]),
    step('Week 4, on 36 mg. Ratings are down by half in both places. He skips lunch.', [['Weight', '23.4 kg', 'low'], ['Pulse', '90']], [
      ['-Go up to 54 mg for a perfect score', 'He is already well. More drug costs more appetite.'],
      ['-Stop the medicine, because he lost weight in a single month of treatment', 'Half a kilo in a month can be won back at breakfast and supper.'],
      ['+Hold, breakfast before the tablet, second supper, weigh in 4 weeks', 'Good effect with bearable harm: this is his dose.'],
    ]),
    step('Year 2. Height is on its line, weight has slid from the 45th to the 20th percentile. He has had loose stools for 5 months.', [['Hemoglobin', '10.4 g/dL', 'low']], [
      ['+Test for celiac disease and look at food at home', 'Loose stools and anemia are not stimulant effects. tTG-IgA with total IgA.'],
      ['-A drug holiday until the summer ends, then a new weight', 'It would hide the question and leave him untreated.'],
      ['-Add a calorie drink and wait', 'It may help weight but misses the anemia.'],
    ]),
    step('Year 4, sixth grade: 6 teachers, 3 homework apps. Homework is a fight at 7 PM. The 36 mg tablet is taken at 6:30 AM.', [['School ratings', 'good'], ['Evening ratings', 'poor', 'high']], [
      ['-Raise the morning tablet to 54 mg', 'It lifts the peak at 1 PM, not the tail at 7 PM.'],
      ['-Take the tablet at noon', 'Then the morning is empty and sleep is lost.'],
      ['+Move homework to 4 PM, a planner check, and a small short dose if needed', 'The tablet leaves by evening. Shift the task into the covered hours first, then fill the gap.'],
    ]),
  ], 'Two settings, one step a week, and a growth line that always deserves its own explanation.', ['aap-adhd', 'concerta']),
  K('adhd-years', 2, 'Priya wants to stop', 'Adolescent clinic in Miami. Priya is 15 and has taken lisdexamfetamine 50 mg since she was 10.', [
    step('“I hate the tablet. I am boring on it.” Her mother wants 60 mg.', [['Pulse', '88'], ['Blood pressure', '118/72'], ['Grades', 'A and B']], [
      ['-Raise to 60 mg, as her mother asks, and check the ratings', 'She feels dulled. More drug, more dull.'],
      ['+See her alone and ask what the tablet gives and takes', 'From 12 years, treatment rests on the teen’s agreement. Alone she may also speak of mood, friends and pills.'],
      ['-Tell her that she has no choice', 'Then the tablets go into the sink.'],
    ]),
    step('Alone she says that two friends asked for pills before exams. She gave one away.', [], [
      ['+Thank her, explain the harm and the law, plan a lock box and an answer', 'A friend may have a heart problem or mix it with other drugs. Giving it away is a crime. She now has words to say no.'],
      ['-Tell her mother and the school at once, then stop the prescription', 'You lose her trust and learn nothing more. Safety can be arranged with her.'],
      ['-Stop treatment as a penalty', 'This punishes honesty and leaves her untreated.'],
    ]),
    step('She wants to test life without it. When?', [], [
      ['-In the summer, when it does no harm to her grades', 'Summer asks little of attention. It would prove nothing.'],
      ['-In the week of the final exams', 'Too much is at stake.'],
      ['+Two ordinary school weeks, with teacher ratings', 'The test must meet the task. She records her own days too.'],
    ]),
    step('Result: teachers see much more lost work. She is livelier at lunch and had one near miss on her bike.', [['Ratings off medicine', 'up by 70%', 'high']], [
      ['-Back to 50 mg as before, since the trial has now settled the question', 'Her complaint is still there. So she will stop again.'],
      ['+A lower dose, 40 mg, or another form, chosen with her', 'She now has her own reasons. A smaller peak may keep both the work and the humor.'],
      ['-Leave her without support', 'The trial showed that she needs help.'],
    ]),
    step('Age 18. She moves to college in another state in 3 months.', [['Dose', '40 mg'], ['Last pressure', '116/70']], [
      ['-Give a year of tablets', 'A year’s supply of a controlled drug cannot be written.'],
      ['-Tell her to find someone there', 'Many fall out of care here.'],
      ['+Name a new clinician, send a summary, agree on refills until then', 'A named person, a date, a letter with doses tried, and the college’s disability office.'],
    ]),
  ], 'A teen who can test and choose the treatment is the one who keeps it.', ['aap-adhd', 'misuse', 'amph']),
];

/* ───────────── food-allergy ───────────── */
const food: Topic = {
  id: 'food-allergy', name: 'Food allergy over the years', short: 'Food allergy', pillar: 'child', hue: 5, icon: 'Shield',
  oneLiner: 'Prevent early, prove it, carry two doses, and ask every year whether it is gone.',
  bigIdeas: [
    'A story of a fast reaction makes the diagnosis. A positive test without a reaction only shows sensitization.',
    'Peanut in the first year prevents peanut allergy. The babies with the worst eczema gain the most.',
    'Epinephrine first, in the thigh or the nose, and always two doses at hand.',
    'Egg and milk allergy usually go. Peanut allergy stays in about 7 of 10.',
    'Death from food is very rare. Fear is not. Treat both.',
    'New drugs raise the amount a child can meet by accident. They do not allow free eating.',
  ],
  tools: ['early-start', 'epi-device', 'label-detective', 'outgrow-curve'],
  facts: [
    F('The words', '- IgE allergy: antibodies on mast cells meet the food and set off hives, vomiting, wheeze or shock within minutes to 2 hours.\n- Non-IgE allergy: gut immune reactions that come hours later, such as FPIES (repeated vomiting some hours after the food).\n- Intolerance: no immune reaction, for example lactose.\n- Sensitized: a positive test, with or without symptoms.\n- Wheal: the bump of a skin prick test, in mm.\n- Oral food challenge: eating rising amounts under supervision. The only proof.\n- Anaphylaxis: a severe reaction of the whole body with fast onset.\n- Eliciting dose (ED01, ED05): amount that makes 1 or 5 of 100 allergic people react.', ['anaph', 'sens', 'thresh']),
    F('Testing: what a result means', 'Test only the food that the story points to. A negative skin test or IgE makes an IgE allergy unlikely. A positive one says little by itself: about 10% of North American children are sensitized to peanut, but 1.4% are allergic. A peanut wheal of 8 mm or an IgE of 15 kUA/L or more is taken as nearly certain. Size predicts the chance of a reaction, not how bad it will be. Never order a food panel “to see”: it takes good food off the plate.', ['sens', 'niaid']),
    F('Early peanut: who and when', '- Severe eczema or egg allergy: test first, then start at 4 to 6 months.\n- Mild to moderate eczema: around 6 months, at home, no test.\n- No eczema, no food allergy: with the other solids, freely.\nTest result: IgE under 0.35 or wheal 0 to 2 mm, start at home. Wheal 3 to 7 mm, first taste under supervision. Wheal 8 mm or more, specialist.', ['niaid', 'niaid-aafp']),
    F('Early peanut: how much', 'About 6 to 7 g of peanut protein a week, in 3 or more feedings. Each of these holds about 2 g: 2 teaspoons of smooth peanut butter thinned with water, 2 teaspoons of peanut powder in puree, or 21 peanut puffs softened. First time: a healthy baby, at home, 2 hours free. Spoon tip, wait 10 minutes, then the rest slowly. No whole nuts and no thick lumps.', ['niaid-full', 'niaid-home']),
    F('What the trial showed', 'LEAP: 640 babies aged 4 to 11 months with severe eczema or egg allergy. At 5 years, peanut allergy with a negative first skin test: 13.7% who avoided, 1.9% who ate. With a small positive test: 35.3% against 10.6%. In US practice records, peanut allergy in young children fell from 0.79% to 0.45% after the guidelines, any food allergy from 1.46% to 0.93%. That is before and after, not a trial.', ['leap', 'chop'], { updated: 'Updated 2025' }),
    F('Epinephrine: dose and device', '0.01 mg/kg into the outer middle thigh. Most in one dose: 0.3 mg in a child, 0.5 mg in a teen or adult.\n- Injector 0.1 mg: 7.5 to 15 kg\n- Injector 0.15 mg: 15 to 30 kg\n- Injector 0.3 mg: from 30 kg; many experts from 25 kg\n- Nasal (neffy): 1 mg at 15 to under 30 kg, 2 mg from 30 kg. The age limit went in March 2026.', ['anaph', 'neffy'], { varies: true, updated: 'Updated 2026' }),
    F('During a reaction', 'Give epinephrine at the first sign beyond the skin, or for fast spreading hives after a known trigger. Lie flat, legs up; sit if breathing is hard. Call 911. Still symptoms after 5 to 15 minutes: second dose (nasal: from 5 minutes, same nostril, no sniffing). Antihistamines treat itch only and must not come first. A second wave comes in about 6 or 7 of 100 (0.4 to 20 in studies). Full care of anaphylaxis is on Emergency Master.', ['anaph', 'wao', 'neffy']),
    F('How dangerous is it?', 'Fatal food anaphylaxis: 1.81 per million person-years in people with food allergy, 3.25 at 0 to 19 years. That is rarer than death by accident in the general population. The deaths cluster in teens and young adults, in asthma that is not controlled, and where epinephrine came late. For peanut, 0.2 mg of protein makes 1 of 100 allergic people react and 2.1 mg makes 5 of 100 react; about 5% of those have anaphylaxis.', ['fatal', 'thresh', 'anaph']),
    F('Reading a label', 'US law names nine: milk, egg, fish, crustaceans, tree nuts, peanut, wheat, soy, sesame. The plain name must be in the list or in a “Contains” line. “May contain” is voluntary: its absence proves nothing. Not covered: meat and poultry (USDA), alcohol, most unpackaged food, highly refined oils, and mollusks such as oyster. Read every time, also the brand you know.', ['fda-label'], { varies: true }),
    F('One food, then which others?', 'Chance of also reacting:\n- Cow’s milk and goat’s milk: over 90%\n- Walnut and pecan: 75 to 100%\n- Cashew and pistachio: 34 to 100%\n- Peanut and tree nuts: 30 to 40%\n- One fish and another, or one crustacean and another: about 50%\n- Peanut and other legumes: 5%\nTest before you ban a whole group. Nuts that the child eats without trouble stay on the menu.', ['cross']),
    F('Will it go away?', '- Egg: gone in 89 of 100 by 6 years.\n- Peanut: gone in 29 of 100 by 6 years. A wheal of 8 mm at 1 year makes that less likely.\n- Milk: 53 of 100 by about 5 years. Over 70 of 100 with an IgE under 2 at the start, about 23 with 10 or more.\nFalling IgE is the best sign. In one cohort a drop by half within a year went with tolerance in 52 of 100 for egg and 31 for milk. Recheck about every year, then challenge.', ['healthnuts', 'milk', 'shek']),
    F('Omalizumab and oral immunotherapy', 'Omalizumab catches free IgE. OUtMATCH, ages 1 to 17: after 16 to 20 weeks of injections, 79 of 118 could eat 600 mg of peanut protein (2 to 3 peanuts), against 4 of 59 on placebo. The child must still avoid the food and carry epinephrine. Oral immunotherapy feeds tiny rising amounts daily for years. In a head-to-head part, 36% on omalizumab and 19% on multi-food immunotherapy reached 2 g of three foods, and 88% against 51% finished. The licensed peanut powder Palforzia left the market in July 2026 for business reasons, so immunotherapy now uses grocery foods.', ['outmatch1', 'outmatch2', 'palf'], { updated: 'Updated 2026' }),
    F('Life with it', 'Written plan and two devices at home, school and the ball game ([[school-plan]]). Asthma under control: it is the main risk factor. Restaurants: tell a person, not a menu; avoid buffets and shared fryers. Teens forget, kiss, drink and leave the device in the car: practice with a trainer every year. Ask about bullying, fear and lost weight.', ['anaph', 'fda-label']),
  ],
  traps: [
    'Banning foods because of a positive panel in a child who eats them.',
    'Antihistamine first, epinephrine “if it gets worse”.',
    'One device. Prescribe two, and check the dates.',
    'Leaving a toddler on 0.15 mg until 40 kg. Reweigh and change the device at 25 to 30 kg.',
    'Telling a family to keep peanut away from a baby with eczema.',
    'Never testing again: a child of 7 may be avoiding egg for nothing.',
  ],
};
const foodQ: Question[] = [
  Q('food-allergy', 1, 'A 5-month-old has severe eczema and eats cereal and fruit puree. No reaction so far. What is the plan for peanut?', ['Avoid it until 3 years', 'Test now, then start if the test allows', 'Start whole peanuts at 12 months', 'Wait until the eczema has cleared completely'], 1, 'Severe eczema puts this baby in the highest risk group, where early peanut prevents the most allergy: 1.9% against 13.7% in LEAP. The guideline asks for a test first, then a start at 4 to 6 months. Waiting closes the window, and whole nuts choke.', ['niaid', 'leap']),
  Q('food-allergy', 2, 'A 6-year-old eats peanut butter sandwiches every week. A panel done for a runny nose shows peanut IgE 1.2 kUA/L. What do you advise?', ['Stop all peanut and prescribe epinephrine', 'Stop peanut and repeat the test in a year', 'Book an oral food challenge', 'Go on eating peanut as before'], 3, 'She is sensitized, not allergic: eating it weekly without symptoms is the best test there is. About 10% of children are sensitized and 1.4% allergic. Stopping can even bring a real allergy. A challenge adds nothing to what she does at home.', ['sens']),
  Q('food-allergy', 3, 'A girl of 27 kg needs an epinephrine injector. Her old one is 0.15 mg. What is true?', ['0.15 mg is the label dose, and many experts now choose 0.3 mg', '0.3 mg is dangerous under 40 kg', 'She needs the 0.1 mg device', 'Only the nasal spray fits this weight'], 0, 'Her weight dose is 0.27 mg. The 0.15 mg label runs to 30 kg, but it gives her just over half of that, so many allergists change at 25 kg. A small excess in a healthy child causes shaking and a fast pulse. The 0.1 mg device ends at 15 kg.', ['anaph']),
  Q('food-allergy', 4, 'At a party a boy of 32 kg with cashew allergy vomits, wheezes and has hives. His mother gave nasal epinephrine 2 mg 6 minutes ago. He still wheezes. What now?', ['Wait 15 more minutes for the first spray to work', 'Diphenhydramine and a cool bath', 'Second 2 mg spray in the same nostril', 'Drive him to the clinic across town'], 2, 'The label allows a second dose from 5 minutes, same nostril, new device. Call 911 if nobody has. An antihistamine does nothing for the airway. In a private car there is no help if he gets worse.', ['neffy', 'anaph']),
  Q('food-allergy', 5, 'A 4-year-old had hives from egg at 1 year. Her egg IgE fell from 9 to 3.5 kUA/L in 12 months. What is the best next step?', ['Give scrambled egg at home', 'Offer a supervised egg challenge', 'Avoid egg until she is 10', 'Start omalizumab'], 1, 'A fall of 61% within a year went with a better than even chance of tolerance in one cohort, and 89 of 100 lose egg allergy by age 6. Only a supervised challenge proves it. At home a reaction would meet no help.', ['shek', 'healthnuts']),
  Q('food-allergy', 6, 'Parents of a boy on omalizumab ask whether he may now eat peanut butter. What do you say?', ['Yes, after 20 weeks of shots he is cured', 'Yes, but only at home', 'No, the drug works only on milk', 'No, it guards against small accidents'], 3, 'In OUtMATCH, 67 of 100 could eat 600 mg of peanut protein without a reaction, so one of three could not. The label still asks for avoidance and epinephrine. The effect covered several foods, and it lasts only while the drug is given.', ['outmatch1']),
  Q('food-allergy', 7, 'A sesame-allergic teen picks a cracker. No “Contains” line. The list ends with “spices (sesame)”. Is this legal, and may he eat it?', ['Legal, and he must leave it', 'Legal, and trace spices are safe', 'Illegal, the line is required', 'Legal, because sesame is not covered'], 0, 'A maker may name the allergen in the list alone; the “Contains” line is one of two ways. Sesame is the ninth major allergen. So he must read the whole list every time. No amount in a spice mix can be assumed safe.', ['fda-label']),
];
const foodC = C('food-allergy', [
  ['Sensitized', 'Positive skin test or IgE, with or without symptoms. Not the same as allergic.'],
  ['Oral food challenge', 'Eating rising amounts under medical supervision. The only proof of allergy or tolerance.'],
  ['Early peanut in severe eczema', 'Test first, then start at 4 to 6 months.'],
  ['Weekly amount of early peanut', 'About 6 to 7 g of protein in 3 or more feedings.'],
  ['Epinephrine dose', '0.01 mg/kg into the outer thigh. Top 0.3 mg in a child, 0.5 mg in a teen or adult.'],
  ['Nasal epinephrine by weight', '1 mg from 15 to under 30 kg, 2 mg from 30 kg.'],
  ['When to repeat epinephrine', 'After 5 to 15 minutes if symptoms stay or return.'],
  ['Egg against peanut by 6 years', 'Egg gone in 89 of 100, peanut in 29 of 100.'],
  ['The nine US major allergens', 'Milk, egg, fish, crustaceans, tree nuts, peanut, wheat, soy, sesame.'],
  ['“May contain”', 'A voluntary line. If it is missing, that proves nothing.'],
]);
const foodK: CaseFile[] = [
  K('food-allergy', 1, 'Tariq: from eczema to first grade', 'Pediatric practice in Jacksonville. Tariq is 4 months old. His skin is brown, and his eczema covers face, arms and trunk.', [
    step('Parents were told by a friend to avoid nuts until school age.', [['Eczema', 'severe', 'high'], ['Solids', 'started last week']], [
      ['-Agree with the friend: he is at high risk', 'High risk is the reason to start early, not to wait.'],
      ['+Treat the skin, test for peanut now', 'On brown skin eczema looks purple or gray rather than red, so severity is easily missed. Severe eczema: test, then start at 4 to 6 months.'],
      ['-Send a panel of 40 foods', 'Most positives would be false and would shrink his diet.'],
    ]),
    step('Skin prick: peanut wheal 4 mm.', [['Peanut wheal', '4 mm', 'high'], ['Egg wheal', '6 mm', 'high']], [
      ['-Diagnose peanut allergy', 'Between 3 and 7 mm many babies tolerate peanut.'],
      ['-Start at home tonight with a spoon', 'With 3 to 7 mm the first taste belongs in a clinic.'],
      ['+Supervised first feeding within weeks', 'In LEAP, eating cut allergy from 35.3% to 10.6% in babies with a small positive test.'],
    ]),
    step('He ate the full portion in the clinic without symptoms. Now?', [], [
      ['+2 g of peanut protein, 3 times a week, for years', 'About 6 to 7 g a week. Long gaps may let the allergy come back in.'],
      ['-Once a month is enough', 'Far below the amount in the trial.'],
      ['-He has passed the test, so there is no need to give it again', 'The trial fed peanut until age 5.'],
    ]),
    step('Month 13: hives and vomiting 10 minutes after scrambled egg.', [['Weight', '10 kg'], ['Egg IgE', '8 kUA/L', 'high']], [
      ['-Stop peanut too, to be safe', 'He eats it well. Stopping puts that at risk.'],
      ['+Egg allergy: avoid egg, written plan, two 0.1 mg injectors', 'Skin and gut together after a known food is anaphylaxis. The 0.1 mg injector covers 7.5 to 15 kg.'],
      ['-Mild reaction: an antihistamine at home is enough from now on', 'It treats the itch, not a severe reaction.'],
    ]),
    step('Age 5. He never had another reaction. School starts in August.', [['Egg IgE', '1.1 (2.6 a year ago)'], ['Weight', '19 kg']], [
      ['+Egg challenge before school, and larger injectors until then', 'IgE fell by 58% in a year. If he passes, one worry less at the school table. At 19 kg he needs 0.15 mg.'],
      ['-Keep avoiding egg to be safe', 'Nine of ten lose it by 6 years. A needless ban costs food, money and freedom.'],
      ['-Let him try cake at a birthday party', 'A first test belongs under supervision.'],
    ]),
  ], 'Eat early, prove the allergy, and test again before a ban turns into a habit.', ['leap', 'niaid', 'healthnuts', 'shek']),
  K('food-allergy', 2, 'Joy, 16, and the cookie', 'Allergy clinic in Tallahassee. Joy has cashew allergy and asthma, and plays volleyball.', [
    step('Yearly visit. Her injector is in her mother’s car. She used her reliever inhaler 5 times last week.', [['Weight', '61 kg'], ['Reliever use', '5 days a week', 'high']], [
      ['-Renew the injector prescription and see her again next year', 'Two risks are open: asthma and a device that is not with her.'],
      ['+Step up asthma care and practice with a trainer', 'Asthma that is not controlled is the main risk for a severe reaction. She must have two devices in her own bag.'],
      ['-Ban travel with the team', 'It punishes her and lowers no risk that a plan does not.'],
    ]),
    step('She hates needles and asks for the nasal spray.', [], [
      ['+Prescribe two 2 mg sprays and practice', 'From 30 kg the dose is 2 mg. A device she will use beats one she hides. The label lists nasal polyps and past nose surgery as things to ask about.'],
      ['-Say that nasal sprays are only for adults', 'The age limit went in 2026. Weight decides.'],
      ['-One spray is enough at her weight', 'Always two: some reactions need a second dose.'],
    ]),
    step('Spring. At a match she eats a cookie. After 5 minutes: itchy mouth, tight throat, vomiting. Her coach calls you.', [], [
      ['-Give an antihistamine and watch her for 20 minutes', 'Those minutes are where deaths happen.'],
      ['-Drink water and walk it off', 'Standing up in anaphylaxis can empty the heart.'],
      ['+Spray now, lie down, call 911, second spray ready', 'Two organ systems after a likely trigger. Epinephrine first.'],
    ]),
    step('She recovered after one dose. The pesto cookie had a “may contain nuts” line. She now eats only rice and lost 4 kg.', [['Weight', '57 kg', 'low'], ['Mood', 'afraid']], [
      ['-Praise her caution', 'Fear is now doing more harm than the allergy.'],
      ['+Name the real risk, bring in a dietitian and a psychologist', 'Death from food in this age group: about 3 per million person-years. Good food and a life are part of treatment.'],
      ['-Test 50 more foods, so that she knows what is safe', 'False positives will feed the fear.'],
    ]),
    step('She asks about omalizumab before college.', [['Total IgE and weight', 'in the dosing range']], [
      ['+Offer it as a safety net, and say what it does not do', 'More room for accidents, a shot every 2 to 4 weeks, and still avoidance and epinephrine. In the trial one of three gained too little.'],
      ['-Promise that she can eat cashews', 'No. The label asks for strict avoidance.'],
      ['-Say that it is only for asthma', 'It has been approved for food allergy since 2024.'],
    ]),
  ], 'Teens need the device in the bag, asthma under control, and a plan that leaves room to live.', ['anaph', 'neffy', 'fatal', 'outmatch1']),
];

/* ───────────── growth-watch ───────────── */
const growth: Topic = {
  id: 'growth-watch', name: 'Growth as the longest vital sign', short: 'Growth', pillar: 'child', hue: 210, icon: 'TrendingUp',
  oneLiner: 'Two lines on one chart find thyroid, gut, kidney and hormone disease years before a complaint.',
  bigIdeas: [
    'One height is a place. Two heights are a speed. The speed finds disease.',
    'Weight falls first: too little food in, or food lost. Height falls first with weight kept: think of hormones.',
    'Between 2 years and puberty a healthy child stays near one channel. Crossing two lines needs a reason.',
    'Compare the child with the parents, not only with the chart.',
    'A height is only as good as the wall, the shoes and the hands. Measure three times.',
    'A girl who is short without a cause gets a karyotype.',
  ],
  tools: ['growth-reader', 'velocity', 'parent-target'],
  facts: [
    F('The words', '- Standard: how children grow under good conditions (WHO, birth to 5 years).\n- Reference: how a set of children did grow, good or bad (CDC, 2 to 20 years).\n- z score or SD: distance from the middle in standard deviations. -2 is about the 2nd percentile.\n- Channel: the band between two printed percentile lines.\n- Velocity: cm gained in a year.\n- Mid-parental height: adult height predicted from both parents.\n- Bone age: how mature the bones of the left hand look on X-ray.\n- Constitutional delay: a healthy late developer.\n- Short stature: height more than 2 SD below the mean for age and sex.', ['cdc-growth', 'short25', 'short']),
    F('Which chart', 'In the US: WHO charts from birth to 2 years, CDC charts from 2 to 20. Children are measured lying until 2, standing after that, so expect a small step down at the change (0.7 cm in the WHO tables). A percentile can also jump at 2 years because the chart changed, not the child. Many countries stay on WHO charts. Use the special charts for Down syndrome ([[down-syndrome]]) and correct for weeks born early up to 2 years ([[preterm-years]]).', ['cdc-growth'], { varies: true }),
    F('Usual speed', '- First year 23 to 27 cm\n- Second year 10 to 14 cm\n- 2 to 3 years: 8 cm a year\n- 3 to 5 years: 7\n- 5 years to puberty: 5 to 6\n- Growth spurt: girls 8 to 12, boys 10 to 14\nIn the first 2 years many children move to their genetic channel, up or down. After that, crossing two printed lines is a finding. The slowest year comes just before puberty.', ['short']),
    F('Measure well', 'Wall stadiometer, no shoes, no hair clips, heels, seat and head against the wall, eyes level. Three readings, take the mean. A careful single reading has an SD of 0.2 to 0.3 cm. Two readings have an error between them of about 0.35 cm (own arithmetic), so a yearly speed from a 3-month gap is off by up to 2 to 3 cm. Judge speed over 6 to 12 months. More on noise in [[trend-noise]].', ['stadio', 'short']),
    F('The family’s number', 'Mid-parental height = (father + mother + 13 cm for a boy, or - 13 cm for a girl) ÷ 2. In inches, use 5. Most children end within 10 cm (4 inches) of it. A child whose channel leads more than 10 cm below needs a work-up. Two warnings: a parent with an untreated condition hides it in the target, and a reported height is often wrong. Measure the parents.', ['short']),
    F('Two lines, four patterns', '- Weight falls first, height later: too little energy. Food insecurity, celiac disease, bowel or kidney disease, cystic fibrosis, eating disorder.\n- Height falls, weight holds or climbs: hormones. Thyroid, growth hormone, cortisol or steroid drugs.\n- Both low and parallel: small family, or small since birth.\n- Both climb: extra energy. The child is tall for now ([[child-weight]]).\nHead size that crosses lines up or down is a brain question: Neuro Master.', ['short', 'short25']),
    F('The two healthy short children', '- Small family: steady low channel, usual speed, bone age equal to age, puberty on time, short parents.\n- Late developer: slides to a low channel by 2 to 3 years, then usual speed. Bone age behind, late puberty, often a parent who grew late. Adult height usually in the family range.\nBoth are normal. Teasing is not: ask about it. Offer the numbers, a yearly look and patience.', ['short', 'short25']),
    F('When to refer', '- Height below -3 SD\n- Under 5 cm a year between 5 years and puberty\n- Channel leads 10 cm or more under the target\n- Bone age 2 SD or more behind\n- Small at birth without catch-up by 2 years\n- No puberty at 13 (girls) or 14 (boys)\n- Short and out of proportion, or with unusual features', ['short']),
    F('First tests', 'For a short child who grows slowly: blood count, metabolic panel, ESR and CRP, tTG-IgA with total IgA, TSH with free T4, urinalysis, bone age. Every girl: karyotype. IGF-1 together with endocrinology. A single random growth hormone level is useless, because it comes in pulses. Test for celiac disease while the child still eats wheat.', ['short', 'turner']),
    F('Turner syndrome', 'One X chromosome is missing or changed. 25 to 50 of 100,000 girls. Clues: short for the family, puffy hands or feet at birth, many ear infections, wide neck, no puberty, a heart murmur. All of these can be missing, so short stature without a cause is enough to test. Growth hormone can start from about 2 years, estrogen at 11 to 12. Heart and aorta need imaging for life.', ['turner'], { updated: 'Updated 2024' }),
    F('Drugs that slow growth', '- Inhaled steroid: 0.48 cm less in the first year (0.30 to 0.65), little after that. Adult height 1.2 cm less after years of use (CAMP). Good asthma control is worth it ([[asthma-children]]).\n- Steroid tablets: weight up, height flat. Count the courses.\n- Stimulants: about 2 cm in 3 years ([[adhd-years]]).\n- Topiramate with phentermine: 1.3 to 1.4 cm a year slower.\nPlot before the start, then every 3 to 6 months.', ['ics', 'camp', 'concerta', 'qsymia']),
    F('Puberty: the limits', 'Too early: breast growth before 8 years, testes growing before 9. An early spurt makes a tall child and a short adult. The lower age limits once used for Black girls are withdrawn: look into it at the same age for everyone. Too late: no breast growth by 13, no period by 15, testes under 4 mL at 14.', ['puberty'], { updated: 'Updated 2025', varies: true }),
    F('Growth hormone', 'A daily or weekly injection for named causes: growth hormone deficiency, Turner, Prader-Willi and Noonan syndromes, SHOX deficiency, kidney failure, small at birth without catch-up, and idiopathic short stature. It works while growth plates are open and best when started early. For idiopathic short stature the gain is a few centimeters for years of injections: a family decision, led by endocrinology (Endo Master).', ['short25'], { varies: true }),
  ],
  traps: [
    'Calling a fall in percentiles “constitutional” in a school-age child. That slide belongs in the first 3 years.',
    'Working out a yearly speed from two heights 6 weeks apart.',
    'Missing the slow child whose percentile still looks normal: from the 75th to the 25th is a finding.',
    'Forgetting the karyotype because “she has no typical features”.',
    'Testing for celiac disease after wheat was already stopped.',
    'Waiting with a 14-year-old boy without puberty because an uncle was late too.',
  ],
};
const growthQ: Question[] = [
  Q('growth-watch', 1, 'An 8-year-old girl went from the 60th to the 15th height percentile in 2 years. Her weight percentile rose from 60 to 75. She is tired and constipated. What is most likely?', ['Celiac disease', 'Small family', 'Hypothyroidism', 'Food insecurity'], 2, 'Height falls while weight holds or climbs: a hormone pattern, and tiredness with constipation points to the thyroid. In celiac disease and in food shortage weight falls first. A small family runs parallel to the lines and does not cross them.', ['short', 'short25']),
  Q('growth-watch', 2, 'A boy’s father is 175 cm and his mother 160 cm tall. What is his mid-parental height?', ['174 cm', '167.5 cm', '161 cm', '180.5 cm'], 0, '(175 + 160 + 13) ÷ 2 = 174 cm, with most boys within 10 cm of it. 167.5 is the plain mean without the correction, 161 is the result for a girl, and 180.5 adds the full 13 cm to the mean.', ['short']),
  Q('growth-watch', 3, 'A healthy boy of 13.5 years is at -2.2 SD. He grew 5.2 cm last year. Bone age is 11 years. His father kept growing until 20. Testes are 3 mL. What fits best?', ['Growth hormone deficiency', 'Constitutional delay', 'Klinefelter syndrome', 'Crohn disease'], 1, 'Usual speed, late bones and a late father make a late developer. Recheck in 6 months: at 14 with testes still under 4 mL he meets the limit for referral. Growth hormone deficiency and Crohn disease slow the speed. Klinefelter boys are usually tall.', ['short', 'puberty']),
  Q('growth-watch', 4, 'A nurse measures 121.0 cm today and 120.2 cm 2 months ago, and reports “4.8 cm a year, too slow”. What is the best answer?', ['Refer to endocrinology today', 'Order TSH and IGF-1', 'Start a calorie-rich drink', 'Measure again at 6 to 12 months'], 3, 'The difference of 0.8 cm carries an error of about 0.7 cm either way. Over 2 months that makes about 4 cm a year of doubt. Speed can be judged over 6 to 12 months. Tests and referrals now would rest on noise.', ['stadio', 'short']),
  Q('growth-watch', 5, 'A 9-year-old girl is at -2.4 SD, target height at the 60th percentile. Growth 4.2 cm last year. Thyroid, celiac and blood tests are normal. No unusual features. What is still needed?', ['A karyotype', 'A random growth hormone level', 'An MRI of the hand', 'Nothing, see her in 2 years'], 0, 'Short stature without a cause is enough reason to test a girl for Turner syndrome, even without other signs. A random growth hormone level tells nothing, since it comes in pulses. Two more years cost growth time and hide heart risk.', ['turner', 'short']),
  Q('growth-watch', 6, 'Parents of a 7-year-old with asthma fear that inhaled budesonide will stunt him. What do the data say?', ['No effect on height at all', 'About 1 cm lost in every year of use', 'About 1 cm in adult height', 'Growth stops until the drug is stopped'], 2, 'In CAMP, adult height was 1.2 cm less after years of use. The loss comes in the first year (0.48 cm on average) and does not add up each year. Attacks and steroid tablets cost more growth and more health than the inhaler.', ['ics', 'camp']),
  Q('growth-watch', 7, 'A 7-year-old Black girl has had breast buds for 4 months. Height speed has doubled. What is right?', ['Normal for her ancestry, so reassure the family', 'Look into it: the limit is 8 years for all', 'Wait until she has a period', 'Give calcium and recheck at 9'], 1, 'Breast growth before 8 with a growth spurt needs a work-up. The lower limits once used for Black girls are no longer accepted. They delayed care for treatable causes. Waiting for a period loses adult height and time.', ['puberty']),
];
const growthC = C('growth-watch', [
  ['Short stature', 'Height more than 2 SD below the mean for age and sex.'],
  ['Growth speed from 5 years to puberty', '5 to 6 cm a year.'],
  ['Mid-parental height', '(Father + mother ± 13 cm) ÷ 2. Plus for a boy, minus for a girl. Range about 10 cm either way.'],
  ['Weight falls before height', 'Too little energy: food, gut, kidney, chronic disease, eating disorder.'],
  ['Height falls while weight holds', 'Hormones: thyroid, growth hormone, cortisol or steroid drugs.'],
  ['Constitutional delay', 'Low channel from 2 to 3 years, usual speed, late bone age, late puberty, usually normal adult height.'],
  ['Test for every short girl without a cause', 'Karyotype, for Turner syndrome.'],
  ['Late puberty: limits', 'No breast growth at 13, no period at 15, testes under 4 mL at 14.'],
  ['Early puberty: limits', 'Breast growth before 8, testes growing before 9.'],
  ['Inhaled steroids and height', '0.48 cm less in the first year; about 1.2 cm less as an adult.'],
]);
const growthK: CaseFile[] = [
  K('growth-watch', 1, 'Zoe: a normal percentile that was not', 'Community clinic in Fort Myers. You meet Zoe at 6, when the family moves to town.', [
    step('She is well. Height is at the 40th percentile. The old records come by fax a week later.', [['Height at 4 years', '75th percentile'], ['Height now', '40th percentile', 'low'], ['Weight', '70th percentile']], [
      ['-File the records: the 40th percentile is a normal height for a girl of 6 years', 'The place is normal. The path is not.'],
      ['+Plot all points, ask for symptoms, measure again in 4 to 6 months', 'She is sliding while weight holds. One more careful point gives the speed.'],
      ['-Give a vitamin and see her next year', 'It treats the family’s worry and yours, not the slide.'],
    ]),
    step('Six months later. She falls asleep after school. Hands are cool.', [['Gain in 6 months', '1.6 cm', 'low'], ['Speed', '3.2 cm a year', 'low'], ['Weight', '78th percentile']], [
      ['-Celiac tests alone', 'In celiac disease weight usually falls first. Good to include, but not the first thought.'],
      ['-Wait another year with the same chart: she may well be a late developer like others', 'That slide comes in the first 3 years and the speed after it is normal.'],
      ['+TSH and free T4 with the first set of tests, and a bone age', 'Height down, weight up, tired, cold. The error of the speed is about 1.4 cm a year, so even the best case is under 5.'],
    ]),
    step('Results.', [['TSH', '96 mIU/L', 'high'], ['Free T4', '0.4 ng/dL', 'low'], ['Bone age', '4.5 years', 'low']], [
      ['+Start levothyroxine with endocrinology', 'Severe hypothyroidism. Dosing is on Endo Master.'],
      ['-Start growth hormone, because her bone age is late', 'Growth hormone is low when the thyroid fails and recovers with thyroid treatment.'],
      ['-Repeat TSH in 3 months', 'With this TSH and low free T4 nothing is in doubt.'],
    ]),
    step('One year on treatment. Her mother: “She outgrew three pairs of shoes, and now she cannot sit still in class.”', [['Speed', '9.5 cm a year', 'high'], ['TSH', '2.1 mIU/L']], [
      ['-Cut the dose in half, because she now grows too fast', 'This is catch-up growth. TSH is normal.'],
      ['+Explain catch-up, tell the school, go on', 'Speed above the usual is the body making up. Restless weeks after treatment are common and settle.'],
      ['-Start a stimulant', 'Not on a few new weeks after treatment. ADHD needs a longer story in two places.'],
    ]),
    step('Age 9. Back at the 65th percentile. What next?', [['Target height', '70th percentile'], ['TSH', '2.8 mIU/L']], [
      ['-Stop levothyroxine, she has caught up', 'She caught up because of it.'],
      ['-No more height checks', 'Height is the cheapest sign that the dose is right and taken.'],
      ['+Height at every visit, TSH as growth changes the dose', 'A bigger body needs more. A new slide would be the first sign of missed doses.'],
    ]),
  ], 'Plot the old points. The path found the thyroid two years before a doctor would have.', ['short', 'short25']),
  K('growth-watch', 2, 'Wei: the smallest in the class', 'Pediatric practice in Gainesville. Wei is 9 and comes because of teasing.', [
    step('He is well and eats well. Father is 166 cm, mother 154 cm.', [['Height', '123 cm (-1.6 SD)', 'low'], ['Gain in 12 months', '5.4 cm'], ['Weight', '-1.4 SD']], [
      ['+Work out the target and compare', '(166 + 154 + 13) ÷ 2 = 166.5 cm, about -1.4 SD. He runs in the family’s channel at a usual speed.'],
      ['-Order growth hormone stimulation tests now', 'A normal speed makes growth hormone deficiency very unlikely, and these tests often come out falsely low.'],
      ['-Promise that he will be tall one day', 'He will probably end near his father. Say what is likely.'],
    ]),
    step('Bone age is 9 years.', [['Bone age', '9.0 years']], [
      ['-A late developer', 'Then the bones would be behind his age.'],
      ['+A small family', 'Bone age fits, speed is usual, parents are short. No disease.'],
      ['-Early puberty', 'Bones would be ahead.'],
    ]),
    step('He says that boys lift him up in the schoolyard and laugh.', [], [
      ['-Tell him to be proud of his size and to ignore those boys', 'He has tried.'],
      ['-Offer growth hormone against bullying', 'The bullying is the problem, not his height.'],
      ['+Call the school with the parents, talk about words and allies', 'Being lifted is an assault on dignity, and the school must stop it.'],
    ]),
    step('Age 12. The family read about growth hormone for idiopathic short stature.', [['Height', '-2.3 SD', 'low'], ['Speed', '4.9 cm a year'], ['Puberty', 'not started']], [
      ['+Say what it gives: a few centimeters for years of shots, and refer', 'He now is below -2 SD and a little slow, as many boys are just before puberty. A specialist visit is fair.'],
      ['-Refuse: it is not a disease', 'Idiopathic short stature is an accepted use in the US. The family may ask.'],
      ['-Start it yourself to save time', 'The work-up, dose and monitoring belong to endocrinology.'],
    ]),
    step('Age 14. The family chose to wait.', [['Testes', '8 mL'], ['Speed', '9.8 cm a year', 'high'], ['Height', '-1.6 SD']], [
      ['-Look for a hormone tumor: he grows too fast', 'Boys gain 10 to 14 cm a year at the peak.'],
      ['-Start testosterone', 'His own is at work.'],
      ['+Show him the curve: this is the spurt', 'Puberty began before 14 and the speed follows. He is heading for the family range.'],
    ]),
  ], 'Healthy short children need a number, a speed and an ally. Not a disease.', ['short', 'short25', 'puberty']),
];

export const DOMAIN: Domain = {
  sources,
  topics: [weight, adhd, food, growth],
  questions: [...weightQ, ...adhdQ, ...foodQ, ...growthQ],
  flashcards: [...weightC, ...adhdC, ...foodC, ...growthC],
  cases: [...weightK, ...adhdK, ...foodK, ...growthK],
  notConfirmed: [
    'BMI map: the CDC 95th percentile values from 12 to 17 years match the table in the European Wegovy product information. The values from 2 to 11 years, and all of the 85th percentile, could not be read in a CDC table. They fit two worked examples from CDC pages and may be off by a few tenths. Use the CDC calculator for a real child.',
    'STEP TEENS, SCALE Kids, the 2025 heart and pressure meta-analysis of ADHD drugs, the obesity tracking review, the fatal food anaphylaxis review and the height reliability study were read as abstracts.',
    'The 2026 tirzepatide trial in teens, the two OUtMATCH stages, the fall of peanut allergy in US records and the end of Palforzia come from news pages of the NIH, a hospital and trade press, not from the papers.',
    'The key actions of the AAP obesity guideline were read in the AAP flow chart, a state chapter summary and a hosted copy of the text.',
    'The current label age for liraglutide in obesity under 12 years was not checked.',
    'The curves between the measured points in the growth, outgrowing and medicine-day tools are teaching shapes, not patient data.',
    'The return of weight after stopping a weight drug, and FPIES as an example of non-IgE allergy, are standard teaching stated without a number.',
    'A newer AAP guideline on ADHD than 2019 was searched for and not found in December 2026.',
  ],
};
