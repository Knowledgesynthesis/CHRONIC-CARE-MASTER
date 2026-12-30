import type { CaseFile, CaseStep, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// Reading numbers over time: real change or noise, numbers from home, targets, when to look again.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `nm-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `nm-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `nm-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
/** A case step. The first letter of a choice marks it: "+" correct, "-" not. */
const step = (prompt: string, rows: D[], choices: [string, string][]): CaseStep => ({
  prompt, ...(rows.length ? { data: rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) })) } : {}),
  choices: choices.map(([t, feedback]) => ({ text: t.slice(1), feedback, ...(t[0] === '+' ? { correct: true } : {}) })),
});
const K = (topic: string, n: number, title: string, setting: string, steps: CaseStep[], takeaway: string, src: string[]): CaseFile => ({ id: `case-${topic}-${n}`, topic, title, setting, steps, takeaway, src: src.map((s) => `nm-${s}`) });

const topics: Topic[] = [];
const questions: Question[] = [];
const flashcards: Flashcard[] = [];
const cases: CaseFile[] = [];

const sources: Source[] = [
  S('creat', 'Carobene A and others. Biological variation of serum creatinine (EuBIVAS). Clin Chem 2017', 2017, 'https://read.qxmd.com/read/28720681/the-eubivas-project-within-and-between-subject-biological-variation-data-for-serum-creatinine-using-enzymatic-and-alkaline-picrate-methods-and-implications-for-monitoring', 'abstract only'),
  S('westgard', 'Desirable biological variation database, 2014 update (Ricos and others)', 2014, 'https://www.westgard.com/clia-a-quality/quality-requirements/biodatabase1.html'),
  S('lipid', 'Biological variation of blood lipids: systematic review and meta-analysis. Clin Chim Acta 2019', 2019, 'https://discovery.dundee.ac.uk/ws/files/33935596/1_s2.0_S0009898119318649_main.pdf'),
  S('hb', 'Within-subject and between-subject biological variation of blood count values. Clin Chem Lab Med 2018', 2018, 'https://www.degruyterbrill.com/document/doi/10.1515/cclm-2017-1155/html'),
  S('a1cvar', 'Gough A and others. Within-subject variation of HbA1c: systematic review and meta-analysis. PLoS One 2023', 2023, 'https://doi.org/10.1371/journal.pone.0289085'),
  S('niddk', 'National Institute of Diabetes and Digestive and Kidney Diseases. The A1C test and diabetes', 2018, 'https://www.niddk.nih.gov/health-information/diagnostic-tests/a1c-test'),
  S('a1clab', 'HbA1c measurement: quality goals for laboratories. Clin Chim Acta 2013', 2013, 'https://doi.org/10.1016/j.cca.2012.12.026'),
  S('acr', 'Variability of the urine albumin-to-creatinine ratio in 826 people with type 2 diabetes', 2024, 'https://www.docwirenews.com/post/variability-of-uacr-in-patients-with-t2d', 'news summary of the paper'),
  S('kdigo', 'KDIGO 2024 guideline for chronic kidney disease: summary of recommendations and practice points', 2024, 'https://kdigo.org/wp-content/uploads/2026/05/KDIGO-2024-CKD-Guideline-Summary-Recommendations-and-Practice-Points.pdf'),
  S('barnett', 'Barnett AG and others. Regression to the mean: what it is and how to deal with it. Int J Epidemiol 2005', 2005, 'https://pubmed.ncbi.nlm.nih.gov/15333621/', 'abstract only'),
  S('morton', 'Morton V, Torgerson DJ. Effect of regression to the mean on decision making in health care. BMJ 2003', 2003, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1125994'),
  S('drift', 'Glasziou PP and others. Monitoring cholesterol levels: measurement error or true change? Ann Intern Med 2008', 2008, 'https://research.bond.edu.au/en/publications/monitoring-cholesterol-levels-measurement-error-or-true-change/', 'abstract only'),
  S('keenan', 'Keenan K and others. Long term monitoring in patients receiving treatment to lower blood pressure. BMJ 2009', 2009, 'https://jhanley.biostat.mcgill.ca/bios601/Surveys/Monitoring-BP.pdf'),
  S('merck', 'Merck Manual, professional edition. Testing: false positives when many tests are ordered', 2025, 'https://www.merckmanuals.com/professional/special-subjects/clinical-decision-making/testing'),
  S('phq', 'Lowe B and others. Monitoring depression treatment outcomes with the PHQ-9. Med Care 2004', 2004, 'https://doi.org/10.1097/00005650-200412000-00006', 'abstract only'),
  S('act', 'Schatz M and others. The minimally important difference of the Asthma Control Test. J Allergy Clin Immunol 2009', 2009, 'https://doi.org/10.1016/j.jaci.2009.06.053', 'abstract only'),
  S('height', 'Disorders of growth and stature. Review for pediatric trainees, Stony Brook copy', 2017, 'https://renaissance.stonybrookmedicine.edu/system/files/Disorders%20of%20Growth%20and%20Stature%20_0.pdf'),
  S('slope', 'Jongs N, Heerspink HJL. Pretrial eGFR decline as a risk criterion. Clin J Am Soc Nephrol 2025', 2025, 'https://doi.org/10.2215/CJN.0000000630'),
  S('diary', 'Stone AA and others. Paper diaries checked by hidden light sensors. BMJ 2002', 2002, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC111114'),
  S('kiddiary', 'Kamps AW and others. Peak flow diaries in childhood asthma are unreliable. Thorax 2001', 2001, 'https://thorax.bmj.com/content/56/3/180.abstract', 'abstract only'),
  S('bplog', 'Nordmann A and others. Reliability of patients measuring blood pressure at home. BMJ 1999', 1999, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC28268'),
  S('bpdiary', 'Cheng C and others. The reliability of patient self-reported blood pressures. J Clin Hypertens 2002', 2002, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8101804'),
  S('homebp', 'American Family Physician. Home blood pressure monitoring, September 2021', 2021, 'https://www.aafp.org/pubs/afp/issues/2021/0900/p237.html'),
  S('three', 'Bello NA and others. Number of measurements needed to obtain a reliable estimate of home blood pressure. J Am Heart Assoc 2018', 2018, 'https://doi.org/10.1161/JAHA.118.008658'),
  S('cuff', 'Ishigami J and others. Effects of cuff size on blood pressure readings: the Cuff(SZ) trial. JAMA Intern Med 2023', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10407761'),
  S('otc', 'US Food and Drug Administration. Self-monitoring blood glucose test systems for over-the-counter use: guidance 2020', 2020, 'https://collections.nlm.nih.gov/txt/nlm:nlmuid-9918232102906676-pdf', 'read in the National Library of Medicine copy'),
  S('scale', 'Yorkin M and others. Accuracy and consistency of weights provided by home bathroom scales. BMC Public Health 2013', 2013, 'https://doi.org/10.1186/1471-2458-13-1194'),
  S('wtalarm', 'Zhang J and others. Predicting hospitalization due to worsening heart failure using daily weight (TEN-HMS). Eur J Heart Fail 2009', 2009, 'https://doi.org/10.1093/eurjhf/hfp033', 'abstract only'),
  S('wtgain', 'Chaudhry SI and others. Patterns of weight change preceding hospitalization for heart failure. Circulation 2007', 2007, 'https://doi.org/10.1161/CIRCULATIONAHA.107.690768'),
  S('sjoding', 'Sjoding MW and others. Racial bias in pulse oximetry measurement. N Engl J Med 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7808260/'),
  S('poster', 'Starnes JR and others. Pulse oximetry and skin tone in children. N Engl J Med 2025', 2025, 'https://doi.org/10.1056/NEJMc2414937'),
  S('fdaox', 'US Food and Drug Administration. Proposed recommendations for pulse oximeters across skin tones, January 2025 (draft)', 2025, 'https://www.fda.gov/news-events/press-announcements/fda-proposes-updated-recommendations-help-improve-performance-pulse-oximeters-across-skin-tones'),
  S('oxuse', 'US Food and Drug Administration. Pulse oximeter basics', 2024, 'https://www.fda.gov/consumers/consumer-updates/pulse-oximeter-basics'),
  S('fdabp', 'US Food and Drug Administration. Do not use unauthorized devices for measuring blood pressure, September 2025', 2025, 'https://www.fda.gov/medical-devices/safety-communications/do-not-use-unauthorized-devices-measuring-blood-pressure-fda-safety-communication'),
  S('fdaglu', 'US Food and Drug Administration. Do not use smartwatches or smart rings to measure blood glucose, February 2024', 2024, 'https://www.fda.gov/medical-devices/safety-communications/do-not-use-smartwatches-or-smart-rings-measure-blood-glucose-levels-fda-safety-communication'),
  S('alarms', 'Giza S and others. Glucose alarm fatigue in children and adolescents with type 1 diabetes: narrative review. Children 2025', 2025, 'https://doi.org/10.3390/children12121668'),
  S('ttb-statin', 'Yourman LC and others. Time to benefit of statins for primary prevention in adults 50 to 75. JAMA Intern Med 2021', 2021, 'https://doi.org/10.1001/jamainternmed.2020.6084'),
  S('ttb-bp', 'Chen T and others. Time to clinical benefit of intensive blood pressure lowering in patients 60 and older. JAMA Intern Med 2022', 2022, 'https://archive.lstmed.ac.uk/20586/1/jamainternal_chen_2022_oi_220022_1656608369.28357.pdf'),
  S('ttb-bone', 'Deardorff WJ and others. Time to benefit of bisphosphonates in postmenopausal osteoporosis. JAMA Intern Med 2022', 2022, 'https://www.healio.com/news/womens-health-ob-gyn/20211122/bisphosphonate-therapy-may-prevent-fracture-in-postmenopausal-women-with-osteoporosis', 'news summary of the paper'),
  S('ttb-screen', 'Lee SJ and others. Time lag to benefit after screening for breast and colorectal cancer. BMJ 2013', 2013, 'https://www.doi.org/10.1136/BMJ.E8441'),
  S('ttb-a1c', 'Lee SJ, Eng C. Goals of glycemic control in frail older patients with diabetes. JAMA 2011', 2011, 'https://doi.org/10.1001/jama.2011.404'),
  S('life', 'National Center for Health Statistics. United States life tables, 2024. Natl Vital Stat Rep 2026', 2026, 'https://www.cdc.gov/nchs/data/nvsr/nvsr75/nvsr75-05.pdf'),
  S('accord', 'ACCORD Study Group. Effects of intensive glucose lowering in type 2 diabetes. N Engl J Med 2008', 2008, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4551392'),
  S('ada-old', 'American Diabetes Association. 13. Older adults: Standards of Care in Diabetes 2026', 2026, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690186'),
  S('nhanes', 'Lipska KJ and others. Potential overtreatment of diabetes in older adults with tight control. JAMA Intern Med 2015', 2015, 'https://www.eurekalert.org/news-releases/809298', 'press release'),
  S('currie', 'Currie CJ and others. Survival as a function of HbA1c in people with type 2 diabetes. Lancet 2010', 2010, 'https://orca.cardiff.ac.uk/id/eprint/18578/', 'abstract only'),
  S('accelerate', 'American College of Cardiology. ACCELERATE: evacetrapib in high-risk vascular disease, trial summary', 2016, 'https://www.acc.org/latest-in-cardiology/clinical-trials/2016/03/29/22/34/accelerate', 'summary of the trial'),
  S('thrive', 'HPS2-THRIVE. Extended-release niacin with laropiprant in high-risk patients. N Engl J Med 2014', 2014, 'https://www.ctsu.ox.ac.uk/publications/476138', 'abstract only'),
  S('choir', 'Singh AK and others. Correction of anemia with epoetin alfa in chronic kidney disease (CHOIR). N Engl J Med 2006', 2006, 'https://scholars.duke.edu/publication/759024', 'abstract only'),
  S('escape', 'ESCAPE Trial Group. Strict blood pressure control and progression of renal failure in children. N Engl J Med 2009', 2009, 'https://pubmed.ncbi.nlm.nih.gov/19846849/', 'abstract only'),
  S('lodestar', 'Hong SJ and others. Treat-to-target or high-intensity statin in coronary artery disease (LODESTAR). JAMA 2023', 2023, 'https://doi.org/10.1001/jama.2023.2487'),
  S('priorities', 'Tinetti ME and others. Patient priorities-aligned decision-making for older adults. JAMA Intern Med 2019', 2019, 'https://doi.org/10.1001/jamainternmed.2019.4235'),
  S('qpp', 'Centers for Medicare and Medicaid Services. Quality measure 001: glycemic status, 2025 specification', 2025, 'https://qpp.cms.gov/docs/QPP_quality_measure_specifications/Claims-Registry-Measures/2025_Measure_001_MedicarePartBClaims.pdf'),
  S('ispad', 'ISPAD Clinical Practice Consensus Guidelines 2024: glycemic targets', 2024, 'https://karger.com/hrp/article/97/6/546/918393'),
  S('ada-goal', 'American Diabetes Association. 6. Glycemic goals, hypoglycemia, and hyperglycemic crises: Standards of Care in Diabetes 2026', 2026, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690178'),
  S('wharf', 'Goldberg LR and others. Daily electronic home monitoring in advanced heart failure (WHARF). Am Heart J 2003', 2003, 'https://doi.org/10.1016/S0002-8703(03)00393-4', 'abstract only'),
  S('steady', 'StatPearls. Steady state concentration', 2024, 'https://www.statpearls.com/point-of-care/29472'),
  S('alberta', 'Alberta Health Services laboratory. Half-life and time to steady state of monitored drugs', 2024, 'https://www.albertahealthservices.ca/assets/wf/lab/if-lab-hp-cal-half-life-and-time-to-steady-state-ch2-24.pdf'),
  S('ucl', 'Patsalos PN and others. Therapeutic drug monitoring of antiepileptic drugs. Ther Drug Monit 2018', 2018, 'https://discovery.ucl.ac.uk/10049571/1/Patsalos%20Patsalos%20et%20al%202018-AED%20%20TDM-Manuscript-Revision%201-24_05_18-FINAL.pdf'),
  S('levo', 'Synthroid (levothyroxine) prescribing information, 2023', 2023, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/021116s027lbl.pdf'),
  S('ccjm', 'Cleveland Clinic Journal of Medicine, supplement 2016: what the A1c measures', 2016, 'https://www.ccjm.org/content/83/5_suppl_1/S4'),
  S('lipid26', 'University of Illinois Chicago, Drug Information Group. Key updates of the 2026 ACC/AHA dyslipidemia guideline', 2026, 'https://dig.pharmacy.uic.edu/faqs/2026-2/may-2026-faqs/what-are-key-updates-from-the-2026-acc-aha-aacvpr-abc-acpm-ada-ags-apha-aspc-nla-pcna-guideline-on-dyslipidemia-management/', 'summary of the guideline'),
  S('kerendia', 'Kerendia (finerenone) prescribing information, 2026', 2026, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/215341s011lbl.pdf'),
  S('birt', 'Birtwhistle RV and others. Follow-up of patients with treated hypertension every 3 or 6 months. BMJ 2004', 2004, 'https://www.bmj.com/content/328/7433/204.full'),
  S('effimodi', 'Wermeling PR and others. 3-monthly or 6-monthly monitoring of well-controlled type 2 diabetes (EFFIMODI). Diabetes Obes Metab 2014', 2014, 'https://doi.org/10.1111/dom.12288', 'abstract only'),
  S('warf', 'Schulman S and others. Warfarin dose assessment every 4 weeks versus every 12 weeks. Ann Intern Med 2011', 2011, 'https://experts.mcmaster.ca/scholarly-works/711232', 'abstract only'),
  S('overtest', 'McCoy RG and others. HbA1c overtesting and overtreatment among US adults with controlled type 2 diabetes. BMJ 2015', 2015, 'https://doi.org/10.1136/bmj.h6138'),
  S('text', 'Gurol-Urganci I and others. Mobile phone messaging reminders for attendance at healthcare appointments. Cochrane 2013', 2013, 'https://doi.org/10.1002/14651858.CD007458.pub3', 'abstract only'),
  S('winter', 'Tseng CL and others. Seasonal patterns in monthly hemoglobin A1c values. Am J Epidemiol 2005', 2005, 'https://scilit.com/publications/e84c5293569bd351b01d5bd7d78ab487', 'abstract only'),
  S('wintbp', 'American Heart Association newsroom. Cold weather may pose challenges to treating high blood pressure', 2023, 'https://newsroom.heart.org/news/cold-weather-may-pose-challenges-to-treating-high-blood-pressure', 'press release of a meeting abstract'),
];

/* ───────── 1. real change or noise ───────── */
topics.push({
  id: 'trend-noise', name: 'Real change or noise?', short: 'Real change', pillar: 'numbers', hue: 228, icon: 'Activity',
  oneLiner: 'Two results are never the same. Know how far chance alone can move a number before you change a life.',
  bigIdeas: [
    'Every result is the true value plus noise from the body, the sample and the machine.',
    'Each test has its own noise: 7% for A1c, 13% for creatinine, 60% for TSH.',
    'A very bad reading is followed by a better one, treated or not. That is regression to the mean.',
    'Two points always make a line. A trend needs at least three, and years more than tests.',
    'Before you act on a surprise: check the sample, repeat it alike, then decide.',
  ],
  tools: ['change-or-chance', 'regress', 'slope-lab'],
  facts: [
    F('Words you need', '- Analytic variation (CVa): the spread when a lab measures one sample again and again.\n- Within-person variation (CVi): the spread of your own values while you are well and unchanged.\n- Coefficient of variation (CV): the spread as a percent of the mean.\n- Reference change value (RCV): the smallest difference between two results that chance rarely explains.\n- Smallest change that matters: the smallest step a person can feel or a doctor should care about.', ['creat', 'westgard']),
    F('How the RCV works', 'Both results carry noise, so the noises add up. RCV = 2.77 x root(CVa squared + CVi squared). The 2.77 is 1.96 (95 in 100) times root 2 (two results). Inside the RCV, unchanged people produce such a pair 95 times in 100.', ['westgard', 'creat']),
    F('The limits for common tests', 'Worked from published spreads, in percent of the first result:\n- A1c 7 (7.0 can come back as 6.5 or 7.5)\n- Hemoglobin 8 (12.0: about 1 g/dL either way)\n- Creatinine 13\n- Potassium 14\n- LDL cholesterol 24 (100: from 76 to 124)\n- Ferritin 44\n- TSH 60\nScores have a line too: a PHQ-9 change under 5 points or an Asthma Control Test change under 3 means little to the person. See [[depression-course]] and [[asthma-control]].', ['westgard', 'creat', 'hb', 'lipid', 'a1cvar', 'phq', 'act']),
    F('Urine albumin is the noisiest', 'In 826 people with type 2 diabetes a second albumin-to-creatinine ratio fell anywhere between 0.26 and 3.78 times the first. One test before and one after finds a true 30% rise only half the time; two at each time find it 97% of the time. Fever, hard exercise and infection add more. Repeat before you label anyone.', ['acr']),
    F('A1c: steady, but not exact', 'The same tube of blood reported as 6.8% can read 6.4 to 7.2% on a repeat. Laboratories should hold their own spread under 2%. In healthy people the A1c varies by 1.7%, in people with diabetes by about 8% over time, because glucose itself moves. A step from 7.1 to 7.3% is no reason for a new drug.', ['niddk', 'a1clab', 'a1cvar']),
    F('eGFR: when to look twice', '- A change over 20% is more than expected noise: look for a cause.\n- After starting a drug that lowers filter pressure (ACE inhibitor, ARB, SGLT2 inhibitor), the line is a fall over 30%.\n- A doubling of the urine albumin ratio is more than noise.\n- Chronic means present for at least 3 months.', ['kdigo']),
    F('Regression to the mean', 'You call back the people with the worst reading. Part of that reading was a bad day, and the bad day does not return. So the group improves without any treatment. The effect grows with the noise of the test and with how extreme the pick was. In one bone density trial over 80% of the people who lost bone in year 1 gained bone in year 2 on the same treatment.', ['barnett', 'morton']),
    F('How to protect yourself from it', '- Average two or three readings before you start a treatment, and pick people on the average.\n- Do not judge a treatment by the change from the worst day.\n- Trust trials with a comparison group: both groups drift back, so the difference is the drug.', ['barnett', 'morton']),
    F('Checking too often finds noise', '- LDL on a stable statin drifts up by about 2% a year, while one test wobbles by 7 to 11%. It takes almost 4 years before the drift is larger than the noise.\n- Treated blood pressure that was 130 at baseline: at 6 months there are 6 false readings over 140 for each true one. At 33 months the two are about equal.', ['drift', 'keenan'], { varies: true }),
    F('Many tests, many false alarms', 'A normal range leaves out 5 of 100 healthy people. Order 12 separate tests on a healthy person and the chance of at least one abnormal result is 46%. With 20 it is 64%. Order a test for a question, not a panel for comfort.', ['merck']),
    F('Slope: how fast is it going?', 'Rate matters more than a single value. For an eGFR that truly falls by 3 a year, one test a year and 5% noise, the fall shows itself after about 3 years; with 10% noise it takes about 5 (worked). In a large trial, slopes over 6 months varied so widely that they said little. Draw all the values you can find, old ones too.', ['slope', 'creat']),
    F('Children: growth is the trend', 'Height velocity needs at least 3 months between two measurements, and a full year is best, because children grow faster in some seasons. Measure twice, same device, shoes off. In a fast-growing child normal ranges move as well: creatinine rises with muscle, so use the range for the age. More in [[growth-watch]].', ['height']),
    F('Same person, same way', 'Change of lab, method, unit, hour, fasting, posture or illness can look like disease. Before you compare: same lab, same unit (A1c 7.0% is 53 mmol/mol; creatinine 1.0 mg/dL is 88 micromol/L), same time of day, well both times. TSH is higher at night than by day.', ['westgard', 'creat']),
  ],
  traps: [
    'Raising a statin because LDL went from 68 to 79. Chance does that.',
    'Praising a new drug because the worst reading ever got better.',
    'Drawing a line through two points and telling someone when dialysis will come.',
    'Comparing results from two labs or two units without looking.',
    'Repeating a normal test every 3 months, then treating the one that lands outside.',
    'Calling every small change noise: potassium of 6.2 is urgent whatever its RCV.',
  ],
});
questions.push(
  Q('trend-noise', 1, 'A 54-year-old woman with stage 3 kidney disease feels well. Creatinine was 1.40 mg/dL in March and is 1.50 in June, same laboratory, no new medicine. What does this change most likely show?', ['Fast progression that calls for a kidney biopsy', 'A side effect of a medicine that she forgot to mention', 'Ordinary variation of the test and the body', 'Dehydration, which should be treated with extra fluids', 'A laboratory mistake that must be reported'], 2, 'The change is 7%, inside the 13% that chance alone explains for creatinine. A biopsy, fluids or a drug hunt would treat noise. Repeat at the usual date, and draw the values of the last years. A change of over 20% in eGFR would be a different matter.', ['creat', 'kdigo']),
  Q('trend-noise', 2, 'A clinic calls back the 100 people with the highest single blood pressure of the year and gives them a leaflet. Three months later the group average is 11 mm Hg lower. What explains most of the fall?', ['Regression to the mean', 'The leaflet changed how people eat', 'White-coat effect at the second visit', 'A cuff that lost its calibration', 'A real drug effect from earlier prescriptions'], 0, 'People were chosen for an extreme reading, and part of that reading was a bad day that does not come back. Without a comparison group the leaflet cannot take the credit. The white-coat effect would push the second visit up, not down.', ['barnett', 'morton']),
  Q('trend-noise', 3, 'A 10-year-old boy with type 1 diabetes has a urine albumin-to-creatinine ratio of 48 mg/g (normal under 30). The sample was taken the day after a soccer tournament. What is the best next step?', ['Start an ACE inhibitor today and recheck in a year', 'Tell the family that he has diabetic kidney disease', 'Order a kidney ultrasound and a 24-hour urine collection', 'Repeat with early morning samples when he is rested and well', 'Leave it alone, since children with diabetes do not get kidney disease'], 3, 'This ratio is the noisiest common test: a repeat can be a quarter of the first or nearly four times it, and hard exercise raises it. Only samples that stay raised over 3 months make the finding real. Starting a drug or giving a diagnosis on one sample treats noise, and ignoring it could miss early disease.', ['acr', 'kdigo']),
  Q('trend-noise', 4, 'A healthy 30-year-old asks for "every test there is". The panel has 20 independent tests, each with a normal range that covers 95% of healthy people. How likely is at least one abnormal result?', ['5%', 'About 20%', 'About 35%', 'About 64%', 'Almost 100%'], 3, 'The chance that all 20 are normal is 0.95 to the power of 20, or 36%. So 64% get at least one false alarm. The answer 5% is the chance for one test alone. Each alarm brings repeats, scans and worry.', ['merck']),
  Q('trend-noise', 5, 'A man on a stable statin had LDL values of 71, 66, 74 and now 82 mg/dL (all on the same dose). He takes his tablet every day. What do you do?', ['Double the statin dose, because the last LDL is well over 70 mg/dL', 'Keep the dose and test again at the usual yearly date', 'Add ezetimibe, because the trend is clearly upward', 'Test again next week, and each month until it settles', 'Stop the statin, because it has lost its effect'], 1, 'LDL moves by up to 24% by chance, and his values average 73. The true drift on a statin is about 2% a year, so monthly tests would find noise only. Doubling or adding a drug answers a single wobble. If he belonged to a group that needs a lower goal, the average, not the last value, would decide.', ['lipid', 'drift']),
  Q('trend-noise', 6, 'You plot three yearly eGFR values: 61, 57, 58. The fitted slope is -1.5 a year with a 95% band from about -6 to +3. What can you tell the patient?', ['The kidneys lose 1.5 points a year, so dialysis is decades away', 'The kidneys are improving, because the last value went up again', 'The points still fit a steady kidney; more years will tell', 'The test is useless, and a scan is needed instead', 'The loss is fast, because the band reaches -6'], 2, 'The band holds zero, so no change is still possible, and so is a fall of 5 a year. Picking the middle or either end says more than the data do. More years narrow the band faster than more tests in the same year.', ['slope', 'kdigo']),
  Q('trend-noise', 7, 'A 7-year-old girl was 118.0 cm in April and 118.2 cm in May, on two different devices. Her mother worries that she stopped growing. What is right?', ['Order growth hormone tests this week', 'Tell her that the bone age must be read first', 'Measure her again in one month on whichever device is free', 'Call it normal and stop measuring until puberty', 'Measure on one device at 3 months or more, best at 1 year'], 4, 'A child of 7 grows about half a centimeter a month, less than the error between two devices. Velocity needs at least 3 months, and a year evens out the seasons. Tests now would chase measuring error, and stopping would miss a real slowdown.', ['height']),
);
flashcards.push(...C('trend-noise', [
  ['Reference change value (RCV)', 'The smallest difference between two results that chance rarely explains: 2.77 x root(CVa squared + CVi squared), in percent.'],
  ['CVa and CVi', 'CVa: spread of the machine on one sample. CVi: spread within one unchanged person.'],
  ['RCV of A1c, creatinine, LDL, TSH', 'About 7%, 13%, 24% and 60%.'],
  ['Regression to the mean', 'People chosen for an extreme value score closer to average the next time, with or without treatment.'],
  ['How to shrink regression to the mean', 'Average several readings before you choose or treat; compare with a control group.'],
  ['eGFR change beyond expected noise', 'Over 20%. Over 30% after a drug that lowers filter pressure.'],
  ['Repeat urine albumin ratio: range', '0.26 to 3.78 times the first value.'],
  ['12 independent tests in a healthy person', '46% chance of at least one abnormal result. With 20 tests: 64%.'],
  ['LDL on a stable statin: drift against noise', 'Drift about 2% a year, noise 7 to 11%: almost 4 years until the drift shows.'],
  ['Smallest change that matters: PHQ-9 and ACT', '5 points and 3 points.'],
]));
cases.push(
  K('trend-noise', 1, 'The kidney that was failing on two points', 'Family practice, Dwayne, 58, hypertension, over four years', [
    step('Dwayne moved to your town. His eGFR is 58. His old record shows 66 one year ago, from another laboratory. He read online that he will need dialysis in 7 years. What do you say?', [['eGFR now', '58', 'low'], ['eGFR last year, other lab', '66'], ['Urine albumin ratio', '12 mg/g']], [
      ['-The math is right: 8 points lost in a year.', 'Two points from two laboratories cannot carry a forecast. The change is 12%, under the 20% line.'],
      ['+Two points are not a trend. Let us repeat it here in 3 months.', 'Right. The fall is within noise and lab difference, and chronic means at least 3 months.'],
      ['-Your kidneys are fine at this age, there is no need to check them again.', 'An eGFR of 58 does need a second look: if it stays under 60 for 3 months it is chronic kidney disease.'],
    ]),
    step('Three months later, same laboratory as last time. He feels well.', [['eGFR', '60'], ['Urine albumin ratio', '15 mg/g']], [
      ['-Repeat every month, so that we do not miss anything.', 'Monthly tests at this rate of change find noise and add worry.'],
      ['-Send him to a kidney specialist for the fall from 66.', 'No fast fall, no albumin: nothing a specialist would add now.'],
      ['+Yearly tests here, and collect the older values.', 'Yes. Old values cost nothing and add years to the line.'],
    ]),
    step('A year later the old records arrive. You now have 5 points: 68, 67, 66, 60, 59 over 4 years. The slope is -2.5 a year, with a band from about -4.5 to -0.5.', [['Slope', '-2.5 a year', 'low'], ['Pressure at home', '144/88', 'high']], [
      ['+The band leaves out zero. The fall is real and we should act.', 'Right. Slow, but real. Pressure is the lever you can move.'],
      ['-Still noise, since no single step was over 20%.', 'The 20% line judges two results. Five points together show what no pair can.'],
      ['-The last two values are nearly the same, so the loss has stopped now.', 'Two points again. The whole line counts.'],
    ]),
    step('You and Dwayne agree on a pressure plan that includes an ACE inhibitor. Three weeks after the start he is well.', [['eGFR', '51', 'low'], ['Change', '-14%'], ['Potassium', '4.8 mmol/L']], [
      ['-Stop the drug today: the kidney is being damaged.', 'The early dip comes from lower filter pressure, not from damage. Up to 30% is accepted.'],
      ['-Halve the dose and repeat every week until it is back at 59.', 'It will not go back to 59 on a drug that works this way, and it does not need to.'],
      ['+Go on. A dip under 30% is expected.', 'Right. Take this value as the new starting point for the line.'],
    ]),
    step('Two more years. Values since the drug: 51, 51, 50. He asks whether the tablets do anything.', [['Slope since the drug', '-0.5 a year'], ['Home pressure', '126/76']], [
      ['+It looks slower, though three points cannot prove it.', 'Honest and right. The trials of these drugs supply the proof that one person cannot.'],
      ['-Yes, the line proves that the tablets saved your kidneys.', 'Three points have a wide band, and a steep phase tends to be followed by a flatter one.'],
      ['-No, eGFR is lower than before you started, so they harmed you.', 'The step down came at once and then the line went flat. That is the expected shape.'],
    ]),
  ], 'Judge pairs with the 20% rule, and lines with years. Restart the line after a drug that causes a dip.', ['kdigo', 'creat', 'slope', 'barnett']),
  K('trend-noise', 2, 'Is Camila still growing?', 'Pediatric clinic, Camila, 8, over two years', [
    step('A school nurse measured Camila at 124.0 cm in September. In your clinic in October she is 123.4 cm. Her father fears that she is shrinking.', [['School, September', '124.0 cm, shoes on, wall tape'], ['Clinic, October', '123.4 cm, no shoes, stadiometer']], [
      ['-Order a bone age and thyroid tests.', 'Two devices, one pair of shoes. The difference is measuring, not growth.'],
      ['+Measure her twice now, and plot the clinic values only.', 'Yes: 123.4 and 123.5. That is the starting point.'],
      ['-Take the average of the school and clinic values as her true height.', 'Averaging does not cure a value with a fixed error, like shoes.'],
    ]),
    step('In November, 5 weeks later, she comes for a cold. The assistant measures her again: 123.6 cm. Her father multiplies: 2 cm a year.', [['Change', '+0.1 cm in 5 weeks']], [
      ['-Agree that 2 cm a year is far too slow and refer her to a specialist.', 'Five weeks is far too short: the error is larger than the growth.'],
      ['-Ask him to measure her every Sunday at home.', 'More readings at too short a distance give more noise and more worry.'],
      ['+Explain that velocity needs 3 months or more, best a year.', 'Right. Book the date now, so that it is not forgotten.'],
    ]),
    step('In October of the next year she is measured on the same stadiometer.', [['Height', '126.4 cm'], ['Velocity', '3.0 cm a year', 'low'], ['Percentile', '29th to 16th (WHO)']], [
      ['+Now it is real. Look for a cause.', 'A full year, same device, same season: 3 cm a year at 9 is slow, and she crosses percentiles.'],
      ['-Still noise: wait another year before doing anything.', 'The error of a good measurement is a few millimeters, not 2 to 3 cm.'],
      ['-Normal: she is still above the 3rd percentile.', 'A child can have a real disease at the 16th percentile. The change counts, not the place.'],
    ]),
    step('She is tired and constipated. Tests come back.', [['TSH', '64 mIU/L', 'high'], ['Free T4', '0.4 ng/dL', 'low']], [
      ['-Repeat the TSH in 6 months, because it varies by 60%.', 'A TSH of 64 is far outside any noise, and free T4 is low too.'],
      ['-Give growth hormone, since height is the complaint.', 'The thyroid explains it all. Replace what is missing.'],
      ['+Treat the underactive thyroid and plan the recheck.', 'Right. Two results point the same way, and she has the symptoms to match.'],
    ]),
    step('One year on treatment.', [['Height', '134.6 cm'], ['Velocity', '8.2 cm a year', 'high']], [
      ['-That is too fast for her age: lower the thyroid dose for it.', 'TSH sets the dose, not the velocity.'],
      ['+Catch-up growth. Keep plotting twice a year.', 'Yes. She climbs back toward her own line.'],
      ['-Stop plotting: the problem is solved.', 'Growth is the cheapest check on her treatment for years to come.'],
    ]),
  ], 'Growth is a slope. Give it one device and enough time, and then believe it.', ['height', 'levo']),
);

/* ───────── 2. numbers from home ───────── */
topics.push({
  id: 'home-numbers', name: 'Numbers from home', short: 'Home numbers', pillar: 'numbers', hue: 210, icon: 'Home',
  oneLiner: 'A home number is worth more than a clinic number, if the device fits, the log is honest and somebody reads it.',
  bigIdeas: [
    'First the device, then the habit, then the average, and only then the decision.',
    'A wrong device gives a wrong average, however often you repeat it.',
    'Logs filled in from memory look tidy. Real bodies are untidy.',
    'Oximeters read too high on dark skin: a calm number can hide a low one.',
    'Collect only what someone will read, by a date, with a plan for each result.',
  ],
  tools: ['log-doctor', 'oximeter-gap', 'how-many'],
  facts: [
    F('Words you need', '- Accuracy: how close the average is to the truth. A wrong cuff spoils it.\n- Precision: how close repeats are to each other. More readings improve it.\n- Bias: a fixed error in one direction. Averaging does not remove it.\n- Validated device: tested against a reference by a published protocol.\n- Alarm fatigue: so many alarms that people stop answering, or switch them off.', ['scale', 'cuff', 'alarms']),
    F('What each device gets wrong', '- Blood pressure cuff: a regular cuff on an extra-large arm reads 19.5 mm Hg too high, on a large arm 4.8 too high, on a small arm 3.6 too low.\n- Glucose meter for home use: 95 of 100 results within 15% of the laboratory, 99 within 20%.\n- Bathroom scale at 75 kg: digital off by 0.4 kg on average, dial by 1.0 kg.\n- Finger oximeter: reads too high on dark skin.\n- Peak flow meter: depends on effort; keep the same meter.', ['cuff', 'otc', 'scale', 'poster']),
    F('Not every gadget is a medical device', 'FDA warns against watches and rings that claim to measure glucose through the skin: none is authorized. It also warns against blood pressure watches and rings that were never authorized. A few cuffless pressure devices are cleared, so check the name in the FDA list. A sensor that sits under the skin and sends glucose to a watch is a different, real thing.', ['fdaglu', 'fdabp'], { updated: 'Updated 2025' }),
    F('How many readings?', '- Blood pressure: two readings in the morning and two in the evening, at least 3 days, best 7. Many teams drop day 1. In 316 adults 3 days were enough for a reliable average. Technique: [[bp-measure]].\n- Weight in heart failure: every morning, after the toilet, before breakfast.\n- Peak flow: morning and evening for 2 weeks when you need an answer, then stop.\n- Four times as many readings cut the chance error in half.', ['homebp', 'three']),
    F('A log you can use', '- Date, time, value, and one word about the day ("fever", "missed dose").\n- Name on it, one person per device memory.\n- Both ends of the day.\n- Values straight from the memory or a photo when it matters.\n- An average at the bottom and one question at the top.', ['homebp', 'bplog']),
    F('How honest are logs?', '- Paper diaries with hidden light sensors, 80 adults: people reported 90% of entries on time, the sensors showed 11%. Three in four people had a day with entries on which the binder was never opened.\n- An electronic diary with reminders reached 94%.\n- Home blood pressure: 73% of values were written down right. For 15% of people the average was off by more than 5 mm Hg.\n- People did not pick the low values: errors went both ways.', ['diary', 'bplog', 'bpdiary']),
    F('Children and diaries', 'In 40 children of 5 to 16 with asthma, families wrote down 96% of the peak flows; the meter had stored 77%. Correct entries fell from 56% to under half within weeks. Use a meter with a memory, ask for 2 weeks and not for a year, let the child do it with an adult next to them, and praise the honest gap.', ['kiddiary']),
    F('Oximeters hide low values on dark skin', '- Adults: when the screen showed 92 to 96%, the blood was under 88% in 11.7% of Black patients and in 3.6% of White patients in one hospital, and in 17.0 and 6.2% in 178 hospitals.\n- Children: in 320 people under 21 with an arterial sample, the screen read too high by 0.9 to 1.4 points on the lightest skin and by 2.4 to 3.7 on the darkest, depending on the brand. Hidden low values: 0 to 3% against 7 to 8%.\nA cutoff on the screen alone delays oxygen and treatment.', ['sjoding', 'poster'], { updated: 'Updated 2025' }),
    F('Using an oximeter at home', 'Warm hand, no nail polish or artificial nail, hand still below the heart, wait until the number stops changing, write it down. Know your own usual value on that finger and that device. A drop of 3 or more from it, or hard breathing at any number, needs a call. FDA proposed stricter tests across skin tones in January 2025; the text was still a draft in December 2026, and it leaves out clips sold for wellness.', ['oxuse', 'fdaox'], { updated: 'Updated 2025' }),
    F('Weight alarms: helpful and noisy', 'In the week before a heart failure admission a gain of over 2 to 5 lb went with 2.8 times the odds, over 5 to 10 lb with 4.5 times, over 10 lb with 7.7 times. But as an alarm, 3 lb in 1 day or 5 lb in 3 days caught only 58 to 65% of the bad weeks, with false alerts in over half. Pair the weight with symptoms. The plan itself: [[hf-follow-up]].', ['wtgain', 'wtalarm']),
    F('Alarms', 'Of children who gave up a glucose sensor, half named too many alarms. Turn on the few that change what you do now: urgent low, low, and one high alarm that starts above the usual peak. Set night and school alarms apart. Review them at every visit. An alarm nobody acts on should go.', ['alarms']),
    F('Three hundred readings on your desk', '- Do not read them one by one. Take the average, the spread and the share in range.\n- Look at the same hour across days, then at the days across the week.\n- Split at the event: before and after the new drug.\n- Pick one pattern and one change.\n- Tell the person what you did with the numbers, or they will stop sending them.\n- Agree who reads messages, how fast, and what to do at night. More in [[remote-care]].', ['homebp', 'wharf']),
    F('More data is not more health', 'Daily electronic reports of weight and symptoms in 280 people with advanced heart failure did not change hospital stays, the goal of the trial, though fewer people died in the monitored group. Data help when a named person acts on them. And data are private: ask before you share a log with a school, an app or a relative.', ['wharf'], { varies: true }),
  ],
  traps: [
    'Changing a dose on a log you did not check against the device memory.',
    'Averaging 28 readings from the wrong cuff.',
    'Telling a parent of a dark-skinned child that 93% is fine while the child works hard to breathe.',
    'Asking for daily numbers for ever. Ask for a week before the visit.',
    'Reading the last value and skipping the other 27.',
    'Blame for a gap in the log. It teaches people to fill gaps with made-up numbers.',
  ],
});
questions.push(
  Q('home-numbers', 1, 'A 62-year-old man brings a home pressure log: 130/80, 140/80, 130/80, 140/90, 130/80, 130/90, on 7 days. The monitor is validated and the cuff fits. What stands out?', ['Every value ends in zero: ask for the memory of the device', 'The spread is so small that the cuff must be too tight', 'The average is over 130, so a second drug is due today', 'The values are too few for a decision; ask for 6 months', 'The bottom number moves more than the top: a rhythm problem'], 0, 'A machine shows all ten last digits about equally often, so a log of zeros was rounded by hand. The memory gives the true values in a minute. A new drug on rounded numbers is a guess, and 7 days are plenty when they are read honestly.', ['bplog', 'homebp']),
  Q('home-numbers', 2, 'A 6-year-old Black girl with a chest infection breathes 44 times a minute with ribs pulling in. Her finger oximeter at home shows 93%. What do you tell the parents by phone?', ['93% is safe; call again if it falls under 90%', 'Take it again every hour and send the list tomorrow', 'She needs to be seen now, whatever the screen says', 'Try another finger, and stay home if it shows 95%', 'Warm her hand first and wait for the evening clinic'], 2, 'Hard breathing decides. On the darkest skin the screen reads 2.4 to 3.7 points too high in children, so her blood may be near 89 to 91%, or lower. A cutoff at 90% on the screen, an hourly list or a second finger would delay care.', ['poster', 'sjoding']),
  Q('home-numbers', 3, 'You want a home blood pressure average that you can trust for a decision. What do you ask for?', ['One reading whenever she feels stressed or has a headache', 'Three readings in a row on the morning of the clinic visit', 'One reading each evening for a month', 'Two in the morning and two in the evening for 3 to 7 days', 'One reading a week for half a year, at the pharmacy'], 3, 'Morning and evening pairs over at least 3 days, better 7, give a stable average that holds both ends of the day. Readings at stressful moments pick the high ones. A month of evenings leaves out the morning, and most people tire of it.', ['homebp', 'three']),
  Q('home-numbers', 4, 'Two scales: A shows 80.0, 80.1, 80.0 kg. B shows 77.6, 78.9, 78.0 kg. The true weight is 78.2 kg. Which statement is right?', ['A is accurate but not precise', 'B is precise but not accurate', 'A is precise but has a bias', 'Both are fine if you average ten readings', 'Neither can be used to follow changes'], 2, 'A repeats itself nicely around the wrong value: precise, with a bias of +1.8 kg. B scatters around the truth. Averaging helps B and never A. Still, A is good for following a change, as long as nobody switches scales.', ['scale']),
  Q('home-numbers', 5, 'A 13-year-old with type 1 diabetes has turned off all sensor alarms. "It beeps in class twenty times." The low alarm was set to 90 mg/dL, the high alarm to 160. What is best?', ['Tell her that alarms are a condition for keeping the sensor', 'Keep the few that need action now, and set them wider', 'Ask the teacher to keep the phone and answer the alarms', 'Leave all alarms off until she is 16 and more mature', 'Send every alarm to both parents at work instead'], 1, 'Too many alarms is what half of the children who gave up a sensor named. Alarms at 90 and 160 go off on an ordinary day. An urgent low, a low and one high alarm above her usual peak keep her safe and bearable. All off removes the protection, and moving the noise to a teacher or parent tires them out.', ['alarms']),
  Q('home-numbers', 6, 'A man of 70 with heart failure is told to call for a gain of 3 lb in 1 day or 5 lb in 3 days. What should his team know about this rule?', ['It finds nearly every decompensation, so weight alone is enough', 'It is useless, since weight never changes before an admission', 'It works best when the weight is taken in the evening', 'False alerts are rare, so each call needs a drug change', 'It misses about 4 in 10 bad weeks and often alarms for nothing'], 4, 'The two rules caught 58 and 65% of the episodes, with false alerts of 54 and 58%. Weight does rise in the week before many admissions, so it is worth having, together with breathlessness, swelling and sleep. An alert means a call and questions, not an automatic drug change.', ['wtalarm', 'wtgain']),
  Q('home-numbers', 7, 'A mother of a 9-year-old with asthma shows a perfect peak flow diary: 280 every morning and evening for 6 weeks. What is the most likely explanation, and the best answer?', ['Perfect control: step treatment down today', 'The meter is stuck: order lung function tests at once', 'The diary was filled in later: ask kindly, and shorten the task', 'The child blows without effort: repeat the training with her in clinic', 'The mother does not care: tell her why diaries matter'], 2, 'Real values scatter by 10 to 20 L/min. In one study families reported 96% of the readings and the meter had stored 77%. Six weeks twice a day is a lot; two weeks with a meter that remembers gives more. Stepping down on made-up numbers is risky, and blame makes the next diary worse.', ['kiddiary']),
);
flashcards.push(...C('home-numbers', [
  ['Bias', 'A fixed error in one direction. More readings do not remove it.'],
  ['Regular cuff on an extra-large arm', 'Reads about 19.5 mm Hg too high.'],
  ['Home glucose meter standard (FDA 2020)', '95% of results within 15% of the laboratory, 99% within 20%.'],
  ['Home pressure for a decision', '2 readings morning and evening, at least 3 days, best 7.'],
  ['Paper diary, reported against real', '90% reported, 11% real. Electronic with reminders: 94%.'],
  ['Clues of a made-up log', 'All zeros and fives, the same values day after day, no gaps, one pen.'],
  ['Hidden low oxygen, adults, screen 92 to 96%', '11.7% of Black and 3.6% of White patients (one hospital).'],
  ['Oximeter bias in children, darkest skin', 'Reads 2.4 to 3.7 points too high.'],
  ['Heart failure weight rule: how good?', '3 lb in 1 day or 5 lb in 3 days: catches 58 to 65%, false alerts 54 to 58%.'],
  ['Watch or ring that reads glucose through the skin', 'None is authorized by FDA. Do not dose by it.'],
]));
cases.push(
  K('home-numbers', 1, 'The sensor in the drawer', 'Diabetes clinic, Theo, 12, type 1 diabetes, over nine months', [
    step('Theo wore his sensor for a year. For the last month there are no data. A1c went from 7.1 to 8.0%.', [['A1c', '8.0%', 'high'], ['Sensor data', 'none for 31 days']], [
      ['-Go back to finger sticks for good: he had his chance.', 'You lose the best tool he has before you know why it stopped.'],
      ['+Ask what the worst thing about the sensor was.', 'He says: "It screams all day. In math everyone turns round."'],
      ['-Explain the long-term damage of high glucose again.', 'He knows. Fear did not fail, the alarms did.'],
    ]),
    step('The settings: low alarm at 90, high alarm at 150, rise alarm on, all at full volume day and night.', [['Alarms on the last day worn', '34', 'high']], [
      ['+Keep urgent low and low at 70; one high alarm at 250.', 'Right. Each alarm left asks for something he can do now.'],
      ['-Switch every alarm off, so that he will wear it.', 'The urgent low alarm protects him at night. Keep that one.'],
      ['-Keep them as they are and give the phone to his mother.', 'The noise moves to someone else, and she will stop answering too.'],
    ]),
    step('Two weeks later he wears it again. His mother sends a message at 11 pm on most days with the glucose curve and "is this OK?".', [['Messages in 2 weeks', '11'], ['Time in range', '58%']], [
      ['-Answer each one at night, since she is trying hard.', 'Nobody can keep that up, and she learns to need it.'],
      ['-Ask her to stop writing until the next visit in 3 months.', 'Too long after a restart. She needs a frame, not a door.'],
      ['+Agree one weekly look, and a number to call for urgent lows.', 'Yes. She knows when somebody reads and what to do in between.'],
    ]),
    step('The weekly look: 2,000 values. You open the overlay of 7 days.', [['Night', '110 to 140'], ['After school, 3 to 6 pm', '230 to 290', 'high'], ['Other hours', 'mostly in range']], [
      ['-Raise all insulin doses by 10%.', 'The night is fine already. He would go low at 3 am.'],
      ['+Ask what happens at 3 pm, and change only that.', 'A snack without insulin on the bus. One pattern, one change.'],
      ['-Ask for a food diary of all meals and snacks for a whole month.', 'The curve already shows where to look. Do not add work.'],
    ]),
    step('Six months later.', [['A1c', '7.2%'], ['Time in range', '69%'], ['Alarms a day', '4']], [
      ['-Tighten the alarms again, now that he copes.', 'That is how it broke the first time.'],
      ['-Remove the high alarm too, since he is doing well.', 'It is one of four and he acts on it. Leave it.'],
      ['+Leave the settings, and ask about alarms at each visit.', 'Right. Alarms belong on the list like doses.'],
    ]),
  ], 'Fewer alarms, one reader, one pattern, one change.', ['alarms', 'ispad']),
  K('home-numbers', 2, 'Denise and the calm number', 'Family practice, Denise, 63, Black, COPD and high blood pressure, over a year', [
    step('She sends a home log: 151, 148, 155, 149, 153, 150 systolic. In clinic she is 132. She uses the cuff that came with the machine.', [['Home average', '151 mm Hg', 'high'], ['Clinic', '132 mm Hg'], ['Upper arm', '44 cm']], [
      ['-Home values win: add a second drug today.', 'Not before you check the device. Her arm is far larger than a standard cuff allows.'],
      ['+Bring the machine and measure with both, side by side.', 'Yes. With her cuff 152, with the right one 133.'],
      ['-Clinic values win: tell her to stop measuring herself at home.', 'Home readings are the better guide once the cuff fits.'],
    ]),
    step('She gets the larger cuff and repeats the week.', [['Home average, 28 readings', '131/78']], [
      ['+Use this average, and store the cuff size in her chart.', 'Right. The next person who hands her a cuff will know.'],
      ['-Average both weeks: 141.', 'A wrong device spoils every average it enters.'],
      ['-Ask for daily readings for the whole year.', 'A week before each visit is enough.'],
    ]),
    step('In November she calls: more cough, thicker phlegm, breathless on the stairs. Her finger clip shows 92%. It usually shows 95%.', [['Oximeter', '92%', 'low'], ['Usual value', '95%']], [
      ['-92% is within the oxygen goal for COPD: carry on at home and rest.', 'The goal of 88 to 92% guides oxygen treatment. It does not say that a fall of 3 points is fine.'],
      ['-Wait for 88% on the clip, then call an ambulance.', 'On dark skin the clip reads too high. At 88% on the screen she may be far lower.'],
      ['+See her today: she is worse, and the clip may read high.', 'Right. Change from her own normal, plus symptoms.'],
    ]),
    step('In the clinic an arterial sample is taken with the clip on.', [['Clip', '92%'], ['Arterial saturation', '87%', 'low']], [
      ['+Treat the flare and write the 5-point gap in her chart.', 'Yes. The next reader needs to know what 92% means in her.'],
      ['-The blood sample must be venous: ignore it.', 'It fits her symptoms and the known bias. Do not explain it away.'],
      ['-Buy a more expensive clip and rely on that one.', 'The bias was found in two hospital brands. Price does not cure it.'],
    ]),
    step('In spring she is well again. She asks what she should measure from now on.', [['Clip when well', '95%'], ['Home pressure', '129/77']], [
      ['-Everything each day: pressure, oxygen, weight and peak flow in one book.', 'Four daily tasks for a stable year. Most logs die of that.'],
      ['-Nothing: numbers only made her anxious.', 'They found the wrong cuff and the November flare.'],
      ['+Pressure one week before visits; the clip only when unwell.', 'Right. Each number has a reason, a date and a reader.'],
    ]),
  ], 'Check the device, learn the person\'s own normal, and let symptoms overrule a calm screen.', ['cuff', 'sjoding', 'homebp']),
);

/* ───────── 3. whose target ───────── */
topics.push({
  id: 'targets', name: 'Whose target?', short: 'Targets', pillar: 'numbers', hue: 246, icon: 'Target',
  oneLiner: 'A target is a bet that a better number will give this person a better life, in time for it to matter.',
  bigIdeas: [
    'People want to live longer and better. A number is only a stand-in for that.',
    'The same number can be worth chasing in one group and harmful in another.',
    'Harm starts on day 1, benefit starts after years. Compare the wait with the years left.',
    'Tighter is not always better: the best goal sits where the next step costs more than it gives.',
    'Quality measures count clinics. Goals belong to people.',
  ],
  tools: ['time-to-benefit', 'goal-tradeoff', 'surrogate-trap'],
  facts: [
    F('Words you need', '- Outcome: something people feel or fear, like a stroke, a fracture or death.\n- Surrogate: a number that stands in for it, like LDL or A1c.\n- Target: the value of the number you aim at.\n- Treat to target: adjust until the number is reached. Fixed dose: give what the trial gave.\n- Time to benefit: how long a group must be treated until a set number of people have gained.\n- Overtreatment: treatment whose burden or harm is larger than its gain for this person.', ['ttb-statin', 'accord']),
    F('Time to benefit, five treatments', 'For 1 person in 100 to be spared:\n- Bisphosphonate, broken bone other than spine: 12.4 months (6.3 to 18.4), women after menopause with osteoporosis.\n- Statin, no heart disease yet, first event: 2.5 years (1.7 to 3.4).\n- Tighter systolic goal, age about 70: 34 months (23 to 60).\nFor 1 in 1,000: stool blood test 10.3 years, mammogram 10.7 years.\nTight glucose: about 8 years until vessel complications fall.', ['ttb-bone', 'ttb-statin', 'ttb-bp', 'ttb-screen', 'ttb-a1c']),
    F('Years left', 'US life table 2024, average years left (men, women):\n- 65: 18.4 and 20.8\n- 75: 11.6 and 13.2\n- 80: 8.6 and 9.9\n- 85: 6.1 and 7.1\n- 90: 4.2 and 4.9\nHealth moves this more than birthdays do: a fit person of 80 may outlive a frail one of 68. Time to benefit much shorter than the years left: offer it. About equal: a talk about what matters. Longer: do not start, and think about stopping. More in [[later-life]].', ['life', 'ttb-statin', 'ada-old'], { updated: 'Updated 2026' }),
    F('When tighter was worse: ACCORD', '10,251 adults with long-standing type 2 and high heart risk. Aiming at A1c under 6.0 (reached 6.4) against 7.0 to 7.9 (reached 7.5), stopped after 3.5 years:\n- Deaths 5.0 against 4.0 of 100, hazard ratio 1.22 (1.01 to 1.46).\n- Heart attack, stroke or heart death 6.9 against 7.2: no proven gain.\n- Low glucose needing medical help 10.5 against 3.5.\n- Gain of over 10 kg 27.8 against 14.1.', ['accord']),
    F('When tighter was better', '- DCCT, type 1 diabetes: A1c about 7 against 9% cut eye, kidney and nerve complications by 50 to 76%.\n- ESCAPE, 385 children of 3 to 18 with kidney disease: 24-hour mean pressure under the 50th percentile, against the 50th to 95th. After 5 years 29.9 against 41.7 of 100 had lost half their kidney function or reached kidney failure, hazard ratio 0.65 (0.44 to 0.94).\nYoung people have the years for the gain to arrive.', ['ada-goal', 'escape']),
    F('Better number, same or worse people', '- Evacetrapib: LDL 55 against 84 and HDL 104 against 46 mg/dL. Events 12.8 against 12.7%.\n- Niacin with laropiprant: HDL up 6, LDL down 10. Events 13.2 against 13.7%, not proven different, and more diabetes, infection and bleeding.\n- Epoetin to hemoglobin 13.5 against 11.3 in kidney disease: more deaths and heart events, hazard ratio 1.34 (1.03 to 1.74), and people felt no better.', ['accelerate', 'thrive', 'choir']),
    F('J-shaped curves', 'In UK records the death rate was lowest near A1c 7.5%. At 6.4% it was 1.5 times as high, at 10.5% 1.8 times. Such a curve is a warning, not proof: people who are ill, thin or eating little also have low numbers. Only trials like ACCORD show that the treatment itself does harm.', ['currie', 'accord'], { varies: true }),
    F('Overtreatment is common', 'In a US survey of people of 65 and over with diabetes, 62% had an A1c under 7. More than half of those took insulin or a sulfonylurea, the drugs that cause lows. Among people in very poor health, 60% were just as tight.', ['nhanes']),
    F('Goals for older adults with diabetes', '- Healthy, few illnesses: A1c under 7.0 to 7.5%.\n- Several illnesses or trouble with daily tasks: under 8.0%.\n- Very complex or end-stage illness: no A1c goal. Avoid lows and symptoms of high glucose.\nLoosening a goal is treatment, not giving up. Drugs and doses: [[glucose-goals]].', ['ada-old'], { varies: true }),
    F('Children: whose goal?', 'Children have the most years to gain and the least say. ISPAD 2024 asks for an A1c of 6.5% or under with a sensor and automated insulin, 7.0% without. A goal must fit the devices and the help a family has. Ask the child what they want to be able to do, set the number with them, and never call a value good or bad. Hand over the goal step by step: [[growing-up]].', ['ispad'], { varies: true, updated: 'Updated 2024' }),
    F('Chase the number or give the dose?', 'LODESTAR, 4,400 adults with coronary disease: adjusting the statin to LDL 50 to 70 did as well over 3 years as a fixed high dose (8.1 against 8.7% had an event). Titrate when response differs between people and the number is close to the harm, as in glucose or pressure. Give the trial dose when it does not.', ['lodestar']),
    F('Start from what matters', 'Ask: "What do you most want to do that your health makes hard?" and "Which part of your care bothers you most?" In 366 older adults with several illnesses, care built on those answers led to more medicines stopped (52 against 34%) and less burden from treatment. More in [[care-plan]].', ['priorities']),
    F('Quality measures are not goals', 'The 2025 Medicare measure counts a person of 18 to 75 as poorly controlled when A1c is over 9% or was not measured. It leaves out hospice, palliative care, and people of 66 and over with frailty and advanced illness. It was built to find neglect, not to push everyone under 7. A clinic can score well and still overtreat.', ['qpp'], { updated: 'Updated 2025' }),
  ],
  traps: [
    'One A1c goal for a man of 45 and a woman of 88.',
    'Starting a drug whose benefit comes in 8 years for someone who has 3.',
    'Reading "LDL down 35%" as "people did better".',
    'Stopping a statin at 80 only because of the birthday: a fit person may have 10 years.',
    'Keeping insulin or a sulfonylurea at an A1c of 6.2% in a frail person because the number looks good.',
    'Loosening a goal without telling the person why. It can feel like being given up.',
  ],
});
questions.push(
  Q('targets', 1, 'A woman of 87 with dementia, two falls and heart failure takes glipizide and basal insulin. Her A1c is 6.4%. Her daughter is proud of the number. What is best?', ['Praise it and continue, since under 6.5% protects her kidneys', 'Add a sensor with alarms and keep both drugs as they are', 'Aim at 7.0%, the goal for all adults with diabetes', 'Cut back the drugs that cause lows and explain why', 'Stop all diabetes care, since goals no longer apply at 87'], 3, 'She carries the risk of lows now, and the gain from tight glucose needs about 8 years. For very complex health the ADA gives no A1c goal: avoid lows and symptoms. One goal for all adults ignores her illness, a sensor treats the alarm and not the cause, and stopping all care could bring thirst and infections.', ['ada-old', 'ttb-a1c']),
  Q('targets', 2, 'The time to benefit of a statin for a first heart event is 2.5 years for 1 in 100 people treated. What does this mean?', ['The tablet has no effect on the arteries at all before 2.5 years are over', 'After 2.5 years one of 100 treated people has been spared an event', 'Each person gains 2.5 years of life from the drug', 'All 100 people must live 2.5 years to gain anything', 'The effect wears off after 2.5 years of treatment'], 1, 'It is the wait until a set absolute gain in a group. Smaller gains come sooner: 1 in 200 after 1.3 years. It says nothing about years of life won, and the gain goes on growing with time.', ['ttb-statin']),
  Q('targets', 3, 'A new drug lowers LDL from 84 to 55 mg/dL and doubles HDL. Before you use it, what do you want to know?', ['Whether LDL can be brought under 40 mg/dL with a higher dose of it', 'Whether the lipid change lasts for longer than one year', 'Whether people on it had fewer heart attacks, strokes or deaths', 'Whether the tablet is small and taken once a day', 'Whether HDL rises in women as much as in men'], 2, 'These are the lipid values of evacetrapib, and after 30 months events were 12.8 against 12.7%. A better number is a promise; the outcome trial shows whether it was kept. A larger or longer lipid effect would only make the promise louder.', ['accelerate']),
  Q('targets', 4, 'A boy of 9 with chronic kidney disease has a 24-hour mean pressure at the 80th percentile for his height. What did ESCAPE show for children like him?', ['Aiming under the 50th percentile slowed the loss of kidney function', 'Any value under the 95th percentile gives the same result', 'Tight pressure control stunted the growth of the children', 'Tight pressure control raised the death rate, as in ACCORD in adults', 'Pressure treatment helps only after dialysis has started'], 0, 'After 5 years 29.9 against 41.7 of 100 reached the kidney endpoint, hazard ratio 0.65. ACCORD tested glucose in older adults with high heart risk; its lesson does not carry over to pressure in a child. A target is valid for people like those in the trial.', ['escape', 'accord']),
  Q('targets', 5, 'Mr. Reyes, 79, plays tennis twice a week, takes no regular medicine, and has never had heart disease. His LDL is 155 mg/dL. "Am I too old for a statin?" What is the most accurate answer?', ['Yes: nobody over 75 should begin a statin', 'No: at 79 the risk of a heart attack is so high that everyone must take it', 'You will probably live to see the gain, though trials past 75 are few', 'Yes: the average man of 79 has less than 2 years left', 'Your LDL decides that, not your age or your health'], 2, 'An average man of 80 has 8.6 years left, and he is fitter than average, so 2.5 years to benefit fits easily. The honest gap is that the pooled trials were mostly in people of 50 to 75. That makes it a choice to share, not a rule in either direction.', ['ttb-statin', 'life']),
  Q('targets', 6, 'In a large cohort, people with an A1c of 6.4% died more often than those at 7.5%. What can you conclude?', ['A low A1c causes death, so every adult should now aim at 7.5%', 'The laboratory must have changed its method during the study', 'A1c has nothing to do with survival in type 2 diabetes', 'People at 6.4% should be given less treatment at once', 'Low values may mark illness; a trial must show what the goal does'], 4, 'Cohorts mix cause and effect: weight loss, cancer, kidney failure and anemia lower the A1c and raise the death rate. Drugs that cause lows may add harm, and ACCORD, a trial, supports caution with very tight goals. A curve alone cannot set a goal for one person.', ['currie', 'accord']),
  Q('targets', 7, 'Your clinic is told to raise its score on the measure "A1c over 9%". Which action helps patients most?', ['Move everyone under 7% before the end of the year', 'Find people over 9% or without any test, and call them', 'Add insulin for frail people of 80 and over with an A1c of 8%', 'Repeat tests until one falls under 9%', 'Remove patients with high values from the list'], 1, 'The measure counts an A1c over 9% and a missing result alike, because both signal lost care. People at 7.5 or 8% are not what it is about, and pushing frail people down brings lows. Repeating until it looks good uses noise to please a spreadsheet.', ['qpp', 'ada-old']),
);
flashcards.push(...C('targets', [
  ['Surrogate', 'A number that stands in for an outcome people care about, such as LDL for heart attacks.'],
  ['Time to benefit', 'How long a group must be treated until a set number of people, such as 1 in 100, have gained.'],
  ['Time to benefit: statin, primary prevention', '2.5 years for 1 in 100 spared an event (1.7 to 3.4).'],
  ['Time to benefit: tight glucose', 'About 8 years for vessel complications.'],
  ['Time to benefit: mammogram, stool blood test', 'About 10 years for 1 death in 1,000 spared.'],
  ['Average years left at 80, US 2024', 'Men 8.6, women 9.9.'],
  ['ACCORD in one line', 'A1c 6.4 against 7.5%: more deaths (5.0 against 4.0%), three times the severe lows, no proven heart gain.'],
  ['ESCAPE in one line', 'Children with kidney disease: pressure under the 50th percentile cut the kidney endpoint from 41.7 to 29.9%.'],
  ['A1c goal, very complex older adult', 'None. Avoid lows and symptoms of high glucose.'],
  ['Medicare measure 001', 'Age 18 to 75: A1c over 9% or no result counts as poor. A net for neglect, not a goal.'],
]));
cases.push(
  K('targets', 1, 'The perfect A1c', 'Family practice, Stan, 82, type 2 diabetes for 25 years, over eighteen months', [
    step('Stan lives with his wife. He takes metformin, glipizide and 24 units of basal insulin. He feels shaky before lunch about twice a week.', [['A1c', '6.3%'], ['eGFR', '41', 'low'], ['Falls this year', '1', 'high']], [
      ['-Excellent control: same plan, see you in 6 months.', 'The number is excellent, the man is shaky twice a week. Those are lows.'],
      ['+Tell him the number is too low for him, and why.', 'Right. He risks a fall and a broken hip now, for a gain that takes 8 years.'],
      ['-Tell him to eat more before lunch and change nothing.', 'That feeds the drug instead of the man.'],
    ]),
    step('He is upset: "For 25 years you told me lower is better. Have you given up on me?"', [], [
      ['-Well, at your age the sugar does not really matter any more, so relax.', 'That is what he feared to hear. It matters: the goal has changed.'],
      ['-The guideline says 8, so we have to do that.', 'A rule is not a reason. He asked about himself.'],
      ['+The danger has changed. What do you most want to keep doing?', '"Drive my wife to church." Lows can take his license and his hip.'],
    ]),
    step('You agree on a goal of 7.5 to 8.0%. What goes first?', [['Glucose before lunch', '58 to 75', 'low'], ['Glucose on waking', '105 to 130']], [
      ['+Stop the glipizide.', 'Right. It peaks before lunch and lingers when the kidneys are weak.'],
      ['-Stop the metformin.', 'It does not cause lows. At an eGFR of 41 the dose is reviewed, but it is not the culprit.'],
      ['-Stop everything at once and see.', 'His insulin has a job. One change at a time shows what helped.'],
    ]),
    step('Three months later.', [['A1c', '7.4%'], ['Shaky spells', 'none'], ['Glucose on waking', '110 to 140']], [
      ['-Put the glipizide back at half the dose, since A1c rose by 1.1 points.', 'That was the plan. It rose to where you wanted it.'],
      ['+On goal. Keep it, and lower insulin if waking values fall.', 'Right. Tell him that 7.4 is the new good.'],
      ['-Aim for 6.8 as a compromise.', 'No trial offers him a gain from it, and the lows would be back.'],
    ]),
    step('A year on he has lost 9 kg after two hospital stays for heart failure and needs help to dress.', [['A1c', '6.9%'], ['Weight', '-9 kg', 'low'], ['Insulin', '18 units']], [
      ['-A1c is good again without the glipizide: no change is needed.', 'It fell because he eats less. The same insulin now does more.'],
      ['-Add a sensor and chase 7.0% precisely.', 'More work, no more life. He asked for less.'],
      ['+Lower the insulin, drop the A1c goal, avoid symptoms.', 'Yes. Comfort, no lows, no thirst: this is the goal for very complex health.'],
    ]),
  ], 'The goal moves with the person. Say why before you move it.', ['ada-old', 'ttb-a1c', 'accord']),
  K('targets', 2, 'Amara wants to dance', 'Kidney clinic, Amara, 9, small kidneys since birth, over three years', [
    step('Amara feels well. Her clinic pressure is at the 88th percentile. The 24-hour monitor comes back.', [['24-hour mean pressure', '82nd percentile', 'high'], ['eGFR', '46', 'low'], ['Goal in ESCAPE', 'under the 50th']], [
      ['-Normal is under the 95th percentile, so all is fine.', 'For a healthy child. For her kidneys the trial supports a lower goal.'],
      ['+Explain why her goal is lower than for her friends.', 'Right. 12 fewer of 100 children lost their kidneys over 5 years.'],
      ['-Wait until she has headaches or a nosebleed.', 'High pressure in children is silent.'],
    ]),
    step('Her mother asks: "She has no complaints. Why give a healthy looking child tablets?"', [], [
      ['-Because the percentile on the monitor is too high for the kidney guideline.', 'A percentile means nothing to her. Say what it is for.'],
      ['-Because she will need dialysis soon without them.', 'Not true for each child, and fear is a poor start for years of tablets.'],
      ['+To keep her own kidneys for more years. Here are 100 children.', 'Yes. Show 42 and 30 figures. It is a real gain, and not a promise.'],
    ]),
    step('Treatment has started. Six months later.', [['Clinic pressure', '60th percentile'], ['24-hour mean', '47th percentile'], ['Dizzy at ballet', 'often', 'high']], [
      ['-Goal reached: dizziness is a small price to pay.', 'She will pay it by dropping ballet or the tablets.'],
      ['+Keep the goal, change the timing, check salt and water.', 'Right. She dances at 5 pm and took the tablet at 4 pm. Kidneys like hers lose salt.'],
      ['-Give up the goal and accept the 80th percentile.', 'Too early. Try what is easy to change first.'],
    ]),
    step('At 11 she hides tablets under her mattress. Her mother is furious.', [['24-hour mean', '78th percentile', 'high']], [
      ['+Ask Amara alone what is hard about it.', '"Mom calls me sick in front of everyone." Now you can work.'],
      ['-Show her pictures of children on dialysis.', 'Fear drives the tablets deeper under the mattress.'],
      ['-Have her mother watch every swallow until she is 18.', 'It works for a week. At 18 she would start from zero.'],
    ]),
    step('She now takes the tablet herself after brushing her teeth. She is 12.', [['24-hour mean', '49th percentile'], ['eGFR', '43', 'low'], ['Change in 3 years', '-3']], [
      ['-The eGFR fell, so the goal did not work.', 'One a year is slow. Without a twin you cannot see what was avoided.'],
      ['-Loosen the goal for a year as a reward for all her good work so far.', 'The kidneys do not take rewards. Reward her with a say in her care.'],
      ['+Keep it: yearly 24-hour monitor, clinic every 3 to 6 months.', 'Right. She has decades for this gain to grow.'],
    ]),
  ], 'In a child with many years ahead a tight goal can pay. It has to fit into her day to be reached.', ['escape', 'kdigo']),
);

/* ───────── 4. when to look again ───────── */
topics.push({
  id: 'recheck-when', name: 'When to look again', short: 'Rechecks', pillar: 'numbers', hue: 190, icon: 'Calendar',
  oneLiner: 'Too early shows the old dose, too late hides the harm. Every test has a right week.',
  bigIdeas: [
    'Three questions set the date: how fast can it change, how bad if missed, will the answer change care?',
    'After a dose change, wait about 5 half-lives, plus the time the body needs to answer.',
    'Safety checks come early, effect checks come late. Do not mix them up.',
    'Stable people need fewer visits than habit gives them.',
    'Children change faster than adults: they outgrow doses, goals and intervals.',
    'A date that nobody booked does not exist.',
  ],
  tools: ['steady-state', 'recheck-map', 'bundle-year'],
  facts: [
    F('Words you need', '- Half-life: the time in which the drug level falls by half.\n- Steady state: as much goes in as goes out, so the level stops climbing.\n- Trough: the lowest level, just before the next dose.\n- Safety check: looks for harm (potassium, creatinine). Effect check: looks for success (A1c, LDL).\n- Interval: the time until the next look when nothing has changed.', ['steady', 'ucl']),
    F('Steady state in numbers', 'After 1, 2, 3, 4 and 5 half-lives the level has gone 50, 75, 88, 94 and 97% of the way. The same holds after a dose change and after a stop. The size of the dose does not matter, only the half-life. Weak kidneys or a weak liver stretch it.', ['steady', 'alberta']),
    F('Half-lives worth knowing', '- Levothyroxine: 6 to 7 days.\n- Digoxin: 30 to 45 hours.\n- Phenobarbital: 2 to 6 days.\n- Tacrolimus: 12 to 30 hours.\n- Carbamazepine: 8 to 20 hours.\n- Valproate: 12 to 16 hours, in children 8 to 13.\n- Levetiracetam: 6 to 8 hours, in children 5 to 6.\nTake epilepsy drug levels before the morning dose. What to do with a level: [[drug-monitoring]].', ['alberta', 'ucl', 'levo']),
    F('After a change: thyroid and glucose', '- TSH in adults: 6 to 8 weeks after each dose change. When stable: every 6 to 12 months.\n- A1c: about 3 months. Half of it comes from the last month, so an earlier test shows a mix of old and new. Between tests, use meter or sensor values.', ['levo', 'ccjm', 'ada-goal']),
    F('After a change: kidneys and potassium', '- ACE inhibitor or ARB, start or step: creatinine and potassium in 2 to 4 weeks. Go on unless creatinine rises by more than 30%. Go earlier in someone frail, dry or close to the potassium limit.\n- Finerenone: potassium and eGFR 4 weeks after the start and after each dose change.', ['kdigo', 'kerendia'], { varies: true }),
    F('After a change: lipids', 'A lipid panel 4 to 12 weeks after the start or a change, then every 6 to 12 months under the 2026 ACC/AHA guideline. The first test mostly answers one question: was the prescription filled and taken?', ['lipid26'], { varies: true, updated: 'Updated 2026' }),
    F('Babies on levothyroxine', 'Congenital hypothyroidism cannot wait 6 to 8 weeks. TSH and free T4 at 2 and 4 weeks after the start, 2 weeks after any change of dose, then every 3 to 12 months until growth is complete. The brain is growing, and the dose is outgrown within months.', ['levo']),
    F('Stable: how long is safe?', '- Treated hypertension at goal, 609 people, 3 years: visits every 6 months did as well as every 3. About 20% were out of control in both groups.\n- Stable warfarin: checks every 12 weeks were as good as every 4 (time in range 71.6 and 74.1%), with fewer dose changes.\n- A1c at goal: at least twice a year.\n- EFFIMODI, 2,215 adults with well-controlled type 2 not on insulin: 69.5% (every 3 months) and 69.8% (every 6) still controlled at 18 months. The interval ran from -6.2 to +6.7 points, wider than the 5 the trial had set as equal: reassuring, not strict proof.', ['birt', 'warf', 'ada-goal', 'effimodi'], { varies: true }),
    F('Too many tests do harm', 'Of 31,545 US adults with stable type 2, 55% had 3 or 4 A1c tests a year and 6% had 5 or more. Those tested most were more often given extra drugs (odds ratio 1.35, 1.22 to 1.50), with an average A1c of 6.2%. A test you did not need can bring a treatment you did not need.', ['overtest']),
    F('Children: shorter intervals', '- Type 1 diabetes: clinic and A1c about every 3 months.\n- Chronic kidney disease: office pressure every 3 to 6 months, 24-hour monitor once a year.\n- Doses by weight: check the dose at every visit. A child of 5 gains about 2 kg a year, so a dose per kg slides by 10% without a change on paper.', ['ispad', 'kdigo'], { varies: true }),
    F('Seasons', 'In 285,705 US veterans the A1c was 0.22 points higher in winter than in summer. In 60,676 adults systolic pressure was up to 1.7 mm Hg higher in winter. Too little to change a treatment, enough to spoil a comparison: compare January with January.', ['winter', 'wintbp']),
    F('Bundle the visits', 'List every check with its interval. Put the shortest interval on the calendar first, hang the others on it, add the flu shot in fall and the school forms in summer. Draw the blood one week before the visit, so that the visit is about the result. A person with four conditions rarely needs four sets of trips.', ['birt', 'ada-goal']),
    F('When a check is missed', 'Text reminders raised attendance from 67.8 to 78.6% (risk ratio 1.14, 1.03 to 1.26), about as well as phone calls. Book the date before the person leaves. Keep a list of safety checks that are overdue, and call those people first: high potassium before high LDL. Ask what got in the way: work, a bus, a child, the cost.', ['text']),
  ],
  traps: [
    'TSH at 2 weeks in an adult, then a second dose step on a value that was still moving.',
    'An A1c 4 weeks after a new drug, read as failure.',
    'Forgetting the potassium after an ACE inhibitor, but never the yearly LDL.',
    'Adult intervals for a baby.',
    'Three-month visits for a stable person because the calendar offers them.',
    'A drug level taken at noon and compared with a trough.',
  ],
});
questions.push(
  Q('recheck-when', 1, 'A drug has a half-life of 4 days. The dose was raised today. When is the level close to its new steady state?', ['Tomorrow, after the second larger dose', 'After 4 days, one half-life', 'After about 8 days', 'After about 20 days', 'After 3 months at the earliest'], 3, 'Five half-lives are 20 days, when the level is 97% of the way. After 4 days it is halfway and after 8 days at 75%, so an early sample reads low and invites a second increase.', ['steady']),
  Q('recheck-when', 2, 'A 44-year-old woman had her levothyroxine raised three weeks ago. TSH was 9.8 and is now 7.1 mIU/L. She feels a little better. What is best?', ['Raise the dose again, since TSH is still high', 'Keep the dose and test at 6 to 8 weeks', 'Lower the dose, since it is working too fast', 'Test every week until TSH is normal', 'Add liothyronine to speed up the effect'], 1, 'The drug needs about 5 weeks to settle and the pituitary lags behind, so the TSH is still falling. A second step now could overshoot in a month. Weekly tests show the same moving target, and TSH varies by up to 60% on its own.', ['levo', 'westgard']),
  Q('recheck-when', 3, 'A 3-week-old boy with congenital hypothyroidism started levothyroxine at 10 days of age. When are TSH and free T4 due?', ['At 2 and 4 weeks after the start', 'At 6 to 8 weeks, as in adults', 'At 6 months, with the vaccines', 'Only if he feeds poorly or sleeps a lot', 'At his first birthday'], 0, 'The label asks for tests at 2 and 4 weeks, 2 weeks after each change, then every 3 to 12 months. Adult timing would leave the brain with too little hormone at its fastest growth. Symptoms in babies are late and vague.', ['levo']),
  Q('recheck-when', 4, 'A man of 60 started lisinopril three weeks ago. Creatinine went from 1.10 to 1.30 mg/dL, potassium is 4.7 mmol/L, and he feels well. What do you do?', ['Stop lisinopril and record an allergy', 'Send him to the emergency department', 'Go on, and look again at the planned date', 'Halve the dose and repeat tomorrow', 'Order an ultrasound of the kidney arteries'], 2, 'The rise is 18%, under the 30% line, and potassium is fine. The early rise shows lower filter pressure, which is how the drug protects. Stopping would take the benefit away; an ultrasound belongs to a rise over 30% or a pressure that will not come down.', ['kdigo']),
  Q('recheck-when', 5, 'A 66-year-old man has had home pressures around 128/76 for two years on the same tablets. He loses half a day of work for each visit every 3 months. What does the evidence support?', ['Monthly visits, since stable people are at risk of a relapse', 'Keeping 3 months: longer intervals led to more strokes', 'No visits at all as long as he feels well', 'A visit every 2 years, with pharmacy readings', 'Visits every 6 months, with home readings in between'], 4, 'In 609 people over 3 years control was the same with visits every 6 months and every 3. That trial did not count strokes, and nobody tested 2 years. He still needs refills, a yearly kidney test and a number to call when readings climb.', ['birt']),
  Q('recheck-when', 6, 'A woman began a new diabetes drug five weeks ago. A1c was 8.6% and is now 8.1%. Morning glucose fell from 185 to 125 mg/dL. How do you read this?', ['The drug has failed, so change it today', 'The meter must be wrong, since the A1c is still over 8%', 'The drug works; the A1c still holds weeks from before', 'The A1c is noise and cannot be used at all', 'The dose is too high and must be cut'], 2, 'Half of the A1c reflects the last month and the rest reaches back before the drug. The glucose shows today. Test the A1c again at 3 months. Changing drugs now would drop one that works.', ['ccjm', 'ada-goal']),
  Q('recheck-when', 7, 'Four checks were missed this month. Whom do you call first?', ['A man of 50 on a statin after a stent whose yearly LDL is 3 weeks late', 'A woman of 76 on finerenone whose first potassium is 2 weeks late', 'A boy of 14 whose yearly eye check is a month late', 'A woman of 40 whose stable TSH is a month late', 'A man of 68 whose pressure visit at goal is 2 weeks late'], 1, 'How fast can it change, and how bad if missed: potassium can climb within weeks, gives no warning and can stop the heart. The others change over months to years. They need a new date too, only not today.', ['kerendia', 'kdigo']),
);
flashcards.push(...C('recheck-when', [
  ['Three questions for every interval', 'How fast can it change? How bad is it if missed? Will the answer change care?'],
  ['Steady state', 'Reached after about 5 half-lives (97%). After 4: 93.75%.'],
  ['TSH after a dose change: adult and baby', 'Adult 6 to 8 weeks. Congenital hypothyroidism 2 weeks.'],
  ['A1c after a change', 'About 3 months. Half of it reflects the last month.'],
  ['ACE inhibitor or ARB: first blood test', 'Creatinine and potassium in 2 to 4 weeks. Accept a creatinine rise up to 30%.'],
  ['Lipids after a start or change', '4 to 12 weeks, then every 6 to 12 months (ACC/AHA 2026).'],
  ['Finerenone: potassium and eGFR', '4 weeks after the start and after each dose change.'],
  ['Stable treated hypertension', 'Every 6 months did as well as every 3 (609 people, 3 years).'],
  ['Winter and the A1c', 'About 0.2 points higher than in summer.'],
  ['Text reminders', 'Attendance 78.6 against 67.8% without.'],
]));
cases.push(
  K('recheck-when', 1, 'Zoe and the two-week rule', 'Pediatric clinic, Zoe, congenital hypothyroidism, from birth to 3 years', [
    step('The newborn screen was positive. Zoe started levothyroxine on day 9. Her parents ask when the next blood test is. The adult clinic told her aunt "in 2 months".', [['TSH on day 8', '180 mIU/L', 'high'], ['Free T4', '0.4 ng/dL', 'low']], [
      ['-In 6 to 8 weeks, when the drug has reached its steady level.', 'Adult timing. Two months of doubt is too long for a growing brain.'],
      ['-In 6 months, unless she sleeps too much.', 'Babies with too little hormone are often just "good, quiet babies".'],
      ['+2 weeks after the start, and again at 4 weeks.', 'Right. Book both dates now.'],
    ]),
    step('At 2 weeks free T4 is in the upper half of normal. TSH is still raised.', [['Free T4', '1.9 ng/dL'], ['TSH', '22 mIU/L', 'high']], [
      ['+Good course: keep the dose and test at 4 weeks.', 'Yes. Free T4 answers first, TSH lags behind.'],
      ['-Double the dose today, because TSH is still far over 5.', 'TSH is falling from 180. Doubling on a lagging value overshoots.'],
      ['-Stop testing, since T4 is normal.', 'The dose will be outgrown within weeks.'],
    ]),
    step('At 5 months she has doubled her weight. She feeds well.', [['TSH', '11 mIU/L', 'high'], ['Free T4', '1.1 ng/dL'], ['Dose per kg', 'down by half', 'low']], [
      ['-Blame a missed dose and look again in 3 months.', 'Ask about doses and soy or iron, but the growth explains it.'],
      ['+Raise the dose, and test again in 2 weeks.', 'Right. She outgrew it. Each change starts the 2-week clock again.'],
      ['-Raise the dose, and test again in 8 weeks.', 'The right step with the wrong date.'],
    ]),
    step('At 14 months all is stable. Visits need a 3-hour bus ride.', [['TSH', '2.4 mIU/L'], ['Development', 'on track']], [
      ['-Keep testing every 2 weeks to be safe.', 'That rule is for after a change. She is stable.'],
      ['-No more tests until she starts school.', 'She doubles her weight again by then. Too long.'],
      ['+Every 3 months with her vaccine visits, blood drawn nearby.', 'Yes. Same safety, fewer rides.'],
    ]),
    step('At 3 years her parents ask whether she needs the tablet for life. The thyroid was in its normal place.', [['TSH', '2.1 mIU/L'], ['Dose per kg', 'low for her age']], [
      ['+Plan a supervised trial off, with blood tests on set dates.', 'Right. After 3 the brain is safer, and some children no longer need it. The plan is made with the endocrine team.'],
      ['-Stop it today and come back if she is tired.', 'No test date, no safety net.'],
      ['-Yes, always, there is no need to ask again.', 'Some cases pass. She deserves the question.'],
    ]),
  ], 'Fast growth, short intervals. Each dose change sets the clock back to 2 weeks.', ['levo']),
  K('recheck-when', 2, 'Fourteen appointments', 'Family practice, Teresa, 59, cleaner, over a year', [
    step('Teresa had a heart stent, has diabetes, an underactive thyroid and early kidney disease. Last year she had 14 visits and missed 5. Today you start lisinopril, raise levothyroxine and start a statin.', [['Potassium', '4.9 mmol/L'], ['TSH', '8.4 mIU/L', 'high'], ['LDL', '141 mg/dL', 'high']], [
      ['-See her in 2 weeks for all tests, to be fast.', 'Potassium is fair at 2 weeks. TSH and LDL would show old news.'],
      ['+Potassium and creatinine at 2 weeks, all the rest at 8.', 'Right. One early safety check, one late effect check: two trips for three drugs.'],
      ['-See her in 3 months for all tests, to spare her trips.', 'Potassium of 4.9 with weak kidneys cannot wait 3 months.'],
    ]),
    step('She misses the 2-week test.', [['Days late', '6', 'high']], [
      ['-Wait: she will come to the 8-week visit anyway.', 'This is the one check that guards against a silent danger.'],
      ['-Send a letter that the lisinopril will be stopped.', 'A threat by mail arrives late and helps nobody.'],
      ['+Call today and ask what got in the way.', '"The lab closes at 4. I finish at 5." The hospital lab opens at 6:30 am.'],
    ]),
    step('The result comes the next day.', [['Potassium', '5.3 mmol/L', 'high'], ['Creatinine', '1.2, was 1.1']], [
      ['+Check diet, salt substitute and pain tablets; repeat in 1 week.', 'Yes. She used a potassium salt and ibuprofen. Both stop.'],
      ['-Ignore it: within 14% of the last value, so it is noise.', 'It may be noise, but the direction is dangerous and expected. Safety beats statistics.'],
      ['-Stop lisinopril for good.', 'Too soon. Take away the other causes first.'],
    ]),
    step('Potassium is back at 4.7. At 8 weeks the other results are in.', [['TSH', '2.9 mIU/L'], ['LDL', '66 mg/dL'], ['A1c', '7.1%']], [
      ['-Repeat all of it in 6 weeks to be sure it will hold.', 'Each has reached its goal at the right time. Believe it.'],
      ['+Good. Now plan the stable year on one page.', 'Right. Effect is shown, now the intervals can stretch.'],
      ['-Stop the statin, since LDL is at goal.', 'LDL is at goal because of the statin.'],
    ]),
    step('What does her stable year look like?', [['Conditions', '4'], ['Visits last year', '14', 'high']], [
      ['-One visit each month, with one condition at a time, so that none is rushed.', 'Twelve half days off work. She will miss five again.'],
      ['-One visit a year with everything in it.', 'A1c twice a year, pressure and kidney tests need more than one look.'],
      ['+Two or three visits, blood drawn a week before, flu shot in fall.', 'Yes. With a text reminder two days ahead and a number for trouble.'],
    ]),
  ], 'One early check for harm, one later check for effect, then the fewest trips that miss nothing.', ['kdigo', 'levo', 'lipid26', 'birt']),
);

export const DOMAIN: Domain = {
  sources, topics, questions, flashcards, cases,
  notConfirmed: [
    'Reference change values are worked out here from published spreads (1.96 x 1.414 x root of both spreads squared). Where a source gave no laboratory spread, half the within-person spread was used. The spreads come from healthy adults; children and ill people have few data of their own.',
    'The A1c limit of 7% uses the spread in healthy people. In people with diabetes the A1c varies by about 8% over time, which includes real change.',
    'Read as abstract only: creatinine (EuBIVAS), regression to the mean (Barnett), LIPID lipid monitoring, PHQ-9 and ACT smallest changes, child peak flow diaries, weight alarms (TEN-HMS), UK A1c cohort, HPS2-THRIVE, CHOIR, ESCAPE, WHARF, EFFIMODI, warfarin intervals, text reminders, winter A1c.',
    'Read as a news item, press release or summary: urine albumin variability, time to benefit of bisphosphonates, overtreatment in the US survey, ACCELERATE, the 2026 lipid guideline, winter blood pressure.',
    'The time to benefit of tight glucose (about 8 years) is quoted in a 2011 review; no pooled confidence interval was found.',
    'The survival curves in the time to benefit tool follow the 2024 US life table within about half a year. The very fit, ill and frail rows are teaching values, not a prognosis score.',
    'The spread of oximeter readings in the drawing was worked back from the confidence intervals in the 2025 child study and assumes a bell shape.',
    'FDA had not published a final pulse oximeter guidance when this was checked on December 29, 2026.',
    'The advice to call for a drop of 3 points from the usual oxygen value, and the sensor alarm settings in the case and question, are practice habits, not trial results.',
    'The average number of glucose sensor alarms a day in children is not known.',
    'A supervised trial off levothyroxine after age 3 in some children is common endocrine practice; it was not looked up here.',
    'The 5-year-old weight gain of about 2 kg a year is general knowledge of growth and was not looked up.',
    'The rise of a mean pressure or eGFR in cases, all generated logs and all simulated groups are teaching models, not patient data.',
  ],
};
