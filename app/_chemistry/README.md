# Examor Lab · Chemistry

A chemistry lab bench in the style of Packet Tracer: the student takes glassware, reagents and instruments from the shelf,
builds the experiment, runs time and measures. It follows the Algerian lycée program (1AS letters and science & technology,
2AS, 3AS experimental sciences and maths / technical maths), in English, French and Arabic (the whole layout mirrors in Arabic).

It lives in the Examor app at `/chemistry`, **apart from exam making and from the physics Lab** (`/lab`): nothing here imports
their code (a test checks it); what is needed is copied in. It keeps its own files and settings.

## Run it

```
npm run dev
```

then open <http://localhost:3000/chemistry>. Tests: `npx vitest run app/_chemistry`.

## Where it stands

The lab is built step by step; the user tests each step before the next one.

- **Step 0 (done): the base.** The screen (top bar with menus, the bench's name and year, theme and language; Properties;
  the bench with its tools, drawing looks, labels, status, event log, zoom, time bar and Data Drawer; the shelf with the
  year filter, tabs, folding groups and search), the clock, the three languages, the lab's own file helper.
- **Step 1 (done): the bench and the glassware.** Real drawings in mm (beakers, Erlenmeyers, volumetric flasks, the
  round-bottom flask, cylinders, pipettes, the burette, test tubes and their rack, the funnel, the stand and its clamps) in the
  three looks; dragged from the shelf (or double-clicked); they rest on the table or the stand's base, are held by a clamp,
  stand in the rack, go into an opening, or lie down; select (click, Shift/Ctrl, box), move, delete, duplicate, copy/paste,
  lock, Undo/Redo, Edit menu and shortcuts; pan (hand tool, middle button, Space) and zoom (Ctrl+wheel); labels; autosave.
- **Step 2 (done): contents and pouring.** A catalogue of substances; every liquid reagent of the shelf is a bottle (its C set
  in Properties, or "unknown", C = ?); glassware holds liquids (perfectly mixed), drawn with their colour and level; the
  graduations and readings come from each piece's inner shape. The Pour tool (source, then target: tilted, hold to pour,
  magnifier, reading, slowing near the marks, drop by drop); the pipette (fill to the line, deliver), the burette (1 drop,
  hold open, 3 rates, read to 0.05 mL), the wash bottle; overflow, spills, wiping, the film left in glassware; "Show what's
  inside"; the event log.
- **Step 3 (done): instruments.** The data logger (4 ports, live screen), cables (the Connect tool: a sensor, then the
  logger; Unplug; a cable selected and deleted), the conductivity probe (σ), the conductance cell (G = σ·S/L, S and L set),
  the pH probe, the thermometer; sensors read only when dipped; the Data Drawer (a channel's live reading, over time at an
  interval while the clock runs, or point by point with a typed x; graph and table; clear); the balance (pan, reading, tare);
  solid jars and the weighing boat (soluble salts dissolve in water at once). The pH and the ions are solved at once
  (acid–base, charge balance), so σ and pH read right for any mixture of acids and bases.
- **Step 4 (done): instant reactions.** Whenever liquids meet, the acid–base side settles (the contents show what is left)
  and the instant redox reactions run to completion (MnO4- with Fe2+ in acid, I2 with S2O3 2-); each container remembers the
  reactions that happened in it, shown with the lesson's equations (when "Show what's inside" is on). The indicators' dropper
  bottles (phenolphthalein, BBT, methyl orange, starch): their colour follows the pH; starch with iodine is blue-black;
  one drop of permanganate in excess shows pink. Colorimetric, pH-metric and conductimetric titrations work drop by drop.
- **Step 5 (done): slow reactions and time.** Slow reactions go on only while the clock runs (Pause freezes them; Step
  moves 1 s; the speeds ×1 … ×100), each at its rate law and faster when hot (Arrhenius): the hydrolysis of
  2-chloro-2-methylpropane in water–propanone (first order, σ rises: the classic conductimetric follow-up), hydrogen peroxide
  with iodide in acid (iodine appears; the iodine clock with thiosulfate and starch), oxalic acid with permanganate
  (autocatalysed by Mn2+: slow start, then fast; Mn2+ added at the start is the catalyst), hydrogen peroxide's decomposition
  (catalysed by Fe3+). The hot plate, the water bath (on/off, set temperature), the ice bath (quenching) and the magnetic
  stirrer (the stir bar turns while the clock runs). A container's temperature drifts towards what it stands on, or back to
  25 °C. Loggers recording over time read at each multiple of their interval, at that very tick. The bench moves up above
  the Data Drawer when it opens; labels keep off other components' drawings.
- **Step 6 (done): solids and gases.** Metals and marble react at their surface while the clock runs (Mg, Zn, Fe with acids;
  marble chips and powder with acids; Zn and Fe with Cu2+: copper deposits); a powder goes much faster than chips of the
  same mass, stirring helps. The gases (H2, CO2, O2; dissolved CO2 above its limit) leave the liquid: into the air (bubbles),
  or, through a stopper's delivery tube (the Connect tool, from the stopper to its end), into the gas syringe, under a test
  tube or a graduated cylinder upside down in the water trough, through another liquid, or into the closed space over the
  liquid read by the pressure sensor (P = P0 + n·R·T/V); past 1800 hPa the stopper pops out (an event). An open beaker on
  the balance loses the CO2's mass; a closed flask keeps its mass. A stoppered container is not poured into or from.
- **Step 7 (done): tests and organic chemistry.** Precipitates by their solubility products, solved with the pH (AgCl,
  BaSO4, CaC2O4, CaCO3, the hydroxides of Cu2+, Fe2+, Fe3+, Zn2+, Mg2+): they cloud the liquid in their colour and dissolve
  again (a hydroxide in acid, CaCO3 in excess CO2). The test reagents' bottles: limewater (CO2 bubbled through it turns it
  milky), silver nitrate, barium chloride, ammonium oxalate, bromine water (decolourised by an alkene), 2,4-DNPH (orange
  precipitate with a carbonyl), Fehling (brick-red Cu2O with an aldehyde or glucose, once heated), Tollens (silver mirror),
  acidified dichromate (orange → green) and permanganate oxidising alcohols (primary → aldehyde → acid, secondary →
  ketone). pH paper (a strip dipped in, it keeps its colour), the wooden splint at a mouth (H2 pops, CO2 puts it out, O2
  relights a glowing one). Esterification and hydrolysis (K = 4, catalysed by acid, faster hot), the acyl chloride (fast,
  total), pure ethanoic acid; the heating mantle and the reflux condenser; test tubes stand in a water bath.
- **Step 8 (done): analysis.** With "Show what's inside": a progress table for each reaction in a container (initial state:
  what was put in; final state: now; x_f, x_max, the limiting reactant, τ, Qr and K for an equilibrium, t½ of a slow
  reaction), and for a weak acid or base alone in water. "My calculations" (always there, kept with the bench): n₀, x_max,
  x_f, limiting reactant, τ, K, pKa, the unknown concentration, V_E, t½, yield, each with the lesson's formula; ✓ / ✗
  (±2 %) only with "Show what's inside". Graph tools in the Data Drawer: reading, tangent (slope), derivative, two lines
  (conductimetric equivalence), parallel tangents (pH-metric equivalence), t½; a computed column from a formula of x and y
  (plotted, listed, saved); CSV download.
- **Step 9 (done): the particle view.** A floating window (drag it by its title, resize it from its corner; the bench's ⚛
  button or View → Particle view, with "Show what's inside" on) shows the container selected as particles at a fixed scale
  ("1 ● = 0.1 mmol", about 60 at most; ↻ fits it again): simple molecules in the CPK colours, ions with their sign, water
  faint and not counted, solids as a pile (a reaction at a solid takes it from the top: its surface), a legend with the
  counts, names on hover. When the engine's amounts change, what is used fades and what is made appears where it was (a
  flash); a gas rises out while it is given off; ions drift between the plates of a conductivity cell or probe (alternating);
  at an equilibrium (esterification, a weak acid) particles keep changing both ways. They move faster when hot.
- **Step 10 (done): saving.** A lab (its bench whole, with its clock) is kept three ways, all in the lab's own places: My
  labs (every lab worked on, kept by itself; File → My labs… opens or deletes one), its file (File → Save / Save as… write
  a ".chem.nerdy" file: in the desktop app where the user picks, Save then writes it again; a download in a browser; Open…
  reads one; a file icon by the name, with a dot while changes are not saved in it), and versions (each Save, and the
  bench before another one replaces it; File → Version history… restores one; 30 a lab). File → Ready benches…: the
  program's experiments of the year chosen, each "Equipment" (pieces laid out, empty) or "Assembled" (ready to Play).
  Shortcuts Ctrl+N, Ctrl+O, Ctrl+S, Ctrl+Shift+S. Locking pieces was done in step 1.
- **Step 11 (done): the Daniell cell and electrolysis.** Electrodes (zinc, copper, graphite) and a salt bridge go into
  beakers (several in one, where they are let go); wires are laid with the Connect tool (or the shelf's "Cable") from
  terminal to terminal (meters' + and COM, a supply's + and −, an electrode, a conductance cell's two plates); Delete takes
  a selected wire away. The circuit is solved at once: a voltmeter on a Daniell cell reads 1.10 V (Nernst); an ammeter
  shows the current it gives; electrolysis needs more than the decomposition voltage. While the clock runs the current
  does its chemistry (Faraday): zinc dissolves, copper deposits (the electrode's mass in Properties), O2 / H2 / Cl2 bubble
  off, the salt bridge's ions keep both solutions neutral. With the low-voltage AC generator a conductance cell is a
  resistance: G = I / U. Ready benches: the Daniell cell (3AS maths), electrolysis of CuSO4, conductance with U and I (2AS).
- **Step 12 (done): exports and the link to exams** (as the user chose: the graph only; clipboard and files, and the exam
  library). The Data Drawer's graph — what it shows: the channel, the computed column, the tools' lines — as a picture
  (white, like an exam figure): Copy (to paste into an exam), PNG, SVG, the measures as CSV, and "Save to library", which
  puts it in the exam editor's My images (the same lab and channel saved again replaces it). Also from the Export menu.
  The exam editor takes in pictures added meanwhile when its window comes back to the front.

All twelve steps of the plan are built.

- **Screen (after step 12):** the side panels can be hidden (a button in each panel's header, or View → Properties panel /
  Components panel) and brought back (a tab on the bench's edge, or the View menu); kept for next time. Full screen: View
  → Full screen or F11.
- **Pouring, two ways (after step 12):** the pour panel's switch (kept for next time): Realistic (hold to pour, read on the
  receiving glassware's graduations) or Fast (an amount typed, or 1 / 5 / 10 / 20 / 50 mL, 0.1 … 5 g, 1 … 5 drops, poured
  exactly at once: nothing misses a narrow neck, but past the brim it still overflows; one Undo step).
- **Mixing, two ways (a bench's choice, View → Realistic mixing):** instant (as before) or realistic: what is poured stays a
  plume near the surface (with three times its volume of the liquid round it drawn in: a drop of NaOH turns pink where it
  falls with phenolphthalein near the end of a titration), drawn as a coloured cloud, blending in by itself (≈ 45 s), on a
  stirrer in ≈ 2 s, at once with Swirl (button in Properties, or the S key); reactions go on in each zone; probes read the
  liquid low down; soluble solids dissolve bit by bit (faster stirred). It runs in real time, also with the clock paused.
  The autosave and My labs now write every few seconds even while a bench keeps changing (mixing, a reaction at ×100).
- **The stirrer on a stand's base:** a magnetic stirrer goes on the table or on a stand's base (not on a balance or a device), and a
  flask on it under the burette is stirred. A running stirrer is a swirl that never stops: in realistic mixing what falls in
  mixes in at once. The ready titrations (colorimetric, conductimetric, pH-metric, iron(II)) are stirred this way.
- **The burette's stopcock bar:** a small floating bar on the bench (its reading, slow / medium / fast, 1 drop, hold open). It
  opens when a burette is selected and stays open while the flask is selected (to watch it), until closed; drag it by its
  grip anywhere on the bench (its place is kept). Properties → Stopcock reopens it.
- **Boiling, evaporation, distillation:** each liquid boils at its own temperature (water 100 °C, ethanol 78.4 °C, the
  ester 77 °C …); mixtures boil in between and salt water a little above 100 °C (Raoult; ethanol–water corrected as measured,
  with its azeotrope: 95.6 % ethanol at 78.2 °C, which distillation cannot pass; the ester with ethanol, and with water,
  which do not mix: after the reflux the ester comes over first, about two thirds of the distillate, from about 79 °C). Heated past its boiling point a
  liquid boils (bubbles) and stays there while it turns into vapour, the most volatile first. Open: the vapour is lost (and
  below the boiling point an open container slowly evaporates); a reflux condenser or a stopper: nothing is lost; the
  distillation set-up (shelf: Distillation set, in a round flask's neck): the vapour condenses and drips from its outlet
  into the glassware under it (on the table if there is none). Its thermometer reads the vapour at the side arm and can be
  cabled to the data logger (any thermometer can now). The heating mantle and the hot plate go to 300 °C. Ready benches:
  distilling salt water (1AS), distilling the ester after the reflux (3AS).
- **Two layers:** the ester, cyclohexene and 2-chloro-2-methylpropane do not mix with water: they are drawn as a layer on
  top (a little of each dissolves in the other; colourless organic layers a little paler, white in the exam look; the line
  between them). Ethanol, propanone, propan-2-ol or ethanoic acid bring them together (one liquid past 20 % of the volume:
  the reflux mixture is one liquid); salt drives the ester out of the water (poured into salt water, it separates).
  Dibromine and diiodine go into the organic layer (diiodine violet there). The content stays one mixture for reactions,
  pouring and probes; only the separating funnel's stopcock takes the layers apart.
- **Separating funnel** (2AS, 3AS; 250 mL, held in a clamp by its neck): its stopcock is in the same floating bar as the
  burette's (rates × 3: a wider bore) and lets the lower layer out first, then the upper one. Closed by a stopper with no
  hole open (the new solid stopper on the shelf), nothing comes out: the bar shows "Stopper on". Ready bench: separating
  the ester (the reflux's mixture in salt water, stoppered, a beaker under its stem; 3AS).
- **Shaking** (any stoppered container, in its contents panel; the funnel also in its stopcock bar): the layers become a
  cloudy emulsion that settles back in seconds (the stopcock lets out the mixture meanwhile). Diiodine and dibromine
  dissolve in both layers (partition 50 and 25): in instant mixing they are shared at once; in realistic mixing they pass
  into the organic layer only when shaken (swirling moves 30 % of the way). The head fills with the organic liquid's
  vapour (≈ +12 kPa for cyclohexene); Vent lets it out (and any gas over the liquid).
- **Burner** (all years): blue flame (air hole open) or yellow; the tripod and gauze to heat glassware over it; a test tube
  held in a clamp in its flame. Heated solids: sugar chars (carbon), copper sulfate crystals turn white, copper hydroxide
  turns to black CuO, NaHCO3 gives off CO2, copper blackens. Ready benches: heating with a burner, detecting carbon (2AS).
  The test-tube holder holds a tube in the hand (over the flame, without a stand); the glass rod stands in a container
  to stir with.
- **1AS products and the copper cycle:** orange juice, milk and a soda to test (pH, Fehling's, silver nitrate, ammonium
  oxalate, limewater); nitric acid attacks copper (brown NO2, blue solution), then NaOH, heating, an acid, zinc bring the
  copper back. Ready benches for both.
- **Ion migration** (2AS): a drop on a strip of wet filter paper wired to the DC supply; blue copper(II) moves to the −
  clip, purple permanganate to the + clip. Ready bench.
- **Flame tests** (1AS): a wire loop dipped into a salt solution, held in the burner's flame: the flame's colour (Na, Ca,
  Cu, Ba, K) and its emission spectrum in the burner's Properties. **Metals** (2AS): the whole displacement table (Mg >
  Zn > Fe > Cu > Ag). Ready benches for both.
- **Action tools on the shelf** (cable, delivery tube, spatula, dropper, pipette filler, stopwatch, electrolyser): dragged onto
  the bench, or onto something on it, they start what they do; clicked, the same with nothing chosen.
- **2AS organic chemistry:** an alcohol → a haloalkane (2-methylpropan-2-ol in concentrated HCl: R-Cl as a layer), ethanol's
  dehydration (concentrated sulfuric acid, heated: ethene, which takes bromine water's colour), cyclohexene's hydration
  (cyclohexanol; oxidised to cyclohexanone). Ready benches for each.
- **Reaction heat:** what reacts warms or cools the liquid (core/thermo.ts: standard enthalpies; neutralisation, metals in
  acid, dissolving NaOH warm it, NaHCO3 cools it), then it cools back to the room; thermometers and probes read it. A
  liquid warmed by a reaction glows orange along the glass, heat rippling up, and rising off it as it cools back; cooled
  by one, it glows blue and dew forms on the glass.
- **Steam and escaping gas:** while the clock runs, wisps rise from an open container's mouth: the vapour of a liquid
  losing itself to the air (seen from 40 °C, more the hotter, the most when it boils; none at reflux, stoppered or into the
  distillation set-up), and the gas a reaction gives off into the air (more the faster; out of what it bubbles through
  when a tube leads it there; none when collected or held; dichlorine yellow-green). Bubbles burst at the surface; condensed drops run down a reflux
  condenser over a boiling liquid and along the distillation set-up's tube to its outlet. A stir bar lies in glassware on a stirrer and turns while it is on (the liquid circling). A dissolving solid's grains shimmer and shrink, streaks of it rising. A precipitate forming sends flakes drifting down. Limewater turns milky in billows where the gas bubbles in. Colours change smoothly; an indicator turning sends a ring of its new colour over the surface. Gas going through a delivery tube slides along it. Puffs drift into the gas syringe as it fills. A poured stream runs and splashes where it lands. A pipette's level sinks as it empties. A burette's drop falls from its tip (held open slowly, it drips). A thermometer's column glides to a new reading. A hot plate, a heating mantle and a water bath warm up (their colour, glowing heaters, heat shimmering; the bath's
  water bubbling and steaming when hot). An ice bath's ice bobs, a cold mist drifting over it. A stopper that pops flies out with a puff of gas. Inside the glass over a warm liquid, vapour rises and drops condense on the walls (many when closed or
  under a condenser). A splint's flame flickers (its ember
  breathes when glowing; a wisp of smoke when it goes out).
- **Pouring two layers:** poured from the mouth, the upper layer goes first, then the lower one (decanting; while still an
  emulsion, that share as the mixture); what spills over the brim is the upper layer; a pipette (its tip near the floor)
  and a stopcock take the lower layer first.

The whole plan and every decision taken with the user: `DECISIONS.md`.

## Folder map

```
app/chemistry/page.tsx      the /chemistry route (metadata, fonts)
app/_chemistry/
  ChemistryClient.tsx       client-only loading
  ChemistryApp.tsx          the layout, language and theme
  chemistry.css             the lab's colours (light and dark), the bench backgrounds of the three looks
  strings.ts                every interface word, EN / FR / AR (the types require every key in every language)
  i18n.tsx                  the language: choice, right-to-left, t()
  core/
    store.ts                the store: the bench (name, year, look, labels) and the clock; tick listeners for the engine
    time.ts                 fixed ticks of 0.1 s, the speeds ×1 … ×100, Slow, Step, the clock's display
    clock.ts                animation frames → real time for the store
    levels.ts               the years and streams
    files.ts                the lab's own files (desktop: AppData/chemistry/…; browser: IndexedDB "examorChemistry"), via app/_labkit
    bench.ts                the items and how they rest (relations → poses), gravity and snapping, edit operations (pure)
    autosave.ts             keeps the bench (and its clock) in chemistry/autosave/bench.json and opens it again
    library.ts              the lab file format, My labs (labs/), versions (versions/<labId>/)
    labFiles.ts             the lab's own file: Save / Save as / Open (desktop dialogs, or download and pick), via app/_labkit
    species.ts              the substances (formula, names, M, colour, pure liquids' density)
    reagents.ts             what each bottle is made of (solution at C, commercial P and d, pure liquid, mixture)
    contents.ts             what a container holds: liquids by volume, solutes by amount; mix, take, colour
    vessel.ts               each glassware's inner shape: volume ↔ level, marks, what it can be read to, the liquid's outline
    pour.ts                 pouring, the pipette, the burette, emptying, spills, overflow, the mark, laying down full
    labels.ts               what a bottle's label says
    solids.ts               the solids of the jars (formula, M, what they give in water, colour)
    measure.ts              pH (charge balance with the weak pairs), the ions, σ (Kohlrausch), masses
    instruments.ts          cables, channels, what a sensor reads (dipped or not), the balance
    reactions.ts            the instant reactions: the register, the lesson's equations, settle() after every mixing
    kinetics.ts             the slow reactions: rate laws, Arrhenius, one tick of a container (temperature drift, extents)
    heat.ts                 what warms, cools or stirs a container: the hot plate, the baths, the room, the stirrer
    gas.ts                  where a gas goes (air, syringe, tube over water, closed space), pressure, collected volumes
    precipitates.ts         precipitates by their solubility products, with the acid–base side
    analysis.ts             progress tables (x_f, x_max, limiting, τ, Qr, K), t½, what "My calculations" are checked against
    answers.ts              the quantities of "My calculations", their formulas, a saved answer
    graphTools.ts           derivative, tangent, two lines, parallel tangents, t½, a safe formula of x and y
    mixing.ts               realistic mixing: the plume, its blending, swirling, solids dissolving
    evaporation.ts          vapour pressures, boiling points (Raoult), boiling and evaporation, where the vapour goes
    flame.ts                flame tests: what a wire loop takes up, the flame's colour, its lines
    migration.ts            ion migration: where each coloured ion of the drop has got to
    thermo.ts               reaction heat: the heat contents, ΔT = −ΔH / (m·c)
    layers.ts               two layers: an organic liquid over water (gap, lever rule, co-solvents, salting out); the
                            lower layer first out of a separating funnel
    particles.ts            the particle view's counting (a 1-2-5 scale, ≤ 60) and molecules (formula → atoms, CPK)
    circuit.ts              wires, terminals, electrode potentials (Nernst), the circuit solved, Faraday at the electrodes
    graphPicture.ts         the graph as a standalone SVG picture
    useLab.ts               the store in React
  ../_labkit/               shared by the labs (no import of exam making): files.ts, labFiles.ts, and examLibrary.ts ("Save to
                            library": a picture into the exam editor's My images, its file / IndexedDB)
  catalog/shelf.ts          the shelf: every component, its tab and group, its years, its names in three languages
  catalog/ready.ts          the ready benches: each program experiment assembled; its equipment worked out from it
  catalog/glass.ts          what the bench knows of each placeable component: size in mm, grip, opening, insert, stands or not
  ui/                       TopBar, Menu, Properties, ContentsPanel, Bench, Scene (the SVG world), draw (the drawings),
                            PourPanel, InstrumentPanel, uiState, Dock, DataDrawer, Shelf, shelfIcons, format, theme
  __tests__/                clock, shelf, screens, words, separation
```
