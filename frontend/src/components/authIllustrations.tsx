// Illustrations for the sign-in slideshow: public works and the tender
// paperwork behind them. Drawn here as SVG, so they are original, load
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
