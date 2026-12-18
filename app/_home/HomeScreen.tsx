"use client";

import Link from "next/link";
import "./home.css";
import { LangSwitch } from "./LangSwitch";
import { Arrow, Mark, rise } from "./parts";
import { useHomeLang } from "./useHomeLang";
import { WindowButtons } from "./WindowButtons";

// The start screen: the first thing the app shows. Two ways in: the exam editor (/exams) and the labs (/labs).
// The Labs link switches without reloading the page (Next.js navigation: the hub shows at once, its code already loaded); the
// exam editor is opened with a full load (a page of its own, it shares no state).
export default function HomeScreen() {
  const { ready, s, dir, lang } = useHomeLang();
  if (!ready) return <div className="home" />;
  return (
    <div className="home home--fit start" dir={dir} lang={lang}>
      <StartBackdrop />
      <WindowButtons s={s} />
      <header className="home-bar home-rise" style={rise(0)}>
        <div className="home-brand">
          <Mark />
          Nerdy
        </div>
      </header>

      <main className="home-main">
        <h1 className="home-title home-rise" style={rise(1)}>
          {s.greeting}
        </h1>

        <div className="home-choices">
          <a
            href="/exams"
            className="home-choice home-choice--exam home-rise"
            style={rise(3)}
          >
            <div className="home-art">
              <ExamArt />
            </div>
            <div className="home-body">
              <div className="home-name">
                <h2>{s.examTitle}</h2>
              </div>
              <span className="home-go">
                {s.examGo}
                <Arrow />
              </span>
            </div>
          </a>

          <Link
            href="/labs"
            className="home-choice home-choice--lab home-rise"
            style={rise(4)}
          >
            <div className="home-art">
              <LabArt />
            </div>
            <div className="home-body">
              <div className="home-name">
                <h2>{s.labTitle}</h2>
              </div>
              <span className="home-go">
                {s.labGo}
                <Arrow />
              </span>
            </div>
          </Link>
        </div>
      </main>

      <LangSwitch lang={lang} s={s} />
    </div>
  );
}

// Two exam sheets; the front one has its lines written in, a little graph, and the answer the pen ticks on hover.
function ExamArt() {
  const line = (i: number, x: number, y: number, w: number, o = 0.16) => (
    <path
      key={`${i}-${y}`}
      className="ex-line"
      style={{ "--i": i } as React.CSSProperties}
      d={`M${x} ${y}h${w}`}
      stroke="var(--home-ink)"
      strokeOpacity={o}
      strokeWidth="5"
      strokeLinecap="round"
    />
  );
  return (
    <svg viewBox="0 0 320 240" aria-hidden="true">
      <g className="ex-back">
        <rect
          x="58"
          y="22"
          width="170"
          height="214"
          rx="8"
          transform="rotate(-6 143 129)"
          fill="var(--home-card)"
          stroke="var(--home-line)"
        />
      </g>
      <g className="ex-front">
        <g transform="rotate(2.5 165 125)">
          <rect
            x="80"
            y="14"
            width="176"
            height="222"
            rx="8"
            fill="var(--home-card)"
            stroke="var(--home-line)"
            style={{ filter: "drop-shadow(0 10px 18px rgb(20 20 40 / 0.12))" }}
          />
          <rect
            x="96"
            y="30"
            width="144"
            height="20"
            rx="5"
            fill="var(--home-accent)"
            fillOpacity="0.12"
          />
          {line(0, 104, 40, 60, 0.45)}
          {line(1, 200, 40, 30, 0.25)}
          {line(2, 98, 70, 120)}
          {line(3, 98, 84, 96)}
          <rect
            x="98"
            y="98"
            width="70"
            height="52"
            rx="4"
            fill="none"
            stroke="var(--home-ink)"
            strokeOpacity="0.14"
          />
          <path
            className="ex-curve"
            d="M104 144 C 120 140, 128 104, 162 104"
            fill="none"
            stroke="var(--home-accent)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {line(4, 180, 110, 50)}
          {line(5, 180, 124, 40)}
          {line(6, 98, 168, 128)}
          {line(7, 98, 182, 104)}
          <rect
            x="98"
            y="198"
            width="12"
            height="12"
            rx="3"
            fill="none"
            stroke="var(--home-ink)"
            strokeOpacity="0.3"
            strokeWidth="1.5"
          />
          {line(8, 120, 204, 80)}
          <path
            className="ex-tick"
            d="M99 203l4 4 9-11"
            fill="none"
            stroke="#d94f3d"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>
    </svg>
  );
}

// A thrown ball on its arc, a lit bulb in a closed circuit, a flask with bubbles.
function LabArt() {
  return (
    <svg viewBox="0 0 300 220" aria-hidden="true">
      {/* the ground and the arc */}
      <path
        d="M14 172h272"
        stroke="var(--lab-muted)"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      <path
        className="lab-arc"
        d="M30 170 Q 150 -20 270 170"
        fill="none"
        stroke="var(--lab-teal)"
        strokeOpacity="0.7"
        strokeWidth="1.6"
      />
      <circle
        className="lab-ball"
        r="7"
        fill="var(--lab-teal)"
        style={{ filter: "drop-shadow(0 0 6px rgb(79 216 196 / 0.7))" }}
      />

      {/* circuit with a bulb */}
      <g transform="translate(78 118)">
        <rect
          x="0"
          y="0"
          width="74"
          height="54"
          rx="6"
          fill="none"
          stroke="var(--lab-muted)"
          strokeOpacity="0.45"
          strokeWidth="2"
        />
        <rect
          className="lab-current"
          x="0"
          y="0"
          width="74"
          height="54"
          rx="6"
          fill="none"
          stroke="var(--lab-amber)"
          strokeWidth="2"
        />
        <rect
          x="-6"
          y="20"
          width="12"
          height="16"
          rx="2"
          fill="var(--lab-bg)"
          stroke="var(--lab-muted)"
          strokeWidth="1.6"
        />
        <circle
          className="lab-glow"
          cx="74"
          cy="0"
          r="16"
          fill="var(--lab-amber)"
          opacity="0.5"
          style={{ filter: "blur(6px)" }}
        />
        <circle cx="74" cy="0" r="9" fill="var(--lab-amber)" />
        <path
          d="M70 1l2.5-3 3 3 2-3"
          fill="none"
          stroke="#5a3a05"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>

      {/* flask */}
      <g transform="translate(172 105)">
        <path
          d="M18 0h20M22 0v22L4 58a6 6 0 0 0 5 9h38a6 6 0 0 0 5-9L34 22V0"
          fill="none"
          stroke="var(--lab-ink)"
          strokeOpacity="0.7"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M11 46h34l7 12a6 6 0 0 1-5 9H9a6 6 0 0 1-5-9z"
          fill="var(--lab-teal)"
          fillOpacity="0.35"
        />
        <circle
          className="lab-bubble"
          style={{ "--b": "0s" } as React.CSSProperties}
          cx="24"
          cy="56"
          r="2.5"
          fill="var(--lab-teal)"
        />
        <circle
          className="lab-bubble"
          style={{ "--b": "0.9s" } as React.CSSProperties}
          cx="32"
          cy="60"
          r="2"
          fill="var(--lab-teal)"
        />
        <circle
          className="lab-bubble"
          style={{ "--b": "1.7s" } as React.CSSProperties}
          cx="28"
          cy="54"
          r="1.6"
          fill="var(--lab-teal)"
        />
      </g>
    </svg>
  );
}

// The page behind the two cards: the exam side (the start, as read) gets a graph, a pencil, a ticked box and a protractor; the lab
// side a pendulum, a flask and a lens bending light. Thin lines kept to the margins; the whole layer mirrors in right-to-left.
function StartBackdrop() {
  const ticks = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * (1 + i / 12);
    const r1 = i % 3 === 0 ? 64 : 70;
    return <path key={i} d={`M${78 * Math.cos(a)} ${78 * Math.sin(a)} L${r1 * Math.cos(a)} ${r1 * Math.sin(a)}`} />;
  });
  return (
    <div className="start-backdrop" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* exam side */}
        <g className="hb hb--indigo" transform="translate(26 112)">
          <path d="M0 0 V 120 H 120" />
          <path d="M-5 8 L0 0 L5 8 M112 115 L120 120 L112 125" />
          <path d="M8 112 C 40 108, 56 40, 108 24" />
          <circle cx="56" cy="62" r="4" className="hb-dot" />
        </g>
        <g className="hb hb--indigo" transform="translate(40 470) rotate(-35)">
          <path d="M0 0 H 92 L 112 8 L 92 16 H 0 Z" />
          <path d="M92 0 V 16 M14 0 V 16" />
        </g>
        <g className="hb hb--coral" transform="translate(52 610)">
          <rect width="30" height="30" rx="6" />
          <path d="M7 15 L13 22 L25 7" />
        </g>
        <g className="hb hb--indigo" transform="translate(96 880)">
          <path d="M-90 0 H 90 M-78 0 A 78 78 0 0 1 78 0" />
          <path d="M-46 0 A 46 46 0 0 1 46 0" opacity="0.6" />
          {ticks}
        </g>
        {/* lab side */}
        <g className="hb hb--teal" transform="translate(1365 30)">
          <path d="M-34 0 H 34" />
          <path d="M0 0 L -44 150" />
          <path d="M-74 136 A 156 156 0 0 0 74 136" strokeDasharray="2 10" />
          <circle cx="-44" cy="150" r="13" />
          <circle cx="0" cy="0" r="3.5" className="hb-dot" />
        </g>
        <g className="hb hb--amber" transform="translate(1340 420)">
          <path d="M14 0 H 42 M20 0 V 34 L 0 82 A 8 8 0 0 0 7 92 H 49 A 8 8 0 0 0 56 82 L 36 34 V 0" />
          <path d="M10 64 H 46" opacity="0.6" />
          <circle cx="24" cy="76" r="3" className="hb-dot" />
          <circle cx="34" cy="70" r="2" className="hb-dot" />
        </g>
        <g className="hb hb--blue" transform="translate(1370 770)">
          <path d="M0 -60 Q 18 0 0 60 Q -18 0 0 -60 Z" />
          <path d="M-90 -36 H 0 L 64 0 M-90 0 H 64 M-90 36 H 0 L 64 0" />
          <path d="M64 0 L 100 -20 M64 0 L 100 20" opacity="0.6" />
        </g>
      </svg>
    </div>
  );
}
