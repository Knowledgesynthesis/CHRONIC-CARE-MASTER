import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Heart failure: what it is and which kind, why the failing heart gets worse, and congestion at the bedside.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `fa-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `fa-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `fa-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));

const sources: Source[] = [
  S('udef2026', 'Second universal definition and classification of heart failure (AHA/ACC/ESC/WHF). 2026', 2026, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13699245'),
  S('udef2021', 'Bozkurt B and others. Universal definition and classification of heart failure. Eur J Heart Fail 2021', 2021, 'https://doi.org/10.1002/ejhf.2115', 'abstract only'),
  S('afp2023', 'Management of heart failure: updated guidelines from the AHA/ACC. Am Fam Physician 2023', 2023, 'https://www.aafp.org/afp/2023/0900/practice-guidelines-heart-failure', 'summary of the 2022 AHA/ACC/HFSA guideline; the guideline site refused the fetch'),
  S('cardioth', 'Badger S and others. Summary and comparison of the 2022 ACC/AHA/HFSA and 2021 ESC heart failure guidelines. Cardiol Ther 2023', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10704008'),
  S('esc2021', 'McDonagh TA and others. 2021 ESC guidelines for the diagnosis and treatment of acute and chronic heart failure. Eur Heart J 2021', 2021, 'https://academic.oup.com/eurheartj/article/42/36/3599/6358045'),
  S('esc2026', 'Køber L and others. 2026 ESC guidelines for the management of heart failure. Eur Heart J 2026', 2026, 'https://academic.oup.com/eurheartj/article-lookup/doi/10.1093/eurheartj/ehag100', 'the fetch returned only part of the text; section 5 numbers were not readable'),
  S('ecdp2026', 'ACC expert consensus decision pathway for the management of heart failure with preserved ejection fraction: key takeaways. 2026', 2026, 'https://www.acc.org/-/media/Non-Clinical/Files-PDFs-Excel-MS-Word-etc/Tools-and-Practice-Support/Clinical-Solutions/2026/B26070-HFpEF-Management-ECDP-Key-Takeaways.pdf', 'the college summary of the pathway; the journal page refused the fetch'),
  S('h2fpef', "Reddy YNV and others. A simple, evidence-based approach to help guide diagnosis of heart failure with preserved ejection fraction (H2FPEF). Circulation 2018", 2018, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6202181'),
  S('h2val', 'Selvaraj S and others. Application of diagnostic algorithms for heart failure with preserved ejection fraction. JAMA Cardiol 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9280610'),
  S('hfapeff', 'Pieske B and others. How to diagnose heart failure with preserved ejection fraction (HFA-PEFF). Eur Heart J 2019', 2019, 'https://academic.oup.com/eurheartj/article/40/40/3297/5557740'),
  S('hfa2023', 'Bayes-Genis A and others. Practical algorithms for early diagnosis of heart failure and heart stress using NT-proBNP. Eur J Heart Fail 2023', 2023, 'https://ora.ox.ac.uk/objects/uuid:4143d4bb-37a9-4dc6-8b96-1506aa96dfad/files/r1j92g9346', 'thresholds read in a primary-care accuracy study that reproduces them; the journal page refused the fetch'),
  S('icon', 'Januzzi JL and others. N-terminal pro-B-type natriuretic peptide in the emergency department (ICON-RELOADED). J Am Coll Cardiol 2018', 2018, 'https://doi.org/10.1016/j.jacc.2018.01.021', 'abstract only'),
  S('wang2005', 'Wang CS and others. Does this dyspneic patient in the emergency department have congestive heart failure? JAMA 2005', 2005, 'https://doi.org/10.1001/jama.294.15.1944', 'abstract only'),
  S('ada2022', 'Pop-Busui R and others. Heart failure: an underappreciated complication of diabetes. A consensus report of the American Diabetes Association. Diabetes Care 2022', 2022, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9726978'),
  S('stophf', 'Ledwidge M and others. Natriuretic peptide-based screening and collaborative care for heart failure (STOP-HF). JAMA 2013', 2013, 'https://doi.org/10.1001/jama.2013.7588', 'abstract only'),
  S('attr2026', 'ACC concise clinical guidance on transthyretin amyloid cardiomyopathy: key takeaways. 2026', 2026, 'https://www.acc.org/-/media/Non-Clinical/Files-PDFs-Excel-MS-Word-etc/Tools-and-Practice-Support/Clinical-Solutions/2026/B26031-ATTR-CCG-Key-Takeaways.pdf', 'college summary'),
  S('neuro', 'Hartupee J, Mann DL. Neurohormonal activation in heart failure with reduced ejection fraction. Nat Rev Cardiol 2017', 2017, 'https://doi.org/10.1038/nrcardio.2016.163', 'author manuscript in PMC'),
  S('pvloop', 'Brener MI and others. Right ventricular pressure-volume analysis and the failing left ventricle. 2021', 2021, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8748277'),
  S('espvr', 'Burkhoff D and others. Assessment of systolic and diastolic ventricular properties via pressure-volume analysis', 2005, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5018161/'),
  S('prove', 'Januzzi JL and others. Change in NT-proBNP after starting sacubitril-valsartan and cardiac structure and function (PROVE-HF). JAMA 2019', 2019, 'https://doi.org/10.1001/jama.2019.12821'),
  S('tredhf', 'Halliday BP and others. Withdrawal of drug treatment for recovered dilated cardiomyopathy (TRED-HF). Lancet 2019', 2019, 'https://doi.org/10.1016/S0140-6736(18)32484-X', 'abstract only'),
  S('nohria', 'Nohria A and others. Clinical assessment identifies hemodynamic profiles that predict outcomes in patients admitted with heart failure. J Am Coll Cardiol 2003', 2003, 'https://doi.org/10.1016/s0735-1097(03)00309-7', 'abstract only'),
  S('escape', 'Drazner MH and others. Value of clinician assessment of hemodynamics in advanced heart failure (ESCAPE). Circ Heart Fail 2008', 2008, 'https://doi.org/10.1161/CIRCHEARTFAILURE.108.769778', 'abstract only'),
  S('pham', 'Pham DD and others. Clinical examination and invasive filling pressures in heart failure with reduced ejection fraction. Circ Heart Fail 2021', 2021, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8595783'),
  S('jvp', 'Applefeld MM and others. Jugular venous pressure revisited. Cleve Clin J Med 2013', 2013, 'https://www.ccjm.org/content/80/10/638.full.pdf'),
  S('maw', 'Maw AM and others. Lung ultrasonography and chest radiography in adults with suspected acute decompensated heart failure. JAMA Netw Open 2019', 2019, 'https://doi.org/10.1001/jamanetworkopen.2019.0703'),
  S('mullens', 'Mullens W and others. Importance of venous congestion for worsening of renal function in advanced decompensated heart failure. J Am Coll Cardiol 2009', 2009, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2856960'),
  S('wilcox', 'Wilcox CS, Testani JM, Pitt B. The pathophysiology of diuretic resistance and its implications for the management of chronic heart failure. Hypertension 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10683075'),
  S('ellison', 'Ellison DH, Felker GM, and others. Clinical pharmacology in diuretic use', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/6682831'),
  S('lasix', 'Furosemide tablets label. DailyMed', 2024, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=a2e46e16-4adf-4599-b69d-a6f6f891ba75'),
  S('torsemide', 'Torsemide tablets label. DailyMed', 2024, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7fc14338-92e4-cf57-a3e8-ef64d8d1026c'),
  S('dose', 'Felker GM and others. Diuretic strategies in patients with acute decompensated heart failure (DOSE). N Engl J Med 2011', 2011, 'https://doi.org/10.1056/NEJMoa1005419', 'abstract only'),
  S('advor', 'Mullens W and others. Acetazolamide in acute decompensated heart failure with volume overload (ADVOR). N Engl J Med 2022', 2022, 'https://doi.org/10.1056/NEJMoa2203094', 'abstract only'),
  S('clorotic', 'Trullàs JC and others. Combining loop with thiazide diuretics for decompensated heart failure (CLOROTIC). Eur Heart J 2023', 2023, 'https://doi.org/10.1093/eurheartj/ehac689', 'abstract only'),
  S('transform', 'Mentz RJ and others. Torsemide versus furosemide after discharge (TRANSFORM-HF). JAMA 2023', 2023, 'https://doi.org/10.1001/jama.2022.23924', 'abstract only'),
  S('freshup', 'Herrmann JJ and others. Liberal fluid intake versus fluid restriction in chronic heart failure (FRESH-UP). Nat Med 2025', 2025, 'https://doi.org/10.1038/s41591-025-03628-4', 'abstract only'),
  S('sodiumhf', 'Ezekowitz JA and others. Reduction of dietary sodium to less than 100 mmol in heart failure (SODIUM-HF). Lancet 2022', 2022, 'https://doi.org/10.1016/S0140-6736(22)00369-5', 'abstract only'),
  S('chaudhry', 'Chaudhry SI and others. Patterns of weight change preceding hospitalization for heart failure. Circulation 2007', 2007, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2892745'),
  S('ahatracker', 'American Heart Association. Heart failure symptom tracker', 2024, 'https://cpr.heart.org/-/media/files/health-topics/heart-failure/hf-symptom-tracker.pdf'),
  S('drugs', 'Page RL and others. Drugs that may cause or exacerbate heart failure: an AHA scientific statement. Circulation 2016', 2016, 'https://immattersacp.org/weekly/archives/2016/07/19/5.htm', 'the drug list read in a professional-society summary of the statement'),
  S('pedsdose', 'Masarone D and others. Pediatric heart failure: a practical guide to diagnosis and management. Children 2018, Table 4', 2018, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6069285/table/children-05-00088-t004'),
  S('ross', 'Masarone D and others. NYHA and modified Ross classification of heart failure in children. Children 2018, Table 3', 2018, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6069285/table/children-05-00088-t003'),
  S('pedsrev', 'Current approach to pediatric heart failure: diagnosis and medical management. 2025', 2025, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12281176'),
  S('ntpeds', 'Pediatric reference intervals for BNP and NT-proBNP (CALIPER cohort)', 2021, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8613676', 'reference table; the article title was not shown by the fetch'),
];

/* ─────────────────── topic 1: hf-types ─────────────────── */

const tHfTypes: Topic = {
  id: 'hf-types',
  name: 'What heart failure is, and which kind',
  short: 'What it is',
  pillar: 'failure',
  hue: 12,
  icon: 'Heart',
  oneLiner: 'A syndrome, not a number: symptoms and signs from a heart that cannot fill or empty well enough, sorted by stage, by class and by ejection fraction.',
  bigIdeas: [
    'Heart failure is a clinical diagnosis backed by an abnormal heart and a raised peptide or visible congestion. No single test makes it.',
    'Stage is a ratchet that counts what has happened; class is a dial that moves with the week.',
    'Ejection fraction sorts the treatment, not the severity: someone with a fraction of 60% can be more breathless than someone with 25%.',
    'The peptide answers one question well: a low value in an untreated person makes heart failure unlikely.',
    'Children get the same syndrome with different signs: feeding, sweating, growth and the liver edge instead of pillows and ankles.',
    'Before you settle on HFpEF, hunt the mimics, amyloid first.',
  ],
  tools: ['ef-heart', 'hf-stage', 'bnp-lens', 'h2fpef'],
  facts: [
    F('Definition', 'Heart failure is the syndrome of symptoms (breathlessness, ankle swelling, fatigue) and often signs (raised neck veins, crackles, swelling) caused by a structural or functional abnormality of the heart, with a raised natriuretic peptide or objective congestion to back it up.\n- The 2026 universal definition calls it "a clinical syndrome with diverse causes", recognised by the accumulation of features rather than by one test.\n- Congestion means the pressure behind the ventricle is high enough to push fluid into the lung or the veins.\n- Cardiomyopathy is a disease of the heart muscle; heart failure is what the person feels. Many people with a cardiomyopathy have no heart failure yet.', ['udef2026', 'udef2021']),
    F('Stages A to D', 'Stage counts history, not today, and only moves one way.\n- A, at risk: high blood pressure, diabetes, obesity, a cardiotoxic drug or a family history, with no symptoms and nothing abnormal on tests.\n- B, pre-heart-failure: an abnormal chamber, valve or wall motion, or a raised natriuretic peptide or troponin, and no symptoms ever.\n- C, heart failure: symptoms or signs now or at any time in the past.\n- D, advanced: symptoms at rest or on the least effort, or admissions that keep coming despite full treatment.\nA person whose symptoms clear on treatment stays stage C: they keep every drug the stage calls for.', ['udef2026', 'afp2023']),
    F('NYHA class I to IV', 'Class is how the person is now, and it moves both ways between visits.\n- I: no limit from symptoms.\n- II: ordinary activity brings symptoms.\n- III: less than ordinary activity brings them.\n- IV: symptoms at rest.\nClass is subjective and changes, and it still predicts death on its own. It is the entry ticket for several treatments: hydralazine with isosorbide dinitrate in self-identified Black patients needs class III or IV, and an ARNI is for class II to III.', ['afp2023']),
    F('The ejection fraction groups', 'Ejection fraction is stroke volume divided by the volume when full.\n- Reduced (HFrEF): 40% or less.\n- Mildly reduced: 41 to 49%.\n- Preserved (HFpEF): 50% or more.\n- Improved: was 40% or less, has risen at least 10 points and now reads over 40%.\nEurope went further in 2026: the mildly reduced group was dropped and reduced now means anything under 50%. The 2026 universal definition moves away from fixed cut-offs altogether and notes that normal starts at about 53% in women and 52% in men. Say which scheme you are using.', ['afp2023', 'esc2026', 'udef2026'], { varies: true, updated: 'Updated 2026' }),
    F('Why the symptoms happen', 'A ventricle that empties poorly or fills stiffly needs a higher pressure behind it to push out the same stroke volume. That pressure backs up into the lung (breathlessness, worse lying flat) and into the veins (full neck veins, big liver, swollen legs), while a thin stroke volume shows up as tiredness, cool hands and a kidney that holds on to salt.', ['neuro', 'pvloop']),
    F('What to order at the first visit', 'Every new diagnosis gets: blood count, urine test, electrolytes, urea and creatinine, glucose and A1c, lipids, liver tests, iron studies and thyroid function, with an ECG, a chest film and an echocardiogram.\n- Draw a three-generation family tree: an inherited cardiomyopathy changes the advice to relatives.\n- Look for ischaemia when it would change what you do; a normal echo does not exclude it.\n- Do not repeat the echo for routine reasons: repeat it when something changes clinically, after a treatment that should change function, or before a device.', ['cardioth', 'afp2023']),
    F('Natriuretic peptides: the thresholds', 'Values are for NT-proBNP in pg/mL unless BNP is named.\n- Clinic, weeks of symptoms: under 125 makes chronic heart failure unlikely; rule-in rises with age, 125 under 50 years, 250 at 50 to 74, 500 at 75 or over; over 2,000 means refer fast.\n- Emergency, breathless now: under 300 excludes acute heart failure (negative predictive value 98%); rule-in 450 under 50, 900 at 50 to 75, 1,800 over 75. BNP under 100 is the matching rule-out.\n- Obesity lowers the level: drop the threshold by about 25, 30 and 40% from BMI 30, 35 and 40.\n- Atrial fibrillation, age and poor kidney function raise it without heart failure.\n- Sacubitril raises BNP and not NT-proBNP, so follow NT-proBNP in anyone taking it.', ['hfa2023', 'icon', 'esc2021'], { varies: true }),
    F('What the echo report is telling you', '- Ejection fraction: the share ejected, from volumes or by eye.\n- Wall thickness: over 1.2 cm is thick. Thick walls with small voltages on the ECG point to an infiltrated muscle.\n- E/e\': how fast blood crosses the mitral valve against how fast the ring moves. An average of 15 or more is a major HFA-PEFF criterion and 9 to 14 a minor one; over 9 scores a point on H2FPEF.\n- Left atrial volume index: over 34 mL/m2 in sinus rhythm is the atrium\'s record of months of high pressure.\n- Tricuspid regurgitant velocity over 2.8 m/s, or an estimated lung artery pressure over 35 mmHg, says the pressure reached the lung.\nThese are the HFA-PEFF criteria: 5 points or more make HFpEF, 2 to 4 send you to a stress test or a catheter.', ['hfapeff', 'h2fpef']),
    F('H2FPEF, the six items', 'Heavy (BMI over 30) 2, Hypertensive (2 or more drugs) 1, atrial Fibrillation 3, Pulmonary pressure over 35 mmHg 1, Elder (over 60) 1, Filling pressure E/e\' over 9 1. Nine points in all.\n- 0 to 1 is a low chance, 2 to 5 needs a stress echo or filling pressures, 6 to 9 is a high chance.\n- Each point about doubles the odds (odds ratio 1.98 a point); the score was built in 414 people whose wedge pressure was measured.\n- In a later clinic cohort, 7% of those scoring 0 and 36% of those scoring 1 still had HFpEF, so a low score lowers the chance rather than closing the question.', ['h2fpef', 'h2val']),
    F('Mimics to clear before you call it HFpEF', 'The 2026 pathway says no single test is definitive and asks for the mimics first.\n- Outside the heart: lung disease, anaemia, chronic kidney disease, obesity itself, deconditioning, thyroid disease.\n- Inside it: valve disease, constrictive pericarditis, an infiltrated muscle.\n- Amyloid: suspect it with a thick wall plus carpal tunnel release, spinal stenosis, a torn biceps tendon, neuropathy or aortic stenosis. Send serum and urine immunofixation with free light chains first, then the bone scan, because reading the scan alone can label light-chain disease as transthyretin and delay the treatment that matters.', ['ecdp2026', 'attr2026'], { updated: 'Updated 2026' }),
    F('Finding stage B before stage C arrives', 'In 1,374 people with risk factors, screening with BNP and acting on a value of 50 pg/mL or more (echo plus shared care with a cardiology service) cut left ventricular dysfunction or heart failure from 8.7% to 5.3%, an odds ratio of 0.55.\n- In diabetes, the ADA asks for a natriuretic peptide or a high-sensitivity troponin at least once a year, acting at BNP 50 or more or NT-proBNP 125 or more.\n- The US heart failure guideline rates peptide screening in at-risk people as reasonable rather than required.', ['stophf', 'ada2022', 'cardioth']),
    F('Children: the same syndrome, different signs', '- Infants: feeds that stop after a few minutes, sweating on the forehead with feeds, fast breathing, a weight line that flattens, a liver edge 2 to 3 cm down. Older children: breathlessness on exertion, belly pain, tiredness.\n- The modified Ross class runs I to IV the way NYHA does: II is mild fast breathing or sweating with feeds, III adds long feeds and poor growth, IV is signs at rest.\n- Causes split into hearts built differently (shunts, obstruction) and hearts with diseased muscle (cardiomyopathy, myocarditis, rhythm).\n- NT-proBNP in healthy children: the 97.5th percentile is about 3,569 pg/mL in the first year and about 178 pg/mL from 1 to 18 years. The high newborn value is normal, and no paediatric cut-off for diagnosis is agreed.', ['pedsrev', 'ross', 'ntpeds'], { varies: true }),
    F('What changed recently', '- 2026: the second universal definition drops fixed ejection fraction cut-offs, names improvement, remission and recovery, and uses "decompensated heart failure" for what used to be called acute heart failure.\n- 2026 (Europe): mildly reduced ejection fraction removed; reduced means under 50%.\n- 2026 (US): the HFpEF pathway puts an SGLT2 inhibitor early, including during an admission, adds a non-steroidal MRA, keeps incretin treatment for obesity, and limits beta-blockers to a specific reason.', ['udef2026', 'esc2026', 'ecdp2026'], { updated: 'Updated 2026' }),
  ],
  traps: [
    'Calling a person with cleared symptoms "stage B". Stage counts history: they stay stage C and keep the treatment.',
    'Reading a normal peptide in an obese person as proof there is no heart failure.',
    'Taking a low ejection fraction as a low output: a dilated ventricle can hand over a normal stroke volume.',
    'Treating a thick-walled HFpEF without testing for amyloid, or ordering the bone scan before the light chains.',
    'Using an adult peptide threshold in a newborn, whose normal value is many times higher.',
    'Repeating the echo every year with nothing new to answer.',
  ],
};

const qHfTypes: Question[] = [
  Q('hf-types', 1, 'A 71-year-old woman with high blood pressure and atrial fibrillation is breathless walking to her mailbox. Echo: ejection fraction 58%, wall 1.3 cm, E/e\' 16, lung artery pressure 44 mmHg. BMI 34, on two blood pressure drugs. What is her H2FPEF score?', ['Three', 'Five', 'Six', 'Seven', 'Nine'], 4, 'Heavy 2 (BMI over 30), hypertensive 1 (two drugs), fibrillation 3, pulmonary pressure 1 (over 35), elder 1 (over 60), filling pressure 1 (E/e\' over 9) gives 9 of 9. Scoring 5 or 6 means dropping either the three points that atrial fibrillation carries or the obesity points; 3 would be the score of someone in sinus rhythm with a normal BMI. At 6 to 9 the chance of HFpEF is over 90%, so the next step is to hunt mimics rather than to order a stress echo.', ['h2fpef', 'h2val']),
  Q('hf-types', 2, 'A 46-year-old man with no past history is breathless at night. NT-proBNP is 210 pg/mL in clinic, BMI 24, eGFR 88, sinus rhythm. What does the value tell you?', ['Heart failure is ruled out at this level', 'It is in the grey band where nothing is decided', 'Above his age threshold, so the echo is next', 'Over 2,000, which calls for an urgent referral', 'Only a BNP can settle a question like this'], 2, 'Under 50 years the clinic rule-in threshold is 125 pg/mL, so 210 is above it and the echo is the next step. It is not excluded, because exclusion needs a value under 125 in clinic. It is not over 2,000, the value that asks for a fast referral, and swapping to BNP adds nothing: either peptide answers, and NT-proBNP is the one to follow if sacubitril is ever started.', ['hfa2023', 'icon']),
  Q('hf-types', 3, 'Two years after an ejection fraction of 22%, a man feels well and the fraction now reads 47%. Which label and which plan?', ['Preserved ejection fraction, so the drugs can stop', 'Improved ejection fraction: keep the treatment', 'Mildly reduced, so halve every dose he is taking', 'He never had heart failure in the first place', 'Stage B now, with yearly echoes and nothing else'], 1, 'A fraction that was 40% or less, has risen by at least 10 points and now reads over 40% is improved ejection fraction, and improved hearts keep the treatment they improved on: withdrawing it in recovered dilated cardiomyopathy brought relapse in 44% within six months. It is not preserved, which needs 50% or more, and the stage stays C because he has had symptoms.', ['afp2023', 'tredhf', 'udef2026']),
  Q('hf-types', 4, 'A 4-month-old takes 20 minutes to finish half a bottle, sweats on the forehead while feeding, breathes 70 times a minute, and has gained 90 g in a month. The liver is 3 cm below the costal margin. Which statement fits?', ['Modified Ross class III heart failure', 'Normal feeding behaviour for a baby this age', 'Swelling of the ankles would come before this', 'An NT-proBNP of 900 would be clearly abnormal', 'Breathlessness lying flat is the key sign here'], 0, 'Long feeds, sweating with feeds and poor growth are modified Ross class III. Infants rarely swell at the ankles; they enlarge the liver instead, and orthopnea is not how babies show congestion. An NT-proBNP of 900 says little in the first year, when the 97.5th percentile of healthy infants is about 3,569 pg/mL.', ['ross', 'pedsrev', 'ntpeds']),
  Q('hf-types', 5, 'Which finding best separates heart failure with reduced ejection fraction from heart failure with preserved ejection fraction at the bedside?', ['Orthopnea of two pillows or more', 'Raised neck veins on examination', 'A natriuretic peptide above the age threshold', 'The ejection fraction on the echo', 'Leg swelling that pits on pressure'], 3, 'Only the echo separates them: congestion, orthopnea, swollen legs and a raised peptide appear in both, which is why the two types cannot be told apart by examination. The peptide tends to run lower in preserved ejection fraction, especially with obesity, but overlaps far too much to divide them.', ['afp2023', 'ecdp2026', 'udef2026']),
  Q('hf-types', 6, 'A 63-year-old with type 2 diabetes has no symptoms. An annual NT-proBNP returns at 180 pg/mL. What does the ADA consensus report advise?', ['Repeat the test in five years', 'Nothing further: he has no symptoms at all', 'Treat as heart failure and start four drug classes', 'Order a bone scan to look for cardiac amyloid', 'A signal to look further and favour proven drugs'], 4, 'The report asks for a peptide or a high-sensitivity troponin at least yearly in diabetes and treats a value at or above 125 pg/mL as a signal to individualise the next step, usually further testing such as an echo, while favouring treatments that help this group and avoiding those that raise risk. It does not by itself make the diagnosis or justify four drug classes, and a scan for amyloid belongs with a thick wall and its red flags, not with a mildly raised peptide.', ['ada2022', 'stophf']),
  Q('hf-types', 7, 'An 80-year-old arrives breathless. NT-proBNP is 1,200 pg/mL, BMI 23, eGFR 32, in atrial fibrillation. Which reading is right?', ['Above the rule-in threshold for her age, so this is acute heart failure', 'Below the rule-in for her age, and two things lift it anyway', 'Below the rule-out value, so heart failure is excluded', 'Halve the value because of her kidney function', 'Atrial fibrillation lowers the value in her case'], 1, 'Over 75 years the emergency rule-in threshold is 1,800 pg/mL, so 1,200 sits below it, while poor kidney function and atrial fibrillation both raise the level on their own. It is well above the rule-out value of 300, so heart failure is not excluded either: she is in the band where the echo and the examination decide. Thresholds are lowered for obesity, not for kidney function.', ['icon', 'hfa2023']),
];

const fcHfTypes = C('hf-types', [
  ['Heart failure, in one sentence', 'Symptoms and often signs caused by a structural or functional abnormality of the heart, backed by a raised natriuretic peptide or objective congestion.'],
  ['Stage versus class', 'Stage (A to D) counts what has ever happened and never goes back; NYHA class (I to IV) is today and moves both ways.'],
  ['US ejection fraction groups', 'Reduced 40% or less, mildly reduced 41 to 49%, preserved 50% or more, improved was 40% or less and is now over 40% after a rise of at least 10 points.'],
  ['What Europe changed in 2026', 'The mildly reduced group was removed: reduced ejection fraction now means anything under 50%.'],
  ['Clinic NT-proBNP thresholds', 'Under 125 pg/mL rules chronic heart failure out; rule-in is 125, 250 and 500 pg/mL for under 50, 50 to 74 and 75 or over.'],
  ['Emergency NT-proBNP thresholds', 'Under 300 pg/mL rules acute heart failure out; rule-in 450, 900 and 1,800 pg/mL by age under 50, 50 to 75, over 75.'],
  ['What obesity does to the peptide', 'Lowers it: drop the threshold by about 25, 30 and 40% at BMI 30, 35 and 40, and never read a normal value in obesity as proof.'],
  ['H2FPEF items and points', 'Heavy 2, Hypertensive 1, atrial Fibrillation 3, Pulmonary pressure 1, Elder 1, Filling pressure 1; 0 to 1 out, 6 to 9 in.'],
  ['Order of tests for amyloid', 'Serum and urine immunofixation with free light chains first, then the bone scan.'],
  ['Heart failure in an infant', 'Long sweaty feeds, fast breathing, flat weight line and a liver edge 2 to 3 cm down; modified Ross III adds poor growth.'],
]);

const cHfTypes: CaseFile[] = [
  {
    id: 'case-hf-types-1',
    topic: 'hf-types',
    title: 'Two years of breathlessness in a 68-year-old teacher',
    setting: 'Family medicine clinic, Royal Palm Beach. She has had high blood pressure for 15 years and a BMI of 36, and she now stops twice on the way to her classroom.',
    steps: [
      {
        prompt: 'First visit. She is breathless on ordinary effort, with no swelling. Which first move?',
        data: data([['Blood pressure', '148/86 mmHg', 'high'], ['BMI', '36 kg/m2', 'high'], ['Heart rate', '88 and regular'], ['Oxygen saturation', '96%']]),
        choices: [
          { text: 'Peptide, ECG, chest film, echo and bloods', correct: true, feedback: 'Right. The syndrome needs an abnormal heart to back it up, and the bloods find the anaemia, thyroid and kidney problems that imitate or worsen it.' },
          { text: 'Start a loop diuretic and review in three months', feedback: 'A diuretic treats congestion she does not have yet, and it blurs the peptide you have not drawn.' },
          { text: 'Exercise test for coronary disease alone', feedback: 'Ischaemia is worth chasing when it would change management, but it does not tell you whether this is heart failure.' },
          { text: 'Reassure: breathlessness in obesity is usually deconditioning', feedback: 'It often is, and that is a conclusion for after the tests, not before them.' },
        ],
      },
      {
        prompt: 'Three weeks later. NT-proBNP 190 pg/mL. Echo: ejection fraction 57%, wall 1.1 cm, E/e\' 15, left atrial volume index 40 mL/m2, lung artery pressure 42 mmHg. She is in sinus rhythm on two drugs. What do you make of the peptide?',
        data: data([['NT-proBNP', '190 pg/mL'], ['Clinic threshold for age 68', '250 pg/mL'], ['Threshold adjusted for BMI 36', '175 pg/mL'], ['eGFR', '74 mL/min/1.73 m2']]),
        choices: [
          { text: 'Only a BNP can settle it', feedback: 'Either peptide answers the same question; swapping assays does not add information here.' },
          { text: 'Normal for her age, so heart failure is unlikely', feedback: 'That reading ignores her size. Obesity pushes the peptide down, which is exactly when a near-normal value misleads.' },
          { text: 'Above the threshold once lowered for BMI 36', correct: true, feedback: 'Yes. Lowering the age threshold of 250 by 30% gives 175 pg/mL, and the echo shows a stiff ventricle with a dilated atrium and raised lung pressure.' },
          { text: 'Needs repeating after a week of diuretic', feedback: 'A diuretic lowers the peptide and would only make the number harder to read.' },
        ],
      },
      {
        prompt: 'Her H2FPEF score comes to 5 (heavy 2, hypertensive 1, pulmonary pressure 1, elder 1). What follows?',
        choices: [
          { text: 'Call it non-cardiac breathlessness', feedback: 'The echo already shows a stiff ventricle with raised lung pressure; that cannot be set aside.' },
          { text: 'Go straight to a bone scan for amyloid', feedback: 'Her wall is 1.1 cm with no red flags, and light chains come before any scan.' },
          { text: 'Label HFpEF and start treatment', feedback: 'At 2 to 5 the score has not decided, and a label skipped past the mimics is the error the 2026 pathway was written against.' },
          { text: 'Stress echo, and clear the mimics', correct: true, feedback: 'Right. The middle band needs more evidence, and lung disease, anaemia, valve and infiltrative disease come off the list first.' },
        ],
      },
      {
        prompt: 'A stress echo pushes E/e\' to 18 with exercise. HFpEF confirmed, stage C, class II. Which treatment does the 2026 pathway put first?',
        choices: [
          { text: 'An SGLT2 inhibitor early', correct: true, feedback: 'Yes, and a non-steroidal MRA where appropriate. The drugs with the clearest benefit in this group also treat what drives it.' },
          { text: 'Loop diuretic alone, titrated to symptoms', feedback: 'It clears congestion and changes nothing about the disease; she has no congestion to clear today.' },
          { text: 'Digoxin for the symptoms', feedback: 'Digoxin has no place as a first step in a congested patient with a new diagnosis.' },
          { text: 'Beta-blocker for everyone with HFpEF', feedback: 'The pathway limits beta-blockers to a specific indication, because rate slowing can cost output in a stiff ventricle.' },
        ],
      },
      {
        prompt: 'A year on, she walks the school corridor without stopping. Her chart reads "stage B, HFpEF". What do you correct?',
        data: data([['Weight', 'down 9 kg'], ['NYHA class', 'I'], ['NT-proBNP', '120 pg/mL'], ['Ejection fraction', '59%']]),
        choices: [
          { text: 'Nothing: she has no symptoms now', feedback: 'The stage is not about now. Written this way, the next clinician may stop treatment she still needs.' },
          { text: 'Stage C, class I: the stage records history', correct: true, feedback: 'Right. Stage is a ratchet. The class moved from II to I because she can do more, and the treatment stays.' },
          { text: 'Change the label to improved ejection fraction', feedback: 'That label belongs to a fraction that was 40% or less and has risen; hers was never reduced.' },
          { text: 'Stop the SGLT2 inhibitor now that she feels well', feedback: 'Feeling well on treatment is the treatment working, not a reason to remove it.' },
        ],
      },
    ],
    takeaway: 'In obesity, read the peptide against a lowered threshold and let the echo and a stress test finish the job; once symptoms have happened, the stage never goes back.',
    src: ['fa-hfa2023', 'fa-h2fpef', 'fa-ecdp2026', 'fa-udef2026'],
  },
  {
    id: 'case-hf-types-2',
    topic: 'hf-types',
    title: 'A 10-week-old who stops feeding',
    setting: 'Paediatric clinic. Born at term, well for six weeks, now feeding in short bursts with sweat on the forehead. The family moved from Turkey last year.',
    steps: [
      {
        prompt: 'Weight is 200 g below the visit four weeks ago. Respiratory rate 68, liver 3 cm down, a soft murmur at the left sternal border. What is the first reading of this?',
        data: data([['Weight gain in 4 weeks', 'minus 200 g', 'low'], ['Respiratory rate', '68 a minute', 'high'], ['Liver edge', '3 cm below the margin', 'high'], ['Oxygen saturation', '97%']]),
        choices: [
          { text: 'Normal variation in feeding', feedback: 'Weight loss over a month in a 10-week-old is never normal variation.' },
          { text: 'Reflux with poor intake', feedback: 'Reflux does not enlarge the liver or raise the breathing rate to 68 at rest.' },
          { text: 'Heart failure in an infant', correct: true, feedback: 'Yes. These four, not pillows and ankles, are how a baby shows congestion. Modified Ross class III fits.' },
          { text: 'Bronchiolitis', feedback: 'Possible as a trigger, but it does not explain a liver edge or a month of lost weight.' },
        ],
      },
      {
        prompt: 'Which tests now?',
        choices: [
          { text: 'Wait four weeks and weigh again', feedback: 'He is already losing weight with a high breathing rate; waiting costs growth and risks collapse.' },
          { text: 'Sweat test first', feedback: 'Cystic fibrosis is on the list for poor growth, but not ahead of a heart that is visibly failing.' },
          { text: 'NT-proBNP alone, read against the adult threshold of 125', feedback: 'The adult number does not apply: healthy infants run far higher, and a single peptide names no cause.' },
          { text: 'Echo, ECG, film, bloods and a child peptide', correct: true, feedback: 'Right. The echo divides a heart built differently from a diseased muscle, which is the division that drives everything next.' },
        ],
      },
      {
        prompt: 'Echo shows a large ventricular septal defect with a dilated left atrium and ventricle; ejection fraction 62%. Parents ask why the heart "pumps fine" but he is in heart failure.',
        data: data([['Ejection fraction', '62%'], ['Left atrium', 'dilated', 'high'], ['NT-proBNP', '4,800 pg/mL', 'high'], ['Pulmonary blood flow', 'increased', 'high']]),
        choices: [
          { text: 'Too much blood round the lungs: volume, not squeeze', correct: true, feedback: 'Yes. With a big shunt, the left heart handles far more volume than the body needs, so the lungs flood while the fraction stays normal.' },
          { text: 'The ejection fraction will fall next week', feedback: 'It usually does not; muscle failure is a later and separate problem.' },
          { text: 'Heart failure requires an ejection fraction under 40% at every age', feedback: 'That is the misreading this case exists to break.' },
          { text: 'The report must be wrong', feedback: 'It is consistent: the muscle is squeezing well while the circulation is overloaded.' },
        ],
      },
      {
        prompt: 'Which medicine, at which dose, while surgery is arranged?',
        choices: [
          { text: 'Furosemide 1 mg/kg twice daily', correct: true, feedback: 'Right. Water off to ease the breathing, and enough calories to grow before and after repair.' },
          { text: 'Torsemide 10 mg once daily', feedback: 'Torsemide has no established dose in children: the label says safety and effectiveness are not established.' },
          { text: 'A beta-blocker alone', feedback: 'It does nothing for the volume load and may be poorly tolerated while he is congested.' },
          { text: 'Fluid restriction to 1,000 mL a day', feedback: 'A growing infant needs milk; restricting fluid here starves him.' },
        ],
      },
      {
        prompt: 'Six months after repair he is thriving on the 25th percentile, off all medicines. What goes in the record?',
        data: data([['Weight', '25th percentile'], ['Respiratory rate', '34 a minute'], ['NT-proBNP', '220 pg/mL'], ['Echo', 'no residual shunt']]),
        choices: [
          { text: 'Stage D', feedback: 'He has no symptoms and no residual lesion.' },
          { text: 'No heart failure now, so no record needed', feedback: 'The history matters for every future illness, pregnancy and anaesthetic in his life.' },
          { text: 'Resolved after the cause was repaired', correct: true, feedback: 'Yes. A reversed cause is the best outcome in paediatric heart failure, and the record keeps the story for whoever sees him next.' },
          { text: 'Lifelong four-drug treatment', feedback: 'The adult drug set is for a failing muscle, not for a repaired shunt with a normal heart.' },
        ],
      },
    ],
    takeaway: 'In children, the first question is whether the heart is built differently or diseased: a normal ejection fraction with a big shunt is heart failure from volume, and fixing the cause can end it.',
    src: ['fa-pedsrev', 'fa-ross', 'fa-pedsdose', 'fa-ntpeds'],
  },
];

/* ─────────────────── topic 2: hf-mechanism ─────────────────── */

const tHfMech: Topic = {
  id: 'hf-mechanism',
  name: 'Why the failing heart gets worse',
  short: 'Why it slips',
  pillar: 'failure',
  hue: 350,
  icon: 'Activity',
  oneLiner: 'Three knobs on one beat, four hormone arms that keep turning, and a chamber that changes shape over months in whichever direction you let it.',
  bigIdeas: [
    'Every beat is set by three things: how full the chamber gets, what it ejects against, and how hard the muscle squeezes.',
    'The hormones that rescue a bleeding animal are the ones that ruin a failing heart: they hold salt, tighten vessels and lay down scar.',
    'Remodeling runs both ways. Blocking the arms shrinks the chamber over months, which is what the four drug classes are buying.',
    'Congestion damages the kidney through pressure in the veins, not only through a thin cardiac output.',
    'A shallow end-systolic line makes stroke volume sensitive to afterload; a steep filling curve makes pressure sensitive to volume. That is HFrEF against HFpEF in one sentence.',
    'Right-sided failure is usually the left side\'s fault, and it changes what the diuretic does.',
  ],
  tools: ['pv-loop', 'starling-curves', 'spiral'],
  facts: [
    F('The three knobs, defined', '- Preload: how much the chamber is filled before it contracts, read at the bedside as the filling pressure (neck veins, wedge pressure).\n- Afterload: the load the ventricle ejects against, written in the loop as arterial elastance, which is the pressure at the end of ejection divided by stroke volume.\n- Contractility: how hard the muscle squeezes independent of load, written as the slope of the end-systolic line (end-systolic elastance).\n- Compliance, or its opposite stiffness: how much pressure rises as the chamber fills, the slope of the filling curve.', ['espvr', 'pvloop']),
    F('Frank and Starling', 'Stretch a healthy ventricle more and it ejects more, steeply at first and then hardly at all. A failing ventricle sits on a flattened version of that curve: filling it further buys almost no stroke volume and sends the whole extra pressure to the lungs and the veins.\n- This is the arithmetic behind every diuretic: on the flat part you are giving up pressure you do not need.\n- It is also the warning against drying someone out too far, because on the steep part stroke volume falls with the pressure.', ['pvloop', 'espvr']),
    F('The pressure-volume loop', 'One beat drawn as pressure against volume, running counter-clockwise: fill along the filling curve, squeeze with both valves shut, eject to the end-systolic line, relax.\n- The area inside is the work of the beat and tracks the oxygen the muscle burns.\n- The end-systolic line is nearly straight and barely moves when you change the load, which is why its slope stands for the muscle itself.\n- The filling curve is exponential: the last millilitres cost far more pressure than the first.', ['espvr', 'pvloop']),
    F('The two diseases on one drawing', '- Reduced ejection fraction: the end-systolic line is shallow, so the chamber ejects less of a bigger volume. The fraction falls mostly because the volume when full rose, not because stroke volume fell. A shallow line also makes stroke volume answer strongly to lowering afterload, which is why vasodilators and ARNIs do so much here.\n- Preserved ejection fraction: the filling curve shifts up and to the left, so filling pressure is high at an ordinary volume. The same vasodilator drops the blood pressure more and adds little stroke volume, and venodilators or hard diuresis can cut stroke volume outright.', ['pvloop']),
    F('The sympathetic arm', 'Low output raises sympathetic outflow, which helps for a day and harms for years: beta-1 receptors desensitise, myocytes hypertrophy and die, and fibrosis follows. Blocking it is why a beta-blocker started low and raised slowly makes a failing ventricle smaller months later, even though it feels like the wrong drug on the day.', ['neuro', 'prove']),
    F('The renin arm', 'Renin, angiotensin and aldosterone hold on to salt and water and tighten vessels.\n- Angiotensin II is a potent vasoconstrictor and also a stimulus to fibrosis.\n- Aldosterone adds sodium reabsorption in the distal tubule and lays down scar in the muscle itself.\n- ACE inhibitors and MRAs cut that fibrosis; this is why an MRA is not simply a weak diuretic.', ['neuro']),
    F('The peptide arm, and why it loses', 'Atrial and B-type natriuretic peptides are the counter-regulators: they push salt out, widen vessels and oppose the renin arm. In heart failure the body becomes resistant to them, and neprilysin breaks them down. Blocking neprilysin alongside the angiotensin receptor keeps them around longer, which is the idea behind sacubitril with valsartan.', ['neuro']),
    F('Remodeling, and the way back', 'Remodeling is change in the chamber\'s mass, volume and shape: dilation, wall thinning and a more spherical ventricle. The same process runs backwards on treatment.\n- In 794 people starting sacubitril-valsartan, ejection fraction rose from 28.2 to 37.8% and the end-diastolic volume index fell from 86.9 to 74.2 mL/m2 over 12 months, alongside a fall in NT-proBNP from 816 to 455 pg/mL.\n- The change is measured in months, not days, and reversing it is not a reason to stop: in recovered dilated cardiomyopathy, withdrawing treatment brought relapse in 44% within six months.', ['prove', 'tredhf', 'neuro']),
    F('What the kidney sees', 'The failing circulation reaches the kidney twice: a thin output arriving at the glomerulus, and a high pressure in the veins draining it.\n- In 145 admissions with advanced decompensation, those whose kidney function worsened arrived with a central venous pressure of 18 against 12 mmHg, while their cardiac index was no lower.\n- Reaching a venous pressure under 8 mmHg meant less worsening, so clearing congestion often rescues the creatinine rather than wrecking it.', ['mullens']),
    F('The right side', 'The right ventricle is thin-walled and built for low pressure, so it fails when the lung pressure rises, usually because the left side has raised it. A failing right ventricle gives the big liver, the full neck veins and the swollen legs, and it is preload-dependent: dry it hard and the output falls away. Left-sided pressure comes first, so treating the left side is usually treating the right.', ['pvloop', 'esc2021']),
    F('Where each drug class cuts in', '- ARNI, ACE inhibitor or ARB: angiotensin arm, plus the peptides for the ARNI. Mostly afterload and fibrosis.\n- Beta-blocker: sympathetic arm. Rate now, reverse remodeling later.\n- MRA: aldosterone arm. Sodium and scar.\n- SGLT2 inhibitor: sends sodium and glucose out and unloads the kidney, with benefit within weeks at every ejection fraction.\n- Loop diuretic: preload only. It treats congestion and changes no arm of the wheel.\nDoses and the order to start them are on [[hfref]].', ['neuro', 'esc2026', 'ecdp2026'], { updated: 'Updated 2026' }),
    F('Drugs that turn the wheel the wrong way', 'Ask about these at every visit, prescriptions and over-the-counter alike: NSAIDs and COX-2 inhibitors, thiazolidinediones, saxagliptin and sitagliptin, diltiazem and verapamil, flecainide, sotalol and dronedarone, and clozapine. Cold and sinus remedies hide NSAIDs, decongestants and a large salt load.', ['drugs'], { varies: true }),
  ],
  traps: [
    'Treating a low ejection fraction as a contractility problem alone, and forgetting that afterload is the knob you can turn today.',
    'Giving a venodilator or a hard diuresis in stiff, preserved-ejection-fraction physiology and watching the pressure collapse.',
    'Stopping treatment because the ventricle recovered: 44% relapsed within six months.',
    'Blaming a rising creatinine on diuresis when the venous pressure is still 18 mmHg.',
    'Starting a beta-blocker at a full dose in someone who is still wet. Clear the water first, then start low.',
    'Reaching for an NSAID for the aching knees of someone on three heart failure drugs.',
  ],
};

const qHfMech: Question[] = [
  Q('hf-mechanism', 1, 'A man with an ejection fraction of 20% is given a vasodilator. His stroke volume rises sharply while his blood pressure falls only a little. Which feature explains this?', ['A shallow end-systolic line', 'A steep filling curve in diastole', 'High contractility of the muscle', 'A small end-diastolic volume', 'Resistance to natriuretic peptides'], 0, 'A shallow end-systolic line makes stroke volume highly sensitive to afterload: dropping the pressure the ventricle ejects against lets much more volume out for a small pressure change. A steep filling curve is the opposite setting, where the same vasodilator drops pressure and adds little volume. Peptide resistance matters for sodium handling, not for this beat.', ['pvloop']),
  Q('hf-mechanism', 2, 'During a careful diuresis the creatinine rises from 1.2 to 1.5 mg/dL while the neck veins are still at 15 cm of water and the weight has barely moved. What is the best next step?', ['Continue and step the decongestion up', 'Stop the diuretic and give a fluid bolus', 'Start an inotrope for the low output', 'Halve the ARNI to protect the kidney', 'Image the renal arteries before anything else'], 0, 'Venous pressure is the pressure the kidney is draining against: in advanced decompensation those who worsened arrived with a venous pressure of 18 against 12 mmHg, with no lower cardiac index, and reaching a venous pressure under 8 mmHg meant less worsening. With congestion still there, continuing is the move; giving fluid or stopping would raise the pressure that is hurting the kidney. An inotrope treats low output, which is not what the neck veins are showing.', ['mullens']),
  Q('hf-mechanism', 3, 'Which statement about reverse remodeling is correct?', ['It happens within days of starting treatment', 'It shows as a bigger chamber and a lower fraction', 'It means the treatment has done its job and can be stopped', 'The chamber shrinks over months; treatment continues', 'It is only seen after a device is implanted'], 3, 'In 794 people on sacubitril-valsartan the ejection fraction rose from 28.2 to 37.8% and the end-diastolic volume index fell from 86.9 to 74.2 mL/m2 over 12 months, so the change is slow and the chamber gets smaller, not bigger. Improvement is not permission to stop: withdrawal in recovered dilated cardiomyopathy brought relapse in 44% within six months.', ['prove', 'tredhf']),
  Q('hf-mechanism', 4, 'Aldosterone does which of the following in heart failure?', ['Widens vessels and lowers filling pressure', 'Holds sodium in the distal tubule and adds fibrosis', 'Breaks down the natriuretic peptides in the circulation', 'Lowers potassium only through the gut', 'Raises contractility of the muscle directly'], 1, 'Aldosterone adds sodium reabsorption in the distal tubule and is a stimulus to myocardial fibrosis, which is why blocking it does more than any diuretic effect would suggest. Neprilysin, not aldosterone, breaks down the natriuretic peptides, and nothing in this arm widens vessels or improves contractility.', ['neuro']),
  Q('hf-mechanism', 5, 'A 16-year-old recovering from myocarditis has an ejection fraction of 32%. Parents ask why a beta-blocker is given when "the heart is already weak".', ['It raises contractility at once', 'It removes fluid in place of a diuretic', 'It replaces the ACE inhibitor entirely', 'It takes the adrenaline drive off, and the chamber remodels', 'It stops myocarditis from ever coming back after a viral illness'], 3, 'Sustained sympathetic drive desensitises beta-1 receptors and drives hypertrophy, cell death and fibrosis, so blocking it allows the chamber to shrink over months, which is why the dose starts low and climbs slowly. It does not raise contractility on the day, removes no fluid, and works on a different arm from the ACE inhibitor, so the two are given together.', ['neuro', 'prove']),
  Q('hf-mechanism', 6, 'Which pair of changes best describes heart failure with preserved ejection fraction on the pressure-volume loop?', ['A shallow end-systolic line with an otherwise normal filling curve', 'Enlarged chamber with a low filling pressure', 'Filling curve shifted up and left, sensitive to preload drops', 'Reduced arterial elastance with a high stroke volume', 'A normal filling curve with a high end-diastolic volume'], 2, 'Stiffening shifts the filling curve up and to the left, so filling pressure is high at an ordinary volume and the person is unusually sensitive to venodilators and hard diuresis, which can cut stroke volume. A shallow end-systolic line and a large chamber belong to reduced ejection fraction, and arterial elastance is typically high rather than low.', ['pvloop']),
  Q('hf-mechanism', 7, 'A 70-year-old on four heart failure drugs starts ibuprofen for knee pain and gains 3 kg in a week. What is the mechanism?', ['Loop diuretics stop working with age', 'Ibuprofen raises arterial elastance and nothing else', 'The knee pain reduced how much he walked each day', 'NSAIDs raise natriuretic peptide levels directly', 'NSAIDs hold sodium and blunt the diuretic'], 4, 'NSAIDs are on the AHA list of drugs that worsen heart failure: by cutting renal prostaglandins they hold sodium and blunt the loop diuretic, which is enough to put several kilograms on in a week. Reduced activity does not add 3 kg of fluid in seven days, and the peptide rises because of the congestion rather than as a drug effect.', ['drugs', 'chaudhry']),
];

const fcHfMech = C('hf-mechanism', [
  ['Preload, afterload, contractility', 'How full the chamber gets; what it ejects against (arterial elastance); how hard the muscle squeezes (end-systolic elastance).'],
  ['Why the end-systolic line stands for the muscle', 'It is nearly straight and barely moves when the load changes, so its slope reflects contractility rather than loading.'],
  ['The area inside the loop', 'The work done in that beat, which tracks the oxygen the muscle burns.'],
  ['Why ejection fraction falls in HFrEF', 'Mostly because the volume when full rose; stroke volume can be near normal.'],
  ['Afterload sensitivity', 'A shallow end-systolic line means stroke volume rises a lot when afterload falls; a steep one means pressure falls instead.'],
  ['The four hormone arms', 'Sympathetic, renin-angiotensin, aldosterone, and the natriuretic peptides that oppose them and are broken down by neprilysin.'],
  ['Reverse remodeling in numbers', 'PROVE-HF: ejection fraction 28.2 to 37.8% and end-diastolic volume index 86.9 to 74.2 mL/m2 over 12 months.'],
  ['Venous pressure and the kidney', 'Those whose kidney function worsened came in at a venous pressure of 18 against 12 mmHg, with no lower cardiac index.'],
  ['What a loop diuretic changes', 'Preload only. It treats congestion and turns none of the hormone arms.'],
  ['Drugs to ask about every visit', 'NSAIDs, thiazolidinediones, saxagliptin and sitagliptin, diltiazem and verapamil, flecainide, sotalol, dronedarone, clozapine, and cold remedies.'],
]);

const cHfMech: CaseFile[] = [
  {
    id: 'case-hf-mechanism-1',
    topic: 'hf-mechanism',
    title: 'A year of remodeling in a 54-year-old driver',
    setting: 'Hospital clinic. Dilated cardiomyopathy found after three months of breathlessness; ejection fraction 24%, end-diastolic volume index 92 mL/m2.',
    steps: [
      {
        prompt: 'Week 0, in hospital, still wet: neck veins up, 3 kg over his dry weight. Which order of treatment?',
        data: data([['Blood pressure', '112/70 mmHg'], ['Heart rate', '96 a minute', 'high'], ['NT-proBNP', '3,400 pg/mL', 'high'], ['Creatinine', '1.1 mg/dL']]),
        choices: [
          { text: 'Diuretic alone, with the rest in three months', feedback: 'The diuretic turns no hormone arm. Waiting three months wastes the window in which remodeling is most reversible.' },
          { text: 'Inotrope to raise the fraction', feedback: 'His hands are warm and the pressure holds: there is no low-output problem to treat.' },
          { text: 'Clear the water, then start the classes', correct: true, feedback: 'Right. The water comes off first, and the classes go in during the admission rather than being left for the clinic.' },
          { text: 'Full-dose beta-blocker today', feedback: 'A beta-blocker in a congested patient is poorly tolerated; it belongs after the water is off, started low.' },
        ],
      },
      {
        prompt: 'Week 6. He is dry, on all four classes at low doses. Fraction still 25%. He asks whether the drugs are working.',
        data: data([['Weight', 'at dry weight'], ['NT-proBNP', '1,900 pg/mL', 'high'], ['Ejection fraction', '25%', 'low'], ['Blood pressure', '104/64 mmHg']]),
        choices: [
          { text: 'Months, not weeks: keep titrating', correct: true, feedback: 'Yes. Most of the rise in ejection fraction in PROVE-HF came across 12 months, and the dose climb is what buys it.' },
          { text: 'Add a second diuretic for the fraction', feedback: 'Diuretics do not change the fraction; they change congestion.' },
          { text: 'Refer for a defibrillator now', feedback: 'Device decisions wait for at least three months on treatment, because the fraction often rises past the threshold.' },
          { text: 'Switch to another ARNI', feedback: 'Nothing has failed; the class simply has not had time.' },
        ],
      },
      {
        prompt: 'Month 6. Fraction 38%, volume index 78 mL/m2, NT-proBNP 480 pg/mL. He feels well and wants to stop "at least one tablet".',
        choices: [
          { text: 'Stop the MRA: the potassium is normal', feedback: 'The MRA blocks the arm that lays down scar; a normal potassium is a reason to continue, not to stop.' },
          { text: 'Keep all four: the numbers improved on them', correct: true, feedback: 'Right. This is the improvement the treatment bought, and the TRED-HF experience is the answer to "can I stop?".' },
          { text: 'Halve everything to reduce the pill burden', feedback: 'Halving doses gives back most of what the titration earned.' },
          { text: 'Stop the beta-blocker, since the rate is now 62', feedback: 'That rate is the beta-blocker working.' },
        ],
      },
      {
        prompt: 'Month 12. Fraction 46%, volume index 74 mL/m2. What label applies, and what happens to the treatment?',
        data: data([['Ejection fraction', '46%'], ['Volume index', '74 mL/m2'], ['NT-proBNP', '300 pg/mL'], ['NYHA class', 'I']]),
        choices: [
          { text: 'Stage B now that he is class I', feedback: 'Stage counts history and stays at C.' },
          { text: 'Preserved ejection fraction; move to HFpEF treatment', feedback: 'Preserved needs 50% or more, and the treatment he improved on is the treatment that keeps him there.' },
          { text: 'Improved ejection fraction; all four continue', correct: true, feedback: 'Yes: was 40% or less, up by at least 10 points, now over 40%. Improved hearts keep their treatment.' },
          { text: 'Recovered; discharge from the clinic', feedback: 'Even with normal numbers, treatment and follow-up continue; relapse after withdrawal was 44% in six months.' },
        ],
      },
      {
        prompt: 'Month 14 he buys ibuprofen for back pain and gains 2.5 kg in nine days. What do you tell him?',
        choices: [
          { text: 'Double the ARNI', feedback: 'The problem is a drug that should come out, not a dose that should go up.' },
          { text: 'Start a thiazide alongside the loop diuretic', feedback: 'Adding a second diuretic to cover an avoidable cause risks the electrolytes for nothing.' },
          { text: 'It is a coincidence: NSAIDs do not affect heart failure', feedback: 'They are the classic offender on the AHA list.' },
          { text: 'NSAIDs hold sodium: stop it, treat pain otherwise', correct: true, feedback: 'Right, and the weight line caught it early, which is exactly what the daily scale is for.' },
        ],
      },
    ],
    takeaway: 'The chamber answers over months, not weeks: clear the water, get the four classes in and climbed, and keep them when the numbers improve.',
    src: ['fa-prove', 'fa-tredhf', 'fa-neuro', 'fa-drugs'],
  },
  {
    id: 'case-hf-mechanism-2',
    topic: 'hf-mechanism',
    title: 'A 15-year-old goalkeeper after myocarditis',
    setting: 'Paediatric cardiology. Viral illness six weeks ago, then breathlessness on the pitch. Ejection fraction 30%, no congestion today.',
    steps: [
      {
        prompt: 'He is warm and dry, with a heart rate of 104 and a blood pressure of 108/62. What is the first treatment decision?',
        data: data([['Heart rate', '104 a minute', 'high'], ['Ejection fraction', '30%', 'low'], ['NT-proBNP', '1,100 pg/mL', 'high'], ['Weight', 'stable']]),
        choices: [
          { text: 'Start an ACE inhibitor, beta-blocker next', correct: true, feedback: 'Right. Afterload and the hormone arms come first in a dry patient; enalapril starts at 0.1 mg/kg twice daily.' },
          { text: 'Return to play now that he feels better', feedback: 'Exercise restriction after myocarditis is standard until function and rhythm have been reassessed.' },
          { text: 'Digoxin', feedback: 'No role as a first step here.' },
          { text: 'Loop diuretic for everyone with a low fraction', feedback: 'He has no congestion: the diuretic would only lower his filling and his output.' },
        ],
      },
      {
        prompt: 'He weighs 58 kg. Which doses fit a child his size?',
        choices: [
          { text: 'Enalapril 0.1 mg/kg twice daily to start', correct: true, feedback: 'Yes. Enalapril climbs toward 0.5 mg/kg a day and carvedilol toward 0.5 mg/kg a dose twice daily, slowly.' },
          { text: 'Adult fixed doses regardless of weight', feedback: 'Paediatric dosing is by weight until adult sizes are reached.' },
          { text: 'Spironolactone 200 mg daily from the start', feedback: 'That is the ceiling, not a starting dose: 1 mg/kg twice daily with a 200 mg a day maximum.' },
          { text: 'Torsemide 20 mg daily', feedback: 'Torsemide has no established paediatric dose, and he needs no diuretic at all.' },
        ],
      },
      {
        prompt: 'Month 4: fraction 41%, heart rate 70. He wants to play again, and his mother asks whether the medicines can stop.',
        data: data([['Ejection fraction', '41%'], ['Heart rate', '70 a minute'], ['NT-proBNP', '240 pg/mL'], ['Holter', 'no arrhythmia']]),
        choices: [
          { text: 'Add a loop diuretic before exercise', feedback: 'There is no congestion to treat.' },
          { text: 'Stop both drugs and clear him for play', feedback: 'Too early on both counts: function is still below normal and the treatment is what lifted it.' },
          { text: 'Continue, and reassess before clearing him', correct: true, feedback: 'Right. Continue, and let the return to sport follow the rhythm and function assessment rather than how he feels.' },
          { text: 'Keep the beta-blocker, stop the ACE inhibitor', feedback: 'Each blocks a different arm; dropping one gives back part of the gain.' },
        ],
      },
      {
        prompt: 'Month 12: fraction 56%, volumes normal, peptide normal. The family asks what the future holds.',
        choices: [
          { text: 'Stop everything today and discharge', feedback: 'In adults with recovered dilated cardiomyopathy, 44% relapsed within six months of withdrawal.' },
          { text: 'Switch to an HFpEF regimen', feedback: 'He has improved ejection fraction, not a stiff ventricle.' },
          { text: 'He is cured; nothing further is needed', feedback: 'Normal numbers on treatment are remission rather than proof of cure, and the 2026 definition keeps those words apart.' },
          { text: 'Remission: any withdrawal is planned', correct: true, feedback: 'Yes. Remission is normal function with minimal symptoms; recovery is that sustained over long follow-up, and withdrawal is a planned, monitored experiment rather than a discharge.' },
        ],
      },
    ],
    takeaway: 'A dry adolescent with a low fraction gets the hormone-blocking drugs by weight, not a diuretic, and normal numbers later are remission on treatment rather than a reason to stop it.',
    src: ['fa-pedsdose', 'fa-udef2026', 'fa-tredhf', 'fa-neuro'],
  },
];

/* ─────────────────── topic 3: hf-congestion ─────────────────── */

const tHfCong: Topic = {
  id: 'hf-congestion',
  name: 'Wet or dry, warm or cold',
  short: 'Congestion',
  pillar: 'failure',
  hue: 200,
  icon: 'Droplets',
  oneLiner: 'Two questions at the bedside decide the first move, and the answers come from the neck, the pillows and the hands rather than from the ejection fraction.',
  bigIdeas: [
    'Ask two things: is there congestion, and is perfusion adequate. Four answers, four plans.',
    'The neck veins and orthopnea are the signs worth trusting; crackles and ankle swelling are the weak ones.',
    'A loop diuretic has a threshold and a ceiling. Below the threshold nothing happens, above the ceiling more milligrams buy almost nothing.',
    'Read the response in hours, not days: spot urine sodium at 2 hours and urine output at 6 hours say whether the dose worked.',
    'The daily weight at home is the earliest warning, and it rises at least a week before an admission.',
    'Modern trials have loosened the old salt and fluid rules while tightening the dosing rules.',
  ],
  tools: ['warm-wet', 'neck-vein', 'diuretic-lab', 'weight-log'],
  facts: [
    F('The two questions, defined', '- Wet or dry: is there congestion, meaning a filling pressure high enough to push fluid into the lung or the veins (orthopnea, raised neck veins, a sustained rise when you press the belly, a big liver, swelling).\n- Warm or cold: is perfusion adequate (cool limbs, a narrow pulse pressure, sleepiness, falling sodium, rising lactate).\n- The four profiles: A dry and warm, B wet and warm, C wet and cold, L dry and cold. In 452 admissions sorted this way, 123 were A, 222 B, 91 C and 16 L.\n- Dry weight is the weight at which the person has no congestion and the kidney is content. It is a moving target: write the current one in the notes.', ['nohria']),
    F('Which signs are worth trusting', '- Orthopnea of two pillows or more and an estimated right atrial pressure of 12 mmHg or more were the only examination findings tied to a wedge pressure of 30 mmHg or more (odds ratios 3.6 and 4.6).\n- A third heart sound raises the odds of heart failure in a breathless adult about elevenfold; venous congestion on the chest film about twelvefold; a past history of heart failure about sixfold.\n- Bendopnea, breathlessness within 30 seconds of bending forward, carried an odds ratio of 5.6 for a wedge pressure of 22 mmHg or more and added to the neck veins.\n- Crackles are weak: only 0 to 9% of each group had them in one series, and their absence barely helps.', ['escape', 'wang2005', 'pham']),
    F('Reading the neck veins', 'Sit the person at whatever angle brings the top of the column into view; the angle is not part of the measurement.\n- Height above the sternal angle, plus 5 cm to reach the atrium, gives centimetres of water; divide by 1.36 for mmHg.\n- More than about 3 cm above the sternal angle is already abnormal.\n- The 5 cm figure understates the distance once the bed is up: it is nearer 8 cm at 30 degrees and 9.7 cm at 45.\n- Press the belly for 10 seconds: a rise that persists beyond 10 seconds is abnormal.\n- Venous, not arterial: two crests a cycle, not palpable, flattens with light pressure, moves with breathing.', ['jvp', 'escape']),
    F('Lungs: ultrasound against film', 'Pooled across 6 studies and 1,827 adults, lung ultrasound found water in the lungs with a sensitivity of 0.88 against 0.73 for the chest film, at the same specificity of 0.90. B lines are not specific to heart failure, so read them beside the neck veins and the peptide.', ['maw']),
    F('Loop diuretics: equal doses and how they behave', '- 40 mg furosemide = 20 mg torsemide = 1 mg bumetanide.\n- Furosemide is absorbed anywhere from 10 to 100% of a tablet, torsemide 68 to 100%, bumetanide 80 to 100%. So furosemide is halved going from mouth to vein and doubled coming back; the other two keep their number.\n- Half-lives in heart failure: furosemide about 2.7 hours, bumetanide 1.3, torsemide 6.\n- Torsemide is not better for outcomes: in 2,859 people discharged after an admission, death was 26.1% against 26.2% with furosemide.\n- Furosemide has no established paediatric equivalent for torsemide, whose label says safety in children is not established.', ['ellison', 'wilcox', 'transform', 'torsemide']),
    F('Threshold and ceiling', 'The dose-response curve is sigmoid. Below a threshold nothing leaves; above a ceiling, more milligrams add almost nothing.\n- Nearly every healthy person responds to 20 mg of oral furosemide. Poor kidney function slides the whole curve right, and a swollen gut wall delays absorption so the peak never clears the threshold.\n- Oral ceiling: about 80 mg once or twice daily in health, 80 to 160 mg in heart failure with a kept filtration rate, 160 to 240 mg in stage 3 to 4 chronic kidney disease.\n- Past the ceiling, give the same dose more often or add a second site in the nephron rather than raising the milligrams again.', ['wilcox', 'ellison']),
    F('Dosing in hospital, read in hours', '- Diuretic-naive: 20 to 40 mg of furosemide by vein. Already on a loop: give one to two times the daily oral dose by vein.\n- At 2 hours, spot urine sodium should be 50 to 70 mmol/L or more; at 6 hours, urine output 100 to 150 mL an hour. If not, double the dose.\n- In DOSE, 2.5 times the home oral dose gave more relief and more diuresis with a transient creatinine rise, and bolus dosing was no different from an infusion.\n- Boluses need to be frequent enough: with a half-life of under 3 hours, once-daily furosemide leaves most of the day below threshold.', ['esc2021', 'dose', 'ellison'], { varies: true }),
    F('When the loop diuretic is not enough', '- Add a thiazide-type drug at a second site: hydrochlorothiazide, chlorothiazide or metolazone. Adding hydrochlorothiazide to intravenous furosemide took 2.3 kg off at 72 hours against 1.5 kg, at the cost of a creatinine rise in 46.5% against 17.2%.\n- Acetazolamide 500 mg daily by vein added to a loop diuretic left 42.2% against 30.5% free of congestion at 3 days, with no difference in death or readmission.\n- The US guideline adds the thiazide only after a moderate or high loop dose has failed, to keep the electrolyte cost down.\n- Check potassium, magnesium, sodium and creatinine within a day or two of any step up.', ['clorotic', 'advor', 'afp2023']),
    F('Stepping up at home, and the lines that mean call', '- A written step-up plan ("if the weight is up 2 kg, take the extra tablet for 2 days and ring") belongs in the notes, with the dose written out.\n- The American Heart Association tracker tells people to call for a gain over 2 to 3 lb in 24 hours or 5 lb in a week, or for new breathlessness lying flat, new swelling, belly swelling or a dry hacking cough.\n- Weight starts rising at least a week before an admission: against a gain of 2 lb or less, the odds of admission were 2.77 for 2 to 5 lb, 4.46 for 5 to 10 lb and 7.65 above 10 lb.\n- Weigh at the same time, after passing water, before breakfast, in the same clothes.', ['ahatracker', 'chaudhry']),
    F('Over-drying, and how it looks', 'Too much water off moves a wet-warm patient toward dry and cold: postural dizziness, a narrow pulse pressure, cramps, a creatinine that rises while the neck veins are flat, a rising urea out of step with the creatinine, and thirst. The answer is to cut the diuretic, not to add fluid blindly, and to re-ask whether the weight target is still the right one.', ['nohria', 'wilcox']),
    F('Salt and fluid: what the trials changed', '- Restricting fluid to 1,500 mL a day in 504 stable outpatients did not improve how they felt at 3 months (health score 72.2 against 74.0, difference 2.17, P 0.06) and left them thirstier, with no safety difference. A blanket limit under 2 L for everyone is no longer defensible.\n- Cutting dietary sodium under 1,500 mg a day in 806 outpatients did not reduce admissions, emergency visits or deaths (15% against 17%, hazard ratio 0.89).\n- The US guideline suggests considering under 2,300 mg of sodium a day and notes the evidence is weak.\nFluid limits still have a place in hyponatraemia and in advanced disease that keeps flooding.', ['freshup', 'sodiumhf', 'afp2023'], { varies: true, updated: 'Updated 2025' }),
    F('Congestion in a child', '- Read the two questions off feeding time, sweating with feeds, the breathing rate, the liver edge and the weight line rather than pillows and ankles. Children swell at the eyelids and the belly before the ankles.\n- Furosemide: 1 to 2 mg/kg a dose, by mouth 1 mg/kg twice daily is the usual start, raised by 1 to 2 mg/kg no sooner than every 6 to 8 hours, and never past 6 mg/kg a day.\n- Second site: chlorothiazide 10 mg/kg twice daily (maximum 2 g a day) or metolazone 0.1 mg/kg twice daily (maximum 20 mg a day). Spironolactone 1 mg/kg twice daily, maximum 200 mg a day.\n- Watch the growth line as a measure of treatment, and in a premature baby watch for stones in the kidney with long furosemide courses.', ['pedsdose', 'lasix', 'pedsrev']),
    F('When to send someone in', 'Send in for: rest breathlessness or needing to sit up all night, oxygen saturation falling, a systolic pressure under about 90 with cool limbs or confusion, a weight gain that the home step-up has not touched in 48 hours, a potassium under 3.0 or over 5.5, a creatinine rising while the person is visibly congested, or a new fast rhythm with congestion. Suspected low output goes to the team that handles it: this site stops at recognition and the drips live on Cardio Master.', ['nohria', 'escape', 'esc2021']),
  ],
  traps: [
    'Trusting crackles and ankles: they appear late and often not at all, while the neck veins and the pillows are already answering.',
    'Measuring the neck veins at a fixed 45 degrees and calling a column that is out of view normal.',
    'Giving once-daily intravenous furosemide and waiting a day: with a half-life under 3 hours, most of the day sits below threshold.',
    'Raising the milligrams past the ceiling instead of giving the same dose more often or adding a second site.',
    'Stopping the diuretic because the creatinine rose while the person is still congested.',
    'Writing a blanket fluid restriction for everyone with heart failure.',
  ],
};

const qHfCong: Question[] = [
  Q('hf-congestion', 1, 'A 66-year-old is admitted breathless. Neck veins 14 cm of water, three pillows, warm hands, pulse pressure 48 mmHg, blood pressure 128/80. Which profile and which first move?', ['Dry and warm, so no diuretic is needed today', 'Wet and warm: a loop diuretic by vein now', 'Wet and cold: start an inotrope before anything else', 'Dry and cold: give fluid and hold the diuretic', 'Wet and cold: withhold the diuretic until the pressure rises'], 1, 'Congestion with warm hands and a wide pulse pressure is profile B, the commonest at admission (222 of 452), and the move is to take water off by vein, then read the urine sodium at 2 hours. Nothing here suggests poor perfusion, so no inotrope and no fluid, and withholding the diuretic leaves the congestion that is causing the symptoms.', ['nohria', 'esc2021']),
  Q('hf-congestion', 2, 'A man takes 80 mg of oral furosemide daily at home. He is admitted wet. Which intravenous starting dose fits the guidance?', ['20 mg by vein once daily', '40 to 80 mg by vein in divided doses', '160 mg by vein as a single daily dose', 'Keep the 80 mg tablets going unchanged', 'A 500 mg infusion spread over 24 hours'], 1, 'The intravenous dose should be one to two times the daily oral dose, and 80 mg by mouth is about 40 mg by vein, so 40 to 80 mg intravenously in divided doses covers that range. Twenty milligrams is the diuretic-naive dose and sits below his threshold; continuing tablets ignores a gut wall that may not absorb them; and a single large daily dose leaves most of the day under the threshold, because furosemide lasts under 3 hours.', ['esc2021', 'ellison', 'dose']),
  Q('hf-congestion', 3, 'Two hours after an intravenous dose, the spot urine sodium is 28 mmol/L and the urine output has been 40 mL an hour. What now?', ['Wait until tomorrow and reassess then', 'Give 500 mL of saline to help the kidney', 'Add an inotrope for the low urine output', 'Double the dose', 'Stop the loop diuretic and use a thiazide alone'], 3, 'A spot urine sodium under 50 to 70 mmol/L at 2 hours, or an output under 100 to 150 mL an hour, means the dose never cleared the threshold, and the response is to double it rather than lose a day. Saline undoes the work, an inotrope treats a perfusion problem that is not described, and a thiazide alone at a different site will not fix an inadequate loop dose.', ['esc2021', 'dose']),
  Q('hf-congestion', 4, 'An 8-month-old weighing 7 kg with a large shunt needs a diuretic. Which prescription fits?', ['Furosemide 7 mg twice daily by mouth', 'Furosemide 50 mg twice daily by mouth', 'Torsemide 5 mg once daily by mouth', 'Furosemide 7 mg once a week by mouth', 'Metolazone 5 mg twice daily by mouth'], 0, 'One milligram per kilogram twice daily is the usual paediatric start, with steps of 1 to 2 mg/kg no sooner than every 6 to 8 hours and a ceiling of 6 mg/kg a day. Fifty milligrams is an adult dose, torsemide has no established paediatric dose, weekly dosing has no rationale, and metolazone is given at 0.1 mg/kg a dose, so 5 mg would be far too much for 7 kg.', ['pedsdose', 'lasix', 'torsemide']),
  Q('hf-congestion', 5, 'Which statement about fluid and salt in chronic heart failure matches the trials?', ['Everyone should drink under 1.5 L a day', 'Restricting fluid to 1,500 mL improved symptoms a lot', 'A 1,500 mL limit did not help and added thirst', 'Sodium under 1,500 mg a day cut admissions by a third', 'Sodium intake makes no difference to anyone at all'], 2, 'FRESH-UP found no improvement in health status at 3 months (72.2 against 74.0, difference 2.17, P 0.06) and more thirst with restriction, and SODIUM-HF found that cutting sodium under 1,500 mg a day did not reduce the composite of admissions, emergency visits and death (15% against 17%). Neither trial supports a blanket limit, and neither says intake never matters: fluid limits still help in hyponatraemia and in advanced disease.', ['freshup', 'sodiumhf']),
  Q('hf-congestion', 6, 'During decongestion the creatinine rises from 1.3 to 1.6 mg/dL. The neck veins are still at 13 cm of water and the weight is down 1 kg in three days. What is the best action?', ['Stop the diuretic until the creatinine settles', 'Continue and step the diuretic up', 'Give a fluid bolus to protect the kidney', 'Start planning for dialysis this admission', 'Switch furosemide to torsemide for the kidney'], 1, 'A small creatinine rise during successful decongestion does not predict a worse outcome, and congestion itself is what harms the kidney: those whose function worsened arrived with a venous pressure of 18 against 12 mmHg. With the veins still full and only 1 kg off, the step is to continue and intensify. Fluid and stopping both raise the venous pressure, and switching loop drugs changes nothing about the response.', ['mullens', 'afp2023']),
  Q('hf-congestion', 7, 'A woman at home records 2.6 lb up since yesterday and 6 lb over the week, with new swelling of the ankles. What does the agreed advice tell her to do?', ['Wait a week and weigh herself again then', 'Double her own diuretic dose indefinitely', 'Restrict fluid to 1 L a day and carry on', 'Stop the diuretic while she is swollen', 'Call today: this crosses the rule'], 4, 'The rule is a gain over 2 to 3 lb in a day or 5 lb in a week, and a 6 lb week with new swelling crosses it, so this is a call today, not a wait: weight rises at least a week before an admission, and a 5 to 10 lb week carried odds of 4.46. Open-ended self-doubling, a tight new fluid limit and stopping the diuretic are all wrong turns, though a written step-up plan agreed in advance is exactly what she should have.', ['ahatracker', 'chaudhry']),
];

const fcHfCong = C('hf-congestion', [
  ['The two bedside questions', 'Wet or dry (congestion), warm or cold (perfusion). Profiles A dry-warm, B wet-warm, C wet-cold, L dry-cold.'],
  ['How common each profile is', 'Of 452 admissions: A 123, B 222, C 91, L 16.'],
  ['The examination findings that hold up', 'Estimated right atrial pressure of 12 mmHg or more (odds ratio 4.6) and orthopnea of 2 or more pillows (3.6); a third sound raises the odds of heart failure about elevenfold.'],
  ['Turning neck veins into a pressure', 'Height above the sternal angle plus 5 cm gives cm of water; divide by 1.36 for mmHg. Over about 3 cm above the angle is abnormal.'],
  ['Lung ultrasound against chest film', 'Sensitivity 0.88 against 0.73 at the same specificity of 0.90, across 1,827 adults.'],
  ['Equal loop diuretic doses', '40 mg furosemide = 20 mg torsemide = 1 mg bumetanide; furosemide halves from mouth to vein, the others keep their number.'],
  ['Threshold and ceiling', 'Nothing below about 20 mg of oral furosemide in health; the oral ceiling is 80 mg once or twice daily, 160 to 240 mg in stage 3 to 4 kidney disease.'],
  ['The two-hour and six-hour checks', 'Spot urine sodium 50 to 70 mmol/L or more at 2 hours and urine 100 to 150 mL an hour at 6 hours, or double the dose.'],
  ['The home call rule', 'A gain over 2 to 3 lb in 24 hours or 5 lb in a week, new orthopnea, new swelling or a dry hacking cough.'],
  ['Children\'s diuretic doses', 'Furosemide 1 mg/kg twice daily to a maximum of 6 mg/kg a day; chlorothiazide 10 mg/kg twice daily; spironolactone 1 mg/kg twice daily.'],
]);

const cHfCong: CaseFile[] = [
  {
    id: 'case-hf-congestion-1',
    topic: 'hf-congestion',
    title: 'Six months of weights in a 74-year-old retired mechanic',
    setting: 'Heart failure clinic, after an admission with wet-warm congestion. Ejection fraction 32%, on four classes, furosemide 40 mg daily, dry weight 84 kg.',
    steps: [
      {
        prompt: 'Week 2 after discharge. He is 1 kg below his dry weight and dizzy on standing. Creatinine up from 1.2 to 1.5 mg/dL, neck veins flat, pulse pressure 30 mmHg.',
        data: data([['Weight', '83 kg', 'low'], ['Neck veins', 'flat at 30 degrees', 'low'], ['Creatinine', '1.5 mg/dL', 'high'], ['Pulse pressure', '30 mmHg', 'low']]),
        choices: [
          { text: 'Cut the furosemide, re-set dry weight', correct: true, feedback: 'Right. Over-drying moves a wet-warm patient toward dry and cold. Cut the diuretic and write down the new target weight.' },
          { text: 'Stop the ARNI', feedback: 'The hormone-blocking drugs are not the problem here, and stopping them costs the remodeling benefit.' },
          { text: 'Admit for fluid', feedback: 'He is upright and talking; an adjusted diuretic and a review in a week will do.' },
          { text: 'Step the diuretic up for the creatinine', feedback: 'The creatinine is rising because he is too dry, not because he is congested: flat veins and a narrow pulse pressure say so.' },
        ],
      },
      {
        prompt: 'Month 2. Weight steady at 84 to 85 kg. He asks what to do if it climbs while he is away fishing for a week.',
        choices: [
          { text: 'Tell him to drink under 1 L a day while away', feedback: 'A blanket limit does not help and makes people thirsty; FRESH-UP found no benefit at 1,500 mL.' },
          { text: 'Write a step-up plan with the call number', correct: true, feedback: 'Yes: a gain over 2 to 3 lb in a day or 5 lb in a week, the extra tablet written out, and a phone number.' },
          { text: 'Double his furosemide for the whole trip', feedback: 'That invites the dizziness and the creatinine rise he has just had.' },
          { text: 'Tell him to weigh only if he feels breathless', feedback: 'The weight rises first; waiting for symptoms gives up the week of warning.' },
        ],
      },
      {
        prompt: 'Month 4. He returns 4 kg up over nine days, breathless on one flight, neck veins 12 cm of water, warm hands. He took two extra tablets. He also bought ibuprofen for his shoulder.',
        data: data([['Weight', '88.5 kg', 'high'], ['Neck veins', '12 cm of water', 'high'], ['Blood pressure', '122/74 mmHg'], ['Potassium', '4.1 mmol/L'], ['Creatinine', '1.3 mg/dL']]),
        choices: [
          { text: 'Restrict sodium under 1,500 mg a day instead of changing the drug', feedback: 'SODIUM-HF showed that level of restriction did not cut admissions or deaths.' },
          { text: 'Admit for intravenous diuretic', feedback: 'He is warm, upright and perfusing: this can usually be managed in clinic first.' },
          { text: 'Stop the ibuprofen, raise the loop dose', correct: true, feedback: 'Right. Remove the cause, raise the dose (80 mg, or split it so less of the day sits below threshold), and check the electrolytes.' },
          { text: 'Add a thiazide now', feedback: 'That comes after a moderate or high loop dose has failed; adding it first buys electrolyte problems.' },
        ],
      },
      {
        prompt: 'Day 10 after that change: 2 kg off but still 2 kg up, on furosemide 80 mg twice daily, creatinine 1.4 mg/dL, potassium 3.5 mmol/L.',
        choices: [
          { text: 'Switch to torsemide for better outcomes', feedback: 'TRANSFORM-HF found no mortality difference; the more predictable absorption can help, but it is not the answer to a ceiling.' },
          { text: 'Stop the MRA to protect the kidney', feedback: 'The potassium is 3.5: the MRA is helping hold it, and it is one of the four classes.' },
          { text: 'Raise furosemide to 160 mg twice daily', feedback: 'He is already at the oral ceiling for a kept filtration rate; more milligrams buy little.' },
          { text: 'Add a thiazide at a second site', correct: true, feedback: 'Yes. Past the ceiling you add a site rather than milligrams. Expect a bigger weight loss and watch the kidney: in CLOROTIC the creatinine rose in 46.5% against 17.2%.' },
        ],
      },
      {
        prompt: 'Month 6. He is at 84 kg, class II, weighing daily and logging it. What goes in the plan?',
        data: data([['Weight', '84 kg'], ['Potassium', '4.3 mmol/L'], ['Creatinine', '1.3 mg/dL'], ['NT-proBNP', '900 pg/mL']]),
        choices: [
          { text: 'Lowest loop dose that holds the weight', correct: true, feedback: 'Right. The diuretic is the only class titrated down to the minimum, and the plan is only useful if the number in it is current.' },
          { text: 'Stop daily weights now that he is stable', feedback: 'The weights are the early warning, and they caught both episodes.' },
          { text: 'Lower the ARNI to reduce the pill count', feedback: 'That is the class to keep at the trial dose.' },
          { text: 'Keep the thiazide indefinitely', feedback: 'It was added for an episode; once dry, it comes off and the loop dose returns to the smallest that holds him.' },
        ],
      },
    ],
    takeaway: 'The diuretic is the one drug you titrate both ways: find the cause, clear the water, add a second site past the ceiling, then come back to the smallest dose that holds the written dry weight.',
    src: ['fa-wilcox', 'fa-clorotic', 'fa-ahatracker', 'fa-drugs', 'fa-sodiumhf'],
  },
  {
    id: 'case-hf-congestion-2',
    topic: 'hf-congestion',
    title: 'A 6-year-old with dilated cardiomyopathy through one winter',
    setting: 'Paediatric heart failure clinic. Weight 20 kg, ejection fraction 28%, on enalapril, carvedilol, spironolactone and furosemide 20 mg twice daily.',
    steps: [
      {
        prompt: 'November visit. Breathing 32 a minute, liver 2 cm down, eyelids puffy in the mornings, weight up 1.2 kg in two weeks. Hands warm.',
        data: data([['Weight', '21.2 kg', 'high'], ['Respiratory rate', '32 a minute', 'high'], ['Liver edge', '2 cm down', 'high'], ['Blood pressure', '96/58 mmHg']]),
        choices: [
          { text: 'Dry and warm; no change', feedback: 'A liver edge, puffy eyelids and 1.2 kg on a 20 kg child are congestion.' },
          { text: 'Wet and warm; step the furosemide up', correct: true, feedback: 'Right. In children the eyelids and the liver speak before the ankles, and 1.2 kg on 20 kg is 6% of body weight.' },
          { text: 'Wet and cold; admit for inotropes', feedback: 'Warm hands and a normal blood pressure for age do not fit a perfusion problem.' },
          { text: 'Start a fluid restriction of 800 mL a day', feedback: 'A growing child needs intake; the dose is the lever here.' },
        ],
      },
      {
        prompt: 'What dose of furosemide can he go to, and what is the ceiling?',
        choices: [
          { text: 'Switch to torsemide 10 mg daily', feedback: 'Torsemide has no established dose in children.' },
          { text: 'Up to 30 mg twice daily; 120 mg is the cap', correct: true, feedback: 'Yes. Steps of 1 to 2 mg/kg no sooner than every 6 to 8 hours, and doses above 6 mg/kg a day are not recommended.' },
          { text: 'Up to 200 mg a day, as in adults', feedback: 'Paediatric dosing is by weight; 200 mg is 10 mg/kg here, above the recommended ceiling.' },
          { text: 'Fixed at 20 mg twice daily whatever happens', feedback: 'There is room to titrate before reaching the ceiling.' },
        ],
      },
      {
        prompt: 'January. On 30 mg twice daily he is dry, but potassium is 3.2 mmol/L and he has leg cramps.',
        data: data([['Potassium', '3.2 mmol/L', 'low'], ['Magnesium', '1.5 mg/dL', 'low'], ['Weight', '20.1 kg'], ['Liver edge', 'at the margin']]),
        choices: [
          { text: 'Add a thiazide for a bigger effect', feedback: 'That drops the potassium further, and he is already dry.' },
          { text: 'Restrict potassium in the diet', feedback: 'Backwards: his potassium is low.' },
          { text: 'Stop the spironolactone to raise it', feedback: 'Spironolactone is holding potassium in, and stopping it would make this worse.' },
          { text: 'Replace potassium and magnesium', correct: true, feedback: 'Right. Replace both (low magnesium keeps potassium low), then take the diuretic back toward the smallest dose that holds him.' },
        ],
      },
      {
        prompt: 'March. A viral illness: he is breathing 44 a minute, grunting, cool hands, sleepy, blood pressure 82/50, liver 4 cm down.',
        data: data([['Respiratory rate', '44 a minute', 'high'], ['Blood pressure', '82/50 mmHg', 'low'], ['Liver edge', '4 cm down', 'high'], ['Capillary refill', '4 seconds', 'high'], ['Sodium', '129 mmol/L', 'low']]),
        choices: [
          { text: 'Wet and cold: send in now', correct: true, feedback: 'Right. Recognition and referral is the step here; the drips and the decisions beyond it sit with the paediatric heart failure and intensive care team.' },
          { text: 'Give a 20 mL/kg fluid bolus', feedback: 'He is congested with a liver 4 cm down; volume will make it worse.' },
          { text: 'Double the carvedilol to slow the rate', feedback: 'A beta-blocker in a cold, low-output child is dangerous.' },
          { text: 'Extra oral furosemide at home and review in two days', feedback: 'Cool hands, sleepiness and a low pressure are not for home management.' },
        ],
      },
      {
        prompt: 'He recovers after a week in hospital and comes back to clinic in April. What changes in the long-term plan?',
        choices: [
          { text: 'Nothing: he is back to baseline', feedback: 'An episode like this changes the plan, the teaching and often the listing discussion.' },
          { text: 'Sick-day plan and the current dry weight', correct: true, feedback: 'Yes: what to do when he is vomiting or feverish, the weight that triggers a call, and an honest conversation about the path ahead.' },
          { text: 'Stop the diuretic since the illness has passed', feedback: 'He needs the smallest dose that holds his weight, not none.' },
          { text: 'Permanent fluid restriction', feedback: 'Not in a growing child, and not supported in stable heart failure.' },
        ],
      },
    ],
    takeaway: 'In a child the congestion is in the eyelids, the liver and the weight line, the doses are per kilogram with a 6 mg/kg ceiling, and cool hands with a falling pressure is the moment to send in rather than to titrate.',
    src: ['fa-pedsdose', 'fa-lasix', 'fa-nohria', 'fa-pedsrev'],
  },
];

export const DOMAIN: Domain = {
  sources,
  topics: [tHfTypes, tHfMech, tHfCong],
  questions: [...qHfTypes, ...qHfMech, ...qHfCong],
  flashcards: [...fcHfTypes, ...fcHfMech, ...fcHfCong],
  cases: [...cHfTypes, ...cHfMech, ...cHfCong],
  notConfirmed: [
    'The 2026 ESC guideline text opened only in part: the mildly reduced group being dropped, the improved definition and the diuretic recommendations were read, while the natriuretic peptide section and the amyloid red-flag table were not. Peptide thresholds here come from the 2023 HFA consensus and ICON-RELOADED instead.',
    'The HFA 2023 NT-proBNP thresholds (125, 250, 500 pg/mL by age, and the obesity reductions) were read in a primary-care accuracy study that reproduces them, not in the consensus statement itself, and that study notes its own tables disagree with its text on the obesity figures for classes II and III (30 against 40%, 40 against 50%).',
    'The 2022 AHA/ACC/HFSA guideline full text refused every fetch; its recommendations here are taken from the American Family Physician summary and a published side-by-side comparison with the 2021 ESC guideline.',
    'The ACC HFpEF pathway and the ACC transthyretin amyloid guidance were read in the college key-takeaway PDFs; the journal articles were not readable here, so class-of-recommendation letters are not quoted.',
    'H2FPEF probabilities for each individual score are not published as a table; the figure in the paper is an image. The tool gives the odds relative to a score of 0 (1.98 per point) and the published bands instead.',
  ],
};
