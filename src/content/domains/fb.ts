import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Heart failure: treatment, devices, follow-up, children.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `fb-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `fb-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `fb-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
const data = (rows: D[]) => rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) }));

const AB = 'abstract only';
const sources: Source[] = [
  S('strong', 'Mebazaa A and others. Rapid up-titration of therapies after acute heart failure (STRONG-HF). Lancet 2022', 2022, 'https://doi.org/10.1016/S0140-6736(22)02076-1', AB),
  S('esc26', 'Køber L, Adamo M and others. 2026 ESC guidelines for the management of heart failure. Eur Heart J 2026', 2026, 'https://academic.oup.com/eurheartj/article-lookup/doi/10.1093/eurheartj/ehag100', 'read in part: the page was cut before the device, iron and discharge tables'),
  S('tctesc', 'TCTMD. Updated ESC heart failure guideline brings big changes', 2026, 'https://www.tctmd.com/news/updated-esc-heart-failure-guideline-brings-big-changes', 'news summary of the ESC 2026 guideline'),
  S('esc21', 'McDonagh TA and others. 2021 ESC guidelines for acute and chronic heart failure. Eur Heart J 2021', 2021, 'https://academic.oup.com/eurheartj/article/42/36/3599/6358045'),
  S('guide22', 'Heidenreich PA and others. 2022 AHA/ACC/HFSA guideline for the management of heart failure. Circulation 2022 (copy held by Fallon Health)', 2022, 'https://fallonhealth.org/-/media/Files/ProviderPDFs/ChronicheartfailureAHA.ashx', 'read up to section 4.5 only'),
  S('ccjm', 'Review of the 2022 AHA/ACC/HFSA heart failure guideline. Cleve Clin J Med 2023', 2023, 'https://www.ccjm.org/content/90/4/215.full.pdf', 'summary of the US guideline'),
  S('nps', 'NPS MedicineWise. Up-titrating heart failure medicines: a practical guide', 2022, 'https://www.nps.org.au/news/up-titrating-heart-failure-medicines', 'Australian practice'),
  S('arnicons', 'Consensus recommendations for sacubitril/valsartan: summary table (PMC10423183)', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10423183/table/Taba', 'table only'),
  S('optim', 'Review: optimizing foundational therapies in reduced ejection fraction (PMC10964286)', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10964286/'),
  S('paradigm', 'McMurray JJV and others. Angiotensin-neprilysin inhibition versus enalapril (PARADIGM-HF). N Engl J Med 2014', 2014, 'https://doi.org/10.1056/NEJMoa1409077', AB),
  S('merit', 'MERIT-HF study group. Metoprolol CR/XL in chronic heart failure. Lancet 1999', 1999, 'https://pubmed.ncbi.nlm.nih.gov/10376614/', AB),
  S('rales', 'Pitt B and others. Spironolactone in severe heart failure (RALES). N Engl J Med 1999', 1999, 'https://doi.org/10.1056/NEJM199909023411001', AB),
  S('emphasis', 'Zannad F and others. Eplerenone in systolic heart failure and mild symptoms (EMPHASIS-HF). N Engl J Med 2011', 2011, 'https://doi.org/10.1056/NEJMoa1009492', AB),
  S('sglt2meta', 'Zannad F and others. SGLT2 inhibitors in reduced ejection fraction: EMPEROR-Reduced and DAPA-HF pooled. Lancet 2020', 2020, 'https://doi.org/10.1016/S0140-6736(20)31824-9', AB),
  S('tromp', 'Tromp J and others. Network meta-analysis of drug treatment of heart failure with reduced ejection fraction. JACC Heart Fail 2022', 2022, 'https://doi.org/10.1016/j.jchf.2021.09.004', AB),
  S('vadu', 'Vaduganathan M and others. Lifetime benefits of comprehensive drug therapy: comparison of three trials. Lancet 2020', 2020, 'https://doi.org/10.1016/S0140-6736(20)30748-0', AB),
  S('entresto', 'Entresto (sacubitril/valsartan) label. FDA', 2024, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/207620s025,218591s000lbl.pdf'),
  S('dapa', 'Farxiga (dapagliflozin) label. DailyMed', 2024, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5777b8a8-ada6-4950-8548-43a1de11f075'),
  S('corlanor', 'Corlanor (ivabradine) label', 2024, 'https://drugs.com/pro/corlanor.html'),
  S('aheft', 'Taylor AL and others. Isosorbide dinitrate and hydralazine in Black patients (A-HeFT). N Engl J Med 2004', 2004, 'https://doi.org/10.1056/NEJMoa042934', AB),
  S('digit', 'Bavendiek U and others. Digitoxin in heart failure with reduced ejection fraction (DIGIT-HF). N Engl J Med 2025', 2025, 'https://doi.org/10.1056/NEJMoa2415471', AB),
  S('victor', 'Butler J and others. Vericiguat in chronic heart failure (VICTOR). Lancet 2025', 2025, 'https://doi.org/10.1016/S0140-6736(25)01665-4', AB),
  S('victoria', 'Armstrong PW and others. Vericiguat after worsening heart failure (VICTORIA). N Engl J Med 2020', 2020, 'https://doi.org/10.1056/NEJMoa1915928', AB),
  S('fairhf2', 'Anker SD and others. Ferric carboxymaltose in heart failure with iron deficiency (FAIR-HF2). JAMA 2025', 2025, 'https://doi.org/10.1001/jama.2025.3833', AB),
  S('fcm', 'Injectafer (ferric carboxymaltose) label. DailyMed', 2026, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=517b4a19-45b3-4286-9f6a-ced4e10447de'),
  S('tred', 'Halliday BP and others. Withdrawal of drugs in recovered dilated cardiomyopathy (TRED-HF). Lancet 2019', 2019, 'https://doi.org/10.1016/S0140-6736(18)32484-X', AB),
  S('ecdp26', 'ACC. 2026 expert consensus decision pathway on heart failure with preserved ejection fraction: key takeaways', 2026, 'https://www.acc.org/-/media/Non-Clinical/Files-PDFs-Excel-MS-Word-etc/Tools-and-Practice-Support/Clinical-Solutions/2026/B26070-HFpEF-Management-ECDP-Key-Takeaways.pdf', 'official summary, not the full pathway'),
  S('tctecdp', 'TCTMD. Finerenone boosted, GLP-1s emphasized in updated ACC consensus on HFpEF', 2026, 'https://www.tctmd.com/news/finerenone-boosted-glp-1s-emphasized-updated-acc-consensus-hfpef', 'news summary'),
  S('kerendia', 'Kerendia (finerenone) label. FDA', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/215341s011lbl.pdf'),
  S('emperorp', 'Anker SD and others. Empagliflozin in preserved ejection fraction (EMPEROR-Preserved). N Engl J Med 2021', 2021, 'https://doi.org/10.1056/NEJMoa2107038', AB),
  S('deliver', 'Solomon SD and others. Dapagliflozin in mildly reduced or preserved ejection fraction (DELIVER). N Engl J Med 2022', 2022, 'https://doi.org/10.1056/NEJMoa2206286', AB),
  S('finearts', 'Solomon SD and others. Finerenone in mildly reduced or preserved ejection fraction (FINEARTS-HF). N Engl J Med 2024', 2024, 'https://doi.org/10.1056/NEJMoa2407107', AB),
  S('step', 'Kosiborod MN and others. Semaglutide in preserved ejection fraction and obesity (STEP-HFpEF). N Engl J Med 2023', 2023, 'https://doi.org/10.1056/NEJMoa2306963', AB),
  S('summit', 'Packer M and others. Tirzepatide for preserved ejection fraction and obesity (SUMMIT). N Engl J Med 2025', 2025, 'https://doi.org/10.1056/NEJMoa2410027', AB),
  S('spirit', 'AJMC. SPIRIT-HF: spironolactone in preserved and mildly reduced ejection fraction', 2026, 'https://www.ajmc.com/view/spirit-hf-trial-highlights-spironolactone-s-potential-in-hfpef-hfmref', 'news report of the trial'),
  S('amyrev', 'Consensus review: transthyretin cardiac amyloidosis, screening and diagnosis (PMC6736650)', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6736650'),
  S('amyacc', 'ACC Cardiology Magazine. Cardiac amyloidosis: ready for prime time', 2021, 'https://www.acc.org/latest-in-cardiology/articles/2021/02/01/01/42/cover-story-cardiac-amyloidosis-ready-for-prime-time'),
  S('attract', 'Maurer MS and others. Tafamidis for transthyretin amyloid cardiomyopathy (ATTR-ACT). N Engl J Med 2018', 2018, 'https://doi.org/10.1056/NEJMoa1805689', AB),
  S('attribute', 'Gillmore JD and others. Acoramidis in transthyretin amyloid cardiomyopathy (ATTRibute-CM). N Engl J Med 2024', 2024, 'https://doi.org/10.1056/NEJMoa2305434', AB),
  S('helios', 'Fontana M and others. Vutrisiran in transthyretin amyloidosis with cardiomyopathy (HELIOS-B). N Engl J Med 2025', 2025, 'https://doi.org/10.1056/NEJMoa2409134', AB),
  S('icd', 'ACC. Revisiting ICD therapy: ten points to remember', 2024, 'https://www.acc.org/Latest-in-Cardiology/ten-points-to-remember/2024/12/11/16/02/revisiting-icd-therapy', 'summary of the review and the 2022 guideline criteria'),
  S('hrs', 'Chung MK and others. 2023 HRS/APHRS/LAHRS guideline on cardiac physiologic pacing. Heart Rhythm 2023', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11062890/'),
  S('scdheft', 'Bardy GH and others. Amiodarone or an ICD for congestive heart failure (SCD-HeFT). N Engl J Med 2005', 2005, 'https://doi.org/10.1056/NEJMoa043399', AB),
  S('danish', 'Køber L and others. ICD in nonischemic systolic heart failure (DANISH). N Engl J Med 2016', 2016, 'https://doi.org/10.1056/NEJMoa1608029', AB),
  S('dinamit', 'Hohnloser SH and others. ICD after acute myocardial infarction (DINAMIT). N Engl J Med 2004', 2004, 'https://doi.org/10.1056/NEJMoa041489', AB),
  S('vest', 'Olgin JE and others. Wearable cardioverter-defibrillator after myocardial infarction (VEST). N Engl J Med 2018', 2018, 'https://doi.org/10.1056/NEJMoa1800781', AB),
  S('carehf', 'Cleland JGF and others. Cardiac resynchronization in heart failure (CARE-HF). N Engl J Med 2005', 2005, 'https://doi.org/10.1056/NEJMoa050496', AB),
  S('coapt', 'Stone GW and others. Transcatheter mitral-valve repair in heart failure (COAPT). N Engl J Med 2018', 2018, 'https://doi.org/10.1056/NEJMoa1806640', AB),
  S('pasensor', 'Clephas PRD and others. Pulmonary artery pressure monitoring: meta-analysis of three trials. Eur Heart J 2023', 2023, 'https://doi.org/10.1093/eurheartj/ehad346', AB),
  S('momentum', 'Mehra MR and others. Five-year outcomes of left ventricular assist devices (MOMENTUM 3). JAMA 2022', 2022, 'https://doi.org/10.1001/jama.2022.16197', AB),
  S('needhelp', 'I-NEED-HELP markers of advanced heart failure: table in PMC10888700', 2024, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10888700/table/jcdd-11-00061-t002', 'table only'),
  S('palhf', 'Rogers JG and others. Palliative care in heart failure (PAL-HF). J Am Coll Cardiol 2017', 2017, 'https://doi.org/10.1016/j.jacc.2017.05.030', AB),
  S('icdoff', 'Hospital project on defibrillator deactivation talks near the end of life (PMC6937107)', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6937107'),
  S('tk', 'ACC/AHA performance measures for heart failure: follow-up after discharge, table (PMC8341828)', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8341828/table/T24', 'table only'),
  S('hernandez', 'Hernandez AF and others. Early physician follow-up and 30-day readmission in heart failure. JAMA 2010', 2010, 'https://doi.org/10.1001/jama.2010.533', AB),
  S('kp', 'Transitional care bundle and 30-day readmission after heart failure hospitalization. JAMA Netw Open 2020', 2020, 'https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2773492'),
  S('ahaweight', 'American Heart Association. Managing heart failure symptoms', 2025, 'https://heart.org/en/health-topics/heart-failure/warning-signs-of-heart-failure/managing-heart-failure-symptoms'),
  S('freshup', 'Liberal fluid intake versus fluid restriction in chronic heart failure (FRESH-UP). Nat Med 2025', 2025, 'https://doi.org/10.1038/s41591-025-03628-4', AB),
  S('sodium', 'Ezekowitz JA and others. Dietary sodium under 100 mmol in heart failure (SODIUM-HF). Lancet 2022', 2022, 'https://doi.org/10.1016/S0140-6736(22)00369-5', AB),
  S('rehab', 'Kitzman DW and others. Physical rehabilitation for older patients hospitalized for heart failure (REHAB-HF). N Engl J Med 2021', 2021, 'https://doi.org/10.1056/NEJMoa2026141', AB),
  S('action', 'O’Connor CM and others. Exercise training in chronic heart failure (HF-ACTION). JAMA 2009', 2009, 'https://doi.org/10.1001/jama.2009.454', AB),
  S('ivve', 'Loeb M and others. Influenza vaccine in heart failure (IVVE). Lancet Glob Health 2022', 2022, 'https://doi.org/10.1016/S2214-109X(22)00432-6', AB),
  S('optimize', 'Fonarow GC and others. Factors precipitating heart failure hospitalization (OPTIMIZE-HF). Arch Intern Med 2008', 2008, 'https://scholars.duke.edu/publication/745071', AB),
  S('nsaid', 'ACC. Commonly used drugs can cause or worsen heart failure (on the AHA scientific statement)', 2017, 'https://acc.org/latest-in-cardiology/articles/2017/02/03/09/44/commonly-used-drugs-can-cause-or-worsen-hf', 'summary of the statement'),
  S('kidstate', 'Current state of pediatric heart failure. Children 2018', 2018, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6069285/'),
  S('kidrev', 'Pediatric heart failure: current approach and treatment. JHLT Open 2025', 2025, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12281176'),
  S('kidold', 'Congestive heart failure in infants and children: review (PMC4923615)', 2003, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4923615', 'older review, used for signs and feeding only'),
  S('ross', 'Ross RD. The Ross classification after 25 years: review and age-stratified revision. Pediatr Cardiol 2012', 2012, 'https://doi.org/10.1007/s00246-012-0306-8', AB),
  S('merck', 'Merck Manual Professional. Common causes of heart failure in children', 2025, 'https://www.merckmanuals.com/professional/multimedia/table/common-causes-of-heart-failure-in-children'),
  S('panorama', 'Shaddy R and others. Sacubitril/valsartan in pediatric heart failure (PANORAMA-HF). Circulation 2024', 2024, 'https://doi.org/10.1161/CIRCULATIONAHA.123.066605', AB),
  S('carvkid', 'Shaddy RE and others. Carvedilol for children and adolescents with heart failure. JAMA 2007', 2007, 'https://doi.org/10.1001/jama.298.10.1171', AB),
  S('ivabkid', 'Bonnet D and others. Ivabradine in children with dilated cardiomyopathy. J Am Coll Cardiol 2017', 2017, 'https://doi.org/10.1016/j.jacc.2017.07.725', AB),
  S('dapakid', 'Faisal NV and others. Dapagliflozin in pediatric heart failure: randomized pilot. Ann Pediatr Cardiol 2025', 2025, 'https://doi.org/10.4103/apc.apc_188_25', AB),
  S('kidcm', 'Lipshultz SE and others. Cardiomyopathy in children: classification and diagnosis (AHA statement). Circulation 2019', 2019, 'https://doi.org/10.1161/CIR.0000000000000682', AB),
  S('kidaha', 'Bogle C and others. Treatment strategies for cardiomyopathy in children (AHA statement). Circulation 2023', 2023, 'https://doi.org/10.1161/CIR.0000000000001151', AB),
  S('family', 'Kaski and others. Screening relatives in cardiomyopathy. Eur Heart J 2025 (UCL copy)', 2025, 'https://discovery.ucl.ac.uk/id/eprint/10214909/1/Kaski_ehaf571.pdf'),
];

/* ───────── hfref ───────── */
const hfref: Topic = {
  id: 'hfref', name: 'Reduced EF: four pillars', short: 'Four pillars', pillar: 'failure', hue: 12, icon: 'Layers',
  oneLiner: 'Four drug classes, all started within weeks, each pushed to the dose that was tested.',
  bigIdeas: [
    'Each pillar blocks a different harm: hormones of salt and pressure, adrenaline, aldosterone, and a fuel and kidney effect.',
    'Four small doses beat one full dose. Start all four, then climb.',
    'The number on the lab slip rarely ends a pillar. Fix the cause, go back one step, come back.',
    'Speed is a treatment: full doses within 2 weeks of discharge kept 8 more of 100 people alive and out of hospital at 6 months.',
    'A better EF is remission on drugs, not a cure. The drugs stay.',
  ],
  tools: ['four-pillars', 'pillar-math', 'target-dose', 'stop-or-stay'],
  facts: [
    F('Words to know', '- HFrEF: heart failure with an ejection fraction (EF) of 40% or less in US use\n- GDMT: guideline-directed medical therapy; Europe now says foundational therapy\n- ARNI: sacubitril/valsartan, a neprilysin blocker with an ARB\n- ACE inhibitor and ARB: block the making or the action of angiotensin II\n- MRA: spironolactone or eplerenone, blocks aldosterone\n- SGLT2 inhibitor: dapagliflozin or empagliflozin\n- Target dose: the dose used in the outcome trial\n- Up-titration: planned steps to that dose', ['ccjm', 'esc21']),
    F('Why four and not one', 'A weak heart lowers flow. The body answers with adrenaline, renin, angiotensin and aldosterone, which hold salt, squeeze vessels and scar muscle. Each pillar cuts one of these loops, so the gains add up. A network of 75 trials put all four against none at a hazard ratio of 0.39 for death (95% CI 0.31 to 0.49), or about 5 more years of life at age 70. Against an ACE inhibitor with a beta blocker, the full set was estimated to add 1.4 years at age 80 and 6.3 years at age 55.', ['tromp', 'vadu', 'kidstate']),
    F('Pillar 1: ARNI, else ACE inhibitor, else ARB', '- Sacubitril/valsartan: start 49/51 mg twice a day; 24/26 mg if new to these drugs, on a low dose, eGFR under 30 or moderate liver disease\n- Double every 2 to 4 weeks to 97/103 mg twice a day\n- Leave 36 hours after the last ACE inhibitor tablet\n- Never after angioedema, never in pregnancy\n- PARADIGM-HF, against enalapril: cardiovascular death or HF admission 21.8 against 26.5%, hazard ratio 0.80', ['entresto', 'paradigm', 'ccjm']),
    F('Pillar 2: one of three beta blockers', '- Carvedilol 3.125 mg twice a day, to 25 mg twice a day (50 mg above 85 kg)\n- Metoprolol succinate 12.5 to 25 mg, to 200 mg once a day\n- Bisoprolol 1.25 mg, to 10 mg once a day\nDouble every 1 to 2 weeks in a person who is dry. Metoprolol cut deaths by a third (relative risk 0.66). Metoprolol tartrate, atenolol and propranolol are not substitutes.', ['esc21', 'merit', 'ccjm']),
    F('Pillar 3: MRA', '- Spironolactone 25 mg, to 50 mg once a day (12.5 mg when potassium or kidneys worry you)\n- Eplerenone 25 mg, to 50 mg once a day\n- Start only with potassium under 5.0 mmol/L and eGFR over 30\n- RALES: relative risk of death 0.70. EMPHASIS-HF: potassium over 5.5 in 11.8% against 7.2% on placebo\n- Breast pain or swelling in 10% of men on spironolactone: change to eplerenone', ['ccjm', 'rales', 'emphasis', 'esc21']),
    F('Pillar 4: SGLT2 inhibitor', 'Dapagliflozin or empagliflozin 10 mg once a day, with or without diabetes. No steps, almost no effect on pressure or potassium, so it is an easy first tablet. Pooled trials: death from any cause hazard ratio 0.87 (0.77 to 0.98), cardiovascular death or HF admission 0.74. Dapagliflozin is not started below an eGFR of 25; the empagliflozin trials went to 20. Not in type 1 diabetes. Sick-day pause: [[sick-days]].', ['sglt2meta', 'dapa', 'ccjm']),
    F('Order and speed', '- Any order works. Start two on day one if the pressure allows, all four within 2 to 4 weeks\n- Step up at least every 1 to 2 weeks (ESC 2026, class I)\n- Do not finish one drug before starting the next\n- STRONG-HF: full doses within 2 weeks of discharge and 4 visits in 2 months cut death or HF readmission at 180 days from 23.3 to 15.2%', ['esc26', 'strong', 'nps'], { updated: 'Updated 2026' }),
    F('What to measure', '- Blood pressure, pulse, weight and symptoms: every visit\n- Potassium, creatinine, sodium: before the start, 1 to 2 weeks after each start or step of ARNI, ACE inhibitor, ARB or MRA, then every 3 to 6 months\n- Echo about 3 months after the best doses are reached, before any decision on a device ([[hf-devices]])', ['nps', 'ccjm', 'guide22']),
    F('Limits that change a dose', '- Potassium up to 5.5: go on. Over 5.5: reduce the MRA and hunt for salt substitute, NSAIDs, trimethoprim. Over 6.0: stop the MRA. A binder (patiromer or sodium zirconium cyclosilicate) can keep the drug in place\n- Creatinine up or eGFR down by up to 30%: go on. Over 30%: check volume, then reduce. Over 50%: stop and look\n- Low pressure without symptoms: go on. With symptoms: cut diuretic and other pressure drugs first\n- Pulse under 50 with symptoms: ECG, then reduce the beta blocker', ['nps', 'arnicons', 'optim'], { varies: true }),
    F('Add-ons when four are not enough', '- Ivabradine 5 mg twice a day: sinus rhythm, EF 35% or less, resting pulse 70 or more on the most beta blocker possible\n- Hydralazine 37.5 mg with isosorbide dinitrate 20 mg, 1 then 2 tablets three times a day: self-identified Black patients in class III to IV; death 6.2 against 10.2% in A-HeFT\n- Vericiguat 2.5 to 10 mg: after a recent worsening\n- Digoxin or digitoxin at a low level: fewer admissions', ['corlanor', 'aheft', 'victoria', 'esc26', 'esc21']),
    F('New trial answers', '- DIGIT-HF 2025: digitoxin 0.07 mg on top of modern drugs: death or first HF admission 39.5 against 44.1% over 3 years, hazard ratio 0.82. ESC 2026 raised digoxin and digitoxin to class IIa. Digitoxin is not sold in the US\n- VICTOR 2025: vericiguat in stable people missed its goal (18.0 against 19.1%)\n- FAIR-HF2 2025: intravenous iron pointed the right way (hazard ratio 0.79) but missed its strict test', ['digit', 'victor', 'fairhf2', 'esc26'], { updated: 'Updated 2025', varies: true }),
    F('Iron', 'Test ferritin and transferrin saturation in everyone. Iron deficiency in heart failure means ferritin under 100 ng/mL, or 100 to 300 with a saturation under 20%. Intravenous iron improves walking and well-being; oral iron does little. The US label of ferric carboxymaltose gained a boxed warning in 2026 for severe low phosphate: check phosphate with repeat doses, bone pain or weakness.', ['fcm', 'fairhf2'], { updated: 'Updated 2026' }),
    F('Improved EF: keep going', 'HFimpEF means an EF that was 40% or less, rose by at least 10 points, and is now over 40%. In TRED-HF, 44 of 100 people with a recovered dilated heart relapsed within 6 months of stopping their drugs, against none who stayed on. Repeat the echo and keep all four pillars.', ['tred', 'ccjm']),
  ],
  traps: [
    'Waiting to reach the full dose of one drug before starting the next.',
    'Stopping the ARNI for a creatinine rise of 20%.',
    'Giving sacubitril/valsartan the morning after the last lisinopril tablet.',
    'Prescribing metoprolol tartrate and calling it a pillar.',
    'Cutting a pillar for a systolic of 92 in someone who feels well, while amlodipine and a high furosemide dose stay on the list.',
    'Stopping everything because the EF is now 55%.',
  ],
};
const hfrefQ = [
  Q('hfref', 1, 'A 63-year-old man with an EF of 30% goes home after his first heart failure admission. BP 122/74, pulse 84, potassium 4.4, eGFR 66. He takes no heart drugs. Which plan has the best evidence?', ['Lisinopril now, a beta blocker once the lisinopril dose is full', 'Furosemide alone until the clinic visit in 6 weeks', 'Low doses of all four classes, stepped up within weeks', 'Carvedilol 25 mg twice a day now, the others by month 3'], 2, 'STRONG-HF pushed all classes to full dose within 2 weeks of discharge and cut death or readmission from 23.3 to 15.2% at 180 days. Finishing one drug before the next leaves him without three pillars for months. Furosemide treats fluid but does not prolong life. Carvedilol starts at 3.125 mg; a full first dose can bring back failure.', ['strong', 'esc26', 'esc21']),
  Q('hfref', 2, 'A woman takes enalapril 10 mg twice a day, last tablet at 8 AM Monday. You change her to sacubitril/valsartan. When may she take the first tablet?', ['Monday evening at 8 PM', 'Tuesday morning at 8 AM', 'Wednesday morning at 8 AM', 'Tuesday evening at 8 PM'], 3, 'The label asks for 36 hours between an ACE inhibitor and sacubitril/valsartan, because blocking both enzymes at once raises bradykinin and the risk of angioedema. 8 AM Monday plus 36 hours is 8 PM Tuesday. Monday evening and Tuesday morning are too soon; Wednesday morning is safe but adds 12 needless hours without treatment.', ['entresto']),
  Q('hfref', 3, 'Ten days after a step up of sacubitril/valsartan, creatinine rises from 1.1 to 1.35 mg/dL (23%). Potassium 5.1, BP 108/66, no dizziness, weight steady. What now?', ['Keep the dose, repeat the tests in 1 to 2 weeks', 'Stop the drug, start hydralazine', 'Go back one step and order a renal ultrasound this week', 'Keep the dose, add a potassium binder'], 0, 'A rise of up to 30% reflects lower pressure in the filter and usually settles in about 4 weeks. Stopping or halving gives up benefit for a number that needs only a repeat. A binder is for potassium over about 5.5 or one that blocks a pillar; 5.1 needs a recheck.', ['nps', 'arnicons']),
  Q('hfref', 4, 'A man on all four pillars has potassium 6.2 mmol/L on a repeat sample, no ECG change, eGFR 48. He has used a salt substitute for a month. Besides removing the salt substitute, what is right?', ['Halve carvedilol and repeat in a month', 'Stop spironolactone now, repeat in days, plan its return', 'Stop the ARNI and dapagliflozin for good, keep spironolactone', 'Change nothing, salt substitute explains it'], 1, 'Over 6.0 the MRA stops and the test is repeated within days. Salt substitute is potassium chloride and is a fixable cause, so the drug can come back, if needed with a potassium binder. Carvedilol is not the main driver. Dapagliflozin lowers potassium slightly. Leaving the MRA in place at 6.2 risks a dangerous rhythm.', ['nps', 'optim']),
  Q('hfref', 5, 'EF 28%, sinus rhythm, resting pulse 82, BP 96/60 without symptoms. She takes carvedilol 6.25 mg twice a day; two attempts at 12.5 mg made her faint. The other pillars are in place. Which add-on fits?', ['Diltiazem 120 mg a day', 'Digitoxin 0.07 mg a day', 'Hydralazine 37.5 mg three times a day', 'Ivabradine 5 mg twice a day'], 3, 'Ivabradine slows the sinus node without lowering pressure: sinus rhythm, EF 35% or less and a pulse of 70 or more on the most beta blocker she can take. Diltiazem weakens the heart and worsens HFrEF. Digitoxin is not sold in the US and targets admissions, not the pulse in sinus rhythm. Hydralazine lowers pressure further.', ['corlanor', 'nsaid', 'digit']),
  Q('hfref', 6, 'A 49-year-old man with dilated cardiomyopathy had an EF of 25%. After 18 months on four drugs it is 56% and he runs again. He wants to stop his tablets. What does the evidence say?', ['Stop them one by one: a normal EF means the disease is over', 'Stop the beta blocker only, the pulse is slow in runners', 'Stay on them: close to half relapse within 6 months of stopping', 'Stay on the SGLT2 inhibitor alone, it is the best tolerated of the four'], 2, 'In TRED-HF 44% relapsed within 6 months when drugs were withdrawn stepwise, and none in the group that stayed on. A normal EF on treatment is remission. No trial supports one pillar as maintenance.', ['tred', 'ccjm']),
  Q('hfref', 7, 'A 58-year-old man on spironolactone 25 mg has tender breast swelling. Potassium 4.7, EF 33%. Best next step?', ['Change to eplerenone 25 mg and climb to 50 mg', 'Stop MRA treatment, the other pillars are enough', 'Halve the spironolactone dose', 'Order a mammogram and keep the dose'], 0, 'Spironolactone also blocks androgen receptors; 10% of men in RALES had breast pain or enlargement. Eplerenone is selective and keeps the pillar, with its own trial (EMPHASIS-HF, hazard ratio 0.63). Dropping the class loses a proven gain. A lower dose may not help and gives less protection. A one-sided hard lump would need imaging; this is the drug.', ['rales', 'emphasis']),
];
const hfrefC = C('hfref', [
  ['The four pillars of HFrEF', 'ARNI (or ACE inhibitor or ARB), beta blocker with proof, MRA, SGLT2 inhibitor.'],
  ['The three beta blockers with proof and their targets', 'Carvedilol 25 mg twice a day (50 mg above 85 kg), metoprolol succinate 200 mg a day, bisoprolol 10 mg a day.'],
  ['Washout from ACE inhibitor to ARNI', '36 hours. None is needed from an ARB.'],
  ['When may an MRA start?', 'Potassium under 5.0 mmol/L and eGFR over 30. Recheck in 1 to 2 weeks.'],
  ['Potassium 5.6 to 6.0 on an MRA', 'Reduce the MRA, look for salt substitute, NSAIDs, trimethoprim. Over 6.0: stop it.'],
  ['Creatinine rise that needs no change', 'Up to 30% above baseline, person well.'],
  ['STRONG-HF in one line', 'Full doses within 2 weeks of discharge plus 4 visits in 2 months: death or HF readmission 15.2 against 23.3% at 180 days.'],
  ['Ivabradine: who?', 'EF 35% or less, sinus rhythm, resting pulse 70 or more despite the highest beta blocker dose the person can take.'],
  ['Iron deficiency in heart failure', 'Ferritin under 100 ng/mL, or 100 to 300 with transferrin saturation under 20%.'],
  ['HFimpEF', 'EF was 40% or less, rose 10 points or more, now over 40%. Keep the drugs: 44% relapsed within 6 months of stopping.'],
]);
const hfrefCase: CaseFile[] = [
  { id: 'case-hfref-1', topic: 'hfref', title: 'Twelve weeks with Dolores', setting: 'Family medicine clinic, hospital discharge to week 14', takeaway: 'Start all four early, step every 1 to 2 weeks, and answer each lab with the smallest change that works.', src: ['fb-strong', 'fb-nps', 'fb-entresto', 'fb-ccjm', 'fb-guide22'], steps: [
    { prompt: 'Day 5 after discharge. Dolores, 67, retired bus driver, first heart failure. Dry on furosemide 40 mg. The hospital started lisinopril 5 mg and metoprolol tartrate 25 mg twice a day.', data: data([['EF', '29%', 'low'], ['BP', '126/74 mmHg'], ['Pulse', '82'], ['Potassium', '4.3 mmol/L'], ['eGFR', '61']]), choices: [
      { text: 'Change tartrate to succinate, add dapagliflozin, plan the ARNI', correct: true, feedback: 'Right. The proven beta blocker, a tablet with no steps, and lisinopril stops with a 36-hour gap before 24/26 mg.' },
      { text: 'Continue both, see her in 6 weeks', feedback: 'Two pillars are missing, one beta blocker is the wrong salt, and 6 weeks is the most dangerous time.' },
      { text: 'Double furosemide and lisinopril today', feedback: 'She is dry. More diuretic drops pressure and blocks the drugs that prolong life.' },
      { text: 'Stop lisinopril today and take the first sacubitril/valsartan tonight', feedback: 'Too soon: 36 hours must pass after an ACE inhibitor because of angioedema.' }] },
    { prompt: 'Week 2. On sacubitril/valsartan 24/26 mg twice a day, metoprolol succinate 50 mg, dapagliflozin 10 mg. She feels better.', data: data([['BP', '112/68 mmHg'], ['Pulse', '72'], ['Potassium', '4.5 mmol/L'], ['eGFR', '55']]), choices: [
      { text: 'Hold everything as it is, eGFR has fallen by 10%', feedback: 'A fall of up to 30% is expected and no reason to stop.' },
      { text: 'Wait a month so she gets used to it', feedback: 'Each month of delay is a month without the fourth pillar.' },
      { text: 'Add spironolactone 25 mg and step the ARNI up', correct: true, feedback: 'Right. Potassium under 5.0 and eGFR over 30 open the MRA, and pressure leaves room. Labs in 1 to 2 weeks.' },
      { text: 'Add digoxin 250 mcg for the pulse', feedback: 'Digoxin is an add-on after the four pillars, and the dose is high for her age and kidneys.' }] },
    { prompt: 'Week 4. A cold; she took ibuprofen for 5 days.', data: data([['Potassium', '5.7 mmol/L', 'high'], ['Creatinine rise', '28%'], ['BP', '110/64 mmHg'], ['Weight', '+3 lb', 'high']]), choices: [
      { text: 'Stop spironolactone and the ARNI for good', feedback: 'One bad week with an NSAID should not cost her two pillars.' },
      { text: 'Stop ibuprofen, halve spironolactone, repeat labs in days', correct: true, feedback: 'Right. The cause goes first, the MRA goes down one step, and the ARNI stays.' },
      { text: 'Give a potassium binder and let her finish the ibuprofen course', feedback: 'The NSAID holds salt and hurts the kidney. A binder does not fix that.' }] },
    { prompt: 'Week 8. Potassium 4.9, creatinine back near baseline. BP 98/60. She feels fine and gardens.', data: data([['ARNI', '49/51 mg twice a day'], ['Metoprolol succinate', '100 mg'], ['Spironolactone', '12.5 mg'], ['Furosemide', '40 mg'], ['Edema', 'none']]), choices: [
      { text: 'Cut the ARNI: systolic is under 100', feedback: 'A low number without symptoms is no reason to give up benefit.' },
      { text: 'Stop dapagliflozin, it lowers pressure', feedback: 'Its effect on pressure is very small and it keeps potassium down.' },
      { text: 'Lower furosemide to 20 mg, go on with the steps', correct: true, feedback: 'Right. She is dry, so the diuretic makes room for the drugs that prolong life.' },
      { text: 'Add salt tablets to raise the pressure', feedback: 'Salt brings the fluid back.' }] },
    { prompt: 'Week 14. ARNI 97/103 mg, metoprolol 150 mg, spironolactone 25 mg, dapagliflozin 10 mg for a while now. When is the next echo and why?', choices: [
      { text: 'After 3 months at the best doses, to decide on a device', correct: true, feedback: 'Right. Many hearts climb past 35% and need no device. If not, talk about it.' },
      { text: 'Next week, to see whether the drugs have started to work', feedback: 'The heart needs about 3 months on the best doses to remodel.' },
      { text: 'In 2 years, she feels well', feedback: 'Too late: a low EF after full treatment opens the talk about a defibrillator.' }] },
  ] },
  { id: 'case-hfref-2', topic: 'hfref', title: 'Marcus, 17, and a virus that stayed', setting: 'Adolescent and cardiology clinic, 2 years', takeaway: 'A teenager over 50 kg gets label doses close to adult ones, needs his own voice in the plan, and stays on treatment when the EF recovers.', src: ['fb-entresto', 'fb-panorama', 'fb-kidrev', 'fb-tred', 'fb-carvkid'], steps: [
    { prompt: 'Month 0. Marcus, 17, 66 kg, had myocarditis 3 months ago. The heart stayed large. He is dry and stable on enalapril 10 mg twice a day.', data: data([['EF', '32%', 'low'], ['BP', '108/64 mmHg'], ['Pulse', '88', 'high'], ['Potassium', '4.2 mmol/L']]), choices: [
      { text: 'No more drugs: children recover by themselves in time', feedback: 'Some do. At 3 months with an EF of 32% he needs full treatment.' },
      { text: 'Add carvedilol 3.125 mg twice a day and an MRA', correct: true, feedback: 'Right. The child trial was neutral, yet expert groups advise a beta blocker for a weak left ventricle, started low when dry.' },
      { text: 'Carvedilol 25 mg twice a day from today', feedback: 'That is the goal, not the start.' }] },
    { prompt: 'Month 2. The team wants sacubitril/valsartan. His mother asks whether it is better than enalapril in children.', choices: [
      { text: 'Yes, it halves deaths in children', feedback: 'No trial shows that. PANORAMA-HF had 375 children and no difference in its ranked outcome.' },
      { text: 'No, it is banned under 18', feedback: 'The FDA label starts at 1 year.' },
      { text: 'Not proven better; both groups improved, and it is labeled from age 1', correct: true, feedback: 'Right. The approval rests on a drop in NT-proBNP and on adult data.' }] },
    { prompt: 'He agrees. Enalapril stops. What is the label start for 66 kg?', choices: [
      { text: '1.6 mg/kg twice a day as liquid', feedback: 'That is for children under 40 kg.' },
      { text: '97/103 mg twice a day tonight', feedback: 'That is the last step, and 36 hours must pass first.' },
      { text: '24/26 mg twice a day, the step for 40 to under 50 kg', feedback: 'That band is for 40 to under 50 kg. At 50 kg and over the start is one step higher, unless he were new to these drugs or on a low dose.' },
      { text: '49/51 mg twice a day, 36 hours after enalapril', correct: true, feedback: 'Right. From 50 kg the steps are 49/51, 72/78 and 97/103 mg.' }] },
    { prompt: 'Month 9. Refill records show half the tablets were collected. He says the noon dose gets him teased. Potassium 4.4, EF 38%.', choices: [
      { text: 'Move to once and twice a day only, phone alarm, see him alone', correct: true, feedback: 'Right. Nothing on his list needs a noon dose. Ask him first, then fix the cause. See growing-up for the handover to adult care.' },
      { text: 'Tell his mother to watch every dose', feedback: 'Control without a talk often makes it worse at 17.' },
      { text: 'Refer for a defibrillator now', feedback: 'Half the doses is not full treatment. The EF may still rise.' }] },
    { prompt: 'Month 24. EF 57%, he plays basketball for fun and starts college. He asks to stop.', choices: [
      { text: 'Stop all drugs now, since the EF is normal, and recheck in a year', feedback: 'In adults, 44 of 100 relapsed within 6 months, some before symptoms.' },
      { text: 'Stay on, echo once or twice a year, plan the move to adult care', correct: true, feedback: 'Right. Remission, not cure. The withdrawal data come from adults; nothing suggests that a 19-year-old is safer.' },
      { text: 'Stop the beta blocker before the season', feedback: 'It is one of the drugs that hold the heart together.' }] },
  ] },
];

/* ───────── hfpef ───────── */
const hfpef: Topic = {
  id: 'hfpef', name: 'Preserved and mildly reduced EF', short: 'Preserved EF', pillar: 'failure', hue: 28, icon: 'Heart',
  oneLiner: 'The pump squeezes but cannot fill at low pressure. Find the driver, treat the driver, and add the drugs with proof.',
  bigIdeas: [
    'Half the picture sits outside the heart: weight, pressure, kidneys, sugar, the atrium.',
    'Two drug classes now carry most of the plan: an SGLT2 inhibitor for nearly all, then a nonsteroidal MRA.',
    'With obesity, semaglutide or tirzepatide treats the cause and the symptoms.',
    'A thick wall with small ECG volts is amyloid until two tests say otherwise.',
    'What helps a weak pump may do nothing here: beta blockers and nitrates need their own reason.',
  ],
  tools: ['hfpef-plan', 'amyloid-clues'],
  facts: [
    F('Words to know', '- HFpEF: heart failure with EF 50% or more plus proof of high filling pressure\n- HFmrEF: EF 41 to 49%\n- Filling pressure: pressure in the left atrium at the end of filling; high pressure backs up into the lungs\n- Nonsteroidal MRA: finerenone, a different molecule on the same receptor as spironolactone\n- Incretin drug: semaglutide (GLP-1) or tirzepatide (GIP and GLP-1)\n- Amyloid: misfolded protein between the muscle cells; ATTR comes from transthyretin, AL from plasma cells\n- Mimic: another disease that looks like HFpEF', ['ccjm', 'ecdp26', 'amyrev']),
    F('What goes wrong', 'Years of pressure, obesity, sugar and kidney disease inflame small vessels and stiffen the wall. At rest the EF is normal. On the stairs the ventricle cannot take in more blood without a jump in pressure, and fluid goes into the lungs. That is why the person is well in the chair and breathless on the hill, and why a normal BNP does not rule it out, above all in obesity. Scores for the diagnosis: [[hf-types]].', ['ecdp26', 'esc21']),
    F('Where the lines run', '- US guideline 2022: reduced 40% or less, mildly reduced 41 to 49%, preserved 50% or more\n- ESC 2026: only two groups. Reduced is now everything under 50%, preserved 50% or more\nSo a person with an EF of 45% has "mildly reduced" failure in Miami and "reduced" in Berlin, and gets all four pillars in Berlin.', ['ccjm', 'tctesc'], { varies: true, updated: 'Updated 2026' }),
    F('Rule out mimics first', 'Breathless with a normal EF is not always HFpEF. Check for anemia, lung disease, valve disease (aortic stenosis above all), a stiff pericardium, thick-wall disease and amyloid, high output, and simple loss of fitness. The 2026 pathway puts this step before any drug.', ['ecdp26']),
    F('SGLT2 inhibitor: first and for nearly all', 'Dapagliflozin or empagliflozin 10 mg once a day.\n- EMPEROR-Preserved, 26 months: cardiovascular death or HF admission 13.8 against 17.1%, hazard ratio 0.79\n- DELIVER, 2.3 years: 16.4 against 19.5%, hazard ratio 0.82; cardiovascular death alone 0.88 (0.74 to 1.05), not proven\nAbout 3 fewer events per 100 people in 2 years, mostly admissions. Same effect with and without diabetes.', ['emperorp', 'deliver']),
    F('Finerenone: the second drug', 'FDA label since 2025 for heart failure with EF 40% or more.\n- eGFR 60 or more: 20 mg, then 40 mg once a day\n- eGFR 25 to under 60: 10 mg, then 20 mg\n- Do not start under eGFR 25 or with potassium over 5.0\n- Potassium at 4 weeks after each start or step; 5.5 to under 6.0 one step down (from 10 mg: pause); 6.0 or more pause, back at 10 mg when under 5.5\nFINEARTS-HF: rate ratio 0.84 (0.74 to 0.95) for cardiovascular death and worsening failure.', ['kerendia', 'finearts'], { updated: 'Updated 2025' }),
    F('Spironolactone here: weaker ground', 'SPIRIT-HF (2026) tested spironolactone at EF 40% or more: 12.7 against 10.8 events per 100 patient-years, rate ratio 1.18 (0.72 to 1.92), with higher potassium. It enrolled under half of its plan, so it settles little. The 2026 US pathway prefers finerenone; ESC 2026 gives class I to either kind of MRA in HFpEF. If cost rules out finerenone, spironolactone 25 mg is what most clinics use.', ['spirit', 'tctecdp', 'esc26'], { varies: true, updated: 'Updated 2026' }),
    F('Obesity: semaglutide or tirzepatide', 'For BMI 30 or more.\n- STEP-HFpEF, semaglutide 2.4 mg a week: quality-of-life score 7.8 points better, 20 m further in the 6-minute walk, 10.7 points more weight loss\n- SUMMIT, tirzepatide up to 15 mg a week: cardiovascular death or worsening failure 9.9 against 15.3%, hazard ratio 0.62\nStart low, step every 4 weeks. As weight falls, lower furosemide and pressure drugs before the person faints. Doses: [[dm-drugs]].', ['step', 'summit', 'ecdp26'], { updated: 'Updated 2026' }),
    F('ARNI, ARB, beta blocker, nitrate', '- ARNI: reasonable in women and when EF is under 55 to 60%; ARB when an ARNI is not possible\n- Beta blocker: only for angina, a past infarct or rate control in atrial fibrillation. A stiff heart lives on its pulse\n- Nitrates and sildenafil-type drugs for symptoms: no benefit (class 3)\n- EF 41 to 49%: treat much like reduced EF', ['ecdp26', 'guide22', 'ccjm']),
    F('Fluid, pressure, movement', '- Loop diuretic: the lowest dose that keeps the person dry; a stiff ventricle needs some filling, so too much makes them dizzy and hurts the kidney\n- Systolic goal 120 to 129 mmHg ([[bp-drugs]])\n- Supervised exercise and weight loss are treatments, not advice; exercise training is class I in Europe\n- Atrial fibrillation: rate or rhythm control and stroke prevention, on Cardio Master', ['ecdp26', 'esc26']),
    F('Amyloid: when to think of it', '- Wall 12 mm or more with low or merely normal ECG volts\n- Both carpal tunnels operated, lumbar stenosis, a biceps tendon that tore by itself, a hip or knee replaced, often years earlier\n- High pressure that "went away"; ACE inhibitor or beta blocker not tolerated\n- Aortic stenosis in an old person\nIn one review amyloid was found in 13% of people with HFpEF and 16% of those having a new aortic valve by catheter. Low volts show in only 25% of ATTR and 50% of AL.', ['amyrev', 'amyacc']),
    F('Amyloid: two tests, then a name', '- Test 1: serum free light chains with serum and urine immunofixation. Abnormal: hematology within days and a biopsy\n- Test 2: bone-tracer scan with SPECT. Positive and test 1 clean: ATTR, no biopsy\n- Then the TTR gene, for treatment and for the family. The V142I variant is common in people of West African ancestry\nTreatment: tafamidis (death 29.5 against 42.9% in 30 months), acoramidis (800 mg twice a day in the trial), or vutrisiran 25 mg under the skin every 12 weeks.', ['amyacc', 'amyrev', 'attract', 'attribute', 'helios'], { updated: 'Updated 2025' }),
    F('Children', 'HFpEF of obesity and age is rare before 20. A child with heart failure and a normal EF has something else: hypertrophic or restrictive cardiomyopathy, a shunt, a valve or a repaired heart. There is no randomized trial of drugs for this group; diuretics are used with care because these hearts need filling. See [[hf-children]].', ['kidrev']),
  ],
  traps: [
    'Calling every breathless older woman with a normal EF "deconditioned".',
    'Ruling out HFpEF because BNP is normal in a person with a BMI of 41.',
    'Leaving a beta blocker on for no reason and wondering why the stairs are hard.',
    'Ordering the bone scan without the light chains: AL amyloid can light up too, and it cannot wait.',
    'Keeping furosemide 80 mg while tirzepatide takes off 40 lb.',
    'Starting finerenone on top of spironolactone.',
  ],
};
const hfpefQ = [
  Q('hfpef', 1, 'A 72-year-old woman: breathless on stairs, EF 61%, BMI 37, BP 146/82, eGFR 68, potassium 4.3, no diabetes, high filling pressure on stress echo. Which first pair has the best outcome evidence?', ['Metoprolol succinate and isosorbide mononitrate', 'Digoxin and furosemide', 'Lisinopril and spironolactone', 'Empagliflozin and finerenone'], 3, 'Empagliflozin (hazard ratio 0.79) and finerenone (rate ratio 0.84) both cut cardiovascular death or worsening failure at this EF. Beta blockers and nitrates have no proven role without angina or a rhythm reason. Digoxin and furosemide treat numbers and fluid, not outcome. Spironolactone was neutral in SPIRIT-HF and an ACE inhibitor has only weak data here.', ['emperorp', 'finearts', 'spirit', 'guide22']),
  Q('hfpef', 2, 'You want to start finerenone in a man with EF 52%, eGFR 44, potassium 4.6. Which plan follows the label?', ['20 mg a day, goal 40 mg', '10 mg a day, goal 20 mg', '10 mg a day, goal 40 mg', 'Do not start: eGFR is under 60'], 1, 'With an eGFR of 25 to under 60 the start is 10 mg and the goal 20 mg. The 20 to 40 mg schedule is for an eGFR of 60 or more. The floor for starting is 25, not 60, and potassium must be 5.0 or less.', ['kerendia']),
  Q('hfpef', 3, 'A 78-year-old Black man, EF 55%, wall 16 mm, limb-lead QRS under 0.5 mV. Both carpal tunnels were operated 8 years ago. BP is 112/70 off the lisinopril he took for 20 years. What do you order first?', ['Serum free light chains and immunofixation, then a bone-tracer scan', 'Genetic panel for hypertrophic cardiomyopathy and a family tree first', 'Coronary angiogram', 'Fat pad biopsy alone'], 0, 'Thick wall, small volts, both wrists and fading hypertension point to amyloid. Light chain tests come first because AL is urgent and because the scan only means ATTR when they are clean. Hypertrophic cardiomyopathy gives large volts. A fat pad biopsy misses most ATTR (about 15% sensitivity in the wild type).', ['amyrev', 'amyacc']),
  Q('hfpef', 4, 'A woman with HFpEF and BMI 41 has lost 34 lb in 5 months on tirzepatide. She is dizzy on standing: BP 98/60, creatinine up 35%, no edema. She takes furosemide 80 mg, amlodipine 10 mg and dapagliflozin. What now?', ['Stop tirzepatide, it harms the kidney', 'Stop dapagliflozin, keep the rest, repeat labs in a month', 'Cut furosemide and amlodipine, repeat labs in a week', 'Add midodrine and keep the rest'], 2, 'Weight loss lowers pressure and the need for diuretic; the old doses are now too high. Tirzepatide is doing its job and dapagliflozin has little part in this. Midodrine treats the number and leaves the cause.', ['summit', 'ecdp26', 'nps']),
  Q('hfpef', 5, 'A 69-year-old man with EF 58% has taken metoprolol 100 mg for "heart failure" for years. Sinus rhythm 54, no angina, no infarct. He tires on every slope. Best step?', ['Raise metoprolol to 200 mg a day, the target dose', 'Taper metoprolol over 1 to 2 weeks and watch', 'Change to carvedilol 25 mg twice a day', 'Add ivabradine for exercise'], 1, 'In HFpEF a beta blocker needs its own reason. With a stiff ventricle, stroke volume cannot rise, so output on a slope depends on the pulse. The target of 200 mg belongs to reduced EF. Carvedilol has the same problem, and ivabradine slows the pulse further. A taper avoids rebound.', ['ecdp26']),
  Q('hfpef', 6, 'EF 45%, NYHA II, eGFR 58, potassium 4.5. Which statement about treatment is right?', ['No drug has been tested at this EF', 'Finerenone and SGLT2 inhibitor trials both included it', 'It counts as preserved failure in the 2026 European guideline', 'It needs a defibrillator before drugs'], 1, 'EMPEROR-Preserved and DELIVER took people with EF over 40%, FINEARTS-HF 40% or more. ESC 2026 moved this person to reduced EF (under 50%), which adds a beta blocker and ARNI, ACE inhibitor or ARB. A primary-prevention defibrillator is for 35% or less.', ['deliver', 'finearts', 'tctesc', 'icd']),
];
const hfpefC = C('hfpef', [
  ['HFpEF', 'Heart failure with EF 50% or more and proof of high filling pressure.'],
  ['First drug in HFpEF', 'SGLT2 inhibitor 10 mg once a day: about 3 fewer events per 100 people in 2 years.'],
  ['Finerenone in heart failure: start and goal', 'eGFR 60+: 20 then 40 mg. eGFR 25 to under 60: 10 then 20 mg. Not under 25 or with potassium over 5.0.'],
  ['SUMMIT', 'Tirzepatide, EF 50%+ and BMI 30+: cardiovascular death or worsening failure 9.9 against 15.3%.'],
  ['When is a beta blocker right in HFpEF?', 'Angina, past infarct, or rate control in atrial fibrillation. Not for the label alone.'],
  ['Mismatch', 'Thick wall (12 mm or more) with small ECG volts: think amyloid.'],
  ['First two amyloid tests', 'Light chains with serum and urine immunofixation, and a bone-tracer scan with SPECT.'],
  ['Clues to ATTR outside the heart', 'Both carpal tunnels, lumbar stenosis, biceps tendon tear, neuropathy, high pressure that fades.'],
  ['ESC 2026 on EF 41 to 49%', 'Now part of reduced EF (under 50%). The US 2022 guideline still calls it mildly reduced.'],
  ['Systolic goal in HFpEF', '120 to 129 mmHg (2026 US pathway).'],
]);
const hfpefCase: CaseFile[] = [
  { id: 'case-hfpef-1', topic: 'hfpef', title: 'Teresa’s stairs', setting: 'Internal medicine, 14 months', takeaway: 'Treat the person who has the stiff heart: the weight, the pressure and the kidneys, and shrink the diuretic as the weight falls.', src: ['fb-ecdp26', 'fb-kerendia', 'fb-summit', 'fb-emperorp', 'fb-nps'], steps: [
    { prompt: 'Visit 1. Teresa, 64, school cook. Breathless on one flight for a year. Two inhalers did not help.', data: data([['EF', '62%'], ['BMI', '39', 'high'], ['BP', '148/86 mmHg', 'high'], ['NT-proBNP', '118 pg/mL'], ['Left atrium', 'enlarged', 'high'], ['Hemoglobin', '13.2 g/dL']]), choices: [
      { text: 'Score, and echo under exercise if the score is in the middle', correct: true, feedback: 'Right. Obesity, age over 60 and two pressure drugs give points; the exercise echo shows what the rest echo hides.' },
      { text: 'Normal NT-proBNP: heart failure is ruled out, look at the lungs', feedback: 'Obesity lowers the peptide. An enlarged atrium says pressure has been high for a long time.' },
      { text: 'A third inhaler and spirometry in a year', feedback: 'Two have failed. Spirometry is useful now, not in a year.' }] },
    { prompt: 'Visit 2, month 1. HFpEF confirmed. eGFR 54, potassium 4.4, ankles swollen.', choices: [
      { text: 'Metoprolol 50 mg and a long-acting nitrate', feedback: 'Neither has a benefit here, and both can make the stairs harder.' },
      { text: 'Furosemide 80 mg twice a day', feedback: 'Far too much for mild edema; a stiff ventricle needs filling.' },
      { text: 'Dapagliflozin 10 mg and furosemide 20 mg', correct: true, feedback: 'Right. One drug for the course of the disease, one for the fluid, at the lowest dose that works.' }] },
    { prompt: 'Visit 3, month 2. Dry. Potassium 4.5, eGFR 51. What is next?', choices: [
      { text: 'Spironolactone 50 mg together with finerenone 10 mg', feedback: 'Two drugs on one receptor: potassium will climb.' },
      { text: 'Finerenone 10 mg, labs in 4 weeks, then 20 mg', correct: true, feedback: 'Right. eGFR under 60: start 10, goal 20.' },
      { text: 'Finerenone 20 mg, goal 40 mg', feedback: 'That is the schedule for an eGFR of 60 or more.' }] },
    { prompt: 'Visit 4, month 4. She wants to lose weight for her knees too. No history of pancreatitis or medullary thyroid cancer.', choices: [
      { text: 'Tell her to eat less salt and come back', feedback: 'Fair advice, but there is a drug with outcome data for her.' },
      { text: 'Wait until diabetes appears, then a GLP-1 drug', feedback: 'STEP-HFpEF and SUMMIT did not need diabetes.' },
      { text: 'Tirzepatide, low start, slow monthly steps, strength training', correct: true, feedback: 'Right. BMI 30 or more is enough. Exercise protects muscle while the weight falls.' }] },
    { prompt: 'Visit 5, month 14. Down 52 lb. Two flights without a stop. Dizzy after the shower.', data: data([['BP', '96/58 mmHg', 'low'], ['Creatinine', '+32%', 'high'], ['Potassium', '4.8 mmol/L'], ['Edema', 'none']]), choices: [
      { text: 'Stop furosemide, halve amlodipine, keep the other three', correct: true, feedback: 'Right. The doses belonged to a body 52 lb heavier.' },
      { text: 'Stop finerenone and dapagliflozin first, keep the water pill', feedback: 'They lower pressure least and protect her most.' },
      { text: 'Ask her to drink more and change nothing', feedback: 'She keeps losing water through a diuretic she no longer needs.' }] },
  ] },
  { id: 'case-hfpef-2', topic: 'hfpef', title: 'Walter’s wrists', setting: 'Primary care to amyloid clinic, 3 years', takeaway: 'Wrists, back, tendon, then heart: join the dots and send two tests, light chains and bone scan.', src: ['fb-amyrev', 'fb-amyacc', 'fb-attract', 'fb-ecdp26'], steps: [
    { prompt: 'Year 0. Walter, 74, retired mason, Black, has his second carpal tunnel operation. He mentions that his biceps "popped" lifting a kettle. ECG normal, no symptoms.', choices: [
      { text: 'Nothing: masons wear out their hands and tendons over the years', feedback: 'Two wrists and a tendon that tears without force in a man over 70 deserve a thought.' },
      { text: 'Ask the surgeon to stain the tissue, note the risk, echo', correct: true, feedback: 'Right. About 7 to 8% of such tissue in one series held amyloid, and wrists can lead the heart by years.' },
      { text: 'Start tafamidis to be safe', feedback: 'No diagnosis yet, and a drug for heart disease that he does not have so far.' }] },
    { prompt: 'Year 2. The stain was never done. He is breathless and stopped lisinopril because of fainting.', data: data([['EF', '54%'], ['Wall', '15 mm', 'high'], ['Limb-lead QRS', '0.6 mV'], ['BP', '110/68 mmHg'], ['Troponin', 'slightly raised, flat', 'high']]), choices: [
      { text: 'Hypertensive heart: the volts are not low, so this cannot be amyloid', feedback: 'Low volts are missing in 3 of 4 with ATTR. For a 15 mm wall, 0.6 mV is small.' },
      { text: 'Raise his beta blocker', feedback: 'Amyloid hearts depend on the pulse. This often makes them worse.' },
      { text: 'Light chains, serum and urine immunofixation, then PYP with SPECT', correct: true, feedback: 'Right. Both tests, light chains first or at the same time.' }] },
    { prompt: 'Two weeks later: PYP clearly positive on SPECT. A small monoclonal protein is found; kappa/lambda ratio slightly abnormal.', choices: [
      { text: 'ATTR is proven by the scan, start treatment', feedback: 'The scan alone is proof only when the protein tests are clean.' },
      { text: 'Repeat the scan in 6 months', feedback: 'If this is AL, 6 months is too late.' },
      { text: 'Hematology this week and a heart biopsy with typing', correct: true, feedback: 'Right. Up to 40% of people with ATTR carry a harmless monoclonal protein, and AL can light up a scan. Only tissue settles it.' }] },
    { prompt: 'Biopsy: transthyretin. The gene test shows V142I. What do you tell his three adult children?', choices: [
      { text: 'Each has a 1 in 2 chance to carry it; offer counseling and a test', correct: true, feedback: 'Right. One copy is enough, not every carrier falls ill, and the disease comes late, so checks start years before the age at which he fell ill.' },
      { text: 'It skips men, only daughters need a test', feedback: 'It is passed on equally to sons and daughters.' },
      { text: 'Test the grandchildren first, because they have the most years to gain', feedback: 'This is an adult disease. A test in childhood brings no benefit now.' }] },
    { prompt: 'Year 3. On a transthyretin stabilizer, torsemide 10 mg. Steady weight. He asks why he is not "cured".', choices: [
      { text: 'The dose is too low, double it', feedback: 'Stabilizers have a fixed dose.' },
      { text: 'It slows new deposits; what is there mostly stays', correct: true, feedback: 'Right. In ATTR-ACT 29.5 against 42.9% had died by 30 months: early treatment counts most.' },
      { text: 'Stop it, it has had its chance', feedback: 'Steady is success in this disease.' }] },
  ] },
];

/* ───────── hf-devices ───────── */
const hfdev: Topic = {
  id: 'hf-devices', name: 'Devices, advanced care and planning ahead', short: 'Devices', pillar: 'failure', hue: 260, icon: 'Zap',
  oneLiner: 'Drugs first, for 3 months. Then a box if the EF stays low, two-sided pacing if the QRS is wide, and an early call to the advanced team.',
  bigIdeas: [
    'A defibrillator prevents one kind of death. It does not make anyone feel better.',
    'Two-sided pacing makes the walls beat together: the wider the left bundle branch block, the bigger the gain.',
    'Most early decisions are "wait": 40 days after an infarct, 3 months of full drugs.',
    'Refer while the person is still strong enough for a pump or a transplant.',
    'Palliative care starts beside treatment, not after it. Every box needs a plan for switching the shocks off.',
  ],
  tools: ['device-check', 'need-help'],
  facts: [
    F('Words to know', '- ICD: implantable cardioverter-defibrillator, shocks or paces a deadly rhythm\n- Primary prevention: before any such rhythm has happened\n- CRT: cardiac resynchronization, a lead for each ventricle; CRT-D adds the shock, CRT-P does not\n- LBBB: left bundle branch block; the left wall is told to squeeze late\n- Wearable defibrillator: a vest that can shock from outside\n- LVAD: a pump that carries blood from the left ventricle to the aorta\n- NYHA class I to IV: no limits, slight, marked, symptoms at rest\n- Stage D: advanced failure in spite of full treatment', ['icd', 'hrs', 'tctesc']),
    F('ICD: who meets the rule', '- EF 35% or less, NYHA II or III, after at least 3 months of best tolerated drugs\n- EF 30% or less and no symptoms, 40 days or more after an infarct\n- More than a year of life expected with good function\n- Not when survival is likely under a year, and not in class IV without a plan for CRT, a pump or a transplant', ['icd', 'guide22']),
    F('What the ICD buys', 'SCD-HeFT, EF 35% or less, nearly 4 years: 22 of 100 died with an ICD, 29 of 100 without; hazard ratio 0.77. DANISH, hearts without coronary disease on more modern care: 21.6 against 23.4%, hazard ratio 0.87 (0.68 to 1.12), although sudden death halved (4.3 against 8.2%). So the case is stronger after an infarct and in younger people; European guidance grades it by cause.', ['scdheft', 'danish', 'esc26'], { varies: true }),
    F('Why wait 40 days and 3 months', 'DINAMIT put ICDs in 6 to 40 days after an infarct: fewer deaths from rhythm, more from other causes, no gain in all (hazard ratio 1.08). The stunned muscle needs time, and drugs lift many hearts over the line. Repeat the echo at 40 days or more after an infarct, or 3 months after the best drug doses.\nA wearable defibrillator (a vest) can bridge these weeks in selected people. In VEST (2,302 people after an infarct) death from rhythm was 1.6 against 2.4%, not significant, and only 12 of the 48 who died in the vest group were wearing it.', ['dinamit', 'guide22', 'vest'], { varies: true }),
    F('CRT by width and shape', 'Sinus rhythm, EF 35% or less, on full drugs (2023 pacing guideline):\n- LBBB, 150 ms or more, class II to IV: class 1\n- LBBB, 120 to 149 ms: class 2a, class 1 in women\n- Other shape, 150 ms or more: 2a in class III to IV, 2b in class II\n- Other shape, 120 to 149 ms: 2b in class III to IV\n- Under 120 ms: no benefit\nCARE-HF: death 20 against 30% in 2.5 years.', ['hrs', 'carehf']),
    F('A pacemaker can cause it too', 'Pacing only the right ventricle for more than about 40% of beats can weaken the heart. With an EF of 36 to 50% and a need for much pacing, choose CRT or pacing of the conduction system from the start. Ask every person with a pacemaker and a falling EF for the pacing percentage.', ['hrs']),
    F('Pressure sensor in the lung artery', 'A tiny sensor sends the lung artery pressure from home each day, days to weeks before the weight goes up. Three trials, 1,898 people: HF admissions hazard ratio 0.70 (0.58 to 0.86), deaths not clearly changed (0.92). For class III with an admission in the past year and a team that acts on the numbers. ESC 2026: class IIa.', ['pasensor', 'esc26'], { updated: 'Updated 2026' }),
    F('Leaking mitral valve', 'A wide ventricle pulls the mitral valve open. First full drugs, and CRT if it fits. If a severe leak and symptoms stay, a clip through a vein helps chosen people. COAPT, 2 years: HF admissions 35.8 against 67.9 per 100 patient-years, deaths 29.1 against 46.1%.', ['coapt', 'esc26']),
    F('I NEED HELP: when to call the advanced team', '- I: inotropes needed\n- N: NYHA IIIb or IV, or peptides that stay high\n- E: end organs worse\n- E: EF very low (35% or less here; other versions say 20%)\n- D: defibrillator shocks\n- H: more than 1 admission in 12 months\n- E: edema despite more diuretic\n- L: low pressure (90 or less), fast pulse\n- P: prognostic drugs cut back\nOne besides a low EF is enough for a phone call.', ['needhelp', 'esc26'], { varies: true }),
    F('LVAD and transplant', 'An LVAD carries people to a transplant or is the final treatment. In MOMENTUM 3, 58 of 100 with the magnetically levitated pump were alive at 5 years. Life with it: a driveline through the skin, batteries, warfarin, bleeding, stroke and infection. Often there is no pulse to feel, so mean pressure is taken with a Doppler and a cuff. Both options fall away when kidneys, lungs, muscle or home support are gone.', ['momentum', 'esc26']),
    F('Palliative care beside the cardiologist', 'It treats breathlessness, pain, low mood and hard choices at any stage. PAL-HF (150 people with advanced failure): quality of life 9.5 points better at 6 months, less depression and anxiety, no change in deaths. Ask each year, and after each admission: "What matters most to you now? What are you afraid of?" More on the talk: [[serious-illness]].', ['palhf']),
    F('Switching the shocks off', 'Up to a quarter or a third of people with an ICD are shocked in their last 24 hours; about half of the devices are still active at death. Turning the shock function off takes a minute with the programmer, does not hurt, does not cause death, and leaves pacing on. Talk before the implant, and again at every change of goals, at hospice entry and with a do-not-resuscitate order.', ['icdoff']),
    F('Children and teenagers', 'ICDs are mainly for children who survived an arrest or have a high-risk cardiomyopathy. Growth, broken leads and shocks for a fast normal pulse make the choice harder than in adults. Adult QRS limits rarely fit: most children with dilated cardiomyopathy have a narrow QRS. Pumps now carry about a third of children to transplant, and 10-year survival after transplant is near 70%. Talk with the child, not over the child.', ['kidrev', 'kidstate']),
  ],
  traps: [
    'Booking an ICD in the week of the diagnosis.',
    'Reading "QRS 155 ms" without looking at the shape.',
    'Calling the advanced team at the fourth admission, when the kidneys have failed.',
    'Telling a person that the box "makes the heart stronger".',
    'Entering hospice with the shock function still on.',
  ],
};
const hfdevQ = [
  Q('hf-devices', 1, 'A 55-year-old man, 5 weeks after a large infarct with stents. EF 28%, NYHA II, no dangerous rhythm. All four pillars were started 4 weeks ago. What about an ICD?', ['Implant this week: the EF is far below 35% and he has symptoms', 'Implant only if he faints', 'Never: stents remove the risk', 'Raise the drug doses, repeat the echo in about 2 months'], 3, 'He is at day 35 and on drugs for only 4 weeks. DINAMIT showed no gain in survival from early implants, and the EF may rise. Waiting for a faint is not the rule: after 40 days and 3 months of drugs, an EF of 35% or less with symptoms is enough. Stents lower the risk but do not remove it.', ['dinamit', 'icd', 'guide22']),
  Q('hf-devices', 2, 'EF 30%, NYHA III, sinus rhythm, 6 months on full drugs. ECG: QRS 162 ms, broad notched R in I, aVL and V6, deep S in V1. Best device?', ['Single-lead ICD', 'CRT with a defibrillator', 'Right ventricular pacemaker', 'No device until class IV'], 1, 'This is LBBB of 150 ms or more: a class 1 reason for CRT, with fewer deaths and admissions and better daily life. An ICD alone would leave the walls out of step. Pacing only the right ventricle adds more of the same delay. In class IV the gain is less certain.', ['hrs', 'carehf']),
  Q('hf-devices', 3, 'Same EF, but the QRS is 128 ms with a right bundle branch block, NYHA II. What does the 2023 pacing guideline say about CRT?', ['No benefit expected', 'Class 1', 'Class 2a, better with a conduction-system lead', 'Class 2a in women only'], 0, 'Outside LBBB, 120 to 149 ms gets a weak 2b, and only in class III to IV. In class I to II there is no benefit to expect. The female exception is for LBBB of 120 to 149 ms. An ICD may still be right for the EF.', ['hrs']),
  Q('hf-devices', 4, 'A 61-year-old woman, EF 22%, was admitted twice this year. Carvedilol was halved for pressure 88/56, torsemide doubled, sodium is 131. She walks one room. What is the best next step?', ['Raise torsemide once more and see her again in 3 months', 'Refer to hospice today without further talk', 'Call the advanced heart failure center this week', 'Repeat the echo in 6 months'], 2, 'She has at least five markers: admissions, low pressure, cut pillars, edema despite diuretic, class IIIb to IV. Early referral is a class I advice, while kidneys, muscle and lungs still allow a pump or a transplant. Palliative care joins at the same time, but hospice without a talk takes the choice from her.', ['needhelp', 'esc26', 'palhf']),
  Q('hf-devices', 5, 'A man with stage D failure and an ICD enters home hospice. His wife asks what happens if the box fires. What is right?', ['Nothing can be done without surgery', 'The shocks can be switched off with a programmer, pacing stays', 'Switching it off would stop his heart at once, so the law forbids it', 'Leave it on: shocks near death are very rare'], 1, 'Turning off tachycardia treatment is painless and takes a minute; the heart goes on beating as before. Up to a quarter or a third of people with an active ICD are shocked in the last 24 hours. No surgery is needed.', ['icdoff']),
  Q('hf-devices', 6, 'A 70-year-old woman, NYHA III, had two heart failure admissions this year in spite of good drug doses and daily weights. What does a pressure sensor in the lung artery offer?', ['Fewer admissions, no proven change in deaths', 'Fewer deaths, with the same number of admissions', 'A replacement for diuretics', 'Benefit only when EF is 40% or less'], 0, 'Pooled trials: hazard ratio 0.70 for HF admissions and 0.92 (0.73 to 1.16) for death. It tells the team when to change diuretics, so it uses them rather than replaces them. The effect was the same across EF groups.', ['pasensor']),
  Q('hf-devices', 7, 'A 13-year-old girl with dilated cardiomyopathy, EF 27%, QRS 92 ms, no fainting, waits for a transplant review. Her father wants "the adult box". What is the best answer?', ['Implant an ICD: EF is under 35%', 'Implant CRT: EF is under 35%', 'Decide case by case in a pediatric center', 'No device is ever placed before the age of 18 years'], 2, 'In children ICDs are used after an arrest or in high-risk cardiomyopathy; the adult EF rule was never tested in them, and leads and wrong shocks cost more over a long life. Her QRS is narrow, so CRT has nothing to correct. Devices are placed in children, by teams who do it often.', ['kidrev', 'kidstate']),
];
const hfdevC = C('hf-devices', [
  ['Primary-prevention ICD rule', 'EF 35% or less, NYHA II to III, 3 months or more of best drugs, more than a year of life expected.'],
  ['Days to wait after an infarct', '40 days or more. Earlier implants did not save lives (DINAMIT).'],
  ['CRT class 1', 'LBBB of 150 ms or more, EF 35% or less, symptoms, sinus rhythm, full drugs.'],
  ['CRT and women', 'LBBB of 120 to 149 ms is class 1 in women, 2a in men.'],
  ['CRT-D against CRT-P', 'D has a shock function; P only paces.'],
  ['SCD-HeFT', 'Death 22 against 29 per 100 in nearly 4 years.'],
  ['DANISH', 'No coronary disease: deaths 21.6 against 23.4%, not significant; sudden death halved.'],
  ['I NEED HELP', 'Inotropes, NYHA, End organs, EF, Defibrillator shocks, Hospital, Edema, Low pressure, Prognostic drugs cut.'],
  ['Lung artery pressure sensor', 'HF admissions down by about 30%, deaths not clearly changed.'],
  ['ICD near the end of life', 'Offer to turn off the shocks. Pacing stays, no surgery, no pain.'],
]);
const hfdevCase: CaseFile[] = [
  { id: 'case-hf-devices-1', topic: 'hf-devices', title: 'Imani and the wide QRS', setting: 'Cardiology clinic, 5 years', takeaway: 'Drugs, wait, echo, then the right device; and the talk about shocks belongs to the first visit as well as the last.', src: ['fb-hrs', 'fb-carehf', 'fb-icd', 'fb-icdoff', 'fb-guide22'], steps: [
    { prompt: 'Month 0. Imani, 59, new heart failure without coronary disease. She reads about "sudden death" and wants a defibrillator now.', data: data([['EF', '25%', 'low'], ['QRS', '136 ms, LBBB', 'high'], ['NYHA', 'II'], ['Drugs', 'started last week']]), choices: [
      { text: 'Full drugs for 3 months, then echo and decide', correct: true, feedback: 'Right. Say the risk in numbers and give the date of the next decision.' },
      { text: 'Implant an ICD this month, the EF is far under 35%', feedback: 'Too early. Many hearts climb over 35% in 3 months.' },
      { text: 'Tell her there is no risk', feedback: 'Not true, and she will not trust the next answer.' }] },
    { prompt: 'Month 4. All four pillars at target. EF 31%, class II, QRS 138 ms LBBB.', choices: [
      { text: 'ICD alone, QRS is under 150 ms', feedback: 'The 150 ms line is for men and for other shapes.' },
      { text: 'Nothing: EF went up by 6 points', feedback: 'Still at or under 35% with symptoms after full treatment.' },
      { text: 'CRT: LBBB of 120 to 149 ms in a woman', correct: true, feedback: 'Right. Class 1 in women at this width; whether to add the shock is a shared choice.' }] },
    { prompt: 'Before the implant. She asks what the D in CRT-D does.', choices: [
      { text: 'It makes the heart stronger', feedback: 'The pacing does. The D only treats a deadly rhythm.' },
      { text: 'It shocks a deadly rhythm, can fire by mistake, and can be switched off', correct: true, feedback: 'Right. Say now that it can be switched off later. DANISH makes the shock part a real choice for her.' },
      { text: 'It cannot be removed or changed once in', feedback: 'Function and settings change with a programmer.' }] },
    { prompt: 'Month 10. EF 47%, she gardens all day. Is anything left to do?', choices: [
      { text: 'Stop two drugs, the pacing does the work', feedback: 'The pacing and the drugs both hold the EF up.' },
      { text: 'Remove the device', feedback: 'The left bundle is still blocked.' },
      { text: 'Go on, check the pacing share: goal near 100% of beats', correct: true, feedback: 'Right. CRT works only when nearly every beat is paced on both sides.' }] },
    { prompt: 'Year 5. Widespread pancreatic cancer. She wants to be at home with her sister.', choices: [
      { text: 'Turn off the shocks, keep the pacing, hospice at home', correct: true, feedback: 'Right. Pacing on both sides keeps her less breathless; shocks can only hurt now.' },
      { text: 'Turn off the shocks and the pacing', feedback: 'She would lose comfort: the pacing eases her breathing.' },
      { text: 'Leave the settings as they are, the hospice nurse will ask', feedback: 'They may not. Call before the first shock at 3 AM.' }] },
  ] },
  { id: 'case-hf-devices-2', topic: 'hf-devices', title: 'Noah, 15, runs out of reserve', setting: 'Pediatric cardiology, 11 months', takeaway: 'In a teenager the belly speaks first; count the markers, call early, and bring palliative care along with the pump.', src: ['fb-kidstate', 'fb-kidrev', 'fb-needhelp', 'fb-palhf', 'fb-esc26'], steps: [
    { prompt: 'Month 0. Noah, 15, dilated cardiomyopathy since age 12, EF 24%. He lost 9 lb. He has belly pain and vomits after breakfast. Two gastroenterology visits found nothing.', data: data([['BP', '92/60 mmHg', 'low'], ['Pulse', '108', 'high'], ['Liver', '5 cm below ribs', 'high'], ['Creatinine', '1.2 mg/dL', 'high']]), choices: [
      { text: 'Acid blocker, food diary and a third gastroenterology visit', feedback: 'Two visits found nothing in the gut. Look at the liver edge and the pulse.' },
      { text: 'Worsening heart failure: same-day call to his heart team', correct: true, feedback: 'Right. A congested liver and gut give pain, vomiting and weight loss in teenagers.' },
      { text: 'Screen for an eating disorder only', feedback: 'A fair question at 15, but he has a big liver, a fast pulse and a rising creatinine.' }] },
    { prompt: 'Month 1. After diuretics he is better. Carvedilol was halved, enalapril too. Which markers count?', choices: [
      { text: 'None, he feels better', feedback: 'The numbers were moved by cutting his protection.' },
      { text: 'Only the EF, wait for 15%', feedback: 'EF alone is a poor clock.' },
      { text: 'Low pressure, end organs, admission, cut drugs: refer now', correct: true, feedback: 'Right. The list was made for adults, but the logic holds, and a teenager can fall fast.' }] },
    { prompt: 'Month 2. Transplant center. His mother is afraid of "palliative care".', choices: [
      { text: 'Leave it out until all else fails', feedback: 'Then it comes in the worst week.' },
      { text: 'Tell her in private, not Noah', feedback: 'He knows that something is wrong. Teenagers do better with honest facts.' },
      { text: 'Explain: extra help for symptoms and choices, beside the transplant list', correct: true, feedback: 'Right. Adult data show better daily life without shorter life. Noah should hear it himself.' }] },
    { prompt: 'Month 6. On the list, he gets worse: class IV, lactate up. What carries him to a heart?', choices: [
      { text: 'A ventricular assist device', correct: true, feedback: 'Right. About a third of transplanted children arrive with one.' },
      { text: 'More oral furosemide and less water', feedback: 'He is cold and wet, not only wet.' },
      { text: 'A CRT device: EF is 18%', feedback: 'His QRS is 90 ms. There is no delay to fix.' }] },
    { prompt: 'Month 11. New heart, 3 weeks ago. He goes home in Florida. What does the family doctor own?', choices: [
      { text: 'Live vaccines to catch up', feedback: 'Not on immune suppression.' },
      { text: 'Fever today means a call today, no new drug without the center', correct: true, feedback: 'Right. Many antibiotics and antifungals change tacrolimus levels.' },
      { text: 'Stop tacrolimus on days when he vomits and restart when he eats', feedback: 'Missed doses risk rejection. Vomiting is a reason to call the same day.' }] },
  ] },
];

/* ───────── hf-follow-up ───────── */
const hffu: Topic = {
  id: 'hf-follow-up', name: 'Home, clinic and the next admission', short: 'Follow-up', pillar: 'failure', hue: 150, icon: 'Calendar',
  oneLiner: 'The first 30 days decide much. A scale, one pill list, a call, an early visit, and a hunt for the trigger each time.',
  bigIdeas: [
    'Going home is the most dangerous step of a heart failure admission.',
    'Weight climbs days before breath fails: the scale buys time, if somebody acts on it.',
    'Every decompensation has a reason. Treating the fluid without finding it books the next one.',
    'Old rules lost their trials: strict water limits and very low salt did not cut events in stable people.',
    'Each visit has two jobs: is she dry, and which pillar goes up today?',
  ],
  tools: ['thirty-days', 'trigger-hunt'],
  facts: [
    F('Words to know', '- Decompensation: symptoms or signs get worse and treatment has to go up\n- Dry weight: weight without extra fluid, on the person’s own scale, in similar clothes\n- Readmission: back in hospital within 30 days of discharge, for any cause\n- Teach-back: the person tells you the plan in their own words\n- Transition visit: the first visit after the hospital\n- Cardiac rehabilitation: supervised exercise with teaching, often 36 sessions', ['tk', 'ahaweight', 'rehab']),
    F('How big is the risk?', 'Of 30,136 Medicare patients with heart failure, 21 of 100 were back within 30 days, for any cause. Hospitals with the least early follow-up had 23.3%, the others about 20.5%. In a large health system, a clinic visit within 7 days went with fewer readmissions (hazard ratio 0.88); phone calls and home visits alone did not. These are associations, not trials.', ['hernandez', 'kp']),
    F('The first two weeks', '- Day 0: dry weight on paper, one pill list, old bottles out, prescriptions in hand, next visit booked\n- Within 3 days: phone call. Weight, breath, dizziness, pills in the house\n- Within 7 days, 14 at the latest: visit with exam, potassium, creatinine, and the next step of the pillars\n- STRONG-HF rhythm: visits at about 1, 2, 3 and 6 weeks\nWhat happens in the hospital handover: [[home-from-hospital]].', ['tk', 'strong', 'kp']),
    F('The scale rule', 'Every morning, after the toilet, before breakfast, same scale. Call for more than 2 to 3 lb (about 1 to 1.4 kg) in a day or more than 5 lb (2.3 kg) in a week above dry weight. Give each person their own limit: a small woman may be in trouble at 3 lb. Also call for swelling, a second pillow, waking breathless, a new racing pulse, confusion or fainting. Severe breathlessness at rest, chest pain or gray lips: 911.', ['ahaweight']),
    F('A written diuretic plan', 'For people who can use it: "At 3 lb over dry weight take one extra furosemide for up to 3 days, then call. At 3 lb under, or dizzy, or with vomiting or diarrhea, skip it and call." Write the numbers for this person. With days of vomiting or no food, the SGLT2 inhibitor, ARNI, MRA and diuretic pause by the plan in [[sick-days]].', ['ahaweight', 'nps', 'dapa']),
    F('Salt and water', '- Salt: no added salt, few canned, fast and deli foods. SODIUM-HF went lower, under 1,500 mg of sodium a day: 15 against 17% had an event in a year, no clear gain\n- Water: FRESH-UP, 504 stable outpatients: free drinking against a limit of 1.5 L gave the same quality of life and safety, and less thirst\n- A limit still has a place with low sodium or stubborn congestion', ['sodium', 'freshup'], { updated: 'Updated 2025' }),
    F('Movement and rehabilitation', 'Walk on most days from the first week. REHAB-HF, frail people around 72 just after an admission: strength, balance and walking training gave a score of 8.3 against 6.9 of 12 at 3 months. HF-ACTION: training was safe; death or admission hazard ratio 0.93 (0.84 to 1.02). Refer before discharge; few people go unless someone books it.', ['rehab', 'action', 'esc26']),
    F('Vaccines, alcohol, smoking, travel', '- Influenza every fall: pneumonia hazard ratio 0.58, all admissions 0.84; the main heart outcome was not clearly lower\n- Pneumococcal, COVID-19 and RSV by age and risk: Prevention Pro\n- Alcohol: none if it caused the weak muscle, little for others\n- Smoking: [[quit-smoking]]\n- Travel: when stable; pills in the hand luggage, a paper list, a plan for heat and diarrhea', ['ivve', 'kidstate']),
    F('Drugs that bring people back', '- NSAIDs, also from the shop: hold salt, blunt diuretics, hurt the kidney\n- Diltiazem and verapamil with reduced EF\n- Pioglitazone; saxagliptin and alogliptin\n- Many drugs against fast rhythms, some cancer drugs, minoxidil\n- Fizzy tablets and some liquid antacids: hidden sodium\nAcetaminophen is the first pain drug. Ask for the shopping bag, not only the pill list.', ['nsaid']),
    F('What tips it over', 'In 48,612 US admissions, 61 of 100 had at least one trigger on the chart: lung infection 15%, ischemia 15%, rhythm 14%, then high pressure, missed pills or diet, and worse kidneys. Infection, ischemia and failing kidneys went with more deaths; high pressure with fewer. Look for two: a cold and ibuprofen, salt and an empty pill box. Pulmonary embolism is on Cardio Master.', ['optimize']),
    F('The calendar when stable', '- Visit every 3 to 6 months; every 1 to 2 weeks while drugs climb\n- Potassium, creatinine, sodium every 3 to 6 months and 1 to 2 weeks after each change\n- Iron, blood count, thyroid, A1c once a year or with new symptoms\n- Echo at 3 months of best treatment, then only when something changes\n- ECG each year: a widening QRS or a new rhythm changes the plan\n- Mood and sleep at each visit: [[mind-body]]', ['ccjm', 'guide22', 'fcm']),
    F('Mood, sleep, money', 'Depression makes heart failure harder to manage and is common: ask, treat, choose sertraline over drugs that lengthen the QT ([[depression-treatment]]). Loud snoring or waking unrested: refer for a sleep study. Ask what the pills cost each month. Two new brand drugs can cost more than rent, and that is a cause of readmission you can fix with programs and generics.', ['ecdp26', 'optim', 'kp']),
    F('Children after an admission', 'Weigh infants on the same scale 2 to 3 times a week and compare with the curve: an infant should gain, so a flat week is a warning and a jump of a pound is fluid. Give parents one page: dose in mL, what to do after a vomited dose, when to call. School needs a plan for rest, water, toilet passes and exercise: [[school-plan]].', ['kidold', 'kidrev']),
  ],
  traps: [
    'First visit "in about 6 weeks".',
    'A fluid limit of 2 L for everyone by habit.',
    'Adding furosemide without asking about naproxen, pill cost or a new rhythm.',
    'Two bottles of the same drug under two names, both or neither taken.',
    'Giving a scale but no number to call and no limit.',
    'Using the visit only for fluid, with the pillars left where the hospital put them.',
  ],
};
const hffuQ = [
  Q('hf-follow-up', 1, 'A 76-year-old man leaves the hospital on Friday after heart failure. The next free slot is in 5 weeks. Which plan fits the evidence best?', ['Keep the slot: he has a leaflet and a number to call', 'Phone call in 2 to 3 days and a visit within 7 days', 'Home oxygen until the visit', 'Phone calls every week instead of a visit'], 1, 'About 1 in 5 is back within 30 days, many in the first two weeks. A visit within 7 to 14 days and a call within 3 days are the advised pattern, and visits within a week go with fewer readmissions. Calls alone did not show this. Oxygen does nothing for a person with a normal saturation.', ['tk', 'hernandez', 'kp']),
  Q('hf-follow-up', 2, 'Dry weight 142 lb. On Wednesday the scale shows 143, Thursday 145, Friday 148. She feels "fine, only shoes are tight". What should her plan tell her?', ['Wait for the visit on Tuesday', 'Drink less than 1 liter over the weekend', 'Weigh again on Monday, since home scales are not exact', 'Call today, take the extra diuretic step in her plan'], 3, 'She is 6 lb over dry weight, more than 5 lb in a week and 3 lb in a day. Breath often follows days later. Waiting until Monday or Tuesday risks an emergency visit. A strict fluid limit is no treatment for new congestion.', ['ahaweight']),
  Q('hf-follow-up', 3, 'A stable outpatient, NYHA II, sodium 139, asks whether he must keep to 1.5 L a day in a Florida summer. What do trials say?', ['No clear benefit of a limit; drink to thirst', 'Yes, a limit of 1.5 L cuts deaths by about a third', 'Yes, but only on hot days', 'He should drink 4 L to protect the kidneys'], 0, 'FRESH-UP compared free drinking with a 1.5 L limit in 504 stable outpatients: same health status, more thirst with the limit, no safety difference. A limit is for low sodium or stubborn congestion. Forcing 4 L has no support either.', ['freshup']),
  Q('hf-follow-up', 4, 'A woman with HFrEF, stable for a year, gains 8 lb in 9 days. Potassium 5.4, creatinine up 28%. Pills taken, diet unchanged, sinus rhythm. What is the most useful question?', ['Do you own a blood pressure cuff?', 'How many pillows did you use last year?', 'What do you take for pain, also from the shop?', 'Did you have rheumatic fever as a child?'], 2, 'Fluid, higher potassium and higher creatinine together suggest an NSAID: it holds salt and closes down the kidney’s blood supply. The other questions do not explain a change within 9 days.', ['nsaid', 'optimize']),
  Q('hf-follow-up', 5, 'A frail 79-year-old woman after a heart failure admission can hardly rise from a chair. What did REHAB-HF show?', ['Training is dangerous within the first 3 months after an admission', 'Early strength and balance training improved physical function', 'Training halved readmissions', 'Only cycling at high intensity helped'], 1, 'The function score at 3 months was 8.3 against 6.9 out of 12. Readmissions were not clearly lower (rate ratio 0.93), so the claim of halving is wrong. The program was tailored to frail people with strength, balance, mobility and endurance, not high intensity.', ['rehab']),
  Q('hf-follow-up', 6, 'Twelve days after discharge: dry, BP 118/72, pulse 78, potassium 4.4, eGFR 60. Drugs: 24/26 mg sacubitril/valsartan, carvedilol 3.125 mg twice a day, dapagliflozin 10 mg. What makes this visit worth it?', ['Praise and a new appointment in 3 months', 'Lower furosemide only', 'Repeat the echo now', 'Step up two drugs, add the MRA, labs in 1 to 2 weeks'], 3, 'All numbers leave room. The gain in STRONG-HF came from raising doses at each early visit. A dry patient may also need less diuretic, but that alone leaves the main work undone. An echo before 3 months of good doses cannot guide a device decision.', ['strong', 'esc26', 'nps']),
  Q('hf-follow-up', 7, 'An 8-month-old with cardiomyopathy went home 10 days ago on furosemide, enalapril and carvedilol. His weight has been flat for 9 days and feeds take longer. What does this suggest?', ['Perfect fluid control', 'Heart failure is not controlled or feeds are too small: review within a day', 'Normal for a baby on a diuretic', 'Milk allergy'], 1, 'An infant should gain weight every week. A flat curve with longer feeds means that the work of the heart eats the calories or that intake is falling. Flat weight is a success in an adult, not in a baby. Milk allergy would need other signs.', ['kidold', 'kidrev']),
];
const hffuC = C('hf-follow-up', [
  ['Readmission within 30 days after heart failure', 'About 21 of 100 Medicare patients, for any cause.'],
  ['Call and visit after discharge', 'Call within 3 days, visit within 7 days (14 at the latest).'],
  ['When to call about weight', 'More than 2 to 3 lb in a day or 5 lb in a week over dry weight.'],
  ['Dry weight', 'Weight without extra fluid, on the home scale, written on the plan.'],
  ['FRESH-UP', 'Stable outpatients: a 1.5 L limit gave no benefit and more thirst.'],
  ['SODIUM-HF', 'Under 1,500 mg of sodium a day: events 15 against 17%, no clear gain.'],
  ['Top three charted triggers', 'Lung infection 15%, ischemia 15%, rhythm 14%.'],
  ['Pain relief in heart failure', 'Acetaminophen. No NSAIDs, not even from the shop.'],
  ['When to repeat the echo', 'After about 3 months on the best drug doses, then when something changes.'],
  ['Influenza vaccine in heart failure', 'Pneumonia hazard ratio 0.58, all admissions 0.84.'],
]);
const hffuCase: CaseFile[] = [
  { id: 'case-hf-follow-up-1', topic: 'hf-follow-up', title: 'Three admissions, one reason each', setting: 'Community clinic, 8 months', takeaway: 'Dry him, then find the reason. Each time the reason was outside the heart.', src: ['fb-optimize', 'fb-kp', 'fb-ahaweight', 'fb-nsaid', 'fb-strong'], steps: [
    { prompt: 'Day 6 after the first admission. Earl, 70, lives alone, EF 34%. Weight is 5 lb over the discharge weight.', data: data([['Dry weight', '181 lb'], ['Today', '186 lb', 'high'], ['BP', '138/80 mmHg'], ['Pulse', '76, regular']]), choices: [
      { text: 'Ask him to put every bottle he owns on the table', correct: true, feedback: 'Right. Two furosemide bottles, "Lasix" and "furosemide". Afraid of a double dose, he took neither.' },
      { text: 'Double furosemide and see him in 4 weeks', feedback: 'It may work, but you do not know why he gained.' },
      { text: 'Send him back to the ED', feedback: 'He is mildly wet and stable: this can be fixed today, in clinic.' }] },
    { prompt: 'One list, one box, an extra dose for 3 days. Two weeks later he is dry at 180 lb. What now?', choices: [
      { text: 'Leave the drugs alone, he has been through enough', feedback: 'Low doses leave him at high risk.' },
      { text: 'Stop furosemide for good', feedback: 'Perhaps later, step by step, as the heart gets better.' },
      { text: 'Step up the pillars and book rehabilitation', correct: true, feedback: 'Right. Being dry is the start of the work, not its end.' }] },
    { prompt: 'Month 3. Admitted again. Up 11 lb. Potassium 5.6. He says: "My back was killing me."', choices: [
      { text: 'Order a spine MRI first', feedback: 'The back matters, but it did not fill his lungs.' },
      { text: 'Naproxen: stop it, plan the pain, halve the MRA for now', correct: true, feedback: 'Right. Acetaminophen, heat, physical therapy, and a line on the plan: no ibuprofen, no naproxen.' },
      { text: 'Write in the chart that he does not follow the treatment plan', feedback: 'He followed the plan. Nobody told him about shop pills.' }] },
    { prompt: 'Month 6. The scale is up 4 lb in 2 days. He calls. Breath is fine, pulse at home 118 and jumping.', choices: [
      { text: 'Extra furosemide for 3 days and wait', feedback: 'That treats the fluid. A pulse of 118 that jumps is the reason and needs an ECG.' },
      { text: 'Double carvedilol on the phone', feedback: 'With fluid on board and no ECG this can make failure worse.' },
      { text: 'ECG today', correct: true, feedback: 'Right. New atrial fibrillation. He came in before the ED did. Treatment is on Cardio Master.' }] },
    { prompt: 'Month 8. Stable. His daughter asks which one thing helped most.', choices: [
      { text: 'The number to call and someone who answered', correct: true, feedback: 'Right. A scale helps only when a number, a limit and an answer hang on it.' },
      { text: 'The fluid limit', feedback: 'He never had one. In stable people it brings thirst, not benefit.' },
      { text: 'The leaflet from the hospital with the drug list', feedback: 'It listed furosemide twice.' }] },
  ] },
  { id: 'case-hf-follow-up-2', topic: 'hf-follow-up', title: 'Lucía goes back to fourth grade', setting: 'Pediatric clinic and school, 9 months', takeaway: 'Children go home to a family and a school: write mL, not mg alone, watch growth, and put the plan where the child spends the day.', src: ['fb-kidrev', 'fb-kidstate', 'fb-ivve', 'fb-corlanor', 'fb-kidold'], steps: [
    { prompt: 'Week 1 after discharge. Lucía, 9, 27 kg, dilated cardiomyopathy. Her grandmother gives 2.5 mL of carvedilol; the plan says 2.5 mg. The liquid holds 1.67 mg per mL.', data: data([['Plan', '2.5 mg twice a day'], ['Given', '4.2 mg twice a day', 'high'], ['Pulse', '62', 'low'], ['BP', '86/50 mmHg', 'low']]), choices: [
      { text: 'Leave it, the goal dose is higher anyway', feedback: '4.2 mg may come in time, but not in week one with a pressure of 86/50.' },
      { text: 'Correct to 1.5 mL, mark the syringe, teach back, see her today', correct: true, feedback: 'Right. 2.5 mg divided by 1.67 mg per mL is 1.5 mL. A line on the syringe beats any leaflet.' },
      { text: 'Stop carvedilol for good', feedback: 'The drug is right, the volume was wrong.' }] },
    { prompt: 'Week 5. She is well, wants to go to school. The principal says: "No PE, no stairs, no trips."', choices: [
      { text: 'Agree, it is the safest', feedback: 'Total bans harm fitness, mood and friendships, and are rarely needed.' },
      { text: 'Home school until the EF is normal and the cardiologist signs her off', feedback: 'That may take years or never come.' },
      { text: 'Written plan: own pace, rest when she asks, no competition for now', correct: true, feedback: 'Right. Her cardiologist sets the limits. Add water, toilet passes, and an AED with trained staff.' }] },
    { prompt: 'Month 4, October. What belongs in this visit?', choices: [
      { text: 'No vaccines as long as she takes heart drugs', feedback: 'Heart drugs are no reason to skip them. After a transplant live vaccines are the exception.' },
      { text: 'Aspirin every day against clots', feedback: 'Not routine; and aspirin in a child with influenza carries the risk of Reye syndrome.' },
      { text: 'Influenza vaccine for her and the household', correct: true, feedback: 'Right. Children with heart disease get very ill from influenza, and the home is where she would catch it.' }] },
    { prompt: 'Month 6. Weight 27.1 kg, the same as at discharge. Height grew 1 cm. No swelling. She eats half her lunch.', choices: [
      { text: 'Echo and a dietitian: is the heart worse, or is it the food?', correct: true, feedback: 'Right. Poor growth is a sign of heart failure at every age. Ask also about nausea and the taste of the drugs.' },
      { text: 'Good: no fluid', feedback: 'At 9 she should have gained about 1.5 kg. Flat weight can hide lost muscle under fluid.' },
      { text: 'Cut furosemide, she is dry', feedback: 'Perhaps, but first find out why she does not grow.' }] },
    { prompt: 'Month 9. Echo better, she gains. Pulse at rest 104 on the highest carvedilol she can take, sinus rhythm. Any option?', choices: [
      { text: 'Verapamil', feedback: 'It weakens the muscle and is wrong in reduced EF.' },
      { text: 'Ivabradine, 0.05 mg/kg twice a day to start', correct: true, feedback: 'Right. Labeled from 6 months in dilated cardiomyopathy with sinus rhythm; the goal is a pulse 20% lower. For 27 kg: 1.35 mg.' },
      { text: 'Digoxin with a loading dose over the first day', feedback: 'Loading is not needed here and adds risk.' }] },
  ] },
];

/* ───────── hf-children ───────── */
const hfkid: Topic = {
  id: 'hf-children', name: 'Heart failure in children', short: 'Children', pillar: 'failure', hue: 325, icon: 'Baby',
  oneLiner: 'A baby shows it at the bottle, a teenager in the belly. Ask the age first: it names the cause.',
  bigIdeas: [
    'Feeding is an infant’s exercise test: sweat, long feeds, fast breaths, no growth.',
    'Under a year think of structure and flow; later think of muscle.',
    'The liver edge tells more than ankles or neck veins.',
    'Adult drugs are used with thin proof: two large child trials were neutral, partly because many children improve anyway.',
    'One child with cardiomyopathy is a family: parents, brothers and sisters need an ECG and an echo.',
  ],
  tools: ['infant-hf', 'cause-by-age', 'child-hf-dose'],
  facts: [
    F('Words to know', '- Pediatric heart failure: the heart cannot meet the needs of the body, including growth\n- Shunt: blood takes a short cut, for example through a ventricular septal defect (VSD)\n- Over-circulation: too much blood through the lungs with a strong muscle\n- Dilated cardiomyopathy: large, weak ventricle without a load to explain it\n- Ross class: severity scale for young children, I to IV\n- Systemic ventricle: the one that feeds the body, a right one in some repaired hearts\n- mg/kg/dose is not mg/kg/day: read the unit twice', ['kidstate', 'kidrev']),
    F('How common, how serious', 'Cardiomyopathy strikes about 1 in 100,000 children a year. Of those who come with symptoms, nearly 40% have a transplant or die within 2 years. Congenital heart disease causes 25 to 75% of heart failure in children, depending on age, and most of it can be repaired.', ['kidcm', 'kidstate']),
    F('How it looks by age', '- Infant: feeds over 30 to 40 minutes, sweat on the forehead, over 50 breaths a minute asleep, large liver, weight that falls off its curve\n- Toddler: tired, poor appetite, "always a cough", large liver\n- School child: stops to rest, sits out games, cannot lie flat\n- Teenager: belly pain, nausea and vomiting, weight loss, then breathlessness\nSwollen ankles are late and rare in small children.', ['kidstate', 'kidold']),
    F('Ross classes', '- I: no symptoms\n- II: mild fast breathing or sweating with feeds; breathless on effort in older children\n- III: marked fast breathing or sweating with feeds, long feeds with poor growth\n- IV: at rest: fast breathing, retractions, grunting, sweating\nUsed under about 6 years, NYHA after that. A 2012 revision adds age bands, NT-proBNP and echo.', ['kidstate', 'ross']),
    F('Causes by age', '- First days: duct-dependent left side (hypoplastic left heart, critical aortic stenosis, coarctation), sepsis, low oxygen at birth, rhythm\n- 6 to 8 weeks: large VSD, AV canal, open duct. The lungs’ resistance falls after birth, so more blood crosses\n- 2 to 12 months: cardiomyopathy, metabolic disease, a left coronary that comes from the lung artery\n- Later: myocarditis, dilated cardiomyopathy, rheumatic disease, kidney hypertension, cancer drugs, repaired hearts\nDefects and murmurs: Cardio Master.', ['merck', 'kidold']),
    F('First tests', '- Pulse, breaths, pressure in an arm and a leg, both femoral pulses, oxygen in the right hand and a foot\n- ECG and echo the same day when Ross III or IV\n- NT-proBNP, troponin, lactate, kidney, liver, blood count, thyroid, sugar\n- Chest film: heart wider than 60% of the chest in a newborn, 55% in an older infant\n- Then genes (a panel for every child with cardiomyopathy), metabolic tests in babies or several organs, MRI', ['kidold', 'kidrev', 'kidstate']),
    F('Drugs, reduced EF: start and goal', '- Enalapril 0.05 to 0.1, to 0.2 mg/kg twice a day\n- Captopril (small infants) 0.33 mg/kg, at most 6.25 mg, to 1 mg/kg three times a day\n- Carvedilol 0.05, to 0.5 mg/kg twice a day (at most 25 mg here)\n- Spironolactone 0.5 to 1 mg/kg once a day\n- Dapagliflozin 0.1 to 0.2 mg/kg once a day, at most 10 mg, off label; the only randomized study had 20 children\n- Furosemide 1 mg/kg per dose, at most 6 mg/kg a day, for fluid only\nLabs 1 to 2 weeks after each step.', ['kidrev', 'kidstate', 'dapakid'], { varies: true }),
    F('Sacubitril/valsartan: child label', 'From 1 year, for a weak systemic left ventricle, twice a day:\n- Under 40 kg: 1.6, then 2.3, then 3.1 mg/kg (both drugs counted together)\n- 40 to under 50 kg: 24/26, 49/51, 72/78 mg\n- 50 kg and over: 49/51, 72/78, 97/103 mg\nHalf the start for children new to these drugs or on a low dose; 36 hours after an ACE inhibitor. PANORAMA-HF, 375 children, 52 weeks: no better than enalapril (P = 0.42); both groups improved.', ['entresto', 'panorama'], { updated: 'Updated 2024' }),
    F('Beta blocker and ivabradine in children', '- Carvedilol trial, 161 children, 8 months: worse 24 against 30%, not significant; a trend to harm when a right ventricle feeds the body. Start only when dry, double every 2 weeks\n- Ivabradine, labeled from 6 months for dilated cardiomyopathy in sinus rhythm: 0.05 mg/kg twice a day, up to 0.2 (under 1 year) or 0.3 mg/kg, at most 7.5 mg; from 40 kg 2.5 to 7.5 mg. EF rose by 13.5 against 6.9 points', ['carvkid', 'corlanor', 'ivabkid']),
    F('Digoxin, low dose', 'Still used in infants with a single ventricle between operations, and for symptoms in weak hearts. 3 to 5 mcg/kg twice a day without loading, level 0.5 to 0.9 ng/mL, less with weak kidneys. Not in acute myocarditis. The liquid is 50 mcg/mL: a decimal slip is a tenfold dose, so write mcg and mL and have a second person check. Vomiting and a slow pulse are the first warnings: call the same day.', ['kidstate', 'kidrev', 'kidold']),
    F('Growth is treatment', 'An infant in failure needs about 120 to 150 kcal/kg a day, more than a healthy baby, in less volume. Fortify breast milk or formula with a dietitian, stop oral feeds at 30 minutes and give the rest by tube. Do not restrict salt below the need of a growing baby. A repair of a large VSD is often timed by growth: when a baby does not gain on full treatment, the surgeon is next.', ['kidold', 'kidrev']),
    F('Myocarditis and cancer drugs', '- Myocarditis: a virus, then tired, belly pain, a pulse too fast for the fever, sometimes a faint. Admit to a center with a pump; many recover fully, some go on to dilated cardiomyopathy. No competitive sport until the heart team clears it, usually after 3 to 6 months\n- Anthracyclines or chest radiation: echo for life at set intervals, since failure can come decades later. Ask every tired young adult about childhood cancer', ['kidstate', 'merck', 'kidaha']),
    F('Screen the family', 'Every parent, brother, sister and child of a person with dilated or hypertrophic cardiomyopathy: ECG and echo now. If a disease-causing variant is known, test relatives for that variant; those without it can stop. Carriers go on with checks, yearly for high-risk genes, every few years for others. Children: timing by gene and family story, decided together. A hidden case in a parent is found more often than families expect.', ['family', 'kidrev'], { varies: true, updated: 'Updated 2025' }),
  ],
  traps: [
    'Third visit for "bronchiolitis" in an afebrile baby with a big liver.',
    'Endoscopy for the vomiting teenager with a pulse of 120.',
    'A big fluid bolus for a gray baby before feeling the liver and the femoral pulses.',
    'Reading mg/kg/day as mg/kg/dose.',
    'Praising a flat weight curve in an infant on furosemide.',
    'Treating the child and never looking at the parents’ hearts.',
  ],
};
const hfkidQ = [
  Q('hf-children', 1, 'A 7-week-old girl was well at birth. Now feeds take 45 minutes, her forehead is wet, she breathes 66 times a minute asleep, and the liver is 4 cm below the ribs. She has a loud murmur. Why did it start only now?', ['A new viral infection of the heart muscle after a cold at home', 'Falling lung resistance lets more blood cross a large VSD', 'The arterial duct has just closed', 'Maternal hormones have worn off'], 1, 'At birth the resistance in the lungs is high and little blood crosses. As it falls over 6 to 8 weeks, flow to the lungs climbs and the left heart is overloaded. Duct closure causes collapse in the first two weeks, with weak pulses. Myocarditis is possible but does not explain a loud murmur.', ['kidold', 'merck']),
  Q('hf-children', 2, 'An 11-day-old boy is gray, cold and breathes fast. Femoral pulses cannot be felt. The liver is large. What must be started along with sepsis treatment?', ['Oral digoxin', 'Two boluses of 20 mL/kg and wait', 'Prostaglandin and a call to the cardiac center', 'Furosemide and discharge planning'], 2, 'Collapse in week two with absent leg pulses means a duct-dependent left side until the echo says no; prostaglandin opens the duct. Large boluses can drown a failing heart. Digoxin and furosemide do not open the duct. Details are on Emergency Master and Cardio Master.', ['merck', 'kidstate']),
  Q('hf-children', 3, 'A 14-year-old boy has vomited on and off for 3 weeks and lost 7 lb. Pulse 124, BP 94/70, temperature normal, liver 4 cm below the ribs. Best next test?', ['ECG and echocardiogram today', 'Upper endoscopy next week', 'Abdominal ultrasound in a month', 'Celiac antibodies'], 0, 'In teenagers heart failure often shows as belly pain, nausea and vomiting from a congested gut and liver. A fast pulse without fever, a narrow pulse pressure and a large liver point to the heart. Gut tests would delay the diagnosis of cardiomyopathy or myocarditis.', ['kidstate']),
  Q('hf-children', 4, 'A 6-year-old, 20 kg, on enalapril at the goal dose is to change to sacubitril/valsartan by the US label. What are the first dose and the goal?', ['16 mg, goal 31 mg, twice a day', '49/51 mg, goal 97/103 mg, twice a day as tablets', '32 mg, goal 62 mg, once a day', '32 mg, goal 62 mg, twice a day, after 36 hours'], 3, '1.6 mg/kg × 20 kg = 32 mg and 3.1 mg/kg × 20 kg = 62 mg, twice a day, counting both drugs together, and 36 hours after the ACE inhibitor. The tablets of 49/51 mg are the start from 50 kg. Half the start is for children new to these drugs or on a low dose.', ['entresto']),
  Q('hf-children', 5, 'Parents of a 4-year-old with a weak left ventricle ask how strong the proof for carvedilol is. Which answer is honest?', ['It halves deaths in children', 'It was shown to be harmful in children', 'The one large trial showed no clear gain; experts still use it when a left ventricle fails', 'It has never been tested in children'], 2, 'In 161 children 24% got worse on carvedilol and 30% on placebo, not significant; fewer children than expected got worse at all. A subgroup with a right ventricle as the main pump tended to do worse. So its use rests on adult data and expert advice for left ventricles.', ['carvkid', 'kidrev']),
  Q('hf-children', 6, 'A 10-month-old, 8 kg, is to get furosemide 1 mg/kg per dose twice a day from a liquid of 10 mg/mL. Which prescription is right?', ['8 mg (0.8 mL) twice a day', '8 mL twice a day', '4 mg (0.4 mL) twice a day', '80 mg (8 mL) once a day'], 0, '1 mg/kg × 8 kg = 8 mg per dose, and 8 mg ÷ 10 mg per mL = 0.8 mL. 4 mg would be 1 mg/kg per day split in two, the classic mix-up of dose and day. 8 mL is a tenfold overdose.', ['kidstate']),
  Q('hf-children', 7, 'A 9-year-old girl gets the diagnosis of dilated cardiomyopathy. Her parents, 38 and 41, and a brother of 12 feel well. What do you advise?', ['Nothing now; an ECG and echo for anyone who gets symptoms later', 'ECG and echo for all three, gene test guided by her result', 'Gene test for the brother only', 'A yearly chest film for the parents'], 1, 'First-degree relatives get an ECG and heart imaging whatever they feel, since early disease is silent. If her panel finds a disease-causing variant, the relatives are tested for that variant and those without it can stop. A chest film misses early disease.', ['family', 'kidrev']),
];
const hfkidC = C('hf-children', [
  ['Ross class III', 'Marked fast breathing or sweating with feeds, or long feeds with poor growth.'],
  ['Ross class IV', 'Signs at rest: fast breathing, retractions, grunting, sweating.'],
  ['Why a large VSD shows at 6 to 8 weeks', 'Lung resistance falls after birth, so more and more blood crosses to the lungs.'],
  ['Heart failure in a teenager can look like', 'Belly pain, nausea, vomiting and weight loss with a fast pulse.'],
  ['Best sign of congestion in an infant', 'A large liver. Ankle swelling is rare.'],
  ['Enalapril in children', '0.05 to 0.1 mg/kg twice a day, to 0.2 mg/kg twice a day.'],
  ['Carvedilol in children', '0.05 mg/kg twice a day, doubled every 2 weeks, to 0.5 mg/kg twice a day.'],
  ['Sacubitril/valsartan under 40 kg', '1.6, then 2.3, then 3.1 mg/kg twice a day, from 1 year of age.'],
  ['PANORAMA-HF', '375 children: sacubitril/valsartan no better than enalapril; both groups improved.'],
  ['Digoxin level in heart failure', '0.5 to 0.9 ng/mL.'],
]);
const hfkidCase: CaseFile[] = [
  { id: 'case-hf-children-1', topic: 'hf-children', title: 'Amara’s long bottles', setting: 'Pediatric practice in Florida, birth to 9 months', takeaway: 'Time the feed, count the breaths, feel the liver. Growth decides when surgery comes.', src: ['fb-kidold', 'fb-kidstate', 'fb-merck', 'fb-kidrev'], steps: [
    { prompt: '2-week visit. Amara, birth weight 7 lb 1 oz, is back at birth weight. Soft murmur. Feeds take 20 minutes. Oxygen 98% in hand and foot.', choices: [
      { text: 'Echo within days, tell the parents what to watch', correct: true, feedback: 'Right. Sweat at feeds, feeds over 30 minutes, fast breathing asleep: call.' },
      { text: 'Reassure: soft murmurs are always innocent', feedback: 'Not in a newborn. A large hole can be quiet while lung pressure is high.' },
      { text: 'Send to the ED tonight', feedback: 'She feeds well, is pink and warm. No emergency.' }] },
    { prompt: 'Week 7. Feeds take 45 minutes, she sweats and stops to rest.', data: data([['Breaths, asleep', '68', 'high'], ['Pulse', '168', 'high'], ['Liver', '3.5 cm below ribs', 'high'], ['Weight', 'from 45th to 8th percentile', 'low']]), choices: [
      { text: 'Reflux: thicken feeds', feedback: 'Reflux does not enlarge the liver.' },
      { text: 'Bronchiolitis: suction, fluids and home', feedback: 'No cold, no fever, no wheeze, but a big liver.' },
      { text: 'Ross class III: cardiology today', correct: true, feedback: 'Right. Marked signs with feeds and falling growth. Echo: large VSD.' }] },
    { prompt: 'She weighs 4 kg. The team orders furosemide 1 mg/kg per dose twice a day, liquid 10 mg/mL.', choices: [
      { text: '4 mL twice a day', feedback: 'That is 40 mg, a tenfold overdose.' },
      { text: '0.4 mL twice a day', correct: true, feedback: 'Right. 4 mg ÷ 10 mg per mL = 0.4 mL. Mark the syringe with the parents.' },
      { text: '0.2 mL twice a day', feedback: 'That is half: per day read as per dose, the other way round.' }] },
    { prompt: 'Week 10. Drier, but she gains only 8 g a day. Her mother wants to go on breastfeeding.', choices: [
      { text: 'Restrict milk to keep her dry, since fluid is the main problem', feedback: 'Then she cannot grow. She needs more calories, not less milk alone.' },
      { text: 'Change to a stronger diuretic', feedback: 'More diuretic does not make a baby grow.' },
      { text: 'Fortified breast milk, 30 minutes by mouth, the rest by tube', correct: true, feedback: 'Right. About 120 to 150 kcal/kg a day. The breast stays part of it.' }] },
    { prompt: 'Month 4. Full treatment, tube feeds, still under the 3rd percentile.', choices: [
      { text: 'Close the hole now', correct: true, feedback: 'Right. Poor growth on full treatment is a reason for surgery. Waiting risks lasting damage to the lung vessels.' },
      { text: 'Wait until she weighs 10 kg', feedback: 'She will not get there, and lung vessels may harden.' },
      { text: 'Add carvedilol and wait a year', feedback: 'Her muscle is strong. The problem is flow, not squeeze.' }] },
    { prompt: 'Month 9. Repaired in month 4, off drugs, 40th percentile.', choices: [
      { text: 'She has a weak heart: no swimming lessons and no team sports', feedback: 'After a clean repair she may do what other children do.' },
      { text: 'Normal life, cardiology now and then, usual vaccines', correct: true, feedback: 'Right. Many families need permission to stop worrying.' },
      { text: 'Lifelong furosemide', feedback: 'Nothing is left to treat.' }] },
  ] },
  { id: 'case-hf-children-2', topic: 'hf-children', title: 'The Haddad family', setting: 'Pediatrics and genetics, 4 years', takeaway: 'One sick child opened the door: a father was found and treated years before his first symptom.', src: ['fb-family', 'fb-kidrev', 'fb-kidstate', 'fb-panorama', 'fb-entresto'], steps: [
    { prompt: 'Year 0. Sami, 6, 19 kg, tired since a cold 5 weeks ago. He asks to be carried upstairs.', data: data([['Pulse', '132', 'high'], ['BP', '88/62 mmHg'], ['Gallop', 'yes', 'high'], ['Liver', '4 cm', 'high'], ['EF', '26%', 'low']]), choices: [
      { text: 'Post-viral tiredness, recheck in a month', feedback: 'A gallop and a big liver are never only a cold.' },
      { text: 'Carvedilol from the office today, see him again next week', feedback: 'A beta blocker in a wet, failing heart can tip him over.' },
      { text: 'Admit to a center that can support a failing heart', correct: true, feedback: 'Right. Myocarditis or cardiomyopathy: either can crash.' }] },
    { prompt: 'Week 3. Dry and stable. MRI shows no inflammation. What starts at home?', choices: [
      { text: 'Furosemide alone', feedback: 'It treats fluid only.' },
      { text: 'All three drugs at the goal dose from the first day', feedback: 'His pressure is 88. Small steps.' },
      { text: 'Enalapril, spironolactone, then low-dose carvedilol', correct: true, feedback: 'Right. For 19 kg enalapril starts at about 1 to 2 mg twice a day, carvedilol at about 1 mg twice a day.' }] },
    { prompt: 'Month 2. A gene panel shows a disease-causing TTN variant. His father Karim, 39, runs 10 km and laughs at the idea of a test.', choices: [
      { text: 'ECG, echo and the TTN test for both parents and his sister', correct: true, feedback: 'Right. Explain it as the check that every first-degree relative gets.' },
      { text: 'He runs, so his heart is fine', feedback: 'Early dilated cardiomyopathy is often silent, also in runners.' },
      { text: 'Test only the sister, adults are too old', feedback: 'TTN disease often shows in adult life.' }] },
    { prompt: 'Karim carries the variant. EF 44%, no symptoms. His sister Nadia, 11, carries it too, echo normal.', choices: [
      { text: 'Both: no treatment and no checks until the first symptoms appear', feedback: 'He already has a low EF, and symptoms come late.' },
      { text: 'Karim: treatment and yearly checks. Nadia: checks only', correct: true, feedback: 'Right. Her next dates come from the gene, her age and what the family wants.' },
      { text: 'Both get four drugs now', feedback: 'Nadia has a normal heart. A gene is not a disease.' }] },
    { prompt: 'Year 2. Sami, 8, 24 kg, EF 41%, enalapril at the goal dose. Change to sacubitril/valsartan? The label start is 1.6 mg/kg.', choices: [
      { text: 'A choice: about 38 mg twice a day, 36 hours after enalapril', correct: true, feedback: 'Right. 1.6 × 24 = 38 mg. Equal results in PANORAMA-HF, so cost, taste and pressure may decide.' },
      { text: 'Yes: it was proven better in children', feedback: 'It was not. The trial showed no difference.' },
      { text: 'No: it is forbidden under 12', feedback: 'The label starts at 1 year.' }] },
    { prompt: 'Year 4. Sami plays the drums. Nadia, 15, asks if she can have children one day.', choices: [
      { text: 'Tell her not to', feedback: 'That is her decision, and not a fact.' },
      { text: 'Say that a cardiologist will tell her at 18', feedback: 'She asked today.' },
      { text: 'Yes, with a plan: heart check first, each child has a 1 in 2 chance', correct: true, feedback: 'Right. Pregnancy loads the heart, several heart drugs harm a fetus, and there are choices to discuss. Start the talk now.' }] },
  ] },
];
export const DOMAIN: Domain = {
  sources,
  topics: [hfref, hfpef, hfdev, hffu, hfkid/*T*/],
  questions: [...hfrefQ, ...hfpefQ, ...hfdevQ, ...hffuQ, ...hfkidQ/*Q*/],
  flashcards: [...hfrefC, ...hfpefC, ...hfdevC, ...hffuC, ...hfkidC/*F*/],
  cases: [...hfrefCase, ...hfpefCase, ...hfdevCase, ...hffuCase, ...hfkidCase/*C*/],
  notConfirmed: [
    'The 2022 US heart failure guideline was read only in part and through a review; its device, iron, vaccine and discharge tables were not opened.',
    'The device, iron, discharge and fluid tables of the ESC 2026 guideline were cut off in the copy that opened.',
    'The 2024 ACC pathway for reduced EF could not be opened (site in maintenance); its content is not quoted.',
    'Low ECG voltage as 0.5 mV or less in every limb lead is the usual textbook definition; no source was opened for it.',
    'That most people in RALES took no beta blocker is general knowledge about the trial, not stated in the abstract.',
    'The clue lines in the cause-by-age tool (anti-Ro antibodies, Q waves in I and aVL, pulse over 220) are general pediatric teaching; the ages follow the Merck table and two reviews.',
    'The breath and feed cut lines in the infant tool (50, 70 and 40 minutes) are ours: the Ross classes say only mild or marked.',
    'That digitoxin is not sold in the US, and that the V142I transthyretin variant is common in people of West African ancestry, are general knowledge; no source was opened.',
    'Return to competitive sport 3 to 6 months after myocarditis and the inheritance advice for TTN and TTR are standard teaching; no source was opened for them here.',
    'Results of SPIRRIT-HFpEF, the larger spironolactone trial, were not found in a readable report.',
    'Child doses other than sacubitril/valsartan and ivabradine come from reviews and a treatment network, not from a US label for heart failure.',
    'The simulators for 12 weeks of drugs, 30 days at home and a year of decline are teaching models; only the quoted trial results are measured.',
  ],
};
