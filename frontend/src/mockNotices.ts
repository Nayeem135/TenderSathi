// Sample tender notices and the fit-score rules for mock mode (mocks.ts).
//
// The notices are made up but realistic: Bangladeshi procuring entities,
// districts and amounts. Their dates are set relative to today, so the demo
// always has notices that are open, closing soon and already closed, however
// long after this was written it is run. The document links point at
// example.org on purpose: they are not real tenders.
//
// The fit rules are the backend's rules, written again here: four rules,
// 25 points each for "met". Missing data on either side is "unknown" and
// scores nothing; it is never guessed as a pass.

import type {
  CompanyProfile,
  FitReason,
  Notice,
  NoticeCategory,
  PastContract,
} from "./api";
import { formatLakhCrore } from "./format";

// The fields of a notice that do not depend on who is looking.
export type BaseNotice = Omit<Notice, "fit_score" | "fit_reasons" | "is_saved" | "saved_tender_id">;

const LAKH = 100_000;

// [ref, title, procuring entity, category, district, value (lakh),
//  required turnover (lakh), required years, tender security (lakh),
//  published (days ago), deadline (days from now), has a PDF link]
type Row = [
  string,
  string,
  string,
  NoticeCategory,
  string,
  number | null,
  number | null,
  number | null,
  number | null,
  number,
  number,
  boolean,
];

const ROWS: Row[] = [
  ["eGP-1042337", "Improvement of Ullapara–Salanga road, package 3", "LGED, Sirajganj", "works", "Sirajganj", 450, 300, 5, 9, 6, 15, true],
  ["eGP-1042410", "Construction of 4-storey academic building, Shahjadpur Govt. College", "Education Engineering Department", "works", "Sirajganj", 620, 400, 7, 12.4, 3, 21, true],
  ["eGP-1041988", "Re-excavation of Ichamati canal, 6.2 km", "Bangladesh Water Development Board, Pabna", "works", "Pabna", 280, 150, 5, 5.6, 10, 2, false],
  ["eGP-1042155", "Rehabilitation of Bogura–Natore highway, km 34–41", "Roads and Highways Department, Bogura", "works", "Bogura", 1850, 1200, 10, 37, 8, 26, true],
  ["eGP-1042501", "Supply of 25 desktop computers and UPS units", "Upazila Parishad, Tangail Sadar", "goods", "Tangail", 32, 50, 3, 0.6, 2, 12, false],
  ["eGP-1042033", "Construction of RCC bridge (36 m) over Karatoya river", "LGED, Rangpur", "works", "Rangpur", 980, 600, 8, 19.6, 12, 1, true],
  ["eGP-1042602", "Rural water supply: 120 deep tubewells with platforms", "DPHE, Kurigram", "works", "Kurigram", 210, 120, 5, 4.2, 4, 18, false],
  ["eGP-1041877", "Supply of laboratory equipment for district hospital", "Directorate General of Health Services", "goods", "Rajshahi", 145, 200, 5, 2.9, 15, -3, false],
  ["eGP-1042288", "Drainage improvement in ward 12 and 13", "Chattogram City Corporation", "works", "Chattogram", 390, 250, 5, 7.8, 7, 9, true],
  ["eGP-1042319", "Consultancy for design and supervision of upazila complex", "Public Works Department", "services", "Cumilla", 85, 100, 7, null, 5, 24, false],
  ["eGP-1042377", "Construction of union parishad complex building", "LGED, Mymensingh", "works", "Mymensingh", 175, 100, 3, 3.5, 6, 11, true],
  ["eGP-1041925", "Bank protection works at Chauhali, 1.1 km", "Bangladesh Water Development Board, Sirajganj", "works", "Sirajganj", 2400, 1500, 10, 48, 18, -6, true],
  ["eGP-1042444", "Supply of 2 road rollers and 1 excavator", "Roads and Highways Department, Khulna", "goods", "Khulna", 360, 400, 5, 7.2, 3, 16, false],
  ["eGP-1042058", "Upgrading of Jashore–Benapole link road, package 1", "LGED, Jashore", "works", "Jashore", 520, 350, 5, 10.4, 9, 3, true],
  ["eGP-1042511", "Security services for district office complex (2 years)", "Deputy Commissioner's Office, Gazipur", "services", "Gazipur", 48, null, 3, 1, 1, 20, false],
  ["eGP-1042120", "Construction of 50-bed hospital extension", "Health Engineering Department", "works", "Barishal", 1450, 900, 8, 29, 11, 27, true],
  ["eGP-1042199", "Footpath and street lighting, Zindabazar to Ambarkhana", "Sylhet City Corporation", "works", "Sylhet", 230, 150, 3, null, 8, 13, false],
  ["eGP-1042466", "Supply of furniture for 40 primary schools", "Directorate of Primary Education", "goods", "Dinajpur", 96, 80, 3, 1.9, 4, 10, false],
  ["eGP-1041990", "Construction of cyclone shelter cum primary school", "LGED, Cox's Bazar", "works", "Cox's Bazar", 310, 200, 5, 6.2, 14, 5, true],
  ["eGP-1042233", "Periodic maintenance of 14 km rural roads", "LGED, Noakhali", "works", "Noakhali", 160, null, 3, 3.2, 7, 8, false],
  ["eGP-1042355", "Water treatment plant civil works, phase 2", "Dhaka WASA", "works", "Dhaka", 3200, 2000, 10, 64, 6, 33, true],
  ["eGP-1042391", "Feasibility study for river port terminal", "Bangladesh Inland Water Transport Authority", "services", "Narayanganj", 120, null, 10, null, 5, 19, false],
  ["eGP-1042075", "Construction of 3-storey madrasa academic building", "Education Engineering Department", "works", "Faridpur", 240, 150, 5, 4.8, 13, -1, false],
  ["eGP-1042530", "Railway level crossing gate improvement, 9 locations", "Bangladesh Railway", "works", "Pabna", 135, 90, 3, 2.7, 1, 14, true],
  ["eGP-1042268", "Supply of irrigation pumps and pipes", "Bangladesh Agricultural Development Corporation", "goods", "Rajshahi", 210, 250, 5, null, 9, 7, false],
  ["eGP-1042425", "Kitchen market and shed construction, Belkuchi", "LGED, Sirajganj", "works", "Sirajganj", 95, 60, 3, 1.9, 4, 22, true],
  ["eGP-1042140", "Embankment raising and slope protection, 3.5 km", "Bangladesh Water Development Board, Kurigram", "works", "Kurigram", 760, null, null, 15.2, 10, 17, false],
  ["eGP-1042488", "Upazila road (Tarash–Raiganj) widening", "LGED, Sirajganj", "works", "Sirajganj", 340, 250, 5, 6.8, 2, 2, true],
  ["eGP-1041950", "Construction of fire service station", "Public Works Department", "works", "Tangail", 410, 300, 7, 8.2, 20, -10, false],
  ["eGP-1042555", "Cleaning and waste collection services (1 year)", "Gazipur City Corporation", "services", "Gazipur", 70, null, null, 1.4, 0, 28, false],
];

const DAY = 24 * 60 * 60 * 1000;

function lakh(value: number | null): string | null {
  return value === null ? null : (value * LAKH).toFixed(2);
}

// Builds the notices with dates counted from `now`. Bids close at noon.
export function sampleNotices(now: Date = new Date()): BaseNotice[] {
  return ROWS.map((row, index) => {
    const [ref, title, entity, category, district, value, turnover, years, security, published, deadline, hasPdf] = row;
    const closing = new Date(now.getTime() + deadline * DAY);
    closing.setHours(12, 0, 0, 0);
    return {
      id: index + 1,
      source: "sample",
      source_ref: ref,
      title,
      procuring_entity: entity,
      category,
      location: district,
      estimated_value: lakh(value),
      required_turnover: lakh(turnover),
      required_experience_years: years,
      tender_security: lakh(security),
      published_at: new Date(now.getTime() - published * DAY).toISOString(),
      deadline: closing.toISOString(),
      document_url: hasPdf ? `https://tenders.example.org/${ref}.pdf` : null,
    };
  });
}

// ---- fit score ---------------------------------------------------------------

// Past contracts have a free-text "type". Anything that mentions supply or
// equipment counts as goods, consultancy or services as services, and
// everything else as works, which is what most construction firms record.
export function contractCategory(type: string | null): NoticeCategory {
  const text = (type ?? "").toLowerCase();
  if (/supply|goods|equipment|procure/.test(text)) return "goods";
  if (/consult|service|design|supervis/.test(text)) return "services";
  return "works";
}

function money(value: string): string {
  return `Tk ${formatLakhCrore(value)}`;
}

export function fitReasons(
  notice: BaseNotice,
  profile: CompanyProfile | undefined,
  contracts: PastContract[],
  now: Date = new Date(),
): FitReason[] {
  const reasons: FitReason[] = [];

  // Turnover.
  if (notice.required_turnover === null) {
    reasons.push({ rule: "turnover", status: "unknown", message: "The notice does not state a turnover requirement." });
  } else if (!profile?.annual_turnover) {
    reasons.push({ rule: "turnover", status: "unknown", message: "Add your annual turnover to the profile to check this." });
  } else {
    const met = Number(profile.annual_turnover) >= Number(notice.required_turnover);
    reasons.push({
      rule: "turnover",
      status: met ? "met" : "not_met",
      message: `Turnover ${money(profile.annual_turnover)} against ${money(notice.required_turnover)} required.`,
    });
  }

  // Experience.
  if (notice.required_experience_years === null) {
    reasons.push({ rule: "experience", status: "unknown", message: "The notice does not state the years of experience needed." });
  } else if (profile?.years_of_experience == null) {
    reasons.push({ rule: "experience", status: "unknown", message: "Add your years of experience to the profile to check this." });
  } else {
    const met = profile.years_of_experience >= notice.required_experience_years;
    reasons.push({
      rule: "experience",
      status: met ? "met" : "not_met",
      message: `${profile.years_of_experience} years of experience against ${notice.required_experience_years} required.`,
    });
  }

  // Similar past contracts.
  if (contracts.length === 0) {
    reasons.push({ rule: "similar_contracts", status: "unknown", message: "No past contracts are recorded yet." });
  } else {
    const similar = contracts.filter((c) => contractCategory(c.type) === notice.category).length;
    reasons.push({
      rule: "similar_contracts",
      status: similar > 0 ? "met" : "not_met",
      message:
        similar > 0
          ? `${similar} past ${notice.category} contract${similar === 1 ? "" : "s"} on record.`
          : `None of your past contracts are ${notice.category} contracts.`,
    });
  }

  // Deadline.
  const open = new Date(notice.deadline).getTime() > now.getTime();
  reasons.push({
    rule: "deadline",
    status: open ? "met" : "not_met",
    message: open ? "Still open for bids." : "The deadline has passed.",
  });

  return reasons;
}

// 25 points for each rule that is met.
export function fitScore(reasons: FitReason[]): number {
  return Math.round((100 * reasons.filter((r) => r.status === "met").length) / reasons.length);
}
