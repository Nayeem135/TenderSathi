// AuthSlideshow: pictures of public works and tender paperwork, one after
// another, each with a motivational line. It fills the right half of the
// sign-in page.
//
// - Each picture slowly zooms while it is shown, then fades into the next.
// - It never stops: after the last picture it starts again from the first.
// - The dots at the bottom jump to a picture; the show carries on from there.
// - With "reduce motion" set on the device, the zoom is left out.
//
// The pictures are landscape and the panel is tall, so each picture sits in
// the middle with its own sky colour above it and its ground colour below,
// where the caption goes. Nothing is cut off.
import { useEffect, useState, type ComponentType } from "react";

import {
  BridgeScene,
  BuildingScene,
  ContractScene,
  DocumentsScene,
  EmbankmentScene,
  HospitalScene,
  OnlineBidScene,
  RoadScene,
  SchoolScene,
  WaterScene,
} from "./authIllustrations";

type Slide = {
  Scene: ComponentType;
  // The colour at the top and bottom edge of the picture, continued above
  // and below it.
  sky: string;
  ground: string;
  tag: string;
  line: string;
  note: string;
};

const SLIDES: Slide[] = [
  {
    Scene: BridgeScene,
    sky: "#0e1d4a",
    ground: "#1a3a9c",
    tag: "Bridges & culverts",
    line: "Build what connects people.",
    note: "The right tender, checked properly, is where every big project starts.",
  },
  {
    Scene: BuildingScene,
    sky: "#13245a",
    ground: "#16275e",
    tag: "Buildings",
    line: "Strong firms grow one qualified bid at a time.",
    note: "Know your turnover and experience match before you buy the schedule.",
  },
  {
    Scene: RoadScene,
    sky: "#102559",
    ground: "#14532d",
    tag: "Roads & highways",
    line: "Check first. Then every road leads somewhere.",
    note: "Find open notices that fit your firm, and skip the ones that don't.",
  },
  {
    Scene: EmbankmentScene,
    sky: "#0f2456",
    ground: "#1d4ed8",
    tag: "Rivers & embankments",
    line: "Protect the land, and the people on it.",
    note: "Record every completed work: similar-works clauses count them.",
  },
  {
    Scene: DocumentsScene,
    sky: "#16285f",
    ground: "#0f1d4a",
    tag: "Tender documents",
    line: "Read every clause. Miss nothing.",
    note: "Each condition is marked met, not met or needs review, with its page.",
  },
  {
    Scene: SchoolScene,
    sky: "#13265c",
    ground: "#166534",
    tag: "Schools & colleges",
    line: "Every classroom built opens a future.",
    note: "Education works tenders are scored for fit, just like the rest.",
  },
  {
    Scene: WaterScene,
    sky: "#0e2050",
    ground: "#234430",
    tag: "Water & sanitation",
    line: "Clean water starts with a contract done right.",
    note: "Works, goods and services: every kind of notice can be checked.",
  },
  {
    Scene: HospitalScene,
    sky: "#0f2154",
    ground: "#1e293b",
    tag: "Health facilities",
    line: "Build the places where people get better.",
    note: "Big projects ask for big turnover. Know where you stand first.",
  },
  {
    Scene: OnlineBidScene,
    sky: "#121f55",
    ground: "#0f1a3d",
    tag: "Online submission",
    line: "Submit with confidence, not with doubt.",
    note: "Be sure every condition is met before the deadline clock runs out.",
  },
  {
    Scene: ContractScene,
    sky: "#111f52",
    ground: "#0e1b45",
    tag: "Contracts & deadlines",
    line: "Find your gaps early, and close them in time.",
    note: "Saved tenders remind you when a deadline is close.",
  },
];

const SHOW_FOR_MS = 6000;

export default function AuthSlideshow() {
  const [index, setIndex] = useState(0);
  const [reduceMotion] = useState(
    () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
  );

  // Move on after SHOW_FOR_MS, wrapping round to the first picture. The
  // timer restarts whenever the picture changes, including after a dot click.
  useEffect(() => {
    const timer = setTimeout(() => setIndex((current) => (current + 1) % SLIDES.length), SHOW_FOR_MS);
    return () => clearTimeout(timer);
  }, [index]);

  const slide = SLIDES[index];

  return (
    <section aria-roledescription="carousel" aria-label="Public works and tenders" className="absolute inset-0">
      {SLIDES.map(({ Scene, sky, ground, tag }, position) => (
        <div
          key={tag}
          aria-hidden={position !== index}
          className={`absolute inset-0 overflow-hidden transition-opacity duration-1000 ease-out ${position === index ? "opacity-100" : "opacity-0"}`}
        >
          {/* The key restarts the slow zoom each time the picture comes back. */}
          <div
            key={position === index ? `on-${index}` : "off"}
            className={`flex size-full flex-col ${position === index && !reduceMotion ? "animate-ken-burns" : ""}`}
            style={{ animationDuration: `${SHOW_FOR_MS + 1500}ms` }}
          >
            <div className="flex-1" style={{ background: sky }} />
            <div className="aspect-[3/2] w-full shrink-0">
              <Scene />
            </div>
            <div className="flex-[1.35]" style={{ background: ground }} />
          </div>
        </div>
      ))}

      {/* The caption, over a dark fade so it reads well on every picture. */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent px-10 pt-24 pb-8">
        <div key={index} aria-live="polite" className={reduceMotion ? "" : "animate-rise"}>
          <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-medium tracking-wide text-brand-100 ring-1 ring-white/20 backdrop-blur">
            {slide.tag}
          </span>
          <p className="mt-3 max-w-lg font-display text-[2.1rem] leading-tight text-white italic">{slide.line}</p>
          <p className="mt-1.5 max-w-md text-sm text-brand-100">{slide.note}</p>
        </div>

        {/* One dot per picture; the current one fills up while it is shown. */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {SLIDES.map(({ tag }, position) => (
            <button
              key={tag}
              type="button"
              onClick={() => setIndex(position)}
              aria-label={`Picture ${position + 1} of ${SLIDES.length}: ${tag}`}
              aria-current={position === index}
              className={`relative h-1.5 overflow-hidden rounded-full bg-white/25 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${position === index ? "w-10" : "w-4 hover:bg-white/40"}`}
            >
              {position === index && (
                <span
                  key={index}
                  className={`absolute inset-y-0 left-0 rounded-full bg-white ${reduceMotion ? "w-full" : "animate-fill"}`}
                  style={{ animationDuration: `${SHOW_FOR_MS}ms` }}
                />
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
