/**
 * M2 Universal Clinical, Maternal, HIV/PMTCT, Theatre & Immunization Knowledge Engine
 * Comprehensive evidence-aligned reference covering:
 *   1. HIV/AIDS Complete Lifecycle (Virology, Transmission, Prevention, Testing/HTS, Staging, ART, Viral Load, OIs)
 *   2. PMTCT (4 Prongs, Maternal TLD, Infant Prophylaxis, EID), ANC (8-Contact Model) & Post-ANC / PNC (4 Contacts)
 *   3. Operating Theatre ("Tiyat"), Surgical Safety Checklist, Pre/Post-Op Care & Cesarean/Obstetric Surgeries
 *   4. Labor & Delivery ("Harkar Haihuwa"), 4 Stages, AMTSL, BEmONC/CEmONC & Maternal Services
 *   5. Breastfeeding ("Shayarwa"), Golden Hour, Colostrum, Latch/Attachment & HIV-Safe Infant Feeding
 *   6. Complete Immunization / Vaccination ("Rigakafi"), EPI Birth-to-Adult Schedule, Cold Chain (+2°C to +8°C), VVM & AEFI
 */

import type { KnowledgeProvenance } from './types.js';

export type HealthDomainCategory =
  | 'hiv_aids'
  | 'pmtct_anc_pnc'
  | 'maternal_surgery_theatre'
  | 'breastfeeding_nutrition'
  | 'immunization_vaccines';

export interface ImmunizationScheduleEntry {
  ageGroup: string;
  vaccines: string;
  targetDiseases: string;
  routeAndSite: string;
  clinicalNotes: string;
  hausaNote: string;
}

export interface HealthKnowledgeModule {
  id: string;
  category: HealthDomainCategory;
  title: string;
  hausaTitle: string;
  summaryEn: string;
  summaryHa: string;
  keyProtocols: Array<{ topic: string; details: string; hausaSummary: string }>;
  clinicalRedFlagsAndSafety: string[];
  provenance: KnowledgeProvenance;
}

export const CLINICAL_SAFETY_DISCLAIMER =
  'Educational Clinical & Public Health Reference (WHO / Nigeria FMOH / NPHCDA aligned): This knowledge supports study, counseling, and health literacy. Active obstetric emergencies, surgical decisions, drug dosing changes, and severe adverse events require immediate in-person evaluation by licensed doctors, midwives, or surgeons.';

const HEALTH_PROVENANCE = (sourceRef: string): KnowledgeProvenance => ({
  source: sourceRef,
  authorOrPublisher: 'M2 Universal Health, Maternal & Immunization Academy',
  date: '2026-01-01',
  language: 'en / ha',
  license: 'Public Health & Clinical Educational Reference',
  verificationStatus: 'VERIFIED_STANDARD',
  version: '1.0.0',
  originalReference: sourceRef,
});

export const IMMUNIZATION_SCHEDULE_CATALOG: readonly ImmunizationScheduleEntry[] = [
  {
    ageGroup: 'At Birth (within 24h–14d)',
    vaccines: 'BCG, OPV-0, HepB-0 (birth dose)',
    targetDiseases: 'Severe Tuberculosis (TB meningitis/miliary TB), Poliomyelitis, Hepatitis B vertical transmission',
    routeAndSite: 'BCG: Intradermal 0.05 mL left upper arm | OPV-0: 2 drops oral | HepB-0: 0.5 mL IM anterolateral thigh',
    clinicalNotes: 'Give HepB-0 ideally within 24 hours of birth. BCG leaves a small papule/scar after 2–6 weeks.',
    hausaNote: 'Ana yi da haihuwa: allurar tarin fuka (BCG), ɗigon polio na farko (OPV-0), da allurar hanta (HepB-0) cikin sa’o’i 24.',
  },
  {
    ageGroup: '6 Weeks',
    vaccines: 'Penta-1, PCV-1, OPV-1, IPV-1, Rota-1',
    targetDiseases: 'Diphtheria, Tetanus, Pertussis, HepB, Hib; Pneumococcal pneumonia/meningitis; Polio; Rotavirus diarrhea',
    routeAndSite: 'Penta-1: IM left thigh | PCV-1: IM right thigh | OPV-1 & Rota-1: Oral | IPV-1: IM right thigh (2.5 cm apart)',
    clinicalNotes: 'IPV provides humoral immunity against poliovirus types 1, 2, 3 without vaccine-derived shedding.',
    hausaNote: 'Makonni 6: Allurar Penta-1 (cututtuka 5), PCV-1 (ciwon huhu), ɗigon Polio da Rotavirus (zawo), da IPV-1.',
  },
  {
    ageGroup: '10 Weeks',
    vaccines: 'Penta-2, PCV-2, OPV-2, Rota-2',
    targetDiseases: 'Booster priming for DTP-HepB-Hib, Pneumococcal disease, Polio, and Rotavirus gastroenteritis',
    routeAndSite: 'Penta-2: IM left thigh | PCV-2: IM right thigh | OPV-2 & Rota-2: Oral',
    clinicalNotes: 'Maintain minimum 4-week interval between Penta/PCV doses. Never restart the series if delayed—simply continue.',
    hausaNote: 'Makonni 10: Kashi na biyu na Penta-2, PCV-2, Polio (OPV-2) da Rotavirus (Rota-2).',
  },
  {
    ageGroup: '14 Weeks',
    vaccines: 'Penta-3, PCV-3, OPV-3, IPV-2, Rota-3 (where 3-dose oral Rota applies)',
    targetDiseases: 'Completes primary DTP-HepB-Hib, Pneumococcal, Polio, and Rotavirus protection',
    routeAndSite: 'Penta-3: IM left thigh | PCV-3 & IPV-2: IM right thigh | OPV-3 & Rota-3: Oral',
    clinicalNotes: 'Shake Test must be performed if freeze-sensitive vaccines (Penta, PCV, HepB, Td, IPV) are suspected frozen.',
    hausaNote: 'Makonni 14: Kammala zagayen farko na Penta-3, PCV-3, OPV-3, IPV-2 da Rota-3.',
  },
  {
    ageGroup: '5–9 Months (Malaria EPI zones & 6m Supplementation)',
    vaccines: 'Vitamin A (6m: 100,000 IU), Malaria Vaccine (R21/Matrix-M or RTS,S: doses 1–3 monthly from 5–6m + booster at ~15–18m)',
    targetDiseases: 'Vitamin A deficiency/blindness, Plasmodium falciparum childhood malaria',
    routeAndSite: 'Vitamin A: Oral capsule | Malaria vaccine: 0.5 mL IM anterolateral thigh',
    clinicalNotes: 'R21/RTS,S pairs with seasonal malaria chemoprevention and insecticide-treated bed nets.',
    hausaNote: 'Watanni 6: Vitamin A don ƙarfafa ido da garkuwar jiki, da allurar zazzabin cizon sauro a yankunan da aka fara.',
  },
  {
    ageGroup: '9 Months',
    vaccines: 'Measles-1 (MCV1), Yellow Fever, MenA / Men5CV Conjugate, Vitamin A (200,000 IU)',
    targetDiseases: 'Measles (Kyanda), Yellow Fever (Zazzabin Shawara), Meningococcal Meningitis (Sankarau)',
    routeAndSite: 'Measles-1: 0.5 mL SC left upper arm | Yellow Fever: 0.5 mL SC right upper arm | MenA: 0.5 mL IM right thigh',
    clinicalNotes: 'Reconstituted Measles and Yellow Fever vials MUST be discarded 6 hours after reconstitution or at end of session.',
    hausaNote: 'Watanni 9: Allurar Kyanda ta farko (Measles-1), Zazzabin Shawara (Yellow Fever), Sankarau (MenA), da Vitamin A.',
  },
  {
    ageGroup: '15 Months',
    vaccines: 'Measles-2 (MCV2) + Catch-up missed doses',
    targetDiseases: 'Second-dose Measles protection (raises seroconversion >95%)',
    routeAndSite: '0.5 mL Subcutaneous upper arm (plus Vitamin A every 6 months up to 59 months)',
    clinicalNotes: 'Verify card and catch up any missed Penta, PCV, IPV, or Yellow Fever doses up to age 5.',
    hausaNote: 'Watanni 15: Allurar Kyanda ta biyu (Measles-2) don cikakkiyar kariya.',
  },
  {
    ageGroup: 'Adolescent Girls (9–14 Years) & Pregnancy / WRA (15–49 Years)',
    vaccines: 'HPV (9–14y girls, 1–2 doses), Td1–Td5 (Tetanus-Diphtheria 5-dose maternal schedule)',
    targetDiseases: 'Cervical cancer (HPV types 16/18), Maternal & Neonatal Tetanus (Shasshaka / Tafiyar Uwa da Jariri)',
    routeAndSite: 'HPV: 0.5 mL IM deltoid | Td: 0.5 mL IM deltoid (Td1 1st contact, Td2 +4 wks, Td3 +6 mos, Td4 +1 yr, Td5 +1 yr)',
    clinicalNotes: 'Completing 5 documented Td doses confers virtually lifelong protection against maternal/neonatal tetanus.',
    hausaNote: '‘Yan mata (shekara 9–14): Allurar HPV kariya daga sankarar mahaifa; Mata masu ciki/shekarun haihuwa: Allurar Td1–Td5.',
  },
];

export const HEALTH_KNOWLEDGE_MODULES: readonly HealthKnowledgeModule[] = [
  {
    id: 'health-hiv-complete',
    category: 'hiv_aids',
    title: 'HIV & AIDS — Complete Clinical Lifecycle (Virology, Prevention, Testing, Staging, ART & Monitoring)',
    hausaTitle: 'Cikakken Ilimin Cutar HIV da AIDS (Tun Daga Farko Har Ƙarshe)',
    summaryEn:
      'End-to-end clinical mastery of HIV-1/HIV-2 pathophysiology, true transmission vs myths, combination prevention (PrEP, PEP, condoms, VMMC, U=U), rapid testing algorithms & EID, WHO staging, TLD first-line ART, viral load monitoring, and opportunistic infection prophylaxis.',
    summaryHa:
      'Cikakken bayani kan HIV/AIDS: yadda kwayar cutar ke shiga kwayoyin CD4, hanyoyin kamuwa da wadanda ba sa yaduwa, rigakafi (PrEP, PEP, U=U), gwaje-gwaje, matakan cuta (Stages 1–4), maganin TLD da kula da Viral Load.',
    keyProtocols: [
      {
        topic: 'Virology, Stages & Natural History (HIV -> AIDS)',
        details:
          'HIV (retrovirus) binds CD4+ T-cells via gp120 + CCR5/CXCR4 coreceptors, converts RNA->DNA (Reverse Transcriptase), integrates into host DNA (Integrase), and matures via Protease. Phases: Acute Retroviral Syndrome (2–4 wks flu-like illness, high viral load), Clinical Latency (chronic asymptomatic/mild), Advanced HIV Disease / AIDS (CD4 < 200 cells/mm³ or WHO Stage 4 OI such as TB, Cryptococcal meningitis, PCP, Kaposi sarcoma, or esophageal candidiasis).',
        hausaSummary:
          'Kwayar cutar HIV tana kai hari ga kwayoyin garkuwar jiki na CD4. Tana da matakai: farkon shiga (Acute), zaman lafiya mai tsawo (Latency), da matakin ƙarshe wato AIDS idan CD4 ta faɗi ƙasa da 200 ko manyan cututtuka suka bayyana.',
      },
      {
        topic: 'Transmission & Comprehensive Prevention (PrEP, PEP, U=U)',
        details:
          'Transmission occurs ONLY via unprotected sexual intercourse, contaminated blood/needles/sharps, or Mother-to-Child (pregnancy, delivery, breastfeeding). Does NOT spread via hugging, handshakes, sharing food/cups, toilets, sweat, or mosquitoes. Prevention toolkit: Condoms, PrEP (oral daily TDF/FTC or TDF/3TC for high-risk HIV-negative individuals, or injectable CAB-LA), PEP (start 3-drug ART like TLD within <=72 hours of exposure for 28 days), blood screening, sterile instruments, and U=U (Undetectable Viral Load <200/50 copies/mL = Zero sexual transmission).',
        hausaSummary:
          'HIV tana yaɗuwa ne ta hanyar saduwa ba tare da kariya ba, jini/allura marar tsafta, ko daga uwa zuwa ɗa. Ba ta yaɗuwa ta cin abinci tare, gaisawa, ko cizon sauro. Hanyoyin kariya: PrEP (magani kafin haɗari), PEP (magani cikin sa’o’i 72 bayan haɗari), da U=U (idan Viral Load ya sauka ƙasa ba ya yaɗa cuta).',
      },
      {
        topic: 'HIV Testing Services (HTS) & Early Infant Diagnosis (EID)',
        details:
          'Adult/child >=18m: Serial rapid diagnostic testing (e.g., Screening test A1 -> Confirmatory test A2 -> Tie-breaker A3 if discordant) with strict confidentiality and post-test counseling. Infants <18m retain maternal IgG antibodies, so rapid tests only show exposure—definitive infant diagnosis requires HIV DNA PCR (EID) at 4–6 weeks, 9 months (if still negative), and 6 weeks after cessation of breastfeeding, with final antibody confirmation at >=18 months.',
        hausaSummary:
          'Ga manya ana yin gwajin jini na gaggawa (Rapid Test Algorithms). Ga jarirai ‘yan ƙasa da wata 18, ana amfani da gwajin DNA PCR (EID) a makonni 4–6 da wata 9 da bayan yaye, domin jariri na ɗauke da garkuwar jinin uwa kafin wata 18.',
      },
      {
        topic: 'Antiretroviral Therapy (Treat-All, TLD, 2nd-Line & Monitoring)',
        details:
          'WHO Treat-All: Start ART immediately (same day or within 7 days unless cryptococcal/TB meningitis requiring brief delay to avoid IRIS). Preferred Adult/Adolescent 1st-Line: TLD (Tenofovir 300mg + Lamivudine 300mg + Dolutegravir 50mg once daily). Pediatric 1st-Line (<30kg): Abacavir + Lamivudine + Dolutegravir (pDTG). Baseline workup: TB symptom screen (offer TPT/INH if screen negative), CrAg if CD4 < 100/200, Co-trimoxazole (CPT) if CD4 <= 350 or WHO Stage 3/4, creatinine/LFTs/HBsAg. Viral Load monitoring: at 6 months, 12 months, then annually; Enhanced Adherence Counseling (EAC) if VL >= 1,000 copies/mL before repeat VL & potential 2nd-line switch (AZT/3TC + ATV/r or LPV/r). Note: Double DTG to 50mg twice daily when co-administered with Rifampicin for TB.',
        hausaSummary:
          'Ana fara shan maganin ART nan take bayan tabbatarwa (Treat-All). Babban maganin farko shi ne TLD (ƙwaya 1 a rana). Ana duba Viral Load a wata 6 da wata 12 sannan duk shekara; idan ya ƙi sauka ana yin Enhanced Adherence Counseling (EAC) ko canza layin magani.',
      },
    ],
    clinicalRedFlagsAndSafety: [
      'Start PEP as an emergency within 72 hours (ideally < 2 hours) of occupational needle-stick or non-occupational exposure and continue for full 28 days.',
      'Never discontinue ART abruptly—stopping causes viral rebound, CD4 decline, and drug resistance.',
      'For TB/HIV co-infection: treat TB immediately, adjust DTG dosing (50mg BD) with Rifampicin, and delay ART 2 weeks (or 4–6 weeks in TB/Cryptococcal meningitis) to reduce fatal IRIS.',
    ],
    provenance: HEALTH_PROVENANCE('WHO Consolidated HIV Guidelines (2021–2025) & Nigeria FMOH National HIV Guidelines'),
  },
  {
    id: 'health-pmtct-anc-pnc',
    category: 'pmtct_anc_pnc',
    title: 'PMTCT, Antenatal Care (ANC 8-Contact Model) & Post-ANC / Postnatal Care (PNC)',
    hausaTitle: 'Ilimin PMTCT, Awo (ANC) da Kula Bayan Haihuwa (Post-ANC / PNC)',
    summaryEn:
      'Complete maternal-infant vertical prevention (PMTCT 4 Prongs, maternal ART, dual infant prophylaxis, EID), the WHO 8-contact ANC pathway (labs, IPTp-SP malaria prophylaxis, IFA, Td, pre-eclampsia screening), and the 4-visit PNC window for mother and newborn.',
    summaryHa:
      'Cikakken tsarin hana yaɗuwar HIV daga uwa zuwa ɗa (PMTCT), awon ciki na WHO guda 8 (ANC), da kula da uwa da jariri bayan haihuwa (Postnatal Care / PNC) har tsawon makonni 6.',
    keyProtocols: [
      {
        topic: 'PMTCT — Prevention of Mother-to-Child Transmission (4 WHO Prongs)',
        details:
          'Prong 1: Primary HIV prevention in women of reproductive age (PrEP, condoms, partner testing). Prong 2: Prevent unintended pregnancies via voluntary family planning. Prong 3: Prevent vertical transmission (immediate lifelong maternal ART/TLD during pregnancy/labor/breastfeeding aiming for viral suppression < 50/1,000 copies/mL; repeat maternal HIV test in 3rd trimester/labor for previously negative women; infant ARV prophylaxis from birth: daily NVP for 6 weeks in low-risk, or enhanced dual AZT+NVP prophylaxis for 6–12 weeks in high-risk infants where mother started ART < 4 wks before delivery or VL >= 1,000; EID DNA PCR at 4–6 wks, 9m, 6 wks post-weaning). Prong 4: Ongoing family care & treatment.',
        hausaSummary:
          'PMTCT yana da ginshiƙai 4: kare mata daga kamuwa, tazarar haihuwa, ba wa uwa mai ɗauke da cutar maganin ART don kare jariri (tare da ba wa jariri NVP/AZT da gwajin DNA PCR), da ci gaba da kula da iyali.',
      },
      {
        topic: 'Antenatal Care (ANC — WHO 8-Contact Schedule & Screening)',
        details:
          'Contacts at: <=12 wks, 20, 26, 30, 34, 36, 38, and 40 wks. Core interventions: Blood pressure & dipstick urine protein (screen pre-eclampsia >=140/90 mmHg), fundal height/fetal heart rate, Hb/anemia check, Blood Group & Rhesus typing (give Anti-D immunoglobulin at 28 wks & <=72h post-delivery if Rh-negative and baby Rh-positive), Triple EMTCT tests (HIV, Syphilis/RPR -> Benzathine penicillin if positive, Hepatitis B HBsAg), Malaria IPTp-SP (Sulfadoxine-Pyrimethamine monthly from 13+ wks + LLIN bed net), Iron + Folic Acid daily, Albendazole deworming after 1st trimester, Td vaccination, and Birth Preparedness Plan.',
        hausaSummary:
          'Awon ciki na ANC sau 8: auna jini (BP) da fitsari don gano hawan jini/pre-eclampsia, gwajin HIV/Syphilis/Hepatitis B, maganin kare zazzabin cizon sauro (IPTp-SP) daga mako 13, allurar Td, Iron/Folic Acid, da shirin haihuwa.',
      },
      {
        topic: 'Post-ANC / Postnatal Care (PNC — Mother & Newborn 4 Key Contacts)',
        details:
          'Schedule: (1) Within first 24 hours, (2) Day 3 (48–72h), (3) Days 7–14, (4) Week 6 (42 days). Maternal evaluation: Uterine involution (fundus descends ~1 cm/day), lochia progression (rubra -> serosa -> alba without foul odor), perineal/C-section wound check, BP/anemia, bladder/bowel function, postpartum depression screening, Vitamin A/IFA continuation, and Postpartum Family Planning (PPFP — LAM criteria, progestin implants, PPIUD, injectables). Newborn evaluation: Warmth/Kangaroo Mother Care, Chlorhexidine 7.1% gel/dry cord care, early breastfeeding, Vitamin K1 1mg IM, Tetracycline 1% eye ointment, weight gain, and immunizations.',
        hausaSummary:
          'Kula bayan haihuwa (PNC) sau 4: cikin sa’o’i 24, rana ta 3, kwanaki 7–14, da mako 6. Ana duba komawar mahaifa, jinin biki (lochia), dinkin tiyata, hawan jini, shayarwa, da cibiya/lafiyar jariri.',
      },
    ],
    clinicalRedFlagsAndSafety: [
      'MATERNAL DANGER SIGNS (Emergency Referral): Vaginal bleeding, severe headache with blurred vision/epigastric pain (pre-eclampsia), convulsions (eclampsia), high fever/foul discharge (sepsis), premature rupture of membranes, absent fetal movement.',
      'NEWBORN DANGER SIGNS: Fast breathing (>=60 breaths/min) or severe chest indrawing, convulsions, inability to feed/suck, fever >=37.5°C or hypothermia <35.5°C, jaundice within first 24h or spreading to palms/soles, umbilical redness/pus.',
    ],
    provenance: HEALTH_PROVENANCE('WHO ANC/PNC Recommendations (2016/2022) & WHO Consolidated PMTCT Guidelines'),
  },
  {
    id: 'health-maternal-surgery-theatre',
    category: 'maternal_surgery_theatre',
    title: 'Operating Theatre ("Tiyat"), Labor & Delivery ("Harkar Haihuwa") & Emergency Maternal Services',
    hausaTitle: 'Ilimin Aikin Tiyat (Operation), Sarkar Haihuwa da Ayyukan Ceto na Mata',
    summaryEn:
      'Complete protocols for sterile operating theatre ("tiyat") workflows, WHO Surgical Safety Checklist, pre/post-op management, Cesarean Section & obstetric surgeries, normal childbirth across all 4 stages of labor, AMTSL against PPH, and BEmONC/CEmONC emergency care.',
    summaryHa:
      'Cikakken tsarin dakin tiyata (Operation Theatre), jerin duba lafiya na WHO, shiri kafin da bayan tiyata, aikin tiyatar haihuwa (CS), matakan haihuwa guda 4 (Stages 1–4), AMTSL na hana zuban jini (PPH), da BEmONC/CEmONC.',
    keyProtocols: [
      {
        topic: 'Operating Theatre Zones, Asepsis & WHO Surgical Safety Checklist',
        details:
          'Zones: Unrestricted (reception/changing) -> Semi-restricted (corridors/sterile storage, caps & scrubs required) -> Restricted/Sterile (OR suite, masks, sterile gowns & double gloves). Autoclave sterilization (121°C for 15–30 min or 134°C flash/wrapped). WHO 3-Phase Checklist: (1) SIGN IN (before anesthesia: patient identity, procedure, site marked, consent, allergy/airway/blood loss risk check); (2) TIME OUT (before incision: team roles, confirm patient/site/procedure, antibiotic prophylaxis within 60 min, anticipated critical steps); (3) SIGN OUT (before OR exit: sponge/needle/instrument count 100% matched, specimen labeled, recovery orders).',
        hausaSummary:
          'Dakin Tiyat yana da sassa 3 da ka’idojin tsafta (Asepsis). Dole ne a bi jerin tabbatarwa na WHO: Sign In (kafin allurar bacci), Time Out (kafin yanka), da Sign Out (kafin fitowa, gami da ƙirga kayan aiki da auduga).',
      },
      {
        topic: 'Pre-Op, Intra-Op (C-Section & Common Operations) & Post-Op Care',
        details:
          'Pre-op: Informed written consent, NPO fasting (6h solids, 2h clear liquids), IV cannulation, group & crossmatch blood, single-dose IV prophylactic antibiotic (e.g., Cefazolin 1–2g) 30–60m before incision, urinary Foley catheter. Common Obstetric/General Surgeries: Cesarean Section (LSCS — indications: cephalopelvic disproportion/obstructed labor, fetal distress, placenta previa/abruption, malpresentation, >=2 previous CS), Myomectomy, Hysterectomy, MVA/PAC, Cervical Cerclage, Laparotomy for ruptured ectopic pregnancy. Post-op: PACU ABCDE vitals every 15 min x1h -> hourly, multimodal analgesia, early ambulation (DVT prevention), surgical site wound inspection (clean dry dressing 48h; watch for erythema/pus/dehiscence).',
        hausaSummary:
          'Kafin tiyata: yardar majiyyaci (consent), azumin abinci (NPO), jini a bankin jini, da allurar rigakafin kwayoyin cuta. Tiyatocin mata sun haɗa da C-Section (CS), cire fibroid (Myomectomy), da tiyatar ciki wajen mahaifa (Ectopic). Bayan tiyata ana kula da numfashi, ciwo, tafiya da wuri, da tsaftar dinki.',
      },
      {
        topic: 'Stages of Labor ("Harkar Haihuwa") & Active Management (AMTSL / BEmONC)',
        details:
          'Stage 1 (Onset of true regular painful contractions with cervical effacement/dilation to 10 cm): Latent (0–5 cm) & Active phase (5–10 cm), tracked using WHO Labour Care Guide / Partograph (fetal heart 110–160 bpm, descent, contractions, maternal vitals). Stage 2 (10 cm to birth of baby): controlled pushing, perineal support, delayed cord clamping (1–3 min). Stage 3 (Placenta delivery): Mandatory AMTSL — (a) Oxytocin 10 IU IM within 1 min of birth, (b) Controlled Cord Traction with counter-traction when uterus contracts, (c) Uterine tone assessment & massage; inspect placenta completeness & genital tract tears. Stage 4 (First 2h stabilization). Emergency BEmONC/CEmONC: PPH protocol (uterine massage, Oxytocin/Misoprostol + Tranexamic Acid 1g IV within 3h + IV fluids/blood); Pre-eclampsia/Eclampsia (MgSO4 Pritchard loading 4g IV + 10g IM + antihypertensives); Golden Minute newborn resuscitation (dry, stimulate, clear airway, bag-mask ventilation if not breathing).',
        hausaSummary:
          'Haihuwa tana da matakai 4: Mataki na 1 (nakuda da budewar mahaifa zuwa 10cm tare da lura da bugun zuciyar jariri a Partograph), Mataki na 2 (fito da jariri), Mataki na 3 (fito da mahaifa ta hanyar AMTSL — Oxytocin 10 IU IM cikin minti 1 don hana zubar jini mai tsanani/PPH), da Mataki na 4 (kulawa ta sa’o’i 2 bayan haihuwa).',
      },
    ],
    clinicalRedFlagsAndSafety: [
      'POSTPARTUM HEMORRHAGE (PPH >=500 mL vaginal or >=1,000 mL CS): Obstetric emergency—call help immediately, bimanual/fundal uterine massage, Oxytocin IV/IM, Tranexamic acid 1g IV within 3h, large-bore IV fluids & blood transfusion.',
      'OBSTRUCTED LABOR / UTERINE RUPTURE SIGNS: Bandl ring, hematuria, sudden cessation of contractions, fetal distress, maternal shock—urgent C-Section / laparotomy.',
      'Never skip the surgical sponge/instrument count (Sign Out) before closing fascia/peritoneum.',
    ],
    provenance: HEALTH_PROVENANCE('WHO Surgical Safety Checklist, WHO Labour Care Guide & BEmONC/CEmONC Protocols'),
  },
  {
    id: 'health-breastfeeding-nutrition',
    category: 'breastfeeding_nutrition',
    title: 'Breastfeeding ("Shayarwa da Nono") & Maternal/Infant Feeding Mastery',
    hausaTitle: 'Cikakken Ilimin Shayarwa da Nono (Breastfeeding) da Abincin Jarirai',
    summaryEn:
      'Evidence-based guidance on Golden Hour initiation, Colostrum immune power, Exclusive Breastfeeding (0–6 months), correct positioning & deep latch technique, continued breastfeeding to 24+ months, HIV-safe infant feeding, and resolving engorgement, sore nipples, or mastitis.',
    summaryHa:
      'Ilimin shayarwa: fara shayarwa cikin awa 1 da haihuwa (Golden Hour), muhimmancin nonon farko (Colostrum), shayarwa zalla na watanni 6 (Exclusive Breastfeeding), yadda ake kama nono (Latch), da shayarwa ga uwa mai ɗauke da HIV.',
    keyProtocols: [
      {
        topic: 'Golden Hour, Colostrum & Exclusive Breastfeeding (0–6 Months)',
        details:
          'Initiate skin-to-skin & breastfeeding within 1 hour of birth. Colostrum (thick yellowish milk in days 1–4) is packed with secretory IgA antibodies, lactoferrin, leukocytes, and growth factors protecting gut mucosa ("first immunization"). Exclusive Breastfeeding (EBF) for the first 6 months means ONLY breast milk (even in hot climates—breast milk is ~88% water) and medically prescribed drops/vitamins/ARVs—no plain water, herbal teas, pap, or animal milk. From 6 months: introduce thick, diverse, iron-rich complementary foods while continuing breastfeeding up to 24 months or beyond.',
        hausaSummary:
          'A sanya jariri a ƙirjin uwa cikin awa 1 da haihuwa. Nonon farko (Colostrum/Dakashi) yana da garkuwar jiki mai ƙarfi—kada a zubar da shi! Shayarwa zalla na tsawon watanni 6 ba tare da ko ruwa ba (sai maganin likita idan an rubuta), sannan a fara ƙara abinci mai gina jiki a wata 6 tare da ci gaba da nono har shekara 2.',
      },
      {
        topic: '4 Signs of Good Positioning & 4 Signs of Deep Latch (Attachment)',
        details:
          '4 Signs of Good Positioning: (1) Baby head & body in straight line, (2) Baby body close to mother (stomach-to-stomach), (3) Baby whole body supported (not just head/neck), (4) Baby faces breast with nose opposite nipple. 4 Signs of Good Attachment/Latch: (1) More areola visible above baby top lip than below bottom lip, (2) Baby mouth wide open, (3) Lower lip turned outward, (4) Chin touching breast. Feed on demand 8–12+ times/24h (empty one breast completely before offering the second so baby receives fat-rich hindmilk).',
        hausaSummary:
          'Alamomin kama nono mai kyau 4: bakin jariri a buɗe sosai, leɓen ƙasa ya juye waje, haɓar jariri tana taɓa nono, kuma baƙin nono (areola) ya fi bayyana a sama fiye da ƙasa. Wannan yana hana tsagewar kan nono kuma yana ƙara ruwan nono.',
      },
      {
        topic: 'HIV-Safe Breastfeeding & Managing Common Breast Challenges',
        details:
          'HIV & Breastfeeding: Mothers living with HIV who are on effective lifelong ART (viral suppression) should Exclusively Breastfeed for 6 months, introduce complementary foods at 6 months, and continue breastfeeding up to 12–24 months while staying 100% adherent to ART (infant also completes birth ARV prophylaxis). Avoid mixed feeding (breast milk + water/formula) before 6 months if maternal viral load is not suppressed, as it irritates the infant gut lining and raises transmission risk. Common fixes: Engorgement -> frequent feeding/hand expression + warm compress before feed; Cracked nipples -> correct latch + apply drop of hindmilk after feeds; Mastitis -> keep emptying affected breast, rest, fluids, analgesics, and oral antibiotics if febrile/bacterial.',
        hausaSummary:
          'Uwa mai HIV da ke shan maganin ART kullum za ta iya shayar da jaririnta nono zalla na wata 6 (ba tare da ruwa ko madara ba) har zuwa wata 12–24 cikin aminci. Idan nono ya cika ya yi tauri (Engorgement) ko ya tsage, gyaran yadda jariri ke kama nono da yawaita shayarwa na magance matsalar.',
      },
    ],
    clinicalRedFlagsAndSafety: [
      'Urgent lactation/medical review if newborn produces < 6 wet diapers/day after day 4, loses > 10% birth weight, or shows lethargy/jaundice.',
      'High fever, spreading breast redness/warmth, or fluctuant lump (breast abscess) requires prompt medical antibiotic/drainage evaluation.',
    ],
    provenance: HEALTH_PROVENANCE('WHO / UNICEF Ten Steps to Successful Breastfeeding & Infant Feeding in HIV Guidelines'),
  },
  {
    id: 'health-immunization-complete',
    category: 'immunization_vaccines',
    title: 'Complete Immunization & Vaccination ("Ilimin Rigakafi Gaba Ɗaya") + Cold Chain',
    hausaTitle: 'Cikakken Ilimin Alluran Rigakafi (Immunization), Jadawali da Cold Chain',
    summaryEn:
      'Complete immunization curriculum: active/passive immunity & vaccine types, full WHO EPI / Nigeria NPI birth-to-adult schedule (BCG, HepB, OPV, IPV, Penta, PCV, Rota, Malaria, Measles, Yellow Fever, MenA, HPV, Td), +2°C to +8°C Cold Chain, VVM interpretation, Shake Test, MDVP & AEFI response.',
    summaryHa:
      'Cikakken ilimin rigakafi (Immunization): yadda alluran ke gina garkuwar jiki, cikakken jadawalin yara daga ranar haihuwa zuwa makonni 6, 10, 14, watanni 6, 9, 15, allurar HPV ta ‘yan mata, Td ta mata masu ciki, da tsarin Cold Chain (+2°C zuwa +8°C) da duba VVM.',
    keyProtocols: [
      {
        topic: 'Vaccine Immunology, Classes & Complete Age Schedule',
        details:
          'Active immunity stimulates host memory B/T cells (Live Attenuated: BCG, OPV, Measles, Yellow Fever, Rota; Inactivated/Killed: IPV, whole-cell Pertussis; Subunit/Conjugate/Toxoid: HepB, Hib, PCV, Tetanus/Diphtheria toxoids, HPV VLP, R21 malaria). Passive immunity gives pre-formed antibodies (Maternal transplacental IgG, Breast milk IgA, HBIG, TIG, Anti-D). Follow strict routes: Intradermal (BCG), Subcutaneous (Measles, Yellow Fever), Oral (OPV, Rota), Intramuscular (HepB, Penta, PCV, IPV, MenA, HPV, Td). Never freeze-damage aluminum-adjuvanted vaccines; never give live vaccines in severe symptomatic immunosuppression (except routine EPI guidelines for asymptomatic HIV infants).',
        hausaSummary:
          'Alluran rigakafi suna koya wa jiki kare kansa kafin cuta ta zo. Akwai alluran baka (OPV, Rota), na ƙarƙashin fata (Kyanda/Measles, Yellow Fever), na cikin tsoka (Penta, PCV, IPV, HPV, Td), da na cikin fata (BCG).',
      },
      {
        topic: 'Cold Chain (+2°C to +8°C), VVM Stages, Shake Test & MDVP',
        details:
          'Cold Chain temperature at health facility & outreach MUST stay between +2°C and +8°C (monitored twice daily on ILR / Solar Direct-Drive fridge, never store food/drinks or lab specimens in vaccine fridge). VVM (Vaccine Vial Monitor) heat-exposure square: Stage 1 (inner square white — USE), Stage 2 (inner lighter than outer circle — USE FIRST / FEFO), Stage 3 (inner matches outer — DISCARD), Stage 4 (inner darker than outer — DISCARD). Shake Test detects freeze damage in Penta/Td/HepB/PCV (compare suspect vial vs control intentionally frozen & thawed; rapid sedimentation = damaged -> discard). MDVP: Reconstituted live lyophilized vials (BCG, Measles, YF) MUST be discarded after 6 hours; multi-dose liquid vials with preservative (OPV, Penta, PCV, Td) may be reused up to 28 days if properly refrigerated, uncontaminated, and VVM Stage 1–2.',
        hausaSummary:
          'Cold Chain dole ne zafin firjin ya kasance tsakanin +2°C zuwa +8°C. Ana duba alamar VVM: mataki na 1 da na 2 ana amfani da su, mataki na 3 da na 4 a jefar! Alluran da aka haɗa da ruwa (BCG, Measles, Yellow Fever) a zubar bayan sa’o’i 6 idan ba a ƙare ba.',
      },
      {
        topic: 'Safe Injection Practice & AEFI (Adverse Events Following Immunization)',
        details:
          'Use a sterile Auto-Disable (AD) syringe per injection; NEVER recap needles; dispose immediately in safety sharps box. Observe child for 15–30 minutes post-vaccination. Expected mild reactions (low fever, soreness -> paracetamol/reassurance). Serious AEFI (anaphylaxis: stridor, bronchospasm, hypotension, generalized urticaria; seizures; sepsis) -> Immediate Emergency Tray: Epinephrine (Adrenaline 1:1000) IM 0.01 mL/kg (max 0.5 mL), oxygen, IV fluids, supine legs-elevated position, and formal AEFI investigation report within 24 hours.',
        hausaSummary:
          'Kowace allura tana bukatar sabuwar sirinji ta Auto-Disable (AD) guda ɗaya a zubar a kwandon shara na musamman. A lura da yaro na tsawon minti 15–30 bayan allura; kowane dakin rigakafi yana bukatar maganin gaggawa na Adrenaline (1:1000) don matsanancin rashin jituwar jiki (Anaphylaxis).',
      },
    ],
    clinicalRedFlagsAndSafety: [
      'NEVER administer any vaccine whose VVM reached Stage 3 or 4, whose expiry date passed, or that failed the Shake Test (freeze-damaged).',
      'Always verify emergency Anaphylaxis Kit (Adrenaline 1:1000, hydrocortisone, airway bag/mask) is stocked and unexpired before every immunization session.',
    ],
    provenance: HEALTH_PROVENANCE('WHO Immunization in Practice, WHO EPI Policy & Nigeria NPHCDA NPI Routine Schedule'),
  },
];

export function searchHealthKnowledge(query: string, categoryFilter?: HealthDomainCategory): {
  modules: HealthKnowledgeModule[];
  schedule: ImmunizationScheduleEntry[];
} {
  const q = (query || '').trim().toLowerCase();
  const words = q.split(/[^a-z0-9\u00c0-\u024f]+/).filter((w) => w.length >= 2);

  const scoreText = (surface: string): number => {
    if (!q) return 1;
    const hay = surface.toLowerCase();
    let score = 0;
    if (hay.includes(q)) score += 6;
    for (const w of words) {
      if (hay.includes(w)) score += 2;
    }
    return score;
  };

  const modules = HEALTH_KNOWLEDGE_MODULES.filter((m) => !categoryFilter || m.category === categoryFilter)
    .map((m) => ({
      entry: m,
      score: scoreText(
        `${m.title} ${m.hausaTitle} ${m.summaryEn} ${m.summaryHa} ${m.keyProtocols
          .map((k) => `${k.topic} ${k.details} ${k.hausaSummary}`)
          .join(' ')}`
      ),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.entry);

  const schedule =
    categoryFilter && categoryFilter !== 'immunization_vaccines'
      ? []
      : IMMUNIZATION_SCHEDULE_CATALOG.map((s) => ({
          entry: s,
          score: scoreText(`${s.ageGroup} ${s.vaccines} ${s.targetDiseases} ${s.clinicalNotes} ${s.hausaNote}`),
        }))
          .filter((item) => item.score > 0)
          .sort((a, b) => b.score - a.score)
          .map((item) => item.entry);

  return { modules, schedule };
}

export function buildHealthAcademyPromptAddon(prompt: string): string {
  const q = (prompt || '').trim();
  if (!q) return '';

  const isHealthQuery =
    /\b(hiv|aids|retrovir|cd4|viral\s+load|art|antiretroviral|tld|dolutegravir|tenofovir|prep|pep|pmtct|eid|dna\s+pcr|anc|antenatal|post[-\s]*anc|pnc|postnatal|postpartum|awo|awon\s+ciki|tiyat|tiyata|operation|operating\s+theat(?:er|re)|surgery|surgical|cesarean|caesarean|c[-\s]*section|haihuwa|nakuda|labor|labour|delivery|partograph|oxytocin|amtsl|bemonc|cemonc|pph|eclampsia|breastfeeding|shayarwa|nono|colostrum|dakashi|latch|immunization|immunisation|vaccin|rigakafi|allura|bcg|opv|ipv|pentavalent|penta|pcv|rotavirus|measles|kyanda|yellow\s+fever|hpv|tetanus|cold\s+chain|vvm|aefi|maternal)\b/i.test(
      q
    );

  if (!isHealthQuery) return '';

  const { modules, schedule } = searchHealthKnowledge(q);
  const topModules = (modules.length > 0 ? modules : HEALTH_KNOWLEDGE_MODULES).slice(0, 2);

  const moduleText = topModules
    .map(
      (m) =>
        `### ${m.title}\n${m.summaryEn}\n${m.keyProtocols
          .slice(0, 6)
          .map((k) => `- **${k.topic}**: ${k.details}`)
          .join('\n')}\nRed Flags / Safety: ${m.clinicalRedFlagsAndSafety.slice(0, 3).join(' | ')}`
    )
    .join('\n\n');

  const scheduleAddon =
    /\b(immunization|immunisation|vaccin|rigakafi|allura|bcg|opv|ipv|penta|pcv|rota|measles|yellow\s+fever|hpv|tetanus|td|cold\s+chain|vvm)\b/i.test(
      q
    ) && schedule.length > 0
      ? `\n\nEPI / Routine Immunization Schedule Reference (${schedule.length} stages):\n${schedule
          .slice(0, 8)
          .map((s) => `- **${s.ageGroup}**: ${s.vaccines} (${s.routeAndSite})`)
          .join('\n')}`
      : '';

  return [
    'M2 UNIVERSAL CLINICAL, HIV/PMTCT, MATERNAL, THEATRE & IMMUNIZATION ACADEMY GROUNDING:',
    'Provide thorough, compassionate, evidence-based clinical education matching the user’s language (Hausa, English, Arabic, French, etc.). Always highlight critical danger signs (red flags) requiring urgent in-person hospital/clinician care alongside clear educational explanations.',
    moduleText,
    scheduleAddon.trim(),
    `Disclaimer Policy: ${CLINICAL_SAFETY_DISCLAIMER}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
