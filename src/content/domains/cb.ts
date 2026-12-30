import type { CaseFile, CaseStep, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

// COPD: exacerbations, support, stopping smoking.
const S = (id: string, label: string, year: number, url: string, note?: string): Source => ({ id: `cb-${id}`, label, year, url, ...(note ? { note } : {}) });
const F = (title: string, body: string, src: string[], extra: Pick<Fact, 'varies' | 'updated'> = {}): Fact => ({ title, body, src: src.map((s) => `cb-${s}`), ...extra });
const Q = (topic: string, n: number, stem: string, choices: string[], answer: number, why: string, src: string[]): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src: src.map((s) => `cb-${s}`) });
const C = (topic: string, cards: [string, string][]): Flashcard[] => cards.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
type D = [string, string, ('high' | 'low')?];
/** A case step. The first letter of a choice marks it: "+" correct, "-" not. */
const step = (prompt: string, rows: D[], choices: [string, string][]): CaseStep => ({
  prompt, ...(rows.length ? { data: rows.map(([label, value, flag]) => ({ label, value, ...(flag ? { flag } : {}) })) } : {}),
  choices: choices.map(([t, feedback]) => ({ text: t.slice(1), feedback, ...(t[0] === '+' ? { correct: true } : {}) })),
});
const K = (topic: string, n: number, title: string, setting: string, steps: CaseStep[], takeaway: string, src: string[]): CaseFile => ({ id: `case-${topic}-${n}`, topic, title, setting, steps, takeaway, src: src.map((s) => `cb-${s}`) });

const sources: Source[] = [
  S('rome', 'Celli BR and others. An updated definition and severity classification of COPD exacerbations: the Rome proposal. Am J Respir Crit Care Med 2021', 2021, 'https://discovery.ucl.ac.uk/10135646/7/Hurst_rccm.202108-1819pp.pdf'),
  S('gold26', 'Global Initiative for Chronic Obstructive Lung Disease. Pocket guide 2026', 2026, 'https://goldcopd.org/wp-content/uploads/2025/11/GOLD-Pocket-Guide-2026-v1.1-20Nov2025_WMV.pdf', 'text read; several figures were not readable'),
  S('goldkey', 'Global Initiative for Chronic Obstructive Lung Disease. Key changes in the 2026 report', 2026, 'https://goldcopd.org/wp-content/uploads/2025/11/KEY-CHANGES-GOLD-2026-10Nov2025.pdf'),
  S('gold27', 'Healio. 2027 GOLD report: CT use, non-drug treatments and heart disease in COPD', 2026, 'https://www.healio.com/news/pulmonology/20261109/2027-gold-report-discusses-ct-use-nonpharmacological-treatments-cvd-in-copd', 'news summary; the full 2027 report was not open'),
  S('gold27h', 'Patient Care. 2027 GOLD report: exacerbations raise cardiovascular risk in COPD', 2026, 'https://www.patientcareonline.com/view/2027-gold-report-exacerbations-raise-cardiovascular-risk-in-copd', 'news summary'),
  S('ers23', 'European Respiratory Society and others. COPD exacerbations: practice review of definition, drugs and follow-up. Eur Respir J 2023', 2023, 'https://doi.org/10.1183/13993003.00239-2023'),
  S('ers17', 'Wedzicha JA and others. Management of COPD exacerbations: ERS/ATS guideline. Eur Respir J 2017', 2017, 'https://doi.org/10.1183/13993003.00791-2016', 'abstract only'),
  S('reduce', 'Leuppi JD and others. Short-term vs conventional glucocorticoid therapy in acute exacerbations of COPD (REDUCE). JAMA 2013', 2013, 'https://doi.org/10.1001/jama.2013.5023', 'abstract only'),
  S('antho', 'Anthonisen NR and others. Antibiotic therapy in exacerbations of COPD. Ann Intern Med 1987', 1987, 'https://doi.org/10.7326/0003-4819-106-2-196', 'abstract only'),
  S('starr', 'Ramakrishnan S and others. Blood eosinophil-guided oral prednisolone for COPD exacerbations in primary care (STARR2). Lancet Respir Med 2024', 2024, 'https://doi.org/10.1016/S2213-2600(23)00298-9', 'abstract only'),
  S('cortico', 'Sivapalan P and others. Eosinophil-guided corticosteroid therapy in COPD exacerbations (CORTICO-COP). Lancet Respir Med 2019', 2019, 'https://doi.org/10.1016/S2213-2600(19)30176-6', 'abstract only'),
  S('abra', 'Ramakrishnan S and others. Treating eosinophilic exacerbations of asthma and COPD with benralizumab (ABRA). Lancet Respir Med 2025', 2025, 'https://doi.org/10.1016/S2213-2600(24)00299-6', 'abstract only'),
  S('austin', 'Austin MA and others. Effect of high flow oxygen on mortality in COPD before hospital: randomised trial. BMJ 2010', 2010, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2957540/'),
  S('echev', 'Echevarria C and others. Oxygen therapy and inpatient mortality in COPD exacerbation. Emerg Med J 2021', 2021, 'https://doi.org/10.1136/emermed-2019-209257', 'abstract only'),
  S('bts-niv', 'Davidson AC and others. BTS/ICS guideline for the ventilatory management of acute hypercapnic respiratory failure in adults. Thorax 2016', 2016, 'https://thorax.bmj.com/content/71/Suppl_2/ii1'),
  S('niv', 'Osadnik CR and others. Non-invasive ventilation for acute hypercapnic respiratory failure in COPD exacerbation. Cochrane 2017', 2017, 'https://doi.org/10.1002/14651858.CD004104.pub4', 'abstract only'),
  S('oxim', 'Sjoding MW and others. Racial bias in pulse oximetry measurement. N Engl J Med 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7808260/'),
  S('summit', 'Kunisaki KM and others. Exacerbations of COPD and cardiac events: analysis of the SUMMIT trial. Am J Respir Crit Care Med 2018', 2018, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6913068'),
  S('exacos', 'Nordon C and others. The sustained increase of cardiovascular risk following COPD exacerbations: EXACOS-CV meta-analyses. ERJ Open Res 2025', 2025, 'https://doi.org/10.1183/23120541.01091-2024', 'abstract only; funded by a drug company'),
  S('bundle', 'Miravitlles M and others. Implementing an evidence-based COPD hospital discharge protocol. Adv Ther 2023', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10499689/'),
  S('nice', 'NICE quality standard QS10, statement 8: hospital discharge care bundle for COPD', 2023, 'https://www.nice.org.uk/guidance/qs10/chapter/quality-statement-8-hospital-discharge-care-bundle'),
  S('msd', 'MSD Manual. Treatment of acute COPD exacerbation', 2025, 'https://msdmanuals.com/professional/pulmonary-disorders/chronic-obstructive-pulmonary-disease-and-related-disorders/treatment-of-acute-copd-exacerbation'),
  S('ats-pr', 'Rochester CL and others. Pulmonary rehabilitation for adults with chronic respiratory disease: ATS guideline. Am J Respir Crit Care Med 2023', 2023, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10449064/'),
  S('ats-ox', 'Jacobs SS and others. Home oxygen therapy for adults with chronic lung disease: ATS guideline. Am J Respir Crit Care Med 2020', 2020, 'https://doi.org/10.1164/rccm.202009-3608ST'),
  S('cw', 'Choosing Wisely: do not renew home oxygen after a hospital stay without a new test. American College of Chest Physicians and American Thoracic Society', 2013, 'https://aafp.org/pubs/afp/collections/choosing-wisely/154.html'),
  S('mrc', 'Medical Research Council Working Party. Long term domiciliary oxygen therapy in chronic hypoxic cor pulmonale. Lancet 1981', 1981, 'https://pubmed.ncbi.nlm.nih.gov/6110912/', 'abstract only'),
  S('nott', 'Nocturnal Oxygen Therapy Trial Group. Continuous or nocturnal oxygen therapy in hypoxemic chronic obstructive lung disease. Ann Intern Med 1980', 1980, 'https://doi.org/10.7326/0003-4819-93-3-391', 'abstract only'),
  S('redox', 'Ekström M and others. Long-term oxygen therapy for 24 or 15 hours per day in severe hypoxemia (REDOX). N Engl J Med 2024', 2024, 'https://doi.org/10.1056/NEJMoa2402638', 'abstract only'),
  S('lott', 'Long-Term Oxygen Treatment Trial Research Group. Oxygen for COPD with moderate desaturation (LOTT). N Engl J Med 2016', 2016, 'https://doi.org/10.1056/NEJMoa1604344', 'abstract only'),
  S('hot', 'Murphy PB and others. Home noninvasive ventilation with oxygen after an acute COPD exacerbation (HOT-HMV). JAMA 2017', 2017, 'https://doi.org/10.1001/jama.2017.4451', 'abstract only'),
  S('ats-niv', 'Macrea M and others. Long-term noninvasive ventilation in chronic stable hypercapnic COPD: ATS guideline. Am J Respir Crit Care Med 2020', 2020, 'https://doi.org/10.1164/rccm.202006-2382ST'),
  S('cms', 'Centers for Medicare and Medicaid Services. Noninvasive positive pressure ventilation in the home for COPD: decision memo', 2025, 'https://www.cms.gov/medicare-coverage-database/view/ncacal-decision-memo.aspx?proposed=N&ncaid=315'),
  S('cochrane-pr', 'McCarthy B and others. Pulmonary rehabilitation for COPD. Cochrane 2015', 2015, 'https://doi.org/10.1002/14651858.CD003793.pub3', 'abstract only'),
  S('cochrane-keep', 'Malaguti C and others. Supervised maintenance programmes following pulmonary rehabilitation. Cochrane 2021', 2021, 'https://doi.org/10.1002/14651858.CD013569.pub2', 'abstract only'),
  S('bode', 'Celli BR and others. The BODE index in COPD. N Engl J Med 2004', 2004, 'https://doi.org/10.1056/NEJMoa021322', 'abstract only'),
  S('nett', 'National Emphysema Treatment Trial Research Group. Lung-volume-reduction surgery with medical therapy for severe emphysema. N Engl J Med 2003', 2003, 'https://doi.org/10.1056/NEJMoa030287', 'abstract only'),
  S('nett-risk', 'National Emphysema Treatment Trial Research Group. Patients at high risk of death after lung-volume-reduction surgery. N Engl J Med 2001', 2001, 'https://doi.org/10.1056/NEJMoa11798', 'abstract only'),
  S('liberate', 'Criner GJ and others. Endobronchial valve treatment in heterogeneous emphysema (LIBERATE). Am J Respir Crit Care Med 2018', 2018, 'https://doi.org/10.1164/rccm.201803-0590OC', 'abstract only'),
  S('ishlt', 'Leard LE and others. Consensus document for the selection of lung transplant candidates: ISHLT update. J Heart Lung Transplant 2021', 2021, 'https://doi.org/10.1016/j.healun.2021.07.005'),
  S('bts-air', 'Coker RK and others. BTS clinical statement on air travel for passengers with respiratory disease. Thorax 2022', 2022, 'https://doi.org/10.1136/thoraxjnl-2021-218110'),
  S('hast', 'Kelly PT and others. Air travel hypoxemia: the hypoxia inhalation test against prediction equations. 2008', 2008, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2734438'),
  S('hast-eq', 'Table of prediction equations for PaO2 at altitude (PMC6819988)', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6819988/table/TB2', 'table only'),
  S('ats-child', 'Hayes D and others. Home oxygen therapy for children: ATS guideline. Am J Respir Crit Care Med 2019', 2019, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6802853'),
  S('cdc-rsv', 'CDC. RSV vaccine guidance for adults', 2026, 'https://www.cdc.gov/rsv/hcp/vaccine-clinical-guidance/adults.html'),
  S('cdc-pn', 'CDC. Pneumococcal vaccine recommendations', 2026, 'https://www.cdc.gov/pneumococcal/hcp/vaccine-recommendations/index.html'),
  S('cdc-pnrisk', 'CDC. Risk-based pneumococcal vaccination recommendations', 2026, 'https://www.cdc.gov/pneumococcal/hcp/vaccine-recommendations/risk-indications.html'),
  S('cdc-adult', 'CDC. Adult immunization schedule', 2025, 'https://www.cdc.gov/vaccines/hcp/imz-schedules/downloads/adult/adult-combined-schedule.pdf'),
  S('cdc-covid', 'CDC. Immunization schedule adopts individual-based decision-making for COVID-19', 2025, 'https://www.cdc.gov/media/releases/2025/cdc-immunization-schedule-adopts-individual-based-decision.html'),
  S('aafp-vax', 'American Academy of Family Physicians. 2026 to 2027 respiratory vaccine recommendations for adults', 2026, 'https://www.aafp.org/afp/2026/1000/editorials-respiratory-vaccine-recommendations-adults'),
  S('beams', 'Ekström M and others. Regular, low-dose, extended-release morphine for chronic breathlessness in COPD (BEAMS). JAMA 2022', 2022, 'https://doi.org/10.1001/jama.2022.20206', 'abstract only'),
  S('mabel', 'Johnson MJ and others. Morphine for chronic breathlessness (MABEL). Lancet Respir Med 2025', 2025, 'https://researchnow.flinders.edu.au/en/publications/morphine-for-chronic-breathlessness-mabel-in-the-uk-a-multi-site-/', 'abstract only'),
  S('nma', 'Lindson N and others. Pharmacological and electronic cigarette interventions for smoking cessation in adults: component network meta-analyses. Cochrane 2023', 2023, 'https://doi.org/10.1002/14651858.CD015226.pub2', 'abstract and plain summary'),
  S('ecig', 'Centre for Evidence-Based Medicine, Oxford. Electronic cigarettes for smoking cessation: Cochrane briefing (review of November 2025)', 2026, 'https://www.cebm.ox.ac.uk/files/resources/eclsr-briefing-hcp-and-policy-july-2026.pdf/@@download'),
  S('nrt', 'Theodoulou A and others. Different doses, durations and modes of delivery of nicotine replacement therapy. Cochrane 2023', 2023, 'https://doi.org/10.1002/14651858.CD013308.pub2', 'abstract only'),
  S('chantix', 'Chantix (varenicline) prescribing information, Pfizer', 2025, 'https://labeling.pfizer.com/ShowLabeling.aspx?id=557'),
  S('patch', 'Nicotine transdermal patch, over-the-counter label. DailyMed', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=cd9aa56c-ac88-4f9b-9ff9-a9720af6c1a7'),
  S('gum', 'Nicotine polacrilex gum, over-the-counter label. DailyMed', 2025, 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5741531a-3886-4b0a-ae92-d7c238488fdf'),
  S('zyban', 'Zyban (bupropion SR) prescribing information, FDA', 2021, 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2021/020711s052lbl.pdf'),
  S('eagles', 'Anthenelli RM and others. Neuropsychiatric safety and efficacy of varenicline, bupropion and nicotine patch (EAGLES). Lancet 2016', 2016, 'https://doi.org/10.1016/S0140-6736(16)30272-0', 'abstract only'),
  S('ats-tob', 'Leone FT and others. Initiating pharmacologic treatment in tobacco-dependent adults: ATS guideline. Am J Respir Crit Care Med 2020', 2020, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7365361'),
  S('crl', 'Psychiatric Times. FDA issues complete response letter for cytisinicline', 2026, 'https://www.psychiatrictimes.com/view/fda-issues-crl-for-cytisinicline-for-smoking-cessation-in-adults', 'news summary'),
  S('evins', 'Evins AE and others. Varenicline for youth nicotine vaping cessation. JAMA 2025', 2025, 'https://doi.org/10.1001/jama.2025.3810', 'abstract only; a correction was published in November 2026'),
  S('aap-nrt', 'American Academy of Pediatrics. Nicotine replacement therapy and adolescent patients', 2025, 'https://www.aap.org/en/patient-care/tobacco-control-and-prevention/youth-tobacco-cessation/nicotine-replacement-therapy-and-adolescent-patients/'),
  S('usp-youth', 'USPSTF 2020: tobacco use prevention in children and adolescents', 2020, 'https://uspstf.ahrq.gov/uspstf/recommendation/tobacco-and-nicotine-use-prevention-in-children-and-adolescents-primary-care-interventions'),
  S('usp-lungtob', 'USPSTF 2021: tobacco smoking cessation in adults, including pregnant persons', 2021, 'https://doi.org/10.1001/jama.2020.25019'),
  S('usp-lung', 'USPSTF 2021: lung cancer screening', 2021, 'https://uspstf.ahrq.gov/uspstf/recommendation/lung-cancer-screening'),
  S('nyts', 'CIDRAP Public Health Alerts. E-cigarette and nicotine pouch use among youth, United States, 2025', 2026, 'https://www.cidrap.umn.edu/public-health-alerts/public-health-alerts-e-cigarette-and-nicotine-pouch-use-among-youth-united'),
  S('curve', 'Hughes JR and others. Shape of the relapse curve and long-term abstinence among untreated smokers. Addiction 2004', 2004, 'https://doi.org/10.1111/j.1360-0443.2004.00540.x', 'abstract only'),
  S('weight', 'Aubin HJ and others. Weight gain in smokers after quitting cigarettes: meta-analysis. BMJ 2012', 2012, 'https://doi.org/10.1136/bmj.e4439', 'abstract only'),
  S('mood', 'Taylor GMJ and others. Smoking cessation for improving mental health. Cochrane 2021', 2021, 'https://doi.org/10.1002/14651858.CD013522.pub2', 'abstract only'),
  S('lhs', 'Anthonisen NR and others. Smoking and lung function of Lung Health Study participants after 11 years. Am J Respir Crit Care Med 2002', 2002, 'https://doi.org/10.1164/rccm.2112096', 'abstract only'),
  S('cdc-quit', 'CDC. Benefits of quitting smoking', 2024, 'https://cdc.gov/tobacco/about/benefits-of-quitting.html'),
  S('cdc-shs', 'CDC. Health problems caused by secondhand smoke', 2024, 'https://cdc.gov/tobacco/secondhand-smoke/health.html'),
  S('benowitz', 'Benowitz NL and others. Nicotine chemistry, metabolism, kinetics and biomarkers. Handb Exp Pharmacol 2009', 2009, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2953858'),
  S('cyp', 'MHRA. Smoking and smoking cessation: clinically significant interactions with commonly used medicines', 2009, 'https://www.gov.uk/drug-safety-update/smoking-and-smoking-cessation-clinically-significant-interactions-with-commonly-used-medicines'),
  S('preg', 'Claire R and others. Pharmacological interventions for promoting smoking cessation during pregnancy. Cochrane 2020', 2020, 'https://www.cochrane.org/evidence/CD010078_drug-treatments-and-electronic-cigarettes-stopping-smoking-pregnancy', 'plain summary'),
  S('advice', 'Stead LF and others. Physician advice for smoking cessation. Cochrane 2013', 2013, 'https://doi.org/10.1002/14651858.CD000165.pub4', 'abstract only'),
];

/* ───────────── 1. copd-attacks ───────────── */
const attacks: Topic = {
  id: 'copd-attacks', name: 'Exacerbations', short: 'Exacerbations', pillar: 'copd', hue: 178, icon: 'Flame',
  oneLiner: 'Size it by measurement, aim oxygen at 88 to 92%, five days of steroid, then guard the next 90 days.',
  bigIdeas: [
    'An exacerbation is a lung event and a heart event. The weeks after it are the dangerous ones.',
    'Five simple measures size it: breathlessness, breathing rate, pulse, saturation and CRP. A blood gas finds the severe one.',
    'Too much oxygen kills in COPD. Aim at 88 to 92% until you know better, and then still aim there.',
    'Prednisone 40 mg for 5 days works as well as 14 days, with half the steroid.',
    'Sputum that turns green or yellow, and more of it, earns an antibiotic. Five days.',
    'One moderate attack in a year already changes the maintenance plan.',
  ],
  tools: ['o-two-target', 'rome-size', 'after-attack'],
  facts: [
    F('The words', '- Exacerbation (attack, flare): breathlessness, or cough and sputum, or both, that get worse over less than 14 days, often with fast breathing or a fast pulse.\n- Hypoxemia: too little oxygen in arterial blood.\n- Hypercapnia: too much carbon dioxide, PaCO2 over 45 mmHg (6.0 kPa).\n- Respiratory acidosis: PaCO2 up and pH down, because breathing out falls short.\n- Noninvasive ventilation (NIV): breathing support through a tight mask, with a higher pressure in than out.\n- Purulent: green or yellow, full of white cells.\n- CRP: a blood protein that rises with inflammation.', ['rome', 'bts-niv']),
    F('What happens in the lung', 'A virus, bacteria, smoke or no clear cause inflames narrow airways. Mucus and swelling slow the breath out, so air stacks up and the chest is held too full. The breathing muscles then work at a bad length and tire. Carbon dioxide climbs when they fail.', ['rome']),
    F('Size it: the Rome scheme', 'Count five: breathlessness 5 or more on a 0 to 10 scale, breathing rate 24 or more, pulse 95 or more, saturation under 92% or down by 3 points or more, CRP 10 mg/L or more.\n- Mild: fewer than three.\n- Moderate: three or more.\n- Severe: a blood gas with PaCO2 over 45 mmHg and pH under 7.35, whatever the count.\nThe older scheme named size by the treatment given (inhaler, tablets, hospital), which can only be known afterwards.', ['rome'], { varies: true }),
    F('What else it could be', 'Heart failure and pneumonia look the same and can come together. So can a pneumothorax, a heart attack and a rhythm fault. A clot in the lung is on the list too: Cardio Master covers it. Look for leg swelling, one-sided signs, fever with crackles and chest pain. GOLD 2027 allows troponin and a natriuretic peptide (BNP) in an attack, though the evidence is thin. For the heart side see [[hf-congestion]].', ['rome', 'gold27h'], { updated: 'Updated 2027' }),
    F('Oxygen: 88 to 92%', 'In an ambulance trial of 405 people, a target of 88 to 92% cut deaths against high-flow oxygen: 4 of 100 died, not 9. In 1,027 people on oxygen in hospital, the odds of death were 2.0 times higher at 93 to 96% and 3.0 times higher at 97 to 100%, also when carbon dioxide was normal. Use a 24 or 28% Venturi mask or 1 to 2 L/min and adjust.', ['austin', 'echev']),
    F('Why extra oxygen raises carbon dioxide', 'Low oxygen squeezes shut the vessels of badly aired lung, which keeps blood where air is. Extra oxygen opens them, so blood flows past units that clear little carbon dioxide. Hemoglobin full of oxygen also carries less of it, and breathing may slow a little. In the trial above, arterial carbon dioxide was about 34 mmHg lower with careful oxygen in those treated as planned.', ['austin']),
    F('The probe can mislead', 'A finger probe hid a true saturation under 88% behind a reading of 92 to 96% in 12 of 100 Black patients and 4 of 100 white patients. When the reading and the person do not match, and in every attack with drowsiness or a saturation under 92%, take a blood gas.', ['oxim']),
    F('Bronchodilators', 'Albuterol, with or without ipratropium, by spacer or nebulizer. Drive the nebulizer with air in a person who keeps carbon dioxide, and give oxygen by nasal cannula at the same time. Keep the long-acting inhalers going, or start them before discharge. No theophylline or aminophylline.', ['gold26', 'bts-niv']),
    F('Steroid: 40 mg for 5 days', 'Prednisone 40 mg by mouth once a day for 5 days, then stop with no taper. REDUCE (314 people): a new attack within 180 days in 37 of 100 after 5 days and 38 of 100 after 14 days, with 379 mg of steroid instead of 793 mg. Tablets are as good as the vein. Warn people with diabetes: glucose will rise ([[sick-days]]).', ['reduce', 'ers23', 'ers17']),
    F('Can eosinophils pick who needs the steroid?', 'In STARR2 (93 people in UK family practices) steroid was given only if eosinophils were 2% or more: treatment failed in 19 of 100 attacks, against 32 of 100 when all got it. That was no worse, and the trial was small. CORTICO-COP in hospital used 300 cells/µL and cut steroid days from 5 to 2. GOLD still advises a steroid for moderate and severe attacks.', ['starr', 'cortico', 'gold26'], { varies: true }),
    F('A biologic in the attack: not yet', 'ABRA gave one injection of benralizumab 100 mg to 158 adults with an asthma or COPD attack and eosinophils of 300 or more. Treatment failed by 90 days in 45 of 100, against 74 of 100 on prednisolone alone. It is a phase 2 trial, and most weight is on asthma and COPD together. It is not an approved use.', ['abra'], { updated: 'New 2024' }),
    F('Antibiotic: when and how long', 'Give one when sputum is purulent and there is more of it, or when the person needs a ventilator. Five days. In the 1987 trial that set the rule, 68 of 100 attacks settled with an antibiotic and 55 of 100 with placebo; the gain sat in those with all three signs: more breathlessness, more sputum, more pus. US choices: azithromycin, amoxicillin-clavulanate or doxycycline, by local resistance and the last culture.', ['antho', 'gold26', 'msd', 'ers23'], { varies: true }),
    F('Mask ventilation', 'Start when pH is under 7.35 and PaCO2 over 49 mmHg (6.5 kPa) despite an hour of good treatment. Against usual care, it saves one life for every 12 people treated and one intubation for every 5. High carbon dioxide with a normal pH is not a reason in the acute phase. A pH under 7.25, tiredness or drowsiness means the intensive care team at the bedside now.', ['bts-niv', 'niv']),
    F('Home or hospital', 'Most attacks are treated at home. Send in for: saturation under 90% or a new need for oxygen, drowsiness or confusion, blue lips, a new swelling of the legs, failure to improve in 48 hours, serious other disease, or no one to help. Agree the return signs in writing.', ['ers17', 'bundle']),
    F('The heart after the attack', 'In SUMMIT (16,485 people with COPD and heart risk) heart events ran at 2.4 per 100 a year outside attacks. In the 30 days after a hospital attack the rate was 26.7, about ten times higher, and it was still double at one year. Pooled data from a million people show the peak in days 1 to 7. Ask about chest pain, swelling and palpitations at each contact, and keep aspirin, statin and beta-blocker going when they are due.', ['summit', 'exacos', 'gold27h'], { updated: 'Updated 2025' }),
    F('The next 90 days', 'Up to 24 of 100 people are back in hospital within 30 days, and about 40 of 100 are readmitted or dead by 90 days.\n- Before home: inhaler technique watched, action plan, medicine to stop smoking ([[quit-smoking]]).\n- By 72 hours: a call.\n- By 3 weeks: rehabilitation ([[copd-support]]).\n- By 1 month: a visit. At 3 months: spirometry and a new oxygen test.', ['bundle', 'nice', 'ers17', 'ers23']),
    F('Prevent the next one', 'One moderate or severe attack in 12 months now puts a new patient in GOLD group E and, on treatment, calls for a step up (GOLD 2026; before that, two moderate attacks or one admission). The drugs are in [[copd-drugs]], the groups in [[copd-groups]]. Vaccines, rehabilitation and stopping smoking prevent attacks too. GOLD 2027 adds a CT scan for frequent attacks.', ['goldkey', 'gold27'], { updated: 'Updated 2026' }),
  ],
  traps: [
    'Turning the oxygen up because 90% "looks low".',
    'Fourteen days of prednisone, or a taper after five.',
    'Calling mask ventilation for a high carbon dioxide with a normal pH.',
    'Treating every breathless person with COPD as an attack, and missing heart failure.',
    'Sending home on oxygen and never testing again.',
    'Waiting for the second attack before changing the inhalers.',
  ],
};
const attacksQ: Question[] = [
  Q('copd-attacks', 1, 'A 70-year-old man with COPD arrives by ambulance on a 15 L/min mask. Saturation is 98% and he is getting sleepy. What do you do first?', ['Leave the mask on and give a small dose of morphine for his distress', 'Take all oxygen off and watch the probe on air', 'Change to a 24 to 28% Venturi mask, aim at 88 to 92%, blood gas', 'Raise the flow until he is alert and pink again', 'Give a diuretic and repeat the saturation in an hour'], 2, 'Sleepiness on high-flow oxygen means carbon dioxide is climbing, so oxygen is stepped down to a controlled dose with a target of 88 to 92% and a gas is taken. Stopping oxygen at once is as dangerous: oxygen falls within minutes to below where it began, while carbon dioxide takes much longer to clear.', ['austin', 'bts-niv']),
  Q('copd-attacks', 2, 'A 64-year-old woman has a moderate exacerbation. Which steroid plan fits the evidence best?', ['Prednisone 40 mg once a day for 5 days', 'Prednisone 60 mg for 14 days with a taper', 'Methylprednisolone 125 mg IV every 6 hours', 'Prednisone 10 mg a day until the next visit', 'No steroid, because of the risk to bone'], 0, 'In REDUCE, 5 days of 40 mg gave the same rate of new attacks at 180 days as 14 days (37 and 38 of 100) with half the steroid. Longer or higher courses add harm without gain, and a low daily dose does not prevent attacks.', ['reduce', 'ers23']),
  Q('copd-attacks', 3, 'Which blood gas, one hour into good treatment, is the reason to start noninvasive ventilation?', ['pH 7.41, PaCO2 58 mmHg', 'pH 7.38, PaCO2 50 mmHg', 'pH 7.46, PaCO2 32 mmHg', 'pH 7.29, PaCO2 68 mmHg', 'pH 7.36, PaCO2 62 mmHg'], 3, 'Mask ventilation is for acidosis from carbon dioxide: pH under 7.35 with PaCO2 over 49 mmHg after an hour of best care. A PaCO2 of 58 or 62 with a pH of 7.36 or more has been balanced by the kidney over weeks; it calls for careful oxygen, not a mask.', ['bts-niv', 'niv']),
  Q('copd-attacks', 4, 'A 58-year-old has more breathlessness and cough for 3 days. Sputum is white and unchanged in amount. Breathing rate 20, pulse 88, saturation 93%. Which plan is right?', ['Amoxicillin-clavulanate for 10 days', 'More albuterol, inhaler check, call in 2 days', 'Admission for oxygen, IV steroid and close watching', 'Azithromycin every day for a year', 'A chest CT before any treatment'], 1, 'None of the five Rome measures is over its cut except perhaps breathlessness, so the attack is mild, and sputum has not turned: a short-acting bronchodilator and a follow-up call are enough. Antibiotics help when sputum is purulent and there is more of it. Daily azithromycin is a prevention decision, made when the person is stable.', ['rome', 'antho']),
  Q('copd-attacks', 5, 'A woman went home 10 days ago after a COPD admission. She calls: tight chest on the stairs, new since yesterday. How do you think about it?', ['The airway needs more time; double the albuterol', 'Anxiety after hospital; refer to counseling', 'Steroid withdrawal; restart prednisone for a week', 'Expected, as FEV1 takes a year to come back', 'Think of the heart: ECG and troponin today'], 4, 'In SUMMIT the rate of heart events in the 30 days after a hospital attack was 26.7 per 100 a year, against 2.4 outside attacks. New exertional tightness now is the heart until shown otherwise. More albuterol would speed the pulse and delay the diagnosis.', ['summit', 'exacos']),
  Q('copd-attacks', 6, 'A man is diagnosed with COPD today and takes no inhaler. In the last 12 months he had one attack, treated at home with prednisone. By the current GOLD rule he belongs', ['In group A', 'In group B until a second attack', 'In group E', 'In group E only if he had been admitted', 'In group E only with eosinophils of 300'], 2, 'Since the 2026 report one moderate attack (steroid or antibiotic) in 12 months is enough for group E at diagnosis, and for a step up in someone already treated. The rule of two moderate attacks or one admission is the older one, and waiting for a second attack costs lung function and heart risk.', ['goldkey']),
  Q('copd-attacks', 7, 'A nurse reads 94% on the finger probe of a dark-skinned woman in an exacerbation who is restless and has a headache. What next?', ['Arterial blood gas now', 'Nothing: 94% is safe', 'Move the probe to the ear and trust it', 'Raise oxygen to reach 98%', 'Repeat the reading in 4 hours'], 0, 'Probes read too high more often in people with dark skin: a true value under 88% hid behind 92 to 96% in 12 of 100 Black patients. Headache and restlessness also suggest high carbon dioxide, which no probe shows. More oxygen without a gas could make that worse.', ['oxim', 'bts-niv']),
];
const attacksF: [string, string][] = [
  ['COPD exacerbation: definition (Rome)', 'More breathlessness, or cough and sputum, or both, worse over less than 14 days, often with fast breathing or pulse.'],
  ['The five Rome measures and cuts', 'Breathlessness 5 of 10, breathing rate 24, pulse 95, saturation under 92% (or down 3 points), CRP 10 mg/L. Three = moderate.'],
  ['What makes it severe (Rome)?', 'PaCO2 over 45 mmHg with pH under 7.35 on a blood gas.'],
  ['Oxygen target in a COPD attack', '88 to 92%, also when carbon dioxide is normal.'],
  ['Steroid course', 'Prednisone 40 mg by mouth once a day for 5 days. No taper.'],
  ['Antibiotic: who and how long', 'Purulent sputum with more of it, or a need for ventilation. 5 days.'],
  ['When to start mask ventilation', 'pH under 7.35 and PaCO2 over 49 mmHg after an hour of good treatment.'],
  ['Mask ventilation: how many to treat?', '12 to save one life, 5 to avoid one intubation.'],
  ['Heart events in the 30 days after a hospital attack', 'About ten times the usual rate (26.7 against 2.4 per 100 a year).'],
  ['Follow-up after discharge', 'Call by 72 hours, rehabilitation by 3 weeks, visit by 1 month, full review at 3 months.'],
];
const attacksK: CaseFile[] = [
  K('copd-attacks', 1, 'Leroy and the winter of three visits', 'Family practice and emergency department, Tampa', [
    step('Week 0. Leroy, 71, a retired welder with COPD on tiotropium, calls. For 3 days he is more breathless, and his sputum is green and twice the usual amount. You see him at noon.', [['Breathlessness', '6 of 10', 'high'], ['Breathing rate', '26', 'high'], ['Pulse', '98', 'high'], ['Saturation on air', '91% (usual 94%)', 'low']], [
      ['-Mild: albuterol only, rest at home, and a call early next week', 'Four of five measures are over the cut. This is at least moderate.'],
      ['+Moderate: albuterol, prednisone 40 mg, an antibiotic, 5 days each', 'Yes. Three or more measures make it moderate, and purulent sputum with more volume earns the antibiotic.'],
      ['-Admit for IV steroid and oxygen at 98%', 'Tablets work as well as the vein, and 98% is above the target that keeps people alive.'],
    ]),
    step('Day 2. His daughter drives him in: he is confused and flushed. In the car he used his neighbor\'s oxygen at 6 L/min.', [['Saturation', '98%', 'high'], ['pH', '7.27', 'low'], ['PaCO2', '74 mmHg', 'high']], [
      ['-Stop oxygen completely', 'Oxygen would fall within minutes while carbon dioxide stays high. Step down, do not stop.'],
      ['-Wait for the steroid to work', 'It takes hours to days. Acidosis cannot wait.'],
      ['+Controlled oxygen to 88 to 92%, nebulizers, and mask ventilation if pH stays under 7.35', 'Right. Treat for an hour with careful oxygen; the mask starts if acidosis stays, sooner if he tires.'],
    ]),
    step('Day 6. After 30 hours on the mask he walks the corridor. He goes home tomorrow. What must be done first?', [['pH', '7.39'], ['Saturation on air', '90%']], [
      ['+Check inhaler use, step up, book rehab and a call', 'Yes. The step up, the technique and the bookings belong before the door, not after it.'],
      ['-Extend prednisone to 14 days, then taper it over two more weeks', 'No gain over 5 days, twice the steroid.'],
      ['-Give him a home concentrator for good', 'His saturation is over 88% and the attack is days old. Lifelong oxygen is decided when stable.'],
    ]),
    step('Week 4. At the visit his breathing is better. He mentions ankle swelling, and he sleeps on three pillows.', [['Pulse', '88'], ['Weight', 'up 3 kg', 'high'], ['NT-proBNP', '1,900 pg/mL', 'high']], [
      ['-A second course of prednisone, with an antibiotic this time', 'Steroid holds salt and water and would make this worse.'],
      ['+Look for heart failure: echocardiogram and a diuretic', 'Yes. The month after a hospital attack is the peak for heart events, and heart failure mimics an attack.'],
      ['-Tell him it is the lungs healing', 'Pillows, swelling and a high natriuretic peptide are not healing.'],
    ]),
    step('Month 3. He is stable on LAMA plus LABA. Eosinophils when stable are 340. He asks if one bad winter really needs another drug.', [['FEV1', '46% of predicted', 'low'], ['Attacks in 12 months', '1, in hospital', 'high'], ['Eosinophils', '340 per µL', 'high']], [
      ['-No: wait for a second attack', 'The rule of two is the old one, and he was in hospital.'],
      ['-Yes: prednisone 5 mg every day to keep the lungs quiet', 'Daily tablets do harm and do not prevent attacks well.'],
      ['+Yes: add an inhaled steroid, as triple therapy', 'Eosinophils of 300 or more with an attack: the inhaled steroid has its best effect here.'],
    ]),
  ], 'Size it, control the oxygen, stop the steroid at day 5, then look for the heart and step up after one attack.', ['rome', 'reduce', 'austin', 'bts-niv', 'summit', 'goldkey']),
  K('copd-attacks', 2, 'Two smokers in one house: Dolores and her grandson', 'Community clinic, Fort Myers', [
    step('October. Dolores, 66, has COPD and lives with her son and Mateo, 8, who has asthma. She has a cold and more cough for 2 days. Sputum clear.', [['Breathlessness', '4 of 10'], ['Breathing rate', '20'], ['Pulse', '86'], ['Saturation', '93%']], [
      ['+Mild: albuterol, a plan, call in 2 days', 'Yes. No measure is over its cut and the sputum is clear.'],
      ['-Antibiotic to be on the safe side', 'Clear sputum gains nothing from it, and resistance and diarrhea are real.'],
      ['-Prednisone 40 mg for 5 days, started this afternoon', 'Steroid is for moderate and severe attacks.'],
    ]),
    step('A week later Mateo comes in wheezing with the same cold. His grandmother asks whether he should take her leftover prednisone and her tiotropium.', [['Age', '8 years'], ['Saturation', '95%']], [
      ['-Yes, half of each dose, because he weighs less than half', 'Never share. His disease, dose and plan are different.'],
      ['+No: he follows his own asthma plan, and gets seen today', 'Right. A child who wheezes has asthma care of his own: see the pages on asthma attacks and asthma in children.'],
      ['-Give an antibiotic to both', 'A shared cold is a virus until something says otherwise.'],
    ]),
    step('January. Dolores had an attack with green sputum in December, treated at home with prednisone and doxycycline. She now takes only a LAMA.', [['Attacks in 12 months', '2, one moderate', 'high'], ['Eosinophils', '90 per µL'], ['CAT', '18', 'high']], [
      ['-Add an inhaled steroid', 'Under 100 cells the benefit is close to none and pneumonia risk stays.'],
      ['+Step up to LAMA plus LABA', 'Yes. One moderate attack is enough, and two bronchodilators come first at this eosinophil count.'],
      ['-Keep the plan: only one was serious', 'The mild one does not count, the moderate one does, and one is enough.'],
    ]),
    step('April. She asks how to keep both of them well next winter. Two adults smoke in the kitchen.', [], [
      ['-Open a window while smoking, and smoke only after his bedtime', 'There is no safe level of secondhand smoke indoors.'],
      ['-Keep Mateo in his room', 'Smoke drifts and settles through a home.'],
      ['+A smoke-free home, quit medicine for both adults, vaccines for all', 'Yes. It cuts her attacks and his. Smoke in the home makes a child\'s asthma attacks more frequent and more severe.'],
    ]),
    step('September. Both adults have not smoked for 4 months. Dolores had no attack since. What do you check at this visit?', [['Saturation', '94%'], ['CAT', '11']], [
      ['+Inhaler technique, rehab place, heart risk, RSV and flu shots', 'Yes. This is the calm time to do the work that prevents the next attack.'],
      ['-Nothing: come back when ill', 'Attacks are prevented between attacks.'],
      ['-A standby course of steroid and antibiotic to take at each cold', 'Colds without a moderate attack need none. A rescue pack needs a clear plan and few uses.'],
    ]),
  ], 'Mild, moderate and severe need different treatment. Smoke in the home is a cause for the grandmother and the child alike.', ['rome', 'antho', 'goldkey', 'gold26']),
];

/* ───────────── 2. copd-support ───────────── */
const support: Topic = {
  id: 'copd-support', name: 'Oxygen, rehabilitation, surgery and comfort', short: 'Support', pillar: 'copd', hue: 200, icon: 'Wind',
  oneLiner: 'Oxygen for the few who are low at rest, rehabilitation for nearly all, procedures for a chosen few, comfort for everyone.',
  bigIdeas: [
    'Long-term oxygen lengthens life only when oxygen is very low at rest. Breathlessness alone is not a reason.',
    'Rehabilitation does more for breath and walking than any added inhaler. It fades when the exercise stops.',
    'Test oxygen when stable, then test again: many people who go home with it no longer need it.',
    'A valve or an operation lets the better lung work. Scan, fissures and a chosen lobe decide who gains.',
    'A cabin at 8,000 ft gives as much oxygen as breathing 15% at sea level. A test before the trip shows who needs help.',
    'Comfort care starts with the first bad year, beside treatment, not after it.',
  ],
  tools: ['oxygen-criteria', 'rehab-weeks', 'cabin-altitude', 'copd-shots'],
  facts: [
    F('The words', '- Long-term oxygen therapy: oxygen at home for 15 hours a day or more, for low oxygen at rest.\n- PaO2: oxygen pressure in arterial blood, mmHg. Saturation (SpO2): percent of hemoglobin carrying oxygen.\n- Cor pulmonale: right heart strain from lung disease. P pulmonale: tall P waves on the ECG that show it.\n- Pulmonary rehabilitation: a course of supervised exercise with teaching.\n- 6-minute walk distance: how far a person walks on the flat in 6 minutes.\n- Hyperinflation: air trapped in the lung at rest or on effort.\n- Lung volume reduction: taking out or closing off the worst lobe.\n- BODE index: BMI, obstruction, dyspnea and exercise in one score, 0 to 10.', ['ats-ox', 'ats-pr', 'bode']),
    F('Who gets long-term oxygen', 'At rest, awake, on air, stable:\n- PaO2 55 mmHg or less (7.3 kPa), or saturation 88% or less; or\n- PaO2 56 to 59 mmHg or saturation 89%, with leg edema, hematocrit 55% or more, or P pulmonale.\nAt least 15 hours a day. GOLD writes the second arm as under 60 mmHg with cor pulmonale or a high red cell count.', ['ats-ox', 'gold26'], { varies: true }),
    F('Where that rule comes from', 'Two small trials from 1980 and 1981. MRC, 87 people: 19 of 42 died within 5 years on oxygen for 15 hours a day, 30 of 45 without. NOTT, 203 people: deaths were 1.94 times as many with oxygen at night only as with oxygen near round the clock.', ['mrc', 'nott']),
    F('How many hours', 'Fifteen is enough. REDOX (241 people, 2024) compared 24 with 15 hours a day: 124.7 against 124.5 admissions or deaths per 100 person-years. The free hours can go to a shower, a garden or a walk.', ['redox'], { updated: 'Updated 2024' }),
    F('Who does not gain', 'Saturation 89 to 93% at rest, or a drop only on walking. LOTT (738 people) found no difference in deaths or first admission (hazard ratio 0.94, 0.79 to 1.12). For a fall to 88% or less on effort, oxygen while walking can be tried and kept if walking improves.', ['lott', 'ats-ox'], { varies: true }),
    F('Test again', 'Oxygen begun in hospital is a bridge. Retest at rest on air within 90 days, and stop if the cut is not met. If the need lasts, check again at each yearly review. Oxygen feeds fire: no smoking, vaping, candles or gas flame near it, and no petroleum jelly under the prongs.', ['cw', 'ats-ox']),
    F('Home mask ventilation', 'For people whose PaCO2 stays high 2 to 4 weeks after an attack. In HOT-HMV (PaCO2 over 53 mmHg) mask ventilation at night with oxygen cut readmission or death within 12 months from 80 to 63 of 100. Screen for sleep apnea first. US Medicare covers it from a PaCO2 of 52 mmHg (2025).', ['hot', 'ats-niv', 'cms'], { updated: 'Updated 2025' }),
    F('Pulmonary rehabilitation', 'Usually 8 to 12 weeks, two or three supervised sessions a week, at a center or by video. Sixty-five trials: 44 m farther in 6 minutes (30 m is a change people notice), less breathlessness by 0.79 on a scale where 0.5 counts. After a hospital stay it halves the odds of readmission (0.48). Whether it saves lives is not settled in trials.', ['cochrane-pr', 'ats-pr']),
    F('Keeping the gain', 'Without exercise the gain fades over 6 to 12 months. A weekly or monthly group may hold quality of life; the effect on walking distance is not certain (26 m, from 1 m worse to 53 m better). An attack is a reason to start again. After it, set a daily step goal ([[habits]]).', ['cochrane-keep', 'ats-pr']),
    F('Food and muscle', 'Low weight and lost muscle go with worse outcomes. Weigh at each visit. For a BMI under 21 or a fall in weight: small energy-dense meals, protein at each one, and exercise, because food alone does not build muscle.', ['gold26', 'bode']),
    F('Lung volume reduction surgery', 'In NETT (1,218 people) deaths overall did not differ. The group with upper-lobe emphysema and poor exercise capacity after rehabilitation lived longer (risk ratio 0.47). With FEV1 of 20% or less and either even emphysema or a DLCO of 20% or less, 16 of 100 died within 30 days: do not operate.', ['nett', 'nett-risk']),
    F('Valves in the airway', 'One-way valves close the worst lobe if no air leaks in from its neighbor (a complete fissure). In LIBERATE, 48 of 100 gained 15% or more in FEV1, against 17 of 100, and walked 39 m farther. One in four had a pneumothorax. Offer after rehabilitation, off cigarettes, with trapped air on testing.', ['liberate']),
    F('Transplant: when to refer', 'BODE 5 to 6, FEV1 under 25%, PaCO2 over 50 or PaO2 under 60 mmHg, and no option for volume reduction. Listing usually comes at BODE 7 or more. Refer early: work-up takes months and needs rehabilitation and no smoking.', ['ishlt']),
    F('Flying', 'The cabin is kept at a pressure equal to 8,000 ft or lower. Test first (breathing 15% oxygen) if resting saturation is 95% or less, if walking is limited, or if saturation fell under 84% on a walk. Oxygen in flight if PaO2 falls under 50 mmHg (6.6 kPa) or saturation under 85%. People on home oxygen add 2 L/min. Airlines need notice and approve only certain portable concentrators.', ['bts-air', 'hast'], { varies: true }),
    F('Children on home oxygen', 'COPD is an adult disease, but children go home on oxygen too, most after preterm lung disease. The cut is higher: 90% or less under 1 year, 93% or less from 1 year, for at least 5% of a recording or on three readings. Wean by halving the flow over weeks, prove it with a night study, and keep the equipment through a winter ([[preterm-years]]). For infants with chronic lung disease, a flight test under 85% means oxygen on board.', ['ats-child', 'bts-air']),
    F('Vaccines', '- Influenza every fall; an enhanced vaccine from 65.\n- Pneumococcal: PCV20 or PCV21 once, or PCV15 then PPSV23 a year later. From 50 for all, from 19 with COPD.\n- RSV: one dose from 75, and from 50 with COPD. Not yearly.\n- Zoster: two doses from 50.\n- Tdap once, then a booster every 10 years.\n- COVID-19: AAFP advises it for all adults, two doses a season from 65; CDC leaves it to an individual decision.', ['cdc-rsv', 'cdc-pn', 'aafp-vax', 'cdc-covid', 'cdc-adult'], { varies: true, updated: 'Updated 2026' }),
    F('Breathlessness that stays', 'First treat the lung, the heart, anemia and fear. Then: a handheld fan to the face, breathing out through pursed lips, leaning on a rail, a rollator, pacing. Morphine does not deliver as a routine: 8 to 16 mg a day (BEAMS) and 5 to 10 mg twice a day (MABEL, 2025) did not lower worst breathlessness, and serious events were 15 against 3. It stays an option in the last weeks of life.', ['beams', 'mabel'], { updated: 'Updated 2025' }),
    F('Heart, bone, mood', 'Beta-blockers are safe in COPD when the heart needs them, and heart risk calculators read too low here. Steroid courses, low weight and smoking thin bone: measure it. Depression and anxiety are common and make breathlessness worse: screen with PHQ and GAD ([[depression-diagnosis]]). Lung cancer screening: see the pack-years tool in [[quit-smoking]].', ['gold27', 'gold26'], { updated: 'Updated 2027' }),
    F('Talk early about what matters', 'Triggers for the talk: a hospital stay for an attack, long-term oxygen, home ventilation, FEV1 under 30%, weight loss, housebound. Ask what a good day looks like, who speaks for the person, and what they want if breathing fails again, mask ventilation included. More in [[serious-illness]].', ['gold26', 'ats-niv']),
  ],
  traps: [
    'Oxygen for breathlessness with a normal saturation.',
    'Judging home oxygen on a test from the hospital bed.',
    'Telling people to use oxygen 24 hours a day: 15 is as good.',
    'Holding back a beta-blocker after a heart attack because of COPD.',
    'Leaving rehabilitation for "when the breathing is better".',
    'An equation instead of a flight test in someone close to the cut.',
  ],
};
const supportQ: Question[] = [
  Q('copd-support', 1, 'Which stable person with COPD, tested at rest on air, meets the criteria for long-term oxygen?', ['PaO2 62 mmHg, breathless on stairs', 'PaO2 57 mmHg, hematocrit 58%', 'Saturation 91%, FEV1 28%', 'Saturation 93%, falls to 87% on walking', 'PaO2 58 mmHg, hematocrit 45%, no edema'], 1, 'In the band of 56 to 59 mmHg a sign of strain is needed: edema, hematocrit 55% or more, or P pulmonale. A PaO2 of 58 without one does not qualify, and neither do breathlessness, a low FEV1 or a fall on walking alone.', ['ats-ox']),
  Q('copd-support', 2, 'A man who qualifies for long-term oxygen asks if he may take it off to garden. He uses it 24 hours a day. Best answer?', ['No: each hour without oxygen shortens his life', 'Only if saturation stays over 95%', 'Yes, but only once a week', 'Yes: 15 hours a day does as well as 24', 'No: go up to 4 L/min instead'], 3, 'REDOX compared 24 with 15 hours a day and found the same rate of admission or death (hazard ratio 0.99). The older trials showed gain at 15 hours or more against less or none. Time off for activity is good for muscle and mood.', ['redox', 'mrc']),
  Q('copd-support', 3, 'A woman was sent home on 2 L/min after an attack 10 weeks ago. At rest on air she now has a PaO2 of 66 mmHg and saturation 92%. What next?', ['Stop the oxygen and explain why', 'Keep it, since she feels safer', 'Cut it to nights only', 'Order a 24-hour prescription for safety', 'Repeat in five years'], 0, 'The attack is over and she is above the cut. In this range oxygen changed neither deaths nor admissions in LOTT, and it adds tubing, falls and fire risk. Night-only oxygen has no proof in people who are not low by day.', ['cw', 'lott']),
  Q('copd-support', 4, 'What change should a person expect after 8 weeks of pulmonary rehabilitation?', ['FEV1 up by about 200 mL, as with a new inhaler', 'Freedom from inhalers', 'Cure of trapped air on CT', 'No change that can be felt', 'A longer walk and less breathlessness'], 4, 'Across 38 trials the 6-minute walk rose by 44 m, more than the 30 m people notice, and breathlessness fell by more than the smallest change that counts. FEV1 does not move: the gain is in muscle, pacing and confidence, so inhalers go on.', ['cochrane-pr', 'ats-pr']),
  Q('copd-support', 5, 'Who gains most from lung volume reduction surgery?', ['FEV1 18%, even emphysema, DLCO 15%', 'Lower-lobe emphysema with a high exercise capacity', 'Upper-lobe emphysema, low exercise capacity', 'Anyone with an FEV1 under 45%', 'Chronic bronchitis without emphysema'], 2, 'In NETT, upper-lobe disease with low exercise capacity had a risk ratio for death of 0.47. The first option is the high-risk group, where 16 of 100 died within 30 days. An FEV1 under 45% was an entry criterion, not a reason in itself.', ['nett', 'nett-risk']),
  Q('copd-support', 6, 'A man with COPD, saturation 93% at rest, plans a 6-hour flight. What is the right step?', ['No action over 92%', 'Hypoxic challenge test with 15% oxygen', 'Forbid flying', 'Sedative for the flight', 'Carry a rescue pack of oxygen from a dive shop'], 1, 'At 95% or less at rest the UK guidance asks for a challenge test: 15% oxygen imitates a cabin at 8,000 ft. Under 50 mmHg or 85%, oxygen is arranged with the airline. Equations from ground values miss too many people to replace the test.', ['bts-air', 'hast']),
  Q('copd-support', 7, 'A 57-year-old with COPD had PCV15 thirteen months ago and no other vaccine besides yearly flu shots. Which are due today?', ['Nothing until age 65', 'PCV20, and RSV vaccine now and every year', 'PPSV23 only', 'PPSV23, one RSV dose, zoster series, Tdap', 'A second PCV15 and zoster at 60'], 3, 'PPSV23 follows PCV15 after a year. COPD makes RSV vaccine due from 50, once and not yearly. Zoster starts at 50, and a Tdap is due if never given. Waiting for 65 is the old pneumococcal rule.', ['cdc-pn', 'cdc-rsv', 'cdc-adult']),
];
const supportF: [string, string][] = [
  ['Long-term oxygen: main criterion', 'At rest, stable, on air: PaO2 55 mmHg or less, or saturation 88% or less.'],
  ['Long-term oxygen: the band with a sign', 'PaO2 56 to 59 mmHg or 89%, plus edema, hematocrit 55% or more, or P pulmonale.'],
  ['Hours a day of long-term oxygen', 'At least 15. More (24) gave no extra benefit in REDOX.'],
  ['LOTT in one line', 'Saturation 89 to 93%, or a fall on walking: oxygen did not change deaths or admissions.'],
  ['Pulmonary rehabilitation: size of the gain', '44 m farther in 6 minutes; 30 m is noticeable. Odds of readmission halved after a hospital stay.'],
  ['Home mask ventilation: who?', 'PaCO2 still high 2 to 4 weeks after an attack (trial: over 53 mmHg; Medicare: 52 or more).'],
  ['P pulmonale', 'Tall P waves on the ECG from right atrial strain in lung disease.'],
  ['Airway valves: two conditions', 'A complete fissure (no leak from the next lobe) and trapped air. About 1 in 4 get a pneumothorax.'],
  ['Cabin at 8,000 ft equals', 'Breathing 15% oxygen at sea level.'],
  ['Home oxygen cut in children', '90% or less under 1 year; 93% or less from 1 year.'],
];
const supportK: CaseFile[] = [
  K('copd-support', 1, 'Ingrid: a year with the tank', 'Pulmonary clinic, Orlando', [
    step('Week 2 after hospital. Ingrid, 68, went home on 2 L/min. She sleeps with it and hates it. On air at rest today:', [['Saturation', '87%', 'low'], ['PaO2', '54 mmHg', 'low'], ['Weeks since the attack', '2']], [
      ['-She qualifies for life: sign the lasting form today', 'The number is low enough, but two weeks after an attack is too early for a lasting decision.'],
      ['+Keep it for now and retest within 90 days', 'Yes. Oxygen is a bridge today; the test when stable decides.'],
      ['-Stop: she dislikes it', 'At 54 mmHg she needs it for now.'],
    ]),
    step('Week 12. She is stable and in week 7 of rehabilitation. The new test on air at rest:', [['Saturation', '91%'], ['PaO2', '61 mmHg'], ['On walking', '86%', 'low'], ['Hematocrit', '46%']], [
      ['+Stop it at rest; keep it for walks only if it helps', 'Right. She is above the cut at rest. On effort, a trial shows whether it helps her.'],
      ['-Keep 15 hours a day because she drops on walking', 'LOTT included people like her and found no gain in life or admissions.'],
      ['-Raise to 24 hours', 'No trial supports it in anyone, least of all at 61 mmHg.'],
    ]),
    step('Month 6. Her 6-minute walk went from 270 to 322 m after rehabilitation, and is now 296 m. The course ended 3 months ago.', [['Walk now', '296 m'], ['Best', '322 m']], [
      ['-Rehabilitation did not work for her: try something else instead', 'It gave 52 m. Gains fade when training stops.'],
      ['-Add an inhaled steroid', 'No inhaler restores leg muscle.'],
      ['+A weekly group or a walking plan at home with a goal', 'Yes. Keeping up exercise is what holds the gain.'],
    ]),
    step('Month 8. She wants to fly to Oslo for a wedding. At rest on air 93%.', [['Saturation', '93%'], ['Estimated at 8,000 ft', '45 mmHg', 'low']], [
      ['-Tell her not to go', 'With oxygen on board most people can fly.'],
      ['+A hypoxic challenge test before she books', 'Yes. The estimate raises the question and the test answers it.'],
      ['-Go, and ask the crew for oxygen if she feels ill', 'Airline emergency oxygen is not a plan, and low oxygen may give no warning.'],
    ]),
    step('Month 12. FEV1 is 29%. CT: worst in the upper lobes, fissures complete, much trapped air. She has not smoked for a year. What do you discuss?', [['FEV1', '29%', 'low'], ['Residual volume', '215%', 'high'], ['DLCO', '34%', 'low']], [
      ['+Referral for airway valves or surgery, with the risk of pneumothorax', 'Right. Upper-lobe disease, complete fissures and trapped air after rehabilitation: she should hear both options.'],
      ['-Nothing more can be done', 'This is the profile that gains.'],
      ['-Low-dose morphine every day for breathlessness, and no more scans', 'Two trials found no gain in worst breathlessness, and more harm.'],
    ]),
  ], 'Decide oxygen when stable, rehabilitate early and keep training, and refer before the chance for a procedure has passed.', ['ats-ox', 'cw', 'lott', 'cochrane-pr', 'cochrane-keep', 'bts-air', 'liberate']),
  K('copd-support', 2, 'Noor: home oxygen that is meant to end', 'Pediatric pulmonary clinic, Miami', [
    step('Noor was born at 25 weeks and goes home around her due date with chronic lung disease of prematurity. On air she spends 20% of the night at or under 90%.', [['Saturation on air, awake', '89%', 'low'], ['Time at 90% or less', '20%', 'high']], [
      ['-No oxygen: the adult cut is 88%', 'Adult rules do not fit infants. Growth and lung vessels need more.'],
      ['+Home oxygen with a monitor and teaching for both parents', 'Yes. At or under 90% for 5% of the recording or more meets the definition under 1 year.'],
      ['-Keep her in hospital until she needs no oxygen by day or night', 'Stable infants do better at home with support.'],
    ]),
    step('Month 3. On 0.25 L/min she is stable. Weight gain has slowed and her mother says she turns the oxygen off to feed her.', [['Weight', 'from 40th to 18th percentile', 'low'], ['Saturation while feeding, no oxygen', '86%', 'low']], [
      ['-Weigh again in 3 months, since growth in infants often wavers', 'A fall like this in an infant needs an answer now.'],
      ['-Blame the formula', 'Feeding at 86% is work that burns the calories she takes in.'],
      ['+Oxygen on during feeds, weight in 1 to 2 weeks', 'Right. Low oxygen in feeds slows growth. Show how to feed with the cannula in place.'],
    ]),
    step('Month 6. The family wants to fly to Jordan, 11 hours. She is 6 months old on 0.1 L/min.', [['Saturation on 0.1 L/min', '97%'], ['On air', '92%']], [
      ['+Plan oxygen for the flight with the lung team; no equation', 'Yes. She is on oxygen on the ground and will need more in the cabin.'],
      ['-No oxygen: 97% is normal', 'That is on oxygen at sea level.'],
      ['-A mild sedative and a seat near the crew, just in case', 'Sedatives slow breathing in an infant with lung disease.'],
    ]),
    step('Month 10, June. Growth is on the 35th percentile. On 0.1 L/min she is never under 95%. How do you wean?', [], [
      ['-Stop today, return the tank, and see her next spring', 'Daytime numbers miss the night, and the next cold may bring her back.'],
      ['-Wait until she is 3 years old', 'Oxygen no longer needed limits play and sleep for the family.'],
      ['+Room air by day, then a night study on air', 'Yes. Day first, night last, with proof, and the equipment kept for the cold season.'],
    ]),
    step('Age 2, October. No oxygen for a year. Her father smokes on the balcony. Her grandmother has COPD and uses oxygen at home. What do you raise?', [], [
      ['-Nothing: she has recovered', 'Her lungs carry the preterm years with them.'],
      ['+Help him stop, and no flame near oxygen', 'Right. Smoke is the harm that can still be taken away, and oxygen in a home with a smoker is a fire risk.'],
      ['-A lung function test today, and again each year', 'Spirometry works from about age 5 to 6. For now watch growth, colds and wheeze.'],
    ]),
  ], 'In children the cut is higher, growth is the vital sign, and the plan for stopping is made at the start.', ['ats-child', 'bts-air', 'cdc-shs']),
];

/* ───────────── 3. quit-smoking ───────────── */
const quit: Topic = {
  id: 'quit-smoking', name: 'Stopping smoking and vaping', short: 'Quitting', pillar: 'copd', hue: 24, icon: 'Cigarette',
  oneLiner: 'Treat nicotine dependence like a chronic disease: a strong medicine, someone to talk to, and another try after each slip.',
  bigIdeas: [
    'Nicotine reaches the brain in 10 to 20 seconds and is half gone from the blood in 2 hours. That rhythm is the dependence.',
    'Most relapses come in the first 8 days. Put the medicine and the calls there.',
    'The two strongest choices: varenicline, or a patch together with gum or lozenge.',
    'A slip is a cigarette, not a failure. The medicine goes on.',
    'Stopping halves the yearly loss of lung function, at any age.',
    'Teens can be treated. Vaping is a nicotine dependence too, often a strong one.',
  ],
  tools: ['quit-sim', 'nicotine-levels', 'years-after', 'pack-years'],
  facts: [
    F('The words', '- Nicotine dependence: a need for nicotine that keeps going despite harm, with craving and withdrawal.\n- Withdrawal: irritable, low, restless, hungry, poor sleep and focus after nicotine falls.\n- NRT: nicotine replacement therapy (patch, gum, lozenge, spray).\n- Quit day: the first day with no cigarette.\n- Slip: a cigarette or two after it. Relapse: back to regular use.\n- Pack-year: 20 cigarettes a day for one year.\n- E-cigarette (vape): a device that heats a liquid, most with nicotine.\n- Secondhand smoke: smoke that others breathe in.', ['benowitz', 'usp-lung']),
    F('How nicotine holds on', 'A cigarette delivers 1 to 1.5 mg. Nicotine opens receptors in the brain that release dopamine, and with daily use the brain grows more of them. Blood peaks run at 19 to 50 ng/mL and fall to 10 to 37 between cigarettes. With a half-life of about 2 hours, the morning is the low point. That is why the first cigarette tells you most.', ['benowitz']),
    F('Measure dependence with one question', 'How soon after waking is the first cigarette or vape? Within 30 minutes means strong dependence and the 4 mg gum or lozenge. For vaping, ask as well about waking at night to use it and about use at school or work.', ['gum', 'aap-nrt']),
    F('Ask, advise, act, at each visit', 'Three minutes: ask about all tobacco and nicotine products, advise to stop in one clear personal sentence, and offer treatment now. Brief advice alone adds 1 to 3 people who stop per 100 (relative risk 1.66). In the US, 1-800-QUIT-NOW is free in every state. Offer medicine even to those not ready: starting varenicline first and choosing the day later works.', ['advice', 'ats-tob']),
    F('What works: people out of 100 who stop for 6 months', '- No medicine: 6.\n- Patch 8. Gum or lozenge 9. Bupropion 9.\n- Patch plus gum or lozenge: about 11.\n- Varenicline 14. Nicotine e-cigarette 14. Cytisine 13.\n319 trials, 157,179 adults. Without any support, 3 to 5 of 100 who try alone are still stopped at 6 to 12 months.', ['nma', 'curve']),
    F('Varenicline', 'It half-opens the nicotine receptor: less craving, and a cigarette gives less reward. 0.5 mg once a day on days 1 to 3, 0.5 mg twice a day on days 4 to 7, then 1 mg twice a day. Stop smoking from day 8 (up to day 35). 12 weeks, and 12 more if stopped. Creatinine clearance under 30 mL/min: no more than 0.5 mg twice a day. Take with food and a full glass of water: nausea 30 of 100 (placebo 10), vivid dreams 13 (placebo 5). Less alcohol, care with driving at first.', ['chantix']),
    F('Not ready to stop at once', 'Varenicline with smoking cut by half in 4 weeks, by half again in the next 4, and none by week 12; 24 weeks in all. A patch started before the quit day also helps (relative risk 1.25).', ['chantix', 'nrt']),
    F('Patch', 'Over 10 cigarettes a day: 21 mg for 6 weeks, 14 mg for 2, 7 mg for 2. Ten or fewer: 14 mg for 6 weeks, 7 mg for 2. A new patch each morning on clean, hairless skin at a new place. Take it off at night if dreams disturb sleep. Some store brands use a shorter plan.', ['patch']),
    F('Gum and lozenge, and the pair', '4 mg if the first cigarette comes within 30 minutes, otherwise 2 mg. Weeks 1 to 6: one every 1 to 2 hours, at least 9 a day. Then every 2 to 4 hours for 3 weeks, every 4 to 8 for 3. No more than 24 a day. Chew until it tingles, then park it in the cheek; no coffee or soda for 15 minutes before. The patch covers the day and the gum covers the moment: together they beat one alone (relative risk 1.27).', ['gum', 'nrt']),
    F('Bupropion SR', '150 mg once a day for 3 days, then 150 mg twice a day at least 8 hours apart. Start a week before the quit day, 7 to 12 weeks. Never with a seizure disorder, past or present bulimia or anorexia, or an MAO inhibitor. It carries the class warning on suicidal thoughts in young people.', ['zyban']),
    F('Mental illness is no reason to wait', 'EAGLES (8,144 adults, half with a psychiatric disorder): no significant rise in serious psychiatric events with varenicline or bupropion against patch or placebo. The boxed warning on varenicline was removed in 2016. After stopping, anxiety and low mood get better on average, not worse. See [[mood-safety]] if someone is at risk.', ['eagles', 'mood']),
    F('Cytisinicline: not yet in the US', 'A plant drug close to varenicline, long used in parts of Europe. Two US trials: 21 of 100 stopped through week 24 after 12 weeks of 3 mg. FDA turned the application back on June 22, 2026 for problems at a factory, not for safety. The company plans to file again; a decision could come in the first half of 2027.', ['crl'], { updated: 'Updated 2026' }),
    F('E-cigarettes to stop smoking', 'In trials they beat NRT: 9 against 6 of 100 (relative risk 1.55, 1.28 to 1.88). The longest follow-up is 2 years, and many keep on vaping. The UK offers them as a way to stop. In the US none is approved for it, and the ATS prefers varenicline. For anyone who does not smoke, and for every child, there is no gain to set against the harm.', ['ecig', 'ats-tob', 'usp-youth'], { varies: true, updated: 'Updated 2025' }),
    F('Medicines change when smoking stops', 'Tar, not nicotine, speeds a liver enzyme (CYP1A2). It slows down again in about a week. Clozapine, olanzapine, theophylline and warfarin levels can then rise: check levels or INR and lower the dose. A patch does not prevent this.', ['cyp']),
    F('Weight and mood in the first year', 'Average gain 4.7 kg (10 lb) at 12 months, most in the first 3. But 16 of 100 lose weight and 13 gain over 10 kg. Do not start a diet on the quit day: add walking, and keep fruit and sugar-free gum at hand. Irritability is worst early and eases over weeks.', ['weight', 'curve']),
    F('Teens and vaping', 'In 2025, 5.2% of US middle and high school students vaped in the past month (7.1% in high school); over a quarter of them daily. Ask alone, without the parent. Varenicline plus counseling by phone or video: 51 of 100 stopped at weeks 9 to 12 against 14 on placebo, and 28 against 7 through week 24, at ages 16 to 25. Nicotine pouches count too.', ['nyts', 'evins', 'aap-nrt'], { updated: 'Updated 2025' }),
    F('Medicine under 18', 'No medicine is approved under 18. AAP: consider NRT, by prescription, for a teen with moderate or strong dependence who wants to stop. Moderate: patch 14 mg, gum or lozenge 2 mg. Strong: 21 mg and 4 mg. The varenicline label advises against use at 16 or younger. USPSTF calls the evidence on treating youth insufficient (2020); an update is open.', ['aap-nrt', 'chantix', 'usp-youth'], { varies: true }),
    F('Pregnancy', 'Stopping at any week helps the baby. Counseling first. NRT raised quit rates (relative risk 1.37, 1.08 to 1.74), with no sign of harm to the baby; in placebo trials the gain was smaller and unsure. For varenicline and e-cigarettes there were no trials in that review. After birth relapse is common: plan for it before discharge.', ['preg', 'usp-lungtob'], { varies: true }),
    F('Children who breathe the smoke', 'Sudden infant death, ear infections and ear tubes, pneumonia, more and worse asthma attacks, slower lung growth. No level is safe, and an open window does not fix it. At a child\'s visit, offer the parent treatment, not only advice.', ['cdc-shs']),
    F('What comes back, and when', '- 1 to 12 months: less cough and breathlessness.\n- 1 to 2 years: heart attack risk falls sharply. 3 to 6 years: added heart risk half gone.\n- 10 to 15 years: added lung cancer risk half gone.\n- 15 years: heart risk near a never-smoker.\nLost FEV1 does not return, but the loss slows from 66 to 30 mL a year in men and 54 to 22 in women.', ['cdc-quit', 'lhs']),
  ],
  traps: [
    'Advice without a prescription.',
    'A patch alone, too weak, for someone who smokes on waking.',
    'Stopping the medicine because of one slip.',
    'Forgetting clozapine or warfarin a week after the last cigarette.',
    'Asking a teen about "smoking" and never saying "vape" or "pouch".',
    'Holding back varenicline because of depression.',
  ],
};
const quitQ: Question[] = [
  Q('quit-smoking', 1, 'A 52-year-old smokes 25 cigarettes a day, the first one 5 minutes after waking. She does not want tablets. Which plan is strongest?', ['Patch 7 mg a day, stepped up each week', 'Gum 2 mg when she feels like it', 'Patch 21 mg plus 4 mg gum or lozenge', 'Patch 14 mg, no gum', 'Cut down by one cigarette a week'], 2, 'Over 10 a day calls for the 21 mg patch, and smoking within 30 minutes of waking calls for 4 mg gum. The pair beats a single product (relative risk 1.27). Weaker doses leave her in withdrawal during the first 8 days, when most people relapse.', ['patch', 'gum', 'nrt']),
  Q('quit-smoking', 2, 'A man with bipolar disorder, stable on lithium, asks about varenicline. What does the evidence say?', ['Offer it now, and follow him closely', 'Avoid it, because the label has a boxed warning', 'Only after 2 years without an episode', 'Use bupropion, since it has no warnings', 'Wait, as stopping makes mood worse'], 0, 'EAGLES included about 4,000 people with psychiatric disorders and found no significant rise against patch or placebo. The boxed warning came off in 2016. Bupropion can still bring risks in bipolar disorder and does carry a class warning. Mood improves on average after stopping. Follow him closely, as with any change.', ['eagles', 'mood']),
  Q('quit-smoking', 3, 'Nine days after his quit day, a man on clozapine becomes very sleepy and drools. He is on a 21 mg patch. Why?', ['Nicotine overload from the patch', 'Nicotine withdrawal', 'A new infection', 'The nicotine patch blocks the breakdown of clozapine', 'Clozapine is cleared more slowly without smoke'], 4, 'Tar in smoke speeds CYP1A2, which clears clozapine. The effect wears off about a week after the last cigarette, so the level climbs on an unchanged dose. Nicotine does not drive that enzyme, so the patch neither causes nor prevents it. Check a level and lower the dose.', ['cyp']),
  Q('quit-smoking', 4, 'A 16-year-old vapes through the day and wakes at night to use it. She wants to stop. What fits AAP advice?', ['Wait until she is 18', 'Counseling, and NRT by prescription', 'Bupropion without questions', 'Nicotine-free vape for a year', 'Tell her parents today and end the visit there'], 1, 'AAP asks pediatricians to consider off-label NRT for a teen with moderate or strong dependence who is motivated, with counseling. Under 18 it needs a prescription. Bupropion needs a check for seizures and eating disorders first. Waiting two years leaves a treatable dependence in place.', ['aap-nrt']),
  Q('quit-smoking', 5, 'On day 12 of varenicline a woman smokes two cigarettes at a party. She calls, ashamed, and plans to stop the tablets. You say', ['Stop: the drug did not work', 'Start again in 6 months', 'Switch to a 7 mg patch', 'Keep taking it, and plan for the next party', 'Double the dose for a week, then go back to normal'], 3, 'A slip is common and is not a relapse. The drug makes a cigarette less rewarding and helps her get back at once, so she carries on and rehearses the next trigger. Going over 1 mg twice a day is not in the label, and stopping now takes away the help when it is most needed.', ['chantix', 'curve']),
  Q('quit-smoking', 6, 'Who meets the USPSTF 2021 criteria for yearly low-dose CT?', ['Age 62, 1 pack a day for 24 years, stopped 9 years ago', 'Age 47, 2 packs a day for 25 years, still smoking daily', 'Age 70, half a pack a day for 30 years, still smoking', 'Age 66, 40 pack-years, stopped 18 years ago', 'Age 84, 50 pack-years, still smoking'], 0, 'The rule: age 50 to 80, 20 pack-years or more, smoking now or stopped within 15 years. The others fail on one point each: too young, 15 pack-years only, stopped too long ago, and too old.', ['usp-lung']),
  Q('quit-smoking', 7, 'A 50-year-old man with early COPD asks what his lungs gain if he stops. Which answer is right?', ['FEV1 climbs back to normal in 5 years', 'Nothing, the damage is done', 'FEV1 loss doubles for a year, then stops for good', 'Only the cough changes', 'The yearly loss falls from about 66 to 30 mL'], 4, 'In the Lung Health Study over 11 years, men who kept smoking lost 66 mL of FEV1 a year and men who stopped lost 30. Lost function does not come back, but the slope changes for life: 38 of 100 who smoked on fell under 60% of predicted, against 10 of 100 who stopped.', ['lhs']),
];
const quitF: [string, string][] = [
  ['The one question for dependence', 'How soon after waking is the first cigarette or vape? Within 30 minutes = strong.'],
  ['Varenicline steps', '0.5 mg daily days 1 to 3, 0.5 mg twice daily days 4 to 7, then 1 mg twice daily to week 12 (24 if stopped).'],
  ['Patch, over 10 cigarettes a day', '21 mg for 6 weeks, 14 mg for 2, 7 mg for 2.'],
  ['Patch, 10 or fewer a day', '14 mg for 6 weeks, 7 mg for 2.'],
  ['Gum or lozenge: 4 mg or 2 mg?', '4 mg if the first cigarette comes within 30 minutes of waking.'],
  ['When do most relapses happen?', 'In the first 8 days.'],
  ['Stopped at 6 months per 100: none, patch, pair, varenicline', '6, 8, about 11, 14.'],
  ['Bupropion: never with', 'Seizure disorder, bulimia or anorexia (past or present), MAO inhibitor.'],
  ['Pack-year', '20 cigarettes a day for one year. (Cigarettes a day divided by 20) times years.'],
  ['Drugs to check a week after stopping', 'Clozapine, olanzapine, theophylline, warfarin.'],
];
const quitK: CaseFile[] = [
  K('quit-smoking', 1, 'Janet: the fifth try', 'Family practice, Jacksonville', [
    step('Week -2. Janet, 54, a cashier, smokes 22 a day, the first within 10 minutes of waking. Four tries, all alone, longest 9 days. She takes sertraline for depression, now stable.', [['Pack-years', '37', 'high'], ['PHQ-9', '5'], ['FEV1', '71%', 'low']], [
      ['-Ask her to try once more alone, now that she knows the pitfalls', 'Alone, 3 to 5 of 100 stay stopped.'],
      ['+Varenicline now, quit day in 8 days, early call', 'Yes. The strongest single medicine, and help placed where relapse happens.'],
      ['-No varenicline because of depression', 'EAGLES found no significant rise in serious psychiatric events.'],
    ]),
    step('Day 6 after the quit day. No cigarettes. Nausea each morning after the tablet, and strange dreams.', [['Craving', '6 of 10', 'high'], ['Tablet', '1 mg twice a day, no breakfast']], [
      ['+Take it with food; lower the dose if it stays', 'Right. Food fixes most of it. A lower dose is better than none.'],
      ['-Stop the medicine', 'She would lose her help in the worst week.'],
      ['-Reassure her that this is usual, and wait until week 12', 'A small change today keeps her on treatment.'],
    ]),
    step('Week 3. At a wedding she smoked 3 cigarettes. Next day she had 2 more. She says she has failed again.', [], [
      ['-Agree with her, stop the tablets and book a new try in January', 'She has gone 3 weeks with 5 cigarettes instead of 460.'],
      ['-Switch to gum alone', 'That is a weaker plan for a stronger moment.'],
      ['+Keep varenicline, add gum, start again tomorrow', 'Yes. A slip is handled the same day, with more help and not less.'],
    ]),
    step('Week 12. No cigarette for 9 weeks. She gained 4 kg and asks if she can stop the tablets.', [['Weight', '+4 kg', 'high'], ['Craving', '2 of 10']], [
      ['-Stop today: the 12 weeks on the label are complete', 'More than 12 weeks beats the standard course.'],
      ['+Twelve more weeks, and walking most days', 'Yes. The label and the ATS both back a longer course. The gain is average, and small beside the benefit.'],
      ['-A strict diet from today', 'Hunger and craving feed each other in the first months.'],
    ]),
    step('Year 2. Still stopped. She is 56, 37 pack-years. What belongs in this visit?', [['FEV1', '70%'], ['Years since stopping', '2']], [
      ['-Nothing about smoking any more', 'Relapse still happens, and the lung risk goes on.'],
      ['-A chest X-ray each year from now on, for life', 'X-ray does not lower lung cancer deaths. Low-dose CT does.'],
      ['+Yearly low-dose CT, and praise for the flat FEV1', 'Right. Age 50 to 80, 20 pack-years or more, stopped within 15 years.'],
    ]),
  ], 'Strong medicine first, support in week one, treat slips as part of the course, and go on past 12 weeks.', ['chantix', 'eagles', 'curve', 'ats-tob', 'usp-lung', 'lhs']),
  K('quit-smoking', 2, 'Diego, 17, and the vape in his sleeve', 'Pediatric practice, Kissimmee', [
    step('Sports physical in August. Diego is 17. With his father in the room he says he does not smoke. What now?', [['Pulse', '92'], ['Weight', '64 kg']], [
      ['-Write "non-smoker" and sign the form', 'He answered the question you asked, in front of his father.'],
      ['+See him alone, ask about vapes and pouches', 'Yes. Most teens who use nicotine do not call it smoking.'],
      ['-Send a urine cotinine without telling him or his father', 'Testing behind his back ends the trust you need.'],
    ]),
    step('Alone, he says he has vaped mint disposables for 2 years. He reaches for it before getting out of bed, and in class. He has tried to stop twice.', [['First use after waking', '2 minutes', 'high'], ['Stopped for', '3 days at most']], [
      ['+Quit day, counseling, NRT by prescription', 'Right. AAP: consider NRT for a motivated teen with this level of dependence.'],
      ['-A longer talk about lung damage, with pictures', 'He knows. Facts do not treat withdrawal.'],
      ['-Suggest cigarettes as a step down', 'Never. Burnt tobacco is the worse harm.'],
    ]),
    step('Week 2. On a 21 mg patch and 4 mg lozenge he is down to a few puffs a day, all at night, with poor sleep and vivid dreams.', [['Vaping', 'nights only'], ['Sleep', '5 hours', 'low']], [
      ['-Stop the patch for good and carry on without help', 'It is working by day.'],
      ['-Two patches at night', 'More nicotine at night will not mend his sleep.'],
      ['+Patch off at bedtime, lozenge on waking', 'Yes. The patch off at night eases the dreams, and the lozenge covers the morning gap.'],
    ]),
    step('Week 6. He went back to daily vaping after a break-up. Mood is low, but he has no thoughts of harming himself. He wants another try.', [['PHQ-9', '9', 'high'], ['Thoughts of self-harm', 'none, asked directly']], [
      ['-Tell him he is not ready, and to come back when he is', 'Several tries are the rule.'],
      ['+Restart, talk through varenicline, mood check in 1 week', 'Yes. At 17 he is above the age the label warns about, use is off label under 18, and his mood is followed.'],
      ['-Bupropion, as it treats both', 'Not without checks, and the class warning on suicidal thoughts weighs more at his age with low mood.'],
    ]),
    step('Month 6. Four months without nicotine on varenicline (12 weeks) and weekly calls. Finals are next week, and his friends still vape.', [['PHQ-9', '3']], [
      ['-Discharge from follow-up', 'Exams and friends are the triggers he named himself.'],
      ['-Start NRT again for exams, just to be on the safe side', 'He has no craving. More nicotine would restart the loop.'],
      ['+Rehearse the offer and the refusal, one number to text, visit after exams', 'Right. Plan the hard week in advance.'],
    ]),
  ], 'Ask alone and by product name, treat dependence at any age, and follow mood along the way.', ['aap-nrt', 'evins', 'chantix', 'nyts']),
];

export const DOMAIN: Domain = {
  sources,
  topics: [attacks, support, quit],
  questions: [...attacksQ, ...supportQ, ...quitQ],
  flashcards: [...C('copd-attacks', attacksF), ...C('copd-support', supportF), ...C('quit-smoking', quitF)],
  cases: [...attacksK, ...supportK, ...quitK],
  notConfirmed: [
    'COPD exacerbations: the full GOLD 2026 and 2027 reports were not open. Changes of 2027 come from news summaries, and the GOLD figures on admission, mask ventilation, discharge and follow-up visits were not readable, so the follow-up times come from the ERS review, NICE and a published discharge protocol.',
    'COPD exacerbations: the list of reasons to send a person to hospital is general practice, not copied from one guideline. The same holds for the list of moments to talk about future care.',
    'COPD exacerbations: no trial tells which eosinophil cut is best for steroid in an attack; the trials used 2% or 300 cells per microliter.',
    'Long-term oxygen: the 1980 and 1981 trials, LOTT and REDOX were read as abstracts. The advice on fire safety near oxygen is standard teaching and was not checked line by line.',
    'Flying: the estimate at 8,000 ft is one regression among many, and its authors advise against using it in place of a test.',
    'Vaccines: US adult advice is under dispute in 2026. CDC and family physicians differ on COVID-19; check the schedule in force on the day.',
    'Stopping smoking: the 11 per 100 for patch plus gum is worked out from an odds ratio of 1.93 against 6 per 100; Cochrane does not rate its certainty.',
    'Stopping smoking: the teen vaping trial has a published correction from November 2026 that was not read. The state of cytisinicline comes from a news report.',
  ],
};
