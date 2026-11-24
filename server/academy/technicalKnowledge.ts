/**
 * M2 Universal Technical & Engineering Knowledge Engine
 * Covers all 8 Mandatory Engineering Domains (A–H):
 *   A. Electrical Engineering & Safe Troubleshooting
 *   B. Electronics & Embedded Systems
 *   C. Mechanical Engineering & Rotating Systems
 *   D. Automotive Systems & Diagnostics
 *   E. Mobile Device Repair & OS Architecture (Android & iOS)
 *   F. Computer Engineering, Software, Cloud & Cybersecurity
 *   G. Civil, Structural & Construction Engineering
 *   H. Other Specialized Engineering (HVAC, Solar/Renewable, Agri, Robotics, Telecom, Welding)
 *
 * Strict Policy:
 * - Always include mandatory PPE, lockout/tagout, and hazard warnings.
 * - Never fabricate manufacturer torque specs, pinouts, or circuit diagrams when datasheet verification is required.
 */

import type { KnowledgeProvenance } from './types.js';

export type TechnicalDomainId =
  | 'electrical'
  | 'electronics'
  | 'mechanical'
  | 'automotive'
  | 'mobile_android_ios'
  | 'computer_cloud_security'
  | 'civil_construction'
  | 'other_specialized';

export interface TechnicalTopicGuide {
  id: string;
  domainId: TechnicalDomainId;
  domainCode: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
  title: string;
  summary: string;
  mandatorySafetyWarnings: string[];
  ppeChecklist: string[];
  diagnosticWorkflow: string[];
  symptomTroubleshootingTree: Array<{ symptom: string; likelyCauses: string[]; safeCheck: string }>;
  noFabricationPolicyNote: string;
  provenance: KnowledgeProvenance;
}

const TECH_PROVENANCE = (publisher: string, ref: string): KnowledgeProvenance => ({
  source: ref,
  authorOrPublisher: publisher,
  date: '2026-01-01',
  language: 'en',
  license: 'Engineering Safety Reference',
  verificationStatus: 'VERIFIED_STANDARD',
  version: '1.0.0',
  originalReference: ref,
});

export const TECHNICAL_DOMAINS: readonly TechnicalTopicGuide[] = [
  {
    id: 'domain-a-electrical',
    domainId: 'electrical',
    domainCode: 'A',
    title: 'Electrical Power Distribution, Protection & Fault Diagnostics',
    summary:
      'Covers single-phase & three-phase AC distribution, circuit breakers (MCB/MCCB/RCD/RCBO), earthing/grounding, load balancing, and safe fault isolation.',
    mandatorySafetyWarnings: [
      'DANGER — LETHAL VOLTAGE: De-energize upstream breakers, apply Lockout/Tagout (LOTO), and verify Zero Voltage ("Live-Dead-Live" test with a CAT III/CAT IV rated meter) before touching conductors.',
      'Never defeat RCD/GFCI earth-leakage protection or bypass fuses with solid copper wire.',
      'Work above 50V AC / 120V DC requires qualified/licensed electrical personnel under local electrical codes.',
    ],
    ppeChecklist: [
      'Insulated voltage-rated gloves (Class 00/0 inspected for pinholes)',
      'ANSI Z87.1 safety glasses / arc-rated face shield for panel work',
      'EH-rated non-conductive footwear & cotton/FR non-melting clothing (no rings/watches)',
    ],
    diagnosticWorkflow: [
      '1. Interview operator: identify exact symptom (nuisance trip, dead circuit, voltage sag, overheating smell).',
      '2. Visual & thermal inspection without contact (look for scorch marks, loose lugs, swollen insulation).',
      '3. Isolate branch circuits one by one before testing insulation resistance or continuity on dead wires.',
      '4. Measure Line-to-Neutral, Line-to-Earth, and Neutral-to-Earth voltage with calibrated True-RMS meter.',
    ],
    symptomTroubleshootingTree: [
      {
        symptom: 'RCD / Earth-leakage breaker trips immediately on reset',
        likelyCauses: ['Moisture ingress in outdoor socket/conduit', 'Neutral-to-Earth fault downstream', 'Failed heating element insulation'],
        safeCheck: 'Unplug all downstream loads, switch off MCBs, then re-engage RCD and add one branch circuit at a time.',
      },
      {
        symptom: 'Flickering lights & fluctuating appliance voltage',
        likelyCauses: ['Loose high-resistance neutral terminal', 'Under-sized service drop', 'Utility phase imbalance'],
        safeCheck: 'Inspect main panel neutral bar tightness only after LOTO de-energization.',
      },
    ],
    noFabricationPolicyNote:
      'Exact conductor ampacity derating factors and breaker trip curves depend on IEC 60364 / NEC tables, ambient temperature, and manufacturer datasheets—never guess unverified breaker ratings.',
    provenance: TECH_PROVENANCE('M2 Technical Engineering Desk', 'IEC 60364 / IEEE Electrical Safety Principles'),
  },
  {
    id: 'domain-b-electronics',
    domainId: 'electronics',
    domainCode: 'B',
    title: 'Electronics, PCB Diagnostics & Embedded Microcontrollers',
    summary:
      'Covers DC power rails, SMD inspection, ESD protection, buck/boost switching regulators, I2C/SPI/UART buses, and bench multimeter/oscilloscope fault isolation.',
    mandatorySafetyWarnings: [
      'HIGH-VOLTAGE CAPACITOR HAZARD: Switched-mode power supplies (SMPS) and CRT/inverter stages retain lethal DC charge (>300V DC) after unplugging; discharge safely through a rated bleeder resistor and verify <10V.',
      'LITHIUM BATTERY THERMAL RUNAWAY RISK: Never puncture, crush, reverse-charge, or overheat Li-Ion/LiPo cells during soldering.',
    ],
    ppeChecklist: [
      'ESD wrist strap grounded via 1 MΩ resistor & ESD mat for logic boards',
      'Solder fume extractor & lead-free/safety eyewear during hot-air rework',
    ],
    diagnosticWorkflow: [
      '1. Inspect under magnification for corroded vias, cracked MLCC capacitors, burnt MOSFETs, or liquid damage.',
      '2. Unpowered rail check: measure resistance-to-ground on main 3.3V/5V/12V rails to catch dead shorts before applying power.',
      '3. Current-limited bench PSU check: limit current safely to observe thermal hotspots cleanly.',
      '4. Verify clock oscillation, reset pin state, and UART/I2C logic levels.',
    ],
    symptomTroubleshootingTree: [
      {
        symptom: 'Board draws zero current and no standby rail appears',
        likelyCauses: ['Open input fuse or TVS diode clamped short', 'Failed primary MOSFET/PWM IC', 'Broken DC barrel jack solder joint'],
        safeCheck: 'Measure continuity across input fuse and reverse-polarity diode unpowered.',
      },
    ],
    noFabricationPolicyNote:
      'M2 never invents IC pinouts, resistor values, or proprietary schematic board-view references; consult the official component datasheet for exact pin functions.',
    provenance: TECH_PROVENANCE('M2 Electronics & Embedded Systems', 'IPC-A-610 / Standard Embedded Diagnostics'),
  },
  {
    id: 'domain-c-mechanical',
    domainId: 'mechanical',
    domainCode: 'C',
    title: 'Mechanical Engineering, Rotating Machinery & Preventive Maintenance',
    summary:
      'Covers bearings, belt/chain drives, shaft alignment, pumps, hydraulics/pneumatics, vibration analysis, and industrial preventive maintenance.',
    mandatorySafetyWarnings: [
      'STORED ENERGY & ENTANGLEMENT HAZARD: Isolate electrical motors, bleed hydraulic/pneumatic pressure to zero, and block suspended loads mechanically before removing guards.',
      'Keep loose clothing, jewelry, and long hair completely clear of rotating shafts, pulleys, and lathes.',
    ],
    ppeChecklist: [
      'Steel-toe safety boots, impact eye protection, hearing protection, cut-resistant gloves (never near active spinning spindles)',
    ],
    diagnosticWorkflow: [
      '1. Check vibration spectrum/sound (grinding = bearing race spalling; 1x RPM = unbalance; 2x RPM = misalignment).',
      '2. Check lubrication oil level, viscosity, water contamination, and metal shavings.',
      '3. Verify belt tension, pulley coplanarity, and baseplate soft-foot.',
    ],
    symptomTroubleshootingTree: [
      {
        symptom: 'Centrifugal pump cavitates (rattling noise + low discharge head)',
        likelyCauses: ['Blocked suction strainer', 'Air leak on suction flange', 'Insufficient NPSHa / excessive fluid temperature'],
        safeCheck: 'Inspect suction filter differential pressure and verify suction valve is fully open.',
      },
    ],
    noFabricationPolicyNote:
      'Exact bearing clearances, shaft interference fits, and bolt torque values must come from the OEM machine manual; never fabricate machine torque specs.',
    provenance: TECH_PROVENANCE('M2 Mechanical Systems', 'ISO 10816 / Standard Reliability Engineering'),
  },
  {
    id: 'domain-d-automotive',
    domainId: 'automotive',
    domainCode: 'D',
    title: 'Automotive Diagnostics, ICE, Electrical & EV Safety Awareness',
    summary:
      'Covers OBD-II fault code triage, battery/alternator charging systems, fuel/ignition air ratios, cooling/braking inspection, and high-voltage EV orange-cable isolation warnings.',
    mandatorySafetyWarnings: [
      'CRUSH HAZARD: Never work beneath a vehicle supported solely by a hydraulic jack—always place rated jack stands on solid level ground and chock wheels.',
      'BURN & HIGH-VOLTAGE HAZARD: Never open a hot pressurized radiator cap; stay completely clear of orange EV high-voltage (>400V DC) cabling unless high-voltage certified.',
    ],
    ppeChecklist: [
      'Nitrile chemical gloves, eye protection (battery acid/brake fluid/debris), wheel chocks, rated jack stands',
    ],
    diagnosticWorkflow: [
      '1. Scan OBD-II Diagnostic Trouble Codes (DTCs) and freeze-frame data before clearing memory.',
      '2. Verify basic battery health (resting ~12.6V, cranking >10.2V, charging 13.8V–14.5V) before replacing sensors.',
      '3. Check air, fuel pressure, spark, compression, and vacuum leaks systematically.',
    ],
    symptomTroubleshootingTree: [
      {
        symptom: 'No crank, rapid clicking sound at starter',
        likelyCauses: ['Discharged battery', 'Corroded battery terminal clamps', 'High-resistance ground strap'],
        safeCheck: 'Measure battery voltage directly on lead posts vs cable clamps while attempting crank.',
      },
    ],
    noFabricationPolicyNote:
      'Exact lug-nut, cylinder-head torque sequences, and wiring harness pinouts vary by VIN/model year; check the manufacturer factory service manual (FSM).',
    provenance: TECH_PROVENANCE('M2 Automotive Engineering', 'SAE J1979 OBD-II Diagnostic Standards'),
  },
  {
    id: 'domain-e-mobile',
    domainId: 'mobile_android_ios',
    domainCode: 'E',
    title: 'Mobile Device Repair & OS Architecture (Android & iOS)',
    summary:
      'Covers Android (HAL, ART, Fastboot/ADB diagnostics, storage/battery telemetry) and iOS (APFS, Secure Enclave, DFU recovery, legitimate repair pairing) plus safe hardware disassembly.',
    mandatorySafetyWarnings: [
      'LI-ION BATTERY FIRE HAZARD: Never pry glued smartphone batteries with sharp metal tools—use isopropyl-safe adhesive release and plastic spudgers only; discharge battery below 25% before repair.',
      'PRIVACY & ANTI-THEFT COMPLIANCE: Never bypass Activation Lock, FRP, or device passcodes without proof of ownership and lawful authorization.',
    ],
    ppeChecklist: [
      'Safety goggles (glass splinters & battery vent defense), heat-resistant gloves during hotplate screen warming, ESD protection',
    ],
    diagnosticWorkflow: [
      '1. Triage software vs hardware: test safe-mode / OS recovery logs (ADB logcat or iOS panic-full logs) before opening chassis.',
      '2. Test USB-C Power Delivery voltage/current negotiation with an inline USB meter.',
      '3. Disconnect battery flex connector FIRST whenever the phone housing is opened.',
    ],
    symptomTroubleshootingTree: [
      {
        symptom: 'Bootloop after OS update or full storage',
        likelyCauses: ['Zero free internal flash space preventing dalvik/data mount', 'Damaged power/volume flex stuck pressed', 'Failed PMIC rail'],
        safeCheck: 'Test clean USB charging draw and inspect buttons physically before any board-level work.',
      },
    ],
    noFabricationPolicyNote:
      'Proprietary iOS/Android board schematics and Apple/OEM paired component serial behaviors vary by exact model revision; verify official repair manuals.',
    provenance: TECH_PROVENANCE('M2 Mobile Systems Desk', 'Android Open Source Project Architecture / Right-to-Repair Hardware Safety'),
  },
  {
    id: 'domain-f-computing',
    domainId: 'computer_cloud_security',
    domainCode: 'F',
    title: 'Computer Engineering, Software, Cloud Architecture & Defensive Security',
    summary:
      'Covers full-stack TypeScript/Node/React engineering, Linux server hardening, container/cloud reliability, databases, TLS/auth security, and incident defense.',
    mandatorySafetyWarnings: [
      'ZERO-TRUST SECRET HANDLING: Never commit API keys, DB credentials, or JWT secrets into source code, git history, or client bundles.',
      'Always back up production databases and run destructive schema migrations in staged preview environments with supervised approval.',
    ],
    ppeChecklist: [
      'Version control clean branching, automated schema backups, least-privilege IAM tokens, staging verification',
    ],
    diagnosticWorkflow: [
      '1. Reproduce cleanly with minimal test inputs; inspect structured server logs and stack traces.',
      '2. Isolate boundary layers: DNS/TLS -> Reverse Proxy -> Express API Auth -> Validation -> Database Query -> Client State.',
      '3. Fix root causes cleanly (never silence exceptions) and verify with automated build, lint, and regression checks.',
    ],
    symptomTroubleshootingTree: [
      {
        symptom: 'Intermittent state loss or stale UI sync after async API updates',
        likelyCauses: ['Unordered race condition between optimistic push and periodic pull', 'Mutating state inside render updaters'],
        safeCheck: 'Ensure dirty local changes flush prior to pulling remote snapshots and gate overwrites on monotonic sequence/completeness.',
      },
    ],
    noFabricationPolicyNote:
      'Never report tests as passing unless actually executed on the current codebase; disclose exact scope of verification.',
    provenance: TECH_PROVENANCE('M2 Software & Cloud Engineering', 'OWASP ASVS / Twelve-Factor App Methodology'),
  },
  {
    id: 'domain-g-civil',
    domainId: 'civil_construction',
    domainCode: 'G',
    title: 'Civil, Structural & Construction Engineering Principles',
    summary:
      'Covers concrete curing & mix control, foundation drainage, rebar cover/anchorage concepts, load paths, and site excavation/scaffolding safety.',
    mandatorySafetyWarnings: [
      'STRUCTURAL COLLAPSE & TRENCH HAZARD: Never approve load-bearing wall removal, beam sizing, or unshored trench entry (>1.2m–1.5m deep) via AI alone—a licensed structural/civil engineer must sign off on site calculations.',
      'Verify underground electrical/gas/water utilities before any mechanical excavation.',
    ],
    ppeChecklist: [
      'Hard hat (EN 397 / ANSI Z89.1), high-visibility vest, steel-midsole boots, dust/silica respirator during concrete cutting',
    ],
    diagnosticWorkflow: [
      '1. Distinguish hairline shrinkage cracks from active structural diagonal shear/settlement cracks.',
      '2. Assess drainage slope, roof gutter discharge, and subsoil saturation near footings.',
      '3. Escalate any sagging slabs, spalling rebar corrosion, or tilted columns immediately to a licensed structural engineer.',
    ],
    symptomTroubleshootingTree: [
      {
        symptom: 'Horizontal cracking & inward bowing on retaining/basement wall',
        likelyCauses: ['Hydrostatic water pressure behind wall due to clogged weep holes/French drain', 'Expansive clay swelling'],
        safeCheck: 'Inspect exterior grading and surface drainage immediately; do not ignore bowing walls.',
      },
    ],
    noFabricationPolicyNote:
      'M2 will NEVER fabricate concrete grade mixes, reinforcement bar schedules, or wind/seismic load certifications for real construction.',
    provenance: TECH_PROVENANCE('M2 Civil & Structural Reference', 'Eurocode / Nigerian Building Code Safety Fundamentals'),
  },
  {
    id: 'domain-h-specialized',
    domainId: 'other_specialized',
    domainCode: 'H',
    title: 'Specialized Engineering: Solar/Renewable, HVAC, Agri-Tech, Robotics, Telecom & Welding',
    summary:
      'Covers off-grid Solar PV + LiFePO4 inverter sizing principles, HVAC refrigerant & airflow triage, precision agriculture drip/soil sensors, robotics actuators, RF/fiber telecom basics, and welding safety.',
    mandatorySafetyWarnings: [
      'SOLAR PV DC ARC HAZARD: Solar arrays stay energized whenever sunlight hits panels even with the inverter off; use DC-rated isolators and insulated tools.',
      'WELDING & HVAC HAZARDS: Welding requires shade-appropriate auto-darkening helmet and arc-flash shielding for bystanders; refrigerant recovery requires EPA/certified recovery gear (never vent refrigerants).',
    ],
    ppeChecklist: [
      'Domain-specific PPE: Class 0 DC gloves for HV solar strings; welding leather apron + shade helmet + ventilation; RF exposure signage',
    ],
    diagnosticWorkflow: [
      '1. Solar PV: Verify Voc/Isc per string against inverter MPPT maximum cold-weather Voc window before connection.',
      '2. HVAC: Check air filter airflow, condenser coil cleanliness, and capacitor health before blaming refrigerant charge.',
      '3. Robotics/Telecom: Verify supply voltage droop under actuator stall and optical fiber ferrule cleanliness.',
    ],
    symptomTroubleshootingTree: [
      {
        symptom: 'Solar inverter shuts down cleanly around midday or heavy appliance surge',
        likelyCauses: ['Battery BMS over-discharge or over-temperature cutoff', 'Undersized DC battery cables causing excessive voltage drop under surge'],
        safeCheck: 'Measure DC voltage directly at inverter terminals under load vs at battery terminals.',
      },
    ],
    noFabricationPolicyNote:
      'Always read exact inverter MPPT limits, pressure-temperature refrigerant charts, and local telecom RF spectrum licensing rules from official OEM docs.',
    provenance: TECH_PROVENANCE('M2 Multi-Disciplinary Engineering', 'IEC 62109 Solar / ASHRAE HVAC / ISO Robotics Safety'),
  },
];

export function findRelevantTechnicalGuidance(query: string): TechnicalTopicGuide | null {
  const q = (query || '').toLowerCase();
  if (!q) return null;
  if (/\b(breaker|rcd|gfci|wiring|short\s+circuit|three[- ]?phase|earthing|grounding|wutar\s+lantarki)\b/.test(q)) {
    return TECHNICAL_DOMAINS[0];
  }
  if (/\b(pcb|mosfet|capacitor|oscilloscope|microcontroller|esp32|stm32|i2c|spi|smps)\b/.test(q)) {
    return TECHNICAL_DOMAINS[1];
  }
  if (/\b(bearing|cavitation|pump|hydraulic|pneumatic|lathe|shaft\s+alignment|gearbox)\b/.test(q)) {
    return TECHNICAL_DOMAINS[2];
  }
  if (/\b(obd-?ii|alternator|radiator|brake|automotive|car\s+engine|ev\s+battery)\b/.test(q)) {
    return TECHNICAL_DOMAINS[3];
  }
  if (/\b(android|ios|smartphone\s+repair|adb|fastboot|dfu|phone\s+screen|pmic)\b/.test(q)) {
    return TECHNICAL_DOMAINS[4];
  }
  if (/\b(concrete|rebar|foundation|retaining\s+wall|structural|excavation|civil\s+engineer)\b/.test(q)) {
    return TECHNICAL_DOMAINS[6];
  }
  if (/\b(solar|mppt|lifepo4|hvac|refrigerant|welding|fiber\s+optic|robotics|irrigation)\b/.test(q)) {
    return TECHNICAL_DOMAINS[7];
  }
  return null;
}
