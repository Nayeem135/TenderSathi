// Illustrations for the website (LandingPage): public works, the tender
// paperwork behind them, and the goods and services tenders buy. Drawn here as SVG, so they are original, load
// instantly, work offline and stay sharp at any size.
//
// Every scene is drawn on a 600 x 400 canvas. The slideshow shows it whole
// and continues its sky colour above it and its ground colour below it.
import type { ReactNode } from "react";

function Scene({
  id,
  children,
  top = "#0e1d4a",
  bottom = "#2a4db0",
  ground = "#0f1d4a",
}: {
  id: string;
  children: ReactNode;
  top?: string;
  bottom?: string;
  ground?: string;
}) {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" className="size-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
        <radialGradient id={`${id}-sun`}>
          <stop offset="0" stopColor="#fde68a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="400" fill={`url(#${id}-sky)`} />
      <rect y="396" width="600" height="4" fill={ground} />
      {children}
    </svg>
  );
}

// A tied-arch bridge over a river at dusk.
export function BridgeScene() {
  const hangers = [200, 240, 280, 320, 360, 400];
  const archY = (x: number) => 170 + 0.002948 * (x - 300) ** 2;
  return (
    <Scene id="bridge" ground="#1a3a9c">
      <circle cx="470" cy="105" r="90" fill="url(#bridge-sun)" />
      <circle cx="470" cy="105" r="30" fill="#fde68a" opacity="0.9" />
      <path d="M0 255 Q120 200 240 240 T480 225 T600 240 V300 H0Z" fill="#162a63" />
      <rect y="290" width="600" height="110" fill="#1a3a9c" />
      {[310, 330, 352, 376].map((y, i) => (
        <path key={y} d={`M${30 + i * 25} ${y} h120 M${300 - i * 20} ${y + 6} h160`} stroke="#93c5fd" strokeOpacity="0.25" strokeWidth="3" strokeLinecap="round" />
      ))}
      {/* piers */}
      <rect x="80" y="236" width="22" height="70" fill="#94a3b8" />
      <rect x="498" y="236" width="22" height="70" fill="#94a3b8" />
      {/* arch and hangers */}
      <path d="M90 300 Q300 40 510 300" fill="none" stroke="#e2e8f0" strokeWidth="9" />
      {hangers.map((x) => (
        <line key={x} x1={x} y1={archY(x)} x2={x} y2="230" stroke="#cbd5e1" strokeWidth="2.5" />
      ))}
      {/* deck */}
      <rect x="30" y="228" width="540" height="12" rx="2" fill="#f1f5f9" />
      <rect x="30" y="240" width="540" height="5" fill="#64748b" />
      {/* traffic */}
      <rect x="150" y="216" width="30" height="12" rx="3" fill="#f59e0b" />
      <rect x="330" y="214" width="44" height="14" rx="3" fill="#60a5fa" />
      <rect x="430" y="217" width="26" height="11" rx="3" fill="#f87171" />
      {/* reflection */}
      <path d="M90 300 Q300 470 510 300" fill="none" stroke="#e2e8f0" strokeOpacity="0.12" strokeWidth="8" />
    </Scene>
  );
}

// A building going up, with a tower crane lifting a beam.
export function BuildingScene() {
  const floors = [0, 1, 2, 3, 4];
  const bays = [0, 1, 2, 3, 4];
  return (
    <Scene id="building" top="#13245a" bottom="#3a63c9" ground="#16275e">
      <circle cx="110" cy="95" r="80" fill="url(#building-sun)" />
      <path d="M0 300 L80 270 L170 290 L260 262 L360 285 L460 258 L600 280 V400 H0Z" fill="#1b3277" />
      <rect y="330" width="600" height="70" fill="#16275e" />
      {/* the building: finished floors with windows, then bare columns */}
      <rect x="120" y="170" width="200" height="160" fill="#1e3a8a" />
      {floors.map((f) =>
        bays.map((b) => (
          <rect
            key={`${f}-${b}`}
            x={130 + b * 38}
            y={180 + f * 30}
            width="24"
            height="18"
            rx="2"
            fill={(f + b) % 3 === 0 ? "#fbbf24" : "#3b5fc4"}
            opacity={(f + b) % 3 === 0 ? 0.85 : 1}
          />
        )),
      )}
      {[120, 160, 200, 240, 280, 320].map((x) => (
        <rect key={x} x={x - 3} y="120" width="6" height="52" fill="#94a3b8" />
      ))}
      <rect x="117" y="140" width="206" height="5" fill="#94a3b8" />
      {/* tower crane */}
      <g stroke="#fbbf24" strokeWidth="3" fill="none">
        <path d="M385 330 V75 M405 330 V75" />
        {[90, 120, 150, 180, 210, 240, 270, 300].map((y) => (
          <path key={y} d={`M385 ${y} L405 ${y + 30}`} />
        ))}
        <path d="M290 78 H575 M300 92 H575" />
        {[320, 360, 400, 440, 480, 520, 560].map((x) => (
          <path key={x} d={`M${x} 78 L${x + 20} 92`} />
        ))}
        <path d="M395 50 L300 78 M395 50 L575 78" strokeWidth="2" />
      </g>
      <path d="M385 75 L395 48 L405 75Z" fill="#fbbf24" />
      <rect x="285" y="80" width="28" height="22" fill="#64748b" />
      <rect x="380" y="92" width="30" height="18" rx="2" fill="#f59e0b" />
      {/* hook and beam */}
      <rect x="490" y="88" width="16" height="8" fill="#e2e8f0" />
      <line x1="498" y1="96" x2="498" y2="190" stroke="#e2e8f0" strokeWidth="2" />
      <path d="M492 190 h12 l-6 8z" fill="#e2e8f0" />
      <rect x="455" y="198" width="86" height="9" rx="1" fill="#f59e0b" />
    </Scene>
  );
}

// A new road across green country, with a roller and cones.
export function RoadScene() {
  return (
    <Scene id="road" top="#102559" bottom="#4f7fe0" ground="#14532d">
      <circle cx="300" cy="190" r="110" fill="url(#road-sun)" />
      <circle cx="300" cy="200" r="34" fill="#fde68a" opacity="0.85" />
      <path d="M0 230 Q150 190 300 225 T600 215 V400 H0Z" fill="#166534" opacity="0.85" />
      <path d="M0 265 Q180 235 330 262 T600 250 V400 H0Z" fill="#14532d" />
      {/* road in perspective */}
      <path d="M110 400 L292 232 L308 232 L490 400Z" fill="#334155" />
      <path d="M110 400 L292 232 M490 400 L308 232" stroke="#e2e8f0" strokeWidth="3" />
      {[
        [300, 245, 2, 8],
        [300, 268, 3, 13],
        [300, 302, 4, 20],
        [300, 352, 6, 32],
      ].map(([x, y, w, h]) => (
        <rect key={y} x={x - w / 2} y={y} width={w} height={h} fill="#fbbf24" />
      ))}
      {/* cones */}
      {[
        [150, 352],
        [190, 318],
        [420, 336],
      ].map(([x, y]) => (
        <g key={x}>
          <path d={`M${x - 10} ${y + 22} L${x} ${y} L${x + 10} ${y + 22}Z`} fill="#f97316" />
          <rect x={x - 6} y={y + 10} width="12" height="4" fill="#fff" />
        </g>
      ))}
      {/* road roller */}
      <g>
        <rect x="350" y="300" width="74" height="34" rx="4" fill="#f59e0b" />
        <rect x="380" y="276" width="36" height="28" rx="3" fill="#fbbf24" />
        <rect x="386" y="282" width="24" height="14" rx="2" fill="#bfdbfe" />
        <rect x="318" y="312" width="44" height="34" rx="17" fill="#94a3b8" />
        <circle cx="410" cy="342" r="14" fill="#1e293b" />
        <circle cx="410" cy="342" r="5" fill="#94a3b8" />
      </g>
    </Scene>
  );
}

// Tender documents being checked: ticks, a magnifier and a stamp.
export function DocumentsScene() {
  return (
    <Scene id="docs" top="#16285f" bottom="#2c4aa6">
      <rect y="300" width="600" height="100" fill="#0f1d4a" />
      <ellipse cx="300" cy="320" rx="230" ry="18" fill="#000" opacity="0.2" />
      {/* the pile */}
      <rect x="170" y="70" width="230" height="250" rx="6" fill="#cbd5e1" transform="rotate(-7 285 195)" />
      <rect x="185" y="62" width="230" height="250" rx="6" fill="#e2e8f0" transform="rotate(4 300 187)" />
      {/* the top sheet */}
      <g transform="rotate(-1.5 300 190)">
        <rect x="180" y="58" width="240" height="262" rx="6" fill="#ffffff" />
        <rect x="200" y="80" width="120" height="10" rx="3" fill="#1e3a8a" />
        <rect x="200" y="96" width="80" height="6" rx="3" fill="#94a3b8" />
        {[130, 165, 200, 235, 270].map((y, i) => (
          <g key={y}>
            <circle cx="210" cy={y} r="9" fill={i === 3 ? "#fee2e2" : "#dcfce7"} />
            <path
              d={i === 3 ? `M205 ${y - 5} l10 10 m0 -10 l-10 10` : `M205 ${y} l4 4 l7 -8`}
              stroke={i === 3 ? "#dc2626" : "#16a34a"}
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
            />
            <rect x="228" y={y - 7} width={150 - (i % 2) * 30} height="6" rx="3" fill="#cbd5e1" />
            <rect x="228" y={y + 2} width={90 + (i % 3) * 15} height="5" rx="2.5" fill="#e2e8f0" />
          </g>
        ))}
      </g>
      {/* stamp */}
      <g transform="rotate(-14 380 260)" opacity="0.9">
        <circle cx="380" cy="262" r="34" fill="none" stroke="#2563eb" strokeWidth="4" />
        <circle cx="380" cy="262" r="27" fill="none" stroke="#2563eb" strokeWidth="1.5" />
        <text x="380" y="266" textAnchor="middle" fontSize="11" fontWeight="700" fill="#2563eb" fontFamily="monospace">
          CHECKED
        </text>
      </g>
      {/* magnifier */}
      <g>
        <circle cx="455" cy="150" r="44" fill="#bfdbfe" fillOpacity="0.35" stroke="#f1f5f9" strokeWidth="9" />
        <path d="M486 183 L540 240" stroke="#f59e0b" strokeWidth="16" strokeLinecap="round" />
      </g>
    </Scene>
  );
}

// A signed contract and a calendar with the deadline ringed.
export function ContractScene() {
  return (
    <Scene id="contract" top="#111f52" bottom="#3157c2" ground="#0e1b45">
      <rect y="305" width="600" height="95" fill="#0e1b45" />
      {/* contract */}
      <g transform="rotate(-4 230 190)">
        <rect x="110" y="60" width="230" height="260" rx="6" fill="#ffffff" />
        <rect x="130" y="82" width="140" height="11" rx="3" fill="#1e3a8a" />
        {[112, 128, 144, 160, 176, 192, 208].map((y, i) => (
          <rect key={y} x="130" y={y} width={190 - (i % 3) * 25} height="6" rx="3" fill="#cbd5e1" />
        ))}
        <path d="M135 268 c15 -25 25 10 38 -8 s18 -14 26 4 s14 -6 22 -2" stroke="#1e3a8a" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="130" y="280" width="110" height="3" fill="#94a3b8" />
        <circle cx="300" cy="275" r="22" fill="#dc2626" opacity="0.85" />
        <circle cx="300" cy="275" r="14" fill="none" stroke="#fecaca" strokeWidth="2" />
      </g>
      {/* pen */}
      <g transform="rotate(35 300 300)">
        <rect x="250" y="292" width="110" height="12" rx="6" fill="#0f172a" />
        <rect x="335" y="292" width="25" height="12" rx="3" fill="#fbbf24" />
        <path d="M250 292 l-16 6 l16 6z" fill="#e2e8f0" />
      </g>
      {/* calendar */}
      <g transform="rotate(5 455 170)">
        <rect x="380" y="85" width="150" height="160" rx="10" fill="#f8fafc" />
        <rect x="380" y="85" width="150" height="38" rx="10" fill="#2563eb" />
        <rect x="380" y="110" width="150" height="13" fill="#2563eb" />
        <text x="455" y="110" textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff" fontFamily="sans-serif">
          DEADLINE
        </text>
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3, 4].map((col) => (
            <rect key={`${row}-${col}`} x={393 + col * 27} y={136 + row * 26} width="18" height="16" rx="3" fill="#e2e8f0" />
          )),
        )}
        <circle cx="455" cy="196" r="17" fill="none" stroke="#dc2626" strokeWidth="3.5" />
      </g>
    </Scene>
  );
}

// A river bank protected by concrete blocks, with trees on the embankment.
export function EmbankmentScene() {
  const blocks: [number, number][] = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 9; col++) blocks.push([40 + col * 34 + row * 22, 236 + row * 20]);
  }
  return (
    <Scene id="embank" top="#0f2456" bottom="#3d6fd6" ground="#1d4ed8">
      <circle cx="500" cy="95" r="85" fill="url(#embank-sun)" />
      <circle cx="500" cy="95" r="26" fill="#fde68a" opacity="0.9" />
      {/* the embankment and its slope */}
      <path d="M0 200 H360 L470 300 H0Z" fill="#3f6212" />
      <path d="M0 196 H362 L372 205 H0Z" fill="#65a30d" />
      {blocks.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="28" height="15" rx="2" fill="#cbd5e1" stroke="#94a3b8" />
      ))}
      {/* trees */}
      {[60, 140, 250].map((x) => (
        <g key={x}>
          <rect x={x - 3} y="160" width="6" height="40" fill="#78350f" />
          <circle cx={x} cy="150" r="24" fill="#15803d" />
          <circle cx={x + 14} cy="160" r="16" fill="#16a34a" />
        </g>
      ))}
      {/* the river */}
      <path d="M0 300 H600 V400 H0Z" fill="#1d4ed8" />
      {[320, 345, 372].map((y, i) => (
        <path
          key={y}
          d={`M${60 + i * 40} ${y} h140 M${330 - i * 30} ${y + 8} h170`}
          stroke="#bfdbfe"
          strokeOpacity="0.3"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
      {/* a country boat */}
      <path d="M430 330 Q480 350 540 330 L530 342 Q480 356 440 342Z" fill="#92400e" />
      <path d="M478 330 V292 L506 326Z" fill="#f8fafc" />
    </Scene>
  );
}

// An overhead water tank on legs, a pipe to the houses and a hand tubewell.
export function WaterScene() {
  return (
    <Scene id="water" top="#0e2050" bottom="#3767cf" ground="#234430">
      <circle cx="120" cy="90" r="80" fill="url(#water-sun)" />
      <path d="M0 290 Q200 262 400 285 T600 278 V400 H0Z" fill="#1f3a2a" />
      <path d="M0 318 Q220 300 420 318 T600 312 V400 H0Z" fill="#234430" />
      {/* tank on its tower */}
      <path d="M300 290 L320 150 M400 290 L380 150 M310 220 H390 M315 185 H385 M306 255 H394" stroke="#94a3b8" strokeWidth="6" />
      <path d="M305 220 L395 185 M305 185 L395 220 M302 255 L398 220" stroke="#94a3b8" strokeWidth="3" />
      <rect x="290" y="75" width="120" height="78" rx="10" fill="#e2e8f0" />
      <rect x="290" y="75" width="120" height="16" rx="8" fill="#cbd5e1" />
      <path d="M290 120 Q350 135 410 120 V143 Q350 158 290 143Z" fill="#60a5fa" opacity="0.6" />
      <rect x="345" y="153" width="10" height="140" fill="#64748b" />
      {/* pipe to the houses */}
      <path d="M350 300 H510 V286" stroke="#64748b" strokeWidth="9" fill="none" strokeLinejoin="round" />
      {[
        [470, 240],
        [530, 252],
      ].map(([x, y]) => (
        <g key={x}>
          <rect x={x} y={y} width="54" height="40" fill="#fde68a" />
          <path d={`M${x - 8} ${y} L${x + 27} ${y - 26} L${x + 62} ${y}Z`} fill="#b45309" />
          <rect x={x + 20} y={y + 16} width="14" height="24" fill="#92400e" />
        </g>
      ))}
      {/* hand tubewell */}
      <rect x="140" y="262" width="12" height="60" fill="#16a34a" />
      <rect x="128" y="258" width="36" height="12" rx="3" fill="#15803d" />
      <path d="M164 262 L205 240" stroke="#15803d" strokeWidth="6" strokeLinecap="round" />
      <path d="M128 268 h-14 v10" stroke="#15803d" strokeWidth="6" fill="none" />
      <path d="M114 282 q-3 10 0 18 q3 -8 0 -18" fill="#93c5fd" />
      <ellipse cx="114" cy="324" rx="24" ry="5" fill="#93c5fd" opacity="0.6" />
    </Scene>
  );
}

// A school building with the national flag and a tree.
export function SchoolScene() {
  return (
    <Scene id="school" top="#13265c" bottom="#4a78dc" ground="#166534">
      <circle cx="480" cy="85" r="80" fill="url(#school-sun)" />
      <rect y="300" width="600" height="100" fill="#166534" />
      <path d="M0 300 H600" stroke="#15803d" strokeWidth="6" />
      {/* building */}
      <rect x="140" y="150" width="300" height="150" fill="#f1f5f9" />
      <rect x="140" y="150" width="300" height="14" fill="#1e3a8a" />
      <rect x="250" y="112" width="80" height="50" fill="#e2e8f0" />
      <path d="M240 114 L290 86 L340 114Z" fill="#1e3a8a" />
      <circle cx="290" cy="132" r="11" fill="#fbbf24" />
      {[0, 1].map((floor) =>
        [0, 1, 2, 3, 4, 5].map((bay) => (
          <rect key={`${floor}-${bay}`} x={158 + bay * 47} y={178 + floor * 56} width="30" height="30" rx="2" fill="#93c5fd" />
        )),
      )}
      <rect x="268" y="236" width="44" height="64" fill="#1e3a8a" />
      <rect x="140" y="222" width="300" height="5" fill="#cbd5e1" />
      {/* flag: green with a red disc */}
      <rect x="480" y="120" width="4" height="180" fill="#cbd5e1" />
      <rect x="484" y="122" width="60" height="36" fill="#15803d" />
      <circle cx="511" cy="140" r="11" fill="#dc2626" />
      {/* tree */}
      <rect x="66" y="230" width="10" height="72" fill="#78350f" />
      <circle cx="71" cy="215" r="38" fill="#15803d" />
      <circle cx="94" cy="232" r="22" fill="#16a34a" />
      {/* path to the door */}
      <path d="M268 300 L250 400 H330 L312 300Z" fill="#d6d3d1" opacity="0.7" />
    </Scene>
  );
}

// A health centre with a plus sign and an ambulance.
export function HospitalScene() {
  return (
    <Scene id="hospital" top="#0f2154" bottom="#3a6bd4" ground="#1e293b">
      <circle cx="110" cy="80" r="75" fill="url(#hospital-sun)" />
      <rect y="315" width="600" height="85" fill="#1e293b" />
      <rect y="312" width="600" height="6" fill="#475569" />
      {/* main block and wing */}
      <rect x="170" y="110" width="210" height="205" fill="#f8fafc" />
      <rect x="380" y="180" width="140" height="135" fill="#e2e8f0" />
      <rect x="170" y="110" width="210" height="10" fill="#0ea5e9" />
      {[0, 1, 2, 3].map((floor) =>
        [0, 1, 2, 3].map((bay) => (
          <rect key={`${floor}-${bay}`} x={188 + bay * 48} y={136 + floor * 40} width="30" height="22" rx="2" fill="#7dd3fc" />
        )),
      )}
      {[0, 1].map((floor) =>
        [0, 1].map((bay) => (
          <rect key={`w${floor}-${bay}`} x={402 + bay * 58} y={200 + floor * 42} width="40" height="24" rx="2" fill="#7dd3fc" />
        )),
      )}
      <rect x="248" y="270" width="54" height="45" fill="#0369a1" />
      {/* plus sign */}
      <rect x="250" y="60" width="50" height="50" rx="8" fill="#0ea5e9" />
      <path d="M275 70 V100 M260 85 H290" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
      {/* ambulance */}
      <rect x="420" y="330" width="110" height="44" rx="6" fill="#f8fafc" />
      <path d="M530 340 h28 l14 18 v16 h-42z" fill="#f8fafc" />
      <rect x="536" y="344" width="18" height="12" rx="2" fill="#7dd3fc" />
      <path d="M466 342 v20 M456 352 h20" stroke="#0ea5e9" strokeWidth="6" strokeLinecap="round" />
      <rect x="420" y="324" width="20" height="8" rx="2" fill="#ef4444" />
      <circle cx="450" cy="376" r="11" fill="#0f172a" />
      <circle cx="545" cy="376" r="11" fill="#0f172a" />
    </Scene>
  );
}

// Submitting a bid online: a laptop with a finished form, an upload and a clock.
export function OnlineBidScene() {
  return (
    <Scene id="online" top="#121f55" bottom="#3359c4" ground="#0f1a3d">
      <rect y="320" width="600" height="80" fill="#0f1a3d" />
      <ellipse cx="300" cy="335" rx="210" ry="14" fill="#000" opacity="0.25" />
      {/* laptop */}
      <rect x="150" y="90" width="300" height="200" rx="12" fill="#1e293b" />
      <rect x="164" y="104" width="272" height="172" rx="4" fill="#f8fafc" />
      <path d="M110 290 H490 L470 322 H130Z" fill="#334155" />
      <rect x="270" y="298" width="60" height="6" rx="3" fill="#1e293b" />
      {/* the form on screen */}
      <rect x="180" y="118" width="130" height="10" rx="3" fill="#1e3a8a" />
      {[142, 168, 194].map((y, i) => (
        <g key={y}>
          <rect x="180" y={y} width="60" height="6" rx="3" fill="#94a3b8" />
          <rect x="250" y={y - 4} width={150 - i * 20} height="14" rx="3" fill="#e2e8f0" stroke="#cbd5e1" />
          <circle cx={412 - i * 20} cy={y + 3} r="6" fill="#16a34a" />
          <path d={`M${409 - i * 20} ${y + 3} l2 2 l4 -4`} stroke="#fff" strokeWidth="1.8" fill="none" />
        </g>
      ))}
      <rect x="180" y="222" width="250" height="8" rx="4" fill="#2563eb" />
      <rect x="330" y="242" width="96" height="24" rx="5" fill="#2563eb" />
      <rect x="350" y="252" width="56" height="5" rx="2.5" fill="#fff" />
      {/* upload cloud */}
      <path d="M470 130 a28 28 0 0 1 54 -6 a22 22 0 0 1 8 43 h-62 a20 20 0 0 1 0 -37z" fill="#e0e7ff" />
      <path d="M497 160 V128 M486 139 l11 -11 l11 11" stroke="#2563eb" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* clock */}
      <circle cx="95" cy="150" r="38" fill="#f8fafc" stroke="#fbbf24" strokeWidth="6" />
      <path d="M95 150 V126 M95 150 L113 160" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
    </Scene>
  );
}

// Power lines on lattice towers at dusk, with a row of solar panels.
export function PowerScene() {
  const tower = (x: number, scale: number) => {
    const h = 210 * scale;
    const w = 46 * scale;
    const base = 300;
    const top = base - h;
    return (
      <g key={x} stroke="#cbd5e1" strokeWidth={2.2 * scale} fill="none" strokeLinejoin="round">
        <path d={`M${x - w / 2} ${base} L${x - w / 7} ${top} L${x + w / 7} ${top} L${x + w / 2} ${base}`} />
        {[0.25, 0.45, 0.62, 0.78].map((t) => {
          const y = base - h * t;
          const half = (w / 2) * (1 - t) + (w / 7) * t;
          return <path key={t} d={`M${x - half} ${y} H${x + half}`} />;
        })}
        <path d={`M${x - w / 2} ${base} L${x + w / 4} ${base - h * 0.45} M${x + w / 2} ${base} L${x - w / 4} ${base - h * 0.45}`} />
        {/* cross-arms */}
        <path d={`M${x - w * 1.1} ${top + 18 * scale} H${x + w * 1.1} M${x - w * 0.8} ${top + 48 * scale} H${x + w * 0.8}`} strokeWidth={3 * scale} />
      </g>
    );
  };
  return (
    <Scene id="power" top="#0c1a45" bottom="#4a6fd0" ground="#1e3a2a">
      <circle cx="300" cy="230" r="120" fill="url(#power-sun)" />
      <circle cx="300" cy="235" r="38" fill="#fcd34d" opacity="0.85" />
      <path d="M0 270 Q150 245 300 262 T600 255 V400 H0Z" fill="#1c3352" />
      <rect y="296" width="600" height="104" fill="#1e3a2a" />
      {tower(110, 1)}
      {tower(330, 0.7)}
      {tower(500, 0.5)}
      {/* the lines, sagging between towers */}
      {[0, 1].map((row) => {
        const y1 = 90 + 18 + row * 30;
        const y2 = 300 - 147 + 12.6 + row * 21;
        const y3 = 300 - 105 + 9 + row * 15;
        return (
          <g key={row} stroke="#e2e8f0" strokeOpacity="0.75" strokeWidth="1.4" fill="none">
            <path d={`M${110 - 50} ${y1} Q220 ${y1 + 40} ${330 - 35} ${y2}`} />
            <path d={`M${110 + 50} ${y1} Q240 ${y1 + 44} ${330 + 35} ${y2}`} />
            <path d={`M${330 - 35} ${y2} Q420 ${y2 + 26} ${500 - 25} ${y3}`} />
            <path d={`M${330 + 35} ${y2} Q430 ${y2 + 28} ${500 + 25} ${y3}`} />
            <path d={`M${500 + 25} ${y3} Q560 ${y3 + 14} 600 ${y3 + 6}`} />
          </g>
        );
      })}
      {/* solar panels */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${200 + i * 82} 318)`}>
          <path d="M0 40 L14 0 H76 L66 40Z" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="1.5" />
          <path d="M7 20 H72 M23 0 L17 40 M38 0 L35 40 M53 0 L51 40" stroke="#93c5fd" strokeOpacity="0.6" strokeWidth="1" />
          <rect x="34" y="40" width="4" height="14" fill="#64748b" />
        </g>
      ))}
    </Scene>
  );
}

// A folded map with tender locations pinned, and a search bar above it.
export function MapScene() {
  const pins: [number, number, string, boolean][] = [
    [235, 175, "#f59e0b", false],
    [330, 245, "#2563eb", true],
    [420, 160, "#16a34a", false],
    [200, 270, "#dc2626", false],
  ];
  return (
    <Scene id="map" top="#122159" bottom="#3a63cb" ground="#0f1d4a">
      <rect y="330" width="600" height="70" fill="#0f1d4a" />
      <ellipse cx="300" cy="338" rx="220" ry="14" fill="#000" opacity="0.22" />
      {/* the map, in three folded panels */}
      <path d="M110 110 L230 90 L230 330 L110 345Z" fill="#dbeafe" />
      <path d="M230 90 L370 112 L370 350 L230 330Z" fill="#eff6ff" />
      <path d="M370 112 L490 92 L490 332 L370 350Z" fill="#dbeafe" />
      {/* rivers and roads */}
      <path d="M120 300 C180 250 230 260 270 210 S360 150 480 170" stroke="#60a5fa" strokeWidth="9" fill="none" opacity="0.8" />
      <path d="M150 140 C220 180 260 160 300 200 S380 300 470 290" stroke="#fbbf24" strokeWidth="4" fill="none" strokeDasharray="10 7" />
      <path d="M240 330 C260 260 320 230 360 120" stroke="#94a3b8" strokeWidth="3.5" fill="none" />
      {/* fields */}
      <rect x="400" y="230" width="60" height="40" rx="4" fill="#bbf7d0" opacity="0.8" />
      <rect x="140" y="170" width="50" height="34" rx="4" fill="#bbf7d0" opacity="0.8" />
      {/* pins */}
      {pins.map(([x, y, color, big]) => {
        const s = big ? 1.5 : 1;
        return (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
            <ellipse cx="0" cy="2" rx="9" ry="3" fill="#000" opacity="0.2" />
            <path d="M0 0 C-14 -16 -14 -36 0 -36 C14 -36 14 -16 0 0Z" fill={color} />
            <circle cx="0" cy="-24" r="5.5" fill="#fff" />
          </g>
        );
      })}
      {/* the best match: a fit score bubble */}
      <g transform="translate(352 170)">
        <rect width="92" height="34" rx="17" fill="#ffffff" />
        <circle cx="17" cy="17" r="10" fill="#dcfce7" />
        <path d="M12 17 l4 4 l7 -8" stroke="#16a34a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <text x="58" y="23" textAnchor="middle" fontSize="15" fontWeight="700" fill="#1e3a8a" fontFamily="sans-serif">
          92%
        </text>
      </g>
      {/* search bar */}
      <g transform="translate(150 40)">
        <rect width="300" height="40" rx="20" fill="#ffffff" />
        <circle cx="26" cy="20" r="8" fill="none" stroke="#2563eb" strokeWidth="3" />
        <path d="M32 26 L38 32" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
        <rect x="50" y="15" width="150" height="10" rx="5" fill="#cbd5e1" />
        <rect x="236" y="8" width="56" height="24" rx="12" fill="#2563eb" />
        <rect x="250" y="17" width="28" height="6" rx="3" fill="#fff" />
      </g>
    </Scene>
  );
}

// A firm's records: its profile card, a rising turnover chart and a
// licence certificate with a ribbon, on a desk.
export function OfficeScene() {
  return (
    <Scene id="office" top="#13235a" bottom="#3d66cf" ground="#1e293b">
      <rect y="310" width="600" height="90" fill="#334155" />
      <rect y="306" width="600" height="8" fill="#475569" />
      {/* profile card */}
      <g transform="rotate(-3 200 190)">
        <rect x="80" y="80" width="230" height="210" rx="12" fill="#ffffff" />
        <rect x="80" y="80" width="230" height="56" rx="12" fill="#1d4ed8" />
        <rect x="80" y="120" width="230" height="16" fill="#1d4ed8" />
        <rect x="100" y="104" width="56" height="56" rx="10" fill="#e0e7ff" stroke="#fff" strokeWidth="4" />
        {/* a small building on the avatar */}
        <rect x="116" y="118" width="24" height="32" fill="#1e3a8a" />
        {[0, 1, 2].map((r) => (
          <rect key={r} x="121" y={123 + r * 9} width="14" height="4" fill="#93c5fd" />
        ))}
        <rect x="170" y="148" width="110" height="10" rx="4" fill="#1e293b" />
        <rect x="100" y="178" width="70" height="7" rx="3" fill="#94a3b8" />
        <rect x="190" y="178" width="96" height="7" rx="3" fill="#cbd5e1" />
        <rect x="100" y="200" width="60" height="7" rx="3" fill="#94a3b8" />
        <rect x="190" y="200" width="80" height="7" rx="3" fill="#cbd5e1" />
        <rect x="100" y="222" width="76" height="7" rx="3" fill="#94a3b8" />
        <rect x="190" y="222" width="90" height="7" rx="3" fill="#cbd5e1" />
        {/* profile completeness */}
        <rect x="100" y="250" width="186" height="10" rx="5" fill="#e2e8f0" />
        <rect x="100" y="250" width="160" height="10" rx="5" fill="#16a34a" />
      </g>
      {/* turnover chart */}
      <g transform="translate(340 70)">
        <rect width="190" height="140" rx="12" fill="#f8fafc" />
        {[38, 58, 72, 96].map((h, i) => (
          <rect key={i} x={24 + i * 40} y={118 - h} width="26" height={h} rx="4" fill={i === 3 ? "#2563eb" : "#93c5fd"} />
        ))}
        <path d="M37 76 L77 58 L117 46 L157 20" stroke="#f59e0b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M148 18 L159 18 L157 30" stroke="#f59e0b" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="20" y="122" width="150" height="3" fill="#cbd5e1" />
      </g>
      {/* licence certificate with a ribbon seal */}
      <g transform="rotate(6 440 268)">
        <rect x="360" y="222" width="170" height="100" rx="6" fill="#fffbeb" stroke="#f59e0b" strokeWidth="3" />
        <rect x="380" y="240" width="90" height="8" rx="3" fill="#92400e" />
        <rect x="380" y="258" width="120" height="5" rx="2.5" fill="#d6d3d1" />
        <rect x="380" y="270" width="100" height="5" rx="2.5" fill="#d6d3d1" />
        <path d="M486 296 l-8 30 l12 -8 l12 8 l-8 -30z" fill="#dc2626" />
        <circle cx="490" cy="292" r="16" fill="#f59e0b" />
        <circle cx="490" cy="292" r="10" fill="none" stroke="#fffbeb" strokeWidth="2" />
      </g>
      {/* a coffee mug */}
      <rect x="40" y="276" width="34" height="34" rx="5" fill="#e2e8f0" />
      <path d="M74 284 q14 0 14 10 t-14 10" stroke="#e2e8f0" strokeWidth="5" fill="none" />
    </Scene>
  );
}

// A warehouse with goods being delivered: a truck, stacked boxes and a forklift.
export function WarehouseScene() {
  return (
    <Scene id="warehouse" top="#10215a" bottom="#3d6bd2" ground="#1f2937">
      <circle cx="500" cy="80" r="80" fill="url(#warehouse-sun)" />
      <rect y="310" width="600" height="90" fill="#1f2937" />
      <path d="M0 352 H600" stroke="#fbbf24" strokeWidth="4" strokeDasharray="26 22" opacity="0.7" />
      {/* the warehouse */}
      <path d="M60 150 L230 96 L400 150 V310 H60Z" fill="#e2e8f0" />
      <path d="M50 154 L230 92 L410 154" stroke="#1e3a8a" strokeWidth="12" fill="none" strokeLinejoin="round" />
      {[0, 1].map((i) => (
        <g key={i}>
          <rect x={90 + i * 165} y="200" width="110" height="110" fill="#94a3b8" />
          {[0, 1, 2, 3, 4, 5, 6].map((r) => (
            <rect key={r} x={90 + i * 165} y={204 + r * 15} width="110" height="3" fill="#64748b" />
          ))}
        </g>
      ))}
      <rect x="185" y="132" width="90" height="26" rx="4" fill="#1d4ed8" />
      <rect x="198" y="142" width="64" height="6" rx="3" fill="#fff" />
      {/* stacked boxes */}
      {[
        [418, 270],
        [458, 270],
        [438, 232],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="38" height="38" rx="2" fill="#d97706" />
          <rect x={x + 15} y={y} width="8" height="38" fill="#fbbf24" />
        </g>
      ))}
      {/* forklift */}
      <g transform="translate(500 250)">
        <rect x="0" y="20" width="50" height="34" rx="4" fill="#f59e0b" />
        <path d="M8 20 V0 H38 V20" stroke="#1e293b" strokeWidth="4" fill="none" />
        <rect x="-10" y="-6" width="5" height="62" fill="#475569" />
        <rect x="-34" y="50" width="28" height="5" fill="#475569" />
        <circle cx="12" cy="58" r="8" fill="#0f172a" />
        <circle cx="40" cy="58" r="8" fill="#0f172a" />
      </g>
      {/* delivery truck, on the right so a caption at the bottom left
          does not cover it */}
      <g transform="translate(428 322) scale(0.75)">
        <rect x="0" y="0" width="150" height="56" rx="4" fill="#f8fafc" />
        <rect x="14" y="16" width="70" height="8" rx="4" fill="#1d4ed8" />
        <rect x="14" y="30" width="46" height="6" rx="3" fill="#93c5fd" />
        <path d="M150 12 h34 l22 22 v22 h-56z" fill="#2563eb" />
        <path d="M158 18 h22 l14 16 h-36z" fill="#bfdbfe" />
        <circle cx="38" cy="60" r="12" fill="#0f172a" />
        <circle cx="38" cy="60" r="5" fill="#64748b" />
        <circle cx="176" cy="60" r="12" fill="#0f172a" />
        <circle cx="176" cy="60" r="5" fill="#64748b" />
      </g>
    </Scene>
  );
}

// ---- pictures for the app's own pages ------------------------------------
// Each page banner has its own picture; none of these is used on the website.

// A city at dusk: towers with lit windows behind a flyover (the dashboard).
export function CityScene() {
  const far: [number, number, number][] = [
    [0, 190, 50], [45, 160, 40], [80, 200, 55], [130, 140, 35], [160, 175, 50],
    [205, 120, 30], [230, 165, 60], [285, 150, 40], [320, 185, 45], [360, 130, 38],
    [395, 170, 52], [440, 110, 34], [470, 160, 48], [515, 140, 42], [552, 180, 48],
  ];
  const near: [number, number, number][] = [
    [20, 210, 70], [100, 178, 60], [170, 228, 50], [235, 168, 75],
    [322, 200, 55], [388, 158, 70], [470, 205, 60], [538, 186, 62],
  ];
  return (
    <Scene id="city" top="#0c1a45" bottom="#3b63c9" ground="#0f1a3d">
      <circle cx="120" cy="95" r="80" fill="url(#city-sun)" />
      <circle cx="120" cy="95" r="24" fill="#fde68a" opacity="0.9" />
      {far.map(([x, y, w]) => (
        <rect key={`f${x}`} x={x} y={y} width={w} height={300 - y} fill="#1c3478" />
      ))}
      {near.map(([x, y, w], i) => {
        const rows = Math.floor((282 - y) / 18);
        const cols = Math.floor((w - 8) / 14);
        return (
          <g key={`n${x}`}>
            <rect x={x} y={y} width={w} height={300 - y} fill="#25428f" />
            <rect x={x} y={y} width={w} height="4" fill="#3b5bb5" />
            {Array.from({ length: rows }, (_, r) =>
              Array.from({ length: cols }, (_, c) => (
                <rect
                  key={`${r}-${c}`}
                  x={x + 8 + c * 14}
                  y={y + 12 + r * 18}
                  width="6"
                  height="8"
                  fill={(r * 7 + c * 3 + i) % 4 === 0 ? "#fde68a" : "#3d5fb8"}
                />
              )),
            )}
          </g>
        );
      })}
      {/* the flyover */}
      <rect y="300" width="600" height="100" fill="#0f1a3d" />
      {[90, 290, 490].map((x) => (
        <path key={x} d={`M${x} 318 h22 l-4 62 h-14z`} fill="#94a3b8" />
      ))}
      <rect y="296" width="600" height="14" fill="#e2e8f0" />
      <rect y="310" width="600" height="6" fill="#64748b" />
      {[[60, "#f59e0b"], [180, "#f87171"], [300, "#60a5fa"], [420, "#fbbf24"], [520, "#e2e8f0"]].map(([x, c]) => (
        <g key={x as number}>
          <rect x={x as number} y="283" width="40" height="13" rx="4" fill={c as string} />
          <rect x={(x as number) + 8} y="286" width="12" height="5" rx="1" fill="#1e293b" opacity="0.5" />
        </g>
      ))}
      {[40, 240, 440].map((x) => (
        <g key={`l${x}`}>
          <rect x={x} y="250" width="3" height="46" fill="#cbd5e1" />
          <rect x={x - 8} y="248" width="14" height="4" rx="2" fill="#cbd5e1" />
          <circle cx={x - 6} cy="254" r="6" fill="#fde68a" opacity="0.5" />
        </g>
      ))}
      {[340, 360, 380].map((y, i) => (
        <path key={y} d={`M${40 + i * 60} ${y} h150 M${330 - i * 30} ${y + 8} h170`} stroke="#93c5fd" strokeOpacity="0.15" strokeWidth="3" strokeLinecap="round" />
      ))}
    </Scene>
  );
}

// A container port: a gantry crane loading a ship (Discover).
export function PortScene() {
  const box = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#e2e8f0", "#f97316"];
  return (
    <Scene id="port" top="#0e1f52" bottom="#4470d6" ground="#1a3a9c">
      <circle cx="500" cy="95" r="80" fill="url(#port-sun)" />
      <circle cx="500" cy="95" r="22" fill="#fde68a" opacity="0.9" />
      {/* sea */}
      <rect y="262" width="600" height="138" fill="#1a3a9c" />
      {[300, 326, 352, 378].map((y, i) => (
        <path key={y} d={`M${360 + i * 20} ${y} h110 M${20 + i * 30} ${y + 8} h90`} stroke="#93c5fd" strokeOpacity="0.25" strokeWidth="3" strokeLinecap="round" />
      ))}
      {/* quay with stacked containers */}
      <rect x="0" y="246" width="320" height="26" fill="#475569" />
      <rect x="0" y="246" width="320" height="4" fill="#94a3b8" />
      {[0, 1, 2].map((level) =>
        Array.from({ length: 5 - level }, (_, i) => (
          <g key={`${level}-${i}`}>
            <rect x={14 + i * 40 + level * 20} y={228 - level * 18} width="36" height="16" fill={box[(i + level * 2) % box.length]} />
            <path d={`M${20 + i * 40 + level * 20} ${231 - level * 18} v10 M${28 + i * 40 + level * 20} ${231 - level * 18} v10 M${36 + i * 40 + level * 20} ${231 - level * 18} v10`} stroke="#0f172a" strokeOpacity="0.25" strokeWidth="2" />
          </g>
        )),
      )}
      {/* gantry crane */}
      <path d="M232 246 L248 110 M296 246 L280 110" stroke="#f59e0b" strokeWidth="9" />
      <path d="M240 180 h48" stroke="#f59e0b" strokeWidth="6" />
      <rect x="200" y="100" width="300" height="14" fill="#f59e0b" />
      <path d="M200 100 L264 62 L300 100" stroke="#f59e0b" strokeWidth="5" fill="none" />
      <rect x="250" y="76" width="28" height="24" rx="3" fill="#fbbf24" />
      <rect x="410" y="114" width="26" height="10" fill="#334155" />
      <line x1="423" y1="124" x2="423" y2="196" stroke="#e2e8f0" strokeWidth="2" />
      <rect x="403" y="196" width="40" height="16" fill="#3b82f6" />
      {/* ship */}
      <path d="M332 254 H590 L570 300 H350Z" fill="#1e293b" />
      <path d="M342 284 H580 L570 300 H350Z" fill="#b91c1c" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x={352 + i * 38} y="236" width="36" height="18" fill={box[(i + 3) % box.length]} />
          {i < 3 && <rect x={352 + i * 38} y="218" width="36" height="18" fill={box[(i + 1) % box.length]} />}
        </g>
      ))}
      <rect x="548" y="206" width="30" height="48" fill="#e2e8f0" />
      <rect x="552" y="212" width="22" height="7" fill="#1e3a8a" />
      <rect x="558" y="190" width="6" height="16" fill="#94a3b8" />
    </Scene>
  );
}

// A passenger train crossing open country (Saved tenders).
export function RailScene() {
  return (
    <Scene id="rail" top="#10235a" bottom="#5582e0" ground="#14532d">
      <circle cx="140" cy="110" r="85" fill="url(#rail-sun)" />
      <circle cx="140" cy="110" r="26" fill="#fde68a" opacity="0.9" />
      <path d="M0 240 Q150 190 300 228 T600 210 V300 H0Z" fill="#1e3a6e" />
      <path d="M0 270 Q200 240 380 262 T600 255 V310 H0Z" fill="#1f5135" />
      <rect y="292" width="600" height="108" fill="#14532d" />
      {/* overhead wire */}
      {[70, 270, 470].map((x) => (
        <g key={x}>
          <rect x={x} y="168" width="5" height="124" fill="#94a3b8" />
          <rect x={x - 18} y="168" width="40" height="4" fill="#94a3b8" />
        </g>
      ))}
      <path d="M0 178 Q170 192 340 178 T600 180" stroke="#cbd5e1" strokeWidth="1.5" fill="none" />
      {/* track */}
      <rect y="292" width="600" height="10" fill="#57534e" />
      {Array.from({ length: 31 }, (_, i) => (
        <rect key={i} x={i * 20} y="300" width="10" height="5" fill="#292524" />
      ))}
      <rect y="289" width="600" height="3" fill="#cbd5e1" />
      {/* train: locomotive and three carriages */}
      <g>
        <path d="M470 232 H540 Q568 232 576 262 L580 284 H470Z" fill="#e2e8f0" />
        <path d="M540 240 Q558 242 566 262 H540Z" fill="#93c5fd" />
        <rect x="470" y="262" width="110" height="8" fill="#1d4ed8" />
        {[90, 220, 350].map((x) => (
          <g key={x}>
            <rect x={x} y="232" width="122" height="52" rx="5" fill="#e2e8f0" />
            <rect x={x} y="262" width="122" height="8" fill="#1d4ed8" />
            {[0, 1, 2, 3, 4].map((w) => (
              <rect key={w} x={x + 8 + w * 23} y="240" width="16" height="14" rx="2" fill="#93c5fd" />
            ))}
          </g>
        ))}
        {[110, 190, 240, 320, 370, 450, 495, 555].map((x) => (
          <circle key={x} cx={x} cy="287" r="7" fill="#0f172a" />
        ))}
      </g>
      {/* signal */}
      <rect x="34" y="226" width="6" height="66" fill="#475569" />
      <rect x="26" y="206" width="22" height="34" rx="5" fill="#1e293b" />
      <circle cx="37" cy="215" r="5" fill="#334155" />
      <circle cx="37" cy="230" r="5" fill="#22c55e" />
      {[320, 340, 360, 380].map((y, i) => (
        <path key={y} d={`M${30 + i * 45} ${y} h80 M${340 - i * 25} ${y + 10} h120`} stroke="#4ade80" strokeOpacity="0.18" strokeWidth="3" strokeLinecap="round" />
      ))}
    </Scene>
  );
}

// A building plan on the desk, with a ruler, pencil and hard hat (Tenders).
export function BlueprintScene() {
  return (
    <Scene id="plan" top="#14275f" bottom="#2f55bd" ground="#0f1d4a">
      {/* rolled plans */}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${36 + i * 30} ${96 + i * 8}) rotate(-12)`}>
          <rect width="26" height="190" rx="13" fill={i === 1 ? "#bfdbfe" : "#dbeafe"} />
          <ellipse cx="13" cy="6" rx="13" ry="6" fill="#93c5fd" />
          <ellipse cx="13" cy="6" rx="5" ry="2.5" fill="#1e3a8a" />
        </g>
      ))}
      {/* the plan sheet */}
      <g transform="translate(160 60) rotate(-5)">
        <rect width="330" height="250" rx="4" fill="#1e40af" />
        <rect width="330" height="250" rx="4" fill="none" stroke="#bfdbfe" strokeOpacity="0.5" strokeWidth="2" />
        {Array.from({ length: 12 }, (_, i) => (
          <line key={`v${i}`} x1={i * 27.5} y1="0" x2={i * 27.5} y2="250" stroke="#93c5fd" strokeOpacity="0.15" />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 27.5} x2="330" y2={i * 27.5} stroke="#93c5fd" strokeOpacity="0.15" />
        ))}
        <g stroke="#f8fafc" strokeWidth="4" fill="none" strokeLinecap="square">
          <rect x="30" y="30" width="270" height="180" />
          <path d="M150 30 V110 M150 140 V210 M30 120 H110 M140 120 H300 M220 120 V210" />
        </g>
        <g stroke="#f8fafc" strokeWidth="1.5" fill="none" opacity="0.8">
          <path d="M110 120 A30 30 0 0 1 140 90" />
          <path d="M150 110 A30 30 0 0 0 180 140" />
          <path d="M30 238 H300 M30 232 V244 M300 232 V244" />
        </g>
        <rect x="236" y="218" width="64" height="20" fill="#f8fafc" opacity="0.9" />
        <rect x="242" y="224" width="40" height="4" fill="#1e40af" />
        <rect x="242" y="231" width="26" height="3" fill="#1e40af" opacity="0.6" />
      </g>
      {/* ruler and pencil */}
      <g transform="translate(150 330) rotate(-8)">
        <rect width="240" height="24" rx="2" fill="#fbbf24" />
        {Array.from({ length: 24 }, (_, i) => (
          <rect key={i} x={8 + i * 9.5} y="0" width="1.5" height={i % 5 === 0 ? 12 : 7} fill="#78350f" />
        ))}
      </g>
      <g transform="translate(410 300) rotate(-38)">
        <rect width="130" height="12" fill="#f97316" />
        <rect x="130" width="16" height="12" fill="#e2e8f0" />
        <path d="M-18 6 L0 0 V12Z" fill="#fcd9b6" />
        <path d="M-18 6 L-11 3.6 V8.4Z" fill="#1e293b" />
      </g>
      {/* hard hat */}
      <g transform="translate(470 250)">
        <path d="M0 60 Q0 0 55 0 Q110 0 110 60Z" fill="#facc15" />
        <rect x="-12" y="56" width="134" height="12" rx="6" fill="#eab308" />
        <rect x="48" y="2" width="14" height="56" rx="6" fill="#fde047" />
      </g>
    </Scene>
  );
}

// A contractor's yard: excavator, dump truck and site office (Company profile).
export function EquipmentScene() {
  return (
    <Scene id="plant" top="#0f2254" bottom="#4b77da" ground="#1e293b">
      <circle cx="470" cy="85" r="80" fill="url(#plant-sun)" />
      <circle cx="470" cy="85" r="22" fill="#fde68a" opacity="0.9" />
      <path d="M0 250 Q140 200 290 236 T600 220 V300 H0Z" fill="#1c3474" />
      <rect y="292" width="600" height="108" fill="#1e293b" />
      <path d="M0 292 H600" stroke="#334155" strokeWidth="4" />
      {/* site office */}
      <rect x="24" y="214" width="130" height="78" fill="#1d4ed8" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={30 + i * 16} y="220" width="3" height="66" fill="#1e40af" />
      ))}
      <rect x="44" y="234" width="38" height="24" fill="#bfdbfe" />
      <rect x="100" y="240" width="30" height="52" fill="#0f172a" opacity="0.5" />
      <rect x="160" y="160" width="4" height="132" fill="#cbd5e1" />
      <path d="M164 162 h44 l-10 12 l10 12 h-44z" fill="#22c55e" />
      {/* dirt heap */}
      <path d="M380 292 Q440 214 520 292Z" fill="#92400e" />
      <path d="M410 292 Q450 240 500 292Z" fill="#b45309" opacity="0.7" />
      {/* excavator */}
      <g transform="translate(200 196)">
        <rect x="0" y="78" width="140" height="22" rx="11" fill="#1e293b" stroke="#475569" strokeWidth="4" />
        {[16, 46, 76, 106, 126].map((x) => (
          <circle key={x} cx={x} cy="89" r="6" fill="#475569" />
        ))}
        <rect x="14" y="58" width="112" height="22" rx="3" fill="#d97706" />
        <rect x="18" y="20" width="58" height="42" rx="4" fill="#f59e0b" />
        <rect x="26" y="27" width="30" height="22" rx="2" fill="#bfdbfe" />
        <rect x="80" y="40" width="44" height="20" rx="3" fill="#f59e0b" />
        <path d="M110 46 L170 -10 L222 40" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M206 34 L240 44 L232 76 L200 64Z" fill="#78350f" />
      </g>
      {/* dump truck, waiting by the heap to be loaded */}
      <g transform="translate(446 238) scale(0.62)">
        <rect x="70" y="6" width="150" height="44" rx="4" fill="#facc15" />
        <path d="M70 6 h150 l14 -14 h-150z" fill="#eab308" />
        <rect x="0" y="16" width="64" height="40" rx="5" fill="#f59e0b" />
        <rect x="10" y="22" width="34" height="18" rx="2" fill="#bfdbfe" />
        <rect x="0" y="50" width="230" height="10" fill="#334155" />
        {[30, 140, 190].map((x) => (
          <g key={x}>
            <circle cx={x} cy="66" r="16" fill="#0f172a" />
            <circle cx={x} cy="66" r="6" fill="#64748b" />
          </g>
        ))}
      </g>
    </Scene>
  );
}

// A country boat on a river among paddy fields at sunset (About).
export function RiverScene() {
  const palm = (x: number, y: number, s: number) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 Q6 -50 -4 -100" stroke="#3f2a14" strokeWidth="7" fill="none" strokeLinecap="round" />
      {[-150, -110, -60, -20, 20].map((a) => (
        <path
          key={a}
          d="M-4 -100 q30 -14 58 6 q-30 -4 -58 -6z"
          transform={`rotate(${a + 90} -4 -100)`}
          fill="#14532d"
        />
      ))}
    </g>
  );
  return (
    <Scene id="river" top="#13245c" bottom="#f59e0b" ground="#166534">
      <circle cx="320" cy="225" r="120" fill="url(#river-sun)" />
      <circle cx="320" cy="225" r="42" fill="#fde68a" />
      {/* far tree line */}
      <path d="M0 232 Q30 214 60 230 Q90 210 130 228 Q170 212 210 230 L600 230 Q570 212 540 228 Q505 208 470 228 Q440 216 410 230Z" fill="#1f3b2c" />
      {/* river with the sun's reflection */}
      <rect y="232" width="600" height="96" fill="#2f4f9e" />
      {[244, 258, 274, 292, 312].map((y, i) => (
        <rect key={y} x={300 - (40 - i * 6)} y={y} width={2 * (40 - i * 6) + 40} height="3" rx="1.5" fill="#fde68a" opacity={0.7 - i * 0.1} />
      ))}
      {[250, 280, 306].map((y, i) => (
        <path key={y} d={`M${30 + i * 40} ${y} h80 M${470 - i * 30} ${y + 6} h90`} stroke="#bfdbfe" strokeOpacity="0.25" strokeWidth="2.5" strokeLinecap="round" />
      ))}
      {/* the boat */}
      <g transform="translate(130 262)">
        <path d="M0 18 Q90 46 180 18 Q170 30 150 34 H30 Q10 30 0 18Z" fill="#78350f" />
        <path d="M30 18 Q90 6 150 18 Q90 26 30 18Z" fill="#92400e" />
        <rect x="88" y="-74" width="4" height="92" fill="#3f2a14" />
        <path d="M92 -70 L146 -60 L136 10 L92 12Z" fill="#fef3c7" />
        <path d="M92 -28 L141 -22" stroke="#d97706" strokeWidth="2" />
        <path d="M150 18 l18 -18" stroke="#3f2a14" strokeWidth="3" />
      </g>
      {/* paddy field in front */}
      <rect y="328" width="600" height="72" fill="#166534" />
      {Array.from({ length: 30 }, (_, i) => (
        <path key={i} d={`M${i * 21 + 4} 400 l4 -${22 + (i % 3) * 6} M${i * 21 + 10} 400 l-2 -${18 + (i % 4) * 5}`} stroke="#4ade80" strokeWidth="2" opacity="0.7" />
      ))}
      <path d="M0 330 H600" stroke="#86efac" strokeOpacity="0.4" strokeWidth="2" />
      {palm(510, 330, 1)}
      {palm(560, 332, 0.8)}
      {palm(40, 232, 0.55)}
    </Scene>
  );
}

// A checklist on a clipboard under a magnifying glass (Eligibility report).
export function ChecklistScene() {
  const rows = [
    { mark: "met", width: 120 },
    { mark: "met", width: 100 },
    { mark: "not", width: 130 },
    { mark: "check", width: 90 },
    { mark: "met", width: 110 },
  ] as const;
  const colours = { met: "#16a34a", not: "#dc2626", check: "#d97706" };
  return (
    <Scene id="check" top="#122159" bottom="#3a63cb" ground="#0f1d4a">
      {/* result ring */}
      <g transform="translate(52 120)">
        <rect width="120" height="150" rx="12" fill="#f8fafc" />
        <g transform="translate(60 62) rotate(-90)">
          <circle r="34" fill="none" stroke="#e2e8f0" strokeWidth="12" />
          <circle r="34" fill="none" stroke="#16a34a" strokeWidth="12" strokeDasharray="128 214" />
          <circle r="34" fill="none" stroke="#dc2626" strokeWidth="12" strokeDasharray="42 214" strokeDashoffset="-128" />
          <circle r="34" fill="none" stroke="#d97706" strokeWidth="12" strokeDasharray="44 214" strokeDashoffset="-170" />
        </g>
        <rect x="22" y="114" width="76" height="6" rx="3" fill="#cbd5e1" />
        <rect x="34" y="128" width="52" height="5" rx="2.5" fill="#e2e8f0" />
      </g>
      {/* clipboard */}
      <g transform="translate(214 40) rotate(3)">
        <rect width="230" height="320" rx="14" fill="#b45309" />
        <rect x="14" y="30" width="202" height="278" rx="4" fill="#f8fafc" />
        <rect x="75" y="-10" width="80" height="36" rx="8" fill="#94a3b8" />
        <rect x="95" y="-2" width="40" height="10" rx="5" fill="#475569" />
        <rect x="34" y="50" width="110" height="9" rx="4.5" fill="#1e3a8a" />
        {rows.map((row, i) => {
          const y = 82 + i * 44;
          return (
            <g key={i}>
              <circle cx="46" cy={y + 8} r="11" fill={colours[row.mark]} />
              {row.mark === "met" && <path d={`M40 ${y + 8} l4 5 l8 -9`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
              {row.mark === "not" && <path d={`M41 ${y + 3} l10 10 M51 ${y + 3} l-10 10`} stroke="#fff" strokeWidth="3" strokeLinecap="round" />}
              {row.mark === "check" && <path d={`M46 ${y + 2} v8 M46 ${y + 14} v0.5`} stroke="#fff" strokeWidth="3" strokeLinecap="round" />}
              <rect x="66" y={y + 1} width={row.width} height="7" rx="3.5" fill="#94a3b8" />
              <rect x="66" y={y + 13} width={row.width * 0.6} height="5" rx="2.5" fill="#cbd5e1" />
            </g>
          );
        })}
      </g>
      {/* magnifying glass */}
      <g transform="translate(440 270)">
        <line x1="34" y1="34" x2="92" y2="92" stroke="#334155" strokeWidth="16" strokeLinecap="round" />
        <circle r="50" fill="#bfdbfe" opacity="0.3" />
        <circle r="50" fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <path d="M-26 -22 Q-14 -36 4 -38" stroke="#fff" strokeOpacity="0.7" strokeWidth="5" fill="none" strokeLinecap="round" />
      </g>
    </Scene>
  );
}
