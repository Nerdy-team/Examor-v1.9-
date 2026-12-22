# Decisions

Taken with the user, topic by topic, on 2026-11-22 and 23, before building. The first version of this folder (a guided
simulation: one experiment file, a phase bar Setup → Run → Sample → Analyze → Conclude) was replaced by the sandbox below;
its clock, units and fixed tick were kept.

## Where it lives

- A separate route, `/chemistry`, with its own code folder. Nothing imported from exam making or the physics Lab; a test checks
  it. Later, with the user's permission, both labs may become one "Examor Lab" with a Physics / Chemistry switch.
- Its own storage: files under `chemistry/` in the app's data (desktop), IndexedDB `examorChemistry` (browser), localStorage keys
  `examor.chemistry.*` (but not the language: since 2026-11-28 it is the one choice of the whole app, `app/_lang`, agreed with the
  user). The file helpers are the labs' shared kit (`app/_labkit`, agreed with the user 2026-11-28), which imports
  nothing of exam making; a test checks that too.

## The program it follows

From the ministry's yearly plans (التدرجات السنوية): 1AS July 2019, 2AS July 2019, 3AS experimental sciences September 2022.

- Years: 1AS letters, 1AS science & technology, 2AS, 3AS experimental sciences (the reference), 3AS maths / technical maths
  (adds the Daniell cell). The year picked filters the shelf.
- Kept although outside the program: electrolysis (a sandbox extra). Dropped: Fe³⁺/SCN⁻ (Le Chatelier).
- Qualitative tests are in (precipitates, gas tests, carbon detection, functional-group tests, the copper cycle); the shelf
  stays small with its year filter and folding groups.

## The engine (steps 2 to 7)

- A container holds: a liquid volume (volumes add), dissolved species in mol (ions, not bottles), undissolved solids, gas above
  the liquid when closed, a temperature. Bottles are recipes over a catalogue of species.
- A register of reactions, four kinds: instant total; slow (rate law, k(T), catalysts); slow towards an equilibrium
  (esterification); fast equilibrium. Acids and bases: one pH solver (charge balance) underneath, while the screen shows the
  lesson (the textbook equation, the progress table, C_a·V_a = C_b·V_bE, pH = pKa at half-equivalence).
- Perfect mixing at once (the stirrer speeds dissolving and shows the vortex). Pause freezes only slow reactions: instant
  reactions and the pH still respond (titrating while paused). Ideal readings by default.
- Time: fixed ticks of 0.1 s; speeds ×1, ×2, ×5, ×10, ×20, ×50, ×100 and Slow (a quarter); Step = 1 s from a paused clock;
  at most 5000 ticks in one real moment.

## How strict the sandbox is

- Mistakes have their real physical result, shown and never explained (spills, overflow, `---` when a probe is out of the
  liquid…). A probe's graph appears on the channel it is plugged into. Glassware keeps a thin film of its last content (rinsing
  matters); a volumetric flask filled past the mark is ruined. Safety events: water into concentrated acid splashes; a stoppered
  flask under pressure pops its stopper. An event log of facts. Undo allowed. **No Exam mode** (the Exam look stays).

## The screen

- From the user's mockup: top bar (menus, name, year, theme, language), Properties (start side), the bench, the shelf (end
  side), the time bar and the Data Drawer. No help sentences: controls and data only.
- A "Show what's inside" switch saved with each bench (on by default) hides live amounts, progress, the reaction tag and final
  values (steps 2+). Every component is a real drawing, one drawing restyled by the three looks (step 1). One bottle per
  substance, its concentration set in Properties; bottles can be "unknown" (C = ?).
- Pouring from a bottle or a beaker is rough (read on the receiving glassware's graduations, with aids: level line, magnifier,
  slowing near graduations); exact amounts come from the precise tools (pipette, burette, balance, volumetric flask).
- Analysis: progress table; "My calculations" (the student types, ✓/✗ only when Show what's inside is on, answers saved);
  graph tools (tangent, t½, parallel tangents, derivative, two-line intersection, computed columns). Particle view in a
  floating window, simple molecules, a fixed scale.
- Saving: autosave, My labs, Save / Save as (`.chem.nerdy`), version history, ready benches for each program experiment in two
  levels (equipment laid out / assembled), lockable items.

## Step 0 details

- The interface font is Nunito and the hand-drawn labels will use Caveat, both through `next/font` (served with the app, no
  internet needed at run time); Arabic uses the system's Arabic font.
- The lab's light/dark choice is its own; the first time it follows the exam app's theme. Its language is its own; the first
  time it starts from the exam app's language.
- Arabic mirrors the whole layout (`dir="rtl"` on the lab's root, so the exam app's Arabic text rule does not apply inside);
  formulas, numbers and the time bar's media controls stay left to right.
- On a narrow bench the zoom box shrinks to its percentage and the Data Drawer's button to its icon, so the time bar stays
  centred; the status and Labels button get shorter.
- Menu entries of later steps are shown greyed (My labs, Open, Save, exports).

## Step 1 details

- World units are mm, at 1.1 px per mm at 100 %; real proportions (a 25 mL burette is 60 cm long, the stand's rod 64 cm).
- Every item has a relation; its pose follows from it, so whatever rests on something moves with it: on the table · lying on
  the table (what cannot stand: burette, pipettes, a loose test tube, the funnel; it lies where it is let go, in front of what
  stands there) · on a stand's base · a clamp on a stand's rod (at a height) · held by a clamp (gripped where it was let go,
  within its grip zone; one thing per clamp) · in a rack's slot · in an opening (a funnel's stem in a neck; a pipette down into
  a container, not a burette). Standing things never overlap: the second one moves aside to the nearest free spot.
- A stand comes with one clamp at 300 mm; more clamps go on its rod when let go against it. Turning a stand (its clamps reach
  left) turns what stands on its base. Deleting a stand takes its clamps; what rested on a deleted item falls.
- Drawings have a back and a front so what goes in (a pipette, the tubes, the burette in the jaws) is drawn between them; one
  drawing serves the three looks through classes. Labels keep their size on screen at any zoom and step up when they would
  overlap; sizes in labels are isolated left to right (U+2066/2069) so "25 mL" reads right in Arabic.
- Undo/Redo covers the items (100 steps) and, since 2026-11-26, the title (typing it: one step), the year, the look, the
  labels and "what's inside". The selection is not saved.
- Autosave: half a second after a change (and when the page is hidden), to chemistry/autosave/bench.json; opening the lab
  brings it back and fits the view to it. The view is fitted once, then stays where the user puts it.
- Reagents, instruments and the other tools stay on the shelf (not yet placeable) until their steps.

## Step 2 details

- Contents are in mL (what glassware reads) and mol; concentrations come out in mol/L. Pure liquids are kept by volume and their
  volumes add; dissolved species take no volume (the school approximation). Mixing is perfect and at once.
- A reagent bottle is a stock that never runs out; its concentration is set in Properties (the physiological serum is fixed at
  0.154 mol/L, the commercial acid is given by 37 % and d = 1.18). A bottle marked "unknown" shows C = ? on its label and in
  Properties when "Show what's inside" is off. Solids, indicators and test reagents come with their steps (3, 4, 7).
- Each glassware family has an inner shape; volumes, levels, the places of graduations and the brim all come from it. Sizes were
  set so the marks fall where real ones do (a volumetric flask's bulb holds about 96 % of it, its mark is on the neck; a 25 mL
  burette is 16.2 mm per mL). A volumetric pipette's line is where it holds its volume plus the drop left in its tip, so it
  delivers exactly its volume.
- Readings at each piece's precision: a beaker or an Erlenmeyer "≈" to 1/50 of its size, a cylinder to half a division, a
  burette to 0.05 mL, a volumetric flask or pipette "below / at / above the mark" (±0.05 mL).
- Rough pouring (the Pour tool): source then target; the source is drawn tilted over the target with a stream; hold to pour
  (the flow ramps up over 1.2 s; drop by drop 0.3 mL/s with the button or Shift; Space holds too); it slows by itself near the
  next graduation (or the mark); a narrow opening (< 7 mm) without a funnel catches only 65 % (the rest spills), except from
  the wash bottle. Overflow spills beside the container. A whole pour (or holding the stopcock) is one Undo step.
- Precise tools: the pipette fills from the container its tip is in (to its line or zero, as far as the liquid above its tip
  allows; what was in it mixes in) and delivers into the container it is in, or onto the bench. The burette's drops fall into
  the container under its tip, else onto the bench. Glassware emptied keeps a film (beaker 0.5 mL, pipette 0.05 mL…).
- Something lying down spills what it held. Spills are puddles on the table (Edit → Wipe the bench). The event log keeps facts
  only (spilled volume, overflow, past the mark) with the clock's time; it is saved with the bench and not undone.

## Step 3 details

- A sensor reads only when its sensing part (its last 12 to 30 mm) is under the liquid of the container its tip is in, held or
  put in; else the logger shows ---. The thermometer is read on its own scale (the room's 25 °C when not dipped); the others
  only through a data logger.
- The acid–base side is solved at once by the charge balance (water's autoprotolysis; the weak pairs CH3COOH/CH3COO-,
  NH4+/NH3, oxalic acid, CO2/HCO3-/CO3 2-), so the pH probe and σ read right for any mixture even before step 4 shows the
  reactions in the contents. σ = Σ λ·[X] with the textbooks' λ at 25 °C, about +2.1 % per °C.
- The conductance cell's plates: S in cm², L in cm (1 and 1 by default); G = σ·S/L shown in mS.
- One cable a sensor, one sensor a port; the Connect tool takes the port nearest to the click on the logger's side, else the
  first free one. Cables are undone with the items; a cable whose end is deleted goes.
- Over time, a channel reads at each multiple of its interval (1 to 60 s) while the clock runs (t = 0 included); Reset clears
  those runs. Point by point, the user types x (its name and unit, then its value) and records the reading. Recordings and
  instrument settings are saved with the bench but not undone.
- The balance weighs what stands on its pan (and what is in it): glass (each piece's own mass), liquids (ρ·V), dissolved species
  (n·M), solids; Tare. Jars are spooned (1 g/s held, 0.05 g/s drop by drop); a dry container's solid is tipped out by mass.
  Soluble salts dissolve as soon as water reaches them; marble and metals stay solid (step 6).
- Not yet placeable: the stirrer, hot plate and baths (step 5), the pressure sensor, stoppers and gas pieces (step 6), the
  generator, voltmeter and ammeter (step 11).

## Step 4 details

- After every mixing (a pour, a pipette, a burette drop), the content settles: the acid–base side is rewritten as the charge
  balance leaves it (H3O+ and HO- meet into water; weak pairs in their real forms), then the instant redox reactions run to
  completion (limited by what runs out first), then the acid–base side settles again.
- Instant redox reactions: MnO4- + 5 Fe2+ + 8 H3O+ → Mn2+ + 5 Fe3+ + 12 H2O; I2 + 2 S2O3 2- → 2 I- + S4O6 2-. The slow ones
  (oxalic acid with permanganate, hydrogen peroxide with iodide) are step 5; precipitations are step 7.
- The lesson's acid–base equation is read from the two liquids that met (the acid of the acidic one, the base of the basic
  one): H3O+ + HO-, CH3COOH + HO-, H3O+ + NH3, CH3COOH + NH3, CH3COO- + H3O+, NH4+ + HO-. A container remembers the reactions
  that happened in it; what is poured out of it does not carry them.
- Colours: each coloured species absorbs red, green and blue by its concentration (permanganate strong enough that one drop
  in excess shows pink); indicators take the colour of their acid and base forms by the pH (phenolphthalein pKa 9.4, BBT 7.1,
  methyl orange 3.7); iodine with starch is blue-black even at a few µmol/L. Traces below 1 µmol/L are left out of the list.
- Indicators come in dropper bottles (a little indicator in water); a dropper only gives drops.
- Formatting: the folder is formatted with Prettier at 150 columns (the project has no Prettier setting; its code is wide).

## Step 5 details

- The clock: fixed ticks of 0.1 s. While it runs, each tick every container's temperature drifts towards its surroundings
  (T += (T_env − T)·dt/τ) and every slow reaction advances by its rate × dt (Euler, limited by what runs out); the instant
  reactions settle once at the end of each batch of ticks. Paused, nothing slow moves; pouring and mixing still react at once.
- Surroundings: a hot plate that is on → its set temperature (default 60 °C, τ 180 s); a water bath → its set temperature
  when on (default 40 °C), 25 °C when off (τ 60 s); an ice bath → 0.5 °C (τ 60 s); anything else → 25 °C (τ 1200 s). Set
  temperatures are clamped to 20–100 °C. A stirrer only stirs (perfect mixing is already the rule); its bar turns on screen.
- Rate laws at 25 °C (mol/L, s), times exp(−Ea/R·(1/T − 1/298.15)):
  - 2-chloro-2-methylpropane hydrolysis: k = 3.0e-3 s⁻¹ (t½ ≈ 231 s) when propanone is more than 20 % of the volume, ×0.05
    otherwise (it hardly dissolves); Ea 90 kJ/mol; gives the alcohol, H3O+ and Cl-.
  - H2O2 + 2 I- + 2 H3O+: r = 0.012·[H2O2][I-], ×0.02 without acid; Ea 56 kJ/mol.
  - 2 MnO4- + 5 H2C2O4 + 6 H3O+: r = (0.003 + 150·[Mn2+])·[MnO4-][H2C2O4], only in acid; Ea 60 kJ/mol. At room temperature
    the colour holds about a minute and is gone within ~4 minutes; with Mn2+ added, within a minute; hot, within seconds.
  - 2 H2O2 → O2 + 2 H2O: r = (1e-7 + 0.5·[Fe3+])·[H2O2]. (The O2 leaves as a gas in step 6.)
- The lesson's equations of the slow reactions are shown in the Reactions card like the instant ones.
- Loggers in over-time mode read at t = 0 and at each multiple of their interval, inside the batch, so the curve is right
  at any speed.
- The Data Drawer pushes the view up by its height when it opens (and back when it closes), so the table stays in sight.
- Labels climb until they sit on neither another label nor another component's drawing (their own component, what it stands
  on or hangs from, stands and clamps excepted).

## Step 6 details

- Solids react at their surface: v (mol/s) = k·m^(2/3)·[ion]·exp(−Ea/R·(1/T − 1/298.15)), ×1.5 when stirred (m in g: the
  surface of pieces of a given size, shrinking as they are used). k at 25 °C: magnesium ribbon 3e-4, zinc granules 3e-5,
  iron filings 1e-5 (with H3O+); marble chips 3e-5, marble powder 2e-4 (with H3O+); zinc 2e-5, iron 4e-5 (with Cu2+, the
  copper deposits as a solid). Copper does not react with acids. Water made by a reaction joins the liquid (masses add up).
- Dissolving stays instant (the clock is paused by default, and preparing a solution must not need Play); the stirrer
  speeds the reactions at a solid's surface.
- Gases: H2, CO2, O2 never stay dissolved; dissolved CO2 (H2CO3) above 0.005 mol/L leaves (τ 5 s; lower than its true
  solubility, so the 1AS molar volume from NaHCO3 + ethanoic acid comes out near 24 L/mol).
- Where a gas goes, decided each tick: no stopper, or a stopper with a free hole → the air; a tube into a liquid → bubbles
  through it and leaves; a tube to the gas syringe (100 mL) or to a tube upside down in the water trough → collected at the
  room's pressure (V = n·R·T/P0) until full (a full syringe then lets the pressure rise; a full tube lets the gas bubble
  out); every hole leading to something closed (the pressure sensor) → the space over the liquid: P = P0 + n·R·T/V_head
  (the air stays at P0), read by the pressure sensor in hPa. Past 1800 hPa the stopper pops out onto the table (an event),
  and the gas goes.
- Stoppers (1 or 2 holes) fit necks of inner radius 3–16 mm (not beakers, burettes or boats); a stoppered container is
  not poured into or from. Delivery tubes are laid with the Connect tool: a stopper (or the stoppered container), then what
  the tube leads to (clicking the trough means the tube upside down in it); one tube per hole (the oldest gives way), one
  tube to each end; a selected tube is removed with Delete or from the stopper's Properties.
- Gas leaves wherever it can no longer stay: the stopper taken out or a hole freed, a tube taken out of the trough. The gas
  syringe and a tube over water can be emptied (Properties). Gas held counts on the balance.
- Bubbles are drawn while the clock runs, as many as the gas flow (log scale). Graphs whose values are all far from 0 (a
  pressure) fit their axis to the values.

## Step 7 details

- Precipitates: Ks at 25 °C (AgCl 1.8e-10, BaSO4 1.1e-10, CaC2O4 2.3e-9, CaCO3 3.4e-9, Cu(OH)2 2.2e-20, Fe(OH)2 8e-16,
  Fe(OH)3 2.8e-39, Zn(OH)2 3e-17, Mg(OH)2 5.6e-12), solved after every mixing, iterated with the pH solver (the hydroxide
  ions come from the charge balance). A precipitate clouds the liquid in its colour (by its g/L) and lies on the floor. The
  equation "Ag+ + Cl- → AgCl" is shown in Reactions. Zn(OH)2 does not redissolve in excess NaOH; no complexes (Cu–NH3).
- Iron(III) in neutral water precipitates as Fe(OH)3: an iron(III) catalyst must be acidified, as the real reagent is.
- CO2 bubbling through a liquid dissolves in it (as H2CO3): limewater turns milky, then clears again with much more CO2.
  H2 and O2 pass through.
- Instant tests (with pure liquids counted by volume): bromine + cyclohexene, 2,4-DNPH + ethanal or propanone, ethanoyl
  chloride + ethanol (then + water). Slow ones (rate k·[reagent]·[substance], Arrhenius): Fehling (Ea 80 kJ: hardly in the
  cold, a minute at 80 °C), Tollens (Ea 60 kJ: warm), dichromate and permanganate with ethanol, propan-2-ol, ethanal (Ea 55
  kJ, in acid; t½ about 2 min at 25 °C with 1 mL of alcohol in 10 mL). Propanone is not oxidised.
- Esterification ⇌ hydrolysis: v = kf·([acid][alcohol] − [ester][water]/4), kf(25 °C) = 3e-6 L/mol/s with H3O+ above 1e-3
  mol/L, 3e-8 without; Ea 50 kJ. Equimolar acid and alcohol at 80 °C with a few drops of sulfuric acid: two thirds of ester in
  about an hour. Pure ethanoic acid is a liquid; poured into a mostly watery liquid it is counted as dissolved.
- No evaporation is modelled: the reflux condenser is the right set-up but does not change the result.
- pH paper reads to the unit (universal indicator colours); a splint's state (lit, glowing, out) is set in Properties.
- Done later (see below): distillation, heating solids over a burner, alcohol dehydration, alkene hydration, alcohol →
  haloalkane.

## Step 8 details

- Each container keeps what was put into it (`added`, mol by species; a soluble solid as its ions, an insoluble one by its
  jar): mixing adds, pouring out takes a share. A progress table's initial state is that; its final state x_f is the least
  of what each reactant lost and each product gained (other reactions only add to either); gases are left out of that
  (they left), water is the solvent (in excess) except in the esterification. x_max and the limiting reactant from the
  initial amounts; τ = x_f / x_max; Qr and K for the esterification and for a weak acid or base alone in water (Qr = Ka).
  An esterification started from the ester is written as a hydrolysis. An acid and a base found together without their
  reaction on record (a bench opened mixed) get the lesson's acid–base reaction.
- t½ of a slow reaction: the clock time when x reached half of x_max (of x at equilibrium for the esterification), to the
  batch of ticks (≤ 1.7 s at ×100).
- My calculations: answers typed as text (comma or point), checked ±2 % (the limiting reactant: the same species). C: an
  unknown bottle's true concentration. V_E: the burette over this container, its titrant a reactant of the main reaction,
  V_E = n₀(titrated)·b/(a·C_titrant). pKa: the weak pair put in. Typing is not an Undo step.
- Graph tools work on what is plotted (the computed column when there is one): two lines = the best split of the points
  into two least-squares lines; parallel tangents = tangents of the same slope where the slope falls to a quarter of the
  jump's, the middle line, its crossing of the curve; t½ = half-way from the first value to the last. The formula reader
  takes numbers, x, y, + − × ÷ ^, brackets, sqrt, log, ln, exp, abs (no code is run).
- The Data Drawer is 360 px high; the computed column's name and formula sit above the table.

## Step 9 details

- The particle view shows what the engine holds, nothing more: dissolved species and liquids other than water (mol),
  solids (mol by their formula). Scale: the smallest of 1, 2, 5 × 10ⁿ mol a particle giving at most 60, chosen when a
  container is shown and kept while watching it (↻ to fit again); a species of at least a tenth of a particle shows one.
- Molecules: a single atom or ion; a centre with what is bound to it (H2O, H3O+, NH4+, SO4 2-, MnO4-, CO3 2-…); a short
  zigzag chain of heavy atoms for organic molecules (hydrogens only on small ones); a big molecule (glucose, indicators,
  complexes) as one sphere. CPK colours; ions carry their sign.
- Reactions are not animated by a separate script: when counts change, the used particles fade (chosen near what else
  was used), the new ones appear in their place with a flash. A solid's pile loses its top cells first (its surface);
  precipitates and deposits pile up. Gas: while the container gives some off (the clock running), molecules of it rise out.
  Conductivity cell or probe dipped: two plates, ions pushed by their charge, the direction flipping every second. At an
  equilibrium (|Qr/K − 1| < 5 %), a reactant and a product particle swap about every second.
- Shown only with "Show what's inside" on (it reveals the contents). The window's place and size are not saved.

## Step 10 details

- Like the exam app (copied, not imported): My labs keeps every lab by itself (a moment after each change, and the one
  before when another opens; an empty bench is not kept); the file is the user's copy, Save writes it again in the desktop
  app (the path is known for the session), Save as and the first Save ask where; in a browser Save is a download, Open a
  picked file. A file that is not a lab of this app is refused ("Not a lab file"); a failed save shows "Not saved".
- A lab's identity is BenchDoc.labId (new bench, ready bench: a new one; a file opened keeps the one inside it). The clock
  is saved (its ticks) and the lab opens paused where it was; the undo history is not saved.
- Versions: on each Save, and the bench before New, Open, My labs, a ready bench or a restore replaces it; 30 a lab,
  newest first; restoring keeps a version of what it replaces.
- Ready benches: 17 experiments of the program (1AS: dilution, dissolution, molar volume, ion tests; 2AS: conductance,
  colorimetric and conductimetric titrations, iron(II) by permanganate, organic tests; 3AS: R-Cl by conductimetry, H2O2 +
  iodide with samples, Mg by pressure, chips or powder, pH-metric titration, a weak acid's τ, esterification at reflux,
  oxalic acid and permanganate); the years filter them. Equipment = every piece of the assembled bench on the table in a row
  (what cannot stand lies down; the stand keeps its clamp; stocks keep their labels), empty, no tubes or cables, devices
  off, nothing recorded. Titrations use an unknown bottle ("C = ?") for "My calculations".
- The top bar's middle shrinks (the name is cut with "…") so it never runs over the menus; the file shows as an icon with
  its name on hover.

## Step 11 details

- Wires join terminals; nets of joined terminals are the nodes. Elements: a DC supply (0–12 V, 0.5 Ω), an AC generator
  (its RMS voltage; with it on, electrodes and a conductance cell are only resistances: L/(σ·S) for the cell), an ammeter
  (0.1 Ω), a voltmeter (10 MΩ), and two electrodes in one liquid (R = 100/σ Ω) or in two joined by a salt bridge
  (R = 50/σ₁ + 50/σ₂ + 50 Ω; the bridge counts when both its legs are in liquid). Solved by node voltages; each pair of
  electrodes is two one-way branches: a → b carries current when E(reduced at b) − E(oxidised at a) plus what drives it is
  positive (a spontaneous cell: always; electrolysis: past the decomposition voltage).
- Potentials (25 °C, Nernst 0.0592/n·log C): Ag+/Ag 0.80, Cu2+/Cu 0.34, Fe2+/Fe −0.44, Zn2+/Zn −0.76; water reduced
  at −0.0592·pH − 0.6 (the overpotential of H2 on zinc and graphite); oxidised: the electrode's metal (what deposited on it
  first), Cl- at 1.56 when there is some, water at 1.23 − 0.0592·pH + 0.5. So: Daniell 1.10 V; CuSO4 between graphite rods
  ≈ 1 V to start; copper refining with copper electrodes at almost no voltage.
- Faraday, while the clock runs: n(e−) = I·Δt/F; the anode gives its metal's ions (its mass falls), Cl2 or O2 (+ H3O+);
  the cathode takes metal ions (they deposit: its mass rises) or gives H2 (+ HO-). With a salt bridge, NO3- goes to the
  anode's liquid and K+ to the cathode's, ne each (both stay neutral). What happens at each electrode is decided once for
  each run of ticks. Gases bubble out like any other.
- Electrodes, a salt bridge, probes and a conductance cell share a beaker (opening radius ≥ 15 mm, three at most), each
  where it is let go (`in` with `dx`). The electrolyser of the shelf is not used: two graphite rods in a beaker do it.

## Step 12 details

- Asked first (it touches exam making). The user chose: export the graph only (not the bench, the table or the progress
  table), and both ways to hand it over: clipboard and files, and a direct "Save to library".
- The picture: 720 × 440, white, grid, the axes' names, the title of the lab, the curve (a line over time, points one by
  one), the tools' lines and points as on screen; SVG as drawn, PNG at twice the size. Copy puts the PNG on the clipboard
  (the SVG text if images cannot be copied).
- Save to library writes an "image" item (PNG data URL and its ratio; subject Physics, cycle lycée; id chem-<lab>-ch<n>, so
  saving again updates it) into the exam app's own library: library/my-items.json in the app's data (written beside itself,
  then put in place, the one before kept as .bak) or IndexedDB "examBuilder" in a browser. The lab copies that code; it
  imports nothing from exam making (the separation test still holds).
- The one change in exam making (agreed): app/_components/Editor.tsx re-reads its library when its window comes back to the
  front (focus, visible) and takes in the items it does not know, and the new version of a lab picture, so its next save of
  the library keeps them.

## After step 12: mixing, a bench's choice

- Asked by the user (2026-11-25): per bench (BenchDoc.mixing, saved), Swirl as a button and a key (S), solids dissolving
  gradually in realistic mode. Instant mixing stays the default and is unchanged.
- Model: a content keeps its total (everything that reads volumes, amounts, masses, the progress tables is unchanged) and
  `plume`, the part of it not mixed in. A pour joins the plume with ENTRAIN = 3 × its volume of the liquid drawn in (half the
  liquid at most); its solids sink. Instant reactions are settled inside each zone; slow reactions step each zone. The plume
  blends with a time constant of 45 s (at once on a stirrer that is on: a swirl that never stops); Swirl merges it at once and stirs 3 s. A plume below
  0.2 % of the liquid is merged. Soluble solids dissolve at 0.05·m^(2/3) g/s (× 6 stirred) into the bulk.
- Probes and the liquid's colour read the bulk (a probe's tip is low); the plume is drawn as a cloud near the surface (not
  in the exam look). Pouring out of a container, spilling over, filling a pipette: mixed first.
- Mixing runs in real time (the clock calls advanceMixing every frame, playing or not). Switching back to instant mixes
  everything at once.

## After step 12: boiling, evaporation and distillation

- Asked by the user (2026-11-25): build distillation the realistic way (a reflux condenser keeps everything, an open flask
  loses its vapour) and open containers slowly lose liquid.
- Each volatile pure liquid has Tb and ΔvapH (species.ts); its vapour pressure follows Clausius–Clapeyron; in a mixture each
  counts by its mole fraction, and dissolved particles (ions counted one by one) only dilute (Raoult). Asked next by the
  user: ethanol–water corrected with Van Laar's activity coefficients (1.6798 / 0.9227, taken between the two of them; other
  liquids stay ideal): 86.4 °C and 44 % in the vapour over 10 mol % ethanol, the azeotrope 89 mol % at 78.2 °C.
  Then the ester pairs: ester–ethanol fitted to its azeotrope (54 mol %, 71.8 °C), ester–water fitted to the two layers
  (8 % and 3 % by mass); inside the gap each one's activity is the edge's (two layers in equilibrium; the bench still holds
  one liquid, no layers drawn), boiling at 69.5 °C (70.4 °C measured). With more than two liquids each pair counts by the
  partner's share among the others (exact for two; 71 °C at the ternary azeotrope, 70.2 °C measured). The boiling
  point is where the total is 1 atm (bisection, only looked for once the liquid reaches it).
- Past its boiling point a content goes back to it, and m·c·(T − Tb) / ΔvapH of vapour leaves, shared as the vapour's
  make-up; below it an open container loses 2·10⁻⁶ mol/s per cm² of surface per atm of each vapour pressure (≈ 0.1 mL per
  hour from a 100 mL beaker of water at 25 °C).
- Where the vapour goes is decided by what is in the neck: a distillation set-up → its outlet (255 mm out, at its foot), into
  the highest glassware whose opening is under it, else a spill; a condenser or a stopper → back; nothing → the air.
- The set-up is one piece (still head, thermometer, condenser), like the reflux condenser. Its thermometer reads the boiling
  temperature while the flask boils, otherwise a little above the room's. Every thermometer can be cabled to the logger.
- The heating mantle and the hot plate go to 300 °C (baths stay at 100 °C at most).
- A test that heated an open flask (hydrolysis of the ester at 80 °C for 4 h) now has its reflux condenser; the balance test
  of marble in acid compares with a beaker of acid alone (it loses a little water too).
- The ready bench "distill-ester" now starts after the reflux (its equilibrium: 2/3 of the ester, water, the acid and
  ethanol left): distilling at once from acid and ethanol gave mostly ethanol (esterification takes hours). The head starts
  near 79 °C (the acid left behind dilutes the mixture), the first distillate ≈ 2/3 ester, then the head climbs to 100 °C.
- Speed: the boiling point by Newton's method on ln P in 1/T (its slope exact: −ΔvapH/R weighted by the vapour), stopping
  at once when the liquid is below it; at reflux only the boiling point is looked for; the surface only when evaporating.
  The two reflux tests (hours in 0.1 s ticks) have a 20 s timeout for the whole suite's load.

## After step 12: two layers

- Asked by the user (2026-11-25): draw the ester and water layers. Drawing only: the content stays one mixture (reactions,
  evaporation, pouring, pipettes, probes are unchanged); core/layers.ts says what it looks like.
- Liquids that do not mix with water, with the gap as the organic one's mole fraction between the two: the ester
  0.0175–0.857 (8 % / 3 % by mass, as in evaporation.ts), cyclohexene 3.5·10⁻⁵–0.9987, 2-chloro-2-methylpropane
  5.6·10⁻⁴–0.995. Between the edges, two layers by the lever rule; the lighter on top.
- Co-solvents (ethanol, propanone, propan-2-ol, ethanoic acid) narrow the gap towards 0.2 as (their volume share / 20 %)²
  (slowly at first), closing it at 20 % (the share R-Cl's hydrolysis needs of propanone): the reflux mixture is one liquid.
  They are shared between the layers as the pair is.
- Salting out (Setschenow): the organic liquid's solubility in water × 10^(−0.25·C_salt); so the crude ester poured into
  salt water separates (in plain water most of it dissolves).
- Ions and other solutes go to the water layer; Br2, I2 and the dibromide to the organic layer (I2 drawn violet there, a
  species "I2(org)" used only for that layer's colour). A colourless organic layer is drawn 55 % paler; in the exam look
  white over the water's grey.

## After step 12: the separating funnel

- Asked by the user (2026-11-25). A 250 mL pear funnel (family "sepFunnel"): ≈ 300 mL to its neck, read to ≈ 10 mL; the
  liquid starts at the stopcock (y 100 mm); its stem under the stopcock stays empty. It cannot stand: held in a clamp by its
  neck (grip 288–311 mm); a stopper or a funnel goes in its neck. Shelf: 2AS, 3AS (the haloalkane and the ester).
- Its stopcock is the burette's floating bar (`hasStopcock`), with the flow × 3; the key is drawn along the stem while held
  open (the burette's too). It lets out the lower layer first, then the upper one (`lowerFirst` in layers.ts, from the
  same layers as the drawing): the content is still stored as one mixture, split only at the stopcock. Solids stay; what
  was put in (the progress tables) is shared by volume, as when pouring.
- Closed (a stopper in, no hole left open: gas.ts `closed`), nothing flows: no air gets in over the liquid. The shelf
  had only stoppers with holes (a hole left open lets air in, so it flows), so a solid stopper ("stopper-0") was added; it
  takes no delivery tube.
- The layers' contents are stored with I2 as it is; the violet "I2(org)" is now only applied when drawing (an organic layer,
  or an organic liquid on its own: an organic layer let out into a beaker stays violet).
- Pouring from the top: see "pouring two layers" below.

## After step 12: shaking and venting

- Asked by the user (2026-11-25). Shake: any container closed by a stopper (no hole open), in both mixings (an Undo step).
- Partition instead of "all into the organic layer": I2 50, Br2 25 (C_org / C_water); the dibromide stays all organic.
  Instant mixing: always at equilibrium. Realistic mixing: the content keeps `org` (mol of each in the organic layer;
  absent: all in the water), set by shaking (to equilibrium) and swirling (30 % of the way); carried by take / combine /
  mix, so an organic layer let out keeps its diiodine. No slow passage through a still interface (hours in reality).
- Shaken two layers become an emulsion (`emulsion`, 1 → 0, time constant 10 s for the ester, 4 s for cyclohexene and R-Cl,
  in real time like realistic mixing, in both mixings): drawn clouded toward a milky mix of the two colours, the line
  between them fading in; meanwhile the stopcock lets out that share of the mixture. One liquid: shaking makes no emulsion.
- The head fills with the organic layer's vapour (its own partial pressure, species "…(g)"), taken from the liquid; each
  shake brings it back to that pressure (the routine shake, vent, shake). Vent = the existing "empty the gas" action; it
  lets out any gas over the liquid (CO2 from a washing too).

## After step 12: pouring two layers

- Asked by the user (2026-11-25). Whatever leaves a container takes the layer at its end first (layers.ts `layerFirst`):
  poured from the mouth (rough or fast pour, from any container, the separating funnel's top too) and what spills over
  the brim: the upper layer; a stopcock (the separating funnel's, the burette's) and a pipette filling (its tip near the
  floor): the lower layer. Still an emulsion: that share leaves as the mixture. Realistic mixing: the layers as `org` says.
- The pour's stream is drawn in the upper layer's colour.

## After step 12: steam

- Asked by the user (2026-11-25): a small animation for the vapour. runTicks records what each open container loses to the
  air (`Item.steam`, mL/s, not saved, like `fizz`); the scene draws 1–6 rising, fading wisps over its mouth while playing,
  only from 40 °C (vapour from a cold liquid is not seen), more the hotter (+ when boiling). Reduced motion: still wisps.
- Then (asked): the same wisps for the gas a reaction gives off into the air (`Item.escaping`, mol/s, and the main gas,
  not saved): from the container's mouth (over its stopper when a hole is free), or from the liquid a delivery tube leads
  it through (carbon dioxide stays in that one); none when collected (syringe, tube over water) or held (closed). More wisps
  the faster (log scale, as the bubbles); dichlorine drawn yellow-green.
- Then (asked): bubbles burst at the surface: each bubble now reaches the surface (at 86 % of its cycle) and a small flat
  ring spreads and fades there, in time with it (same duration and delay). Reduced motion: no rings.
- Then (asked): condensation drops. A reflux condenser over a liquid boiling with its vapour sent back (`Item.refluxing`,
  from runTicks, not saved): five drops form on its inner tube and run down, faster and faster, back into the flask. The
  distillation set-up while collecting: four drops run along the lower wall of its inner tube to the outlet, where the
  drip falls. White with an outline (they read over the blue coolant). Reduced motion: still.
- Then (asked): the stir bar. It now lies on the floor of any glassware on a stirrer (still when the stirrer is off) and
  turns when it is on, the clock running or not (stirring mixes in real time): its length eases as |cos| of its angle (half
  a turn every 0.25 s); two faint dashed rings circle in the liquid over it. Reduced motion: still.
- Then (asked): the splint's flame. Lit: the flame sways and flickers unevenly (scale and skew, 0.9 s), its core out of
  step (0.6 s, reversed), a warm halo pulsing round it (not in the exam look). Glowing: the ember breathes. Put out: a wisp
  of smoke rises once (when it goes out, or when the bench is opened with it out). Reduced motion: still, no smoke.
- Then (asked): a precipitate forming. Each time more of one forms in a container (its mass grows), twelve flakes appear
  in the upper part of the liquid and drift down to the floor (twice, then gone; the clouded liquid stays), a little
  paler than the precipitate so they read over the liquid clouded in its colour. ui/formation.ts counts the times as the
  scene draws (outside React; every container watched from the start, so opening a bench does not play it; while it keeps
  forming, replayed at most every 2.4 s). Reduced motion: no flakes.
- Then (asked): gas in the delivery tubes. runTicks records what goes through each stopper's tubes (`Item.flowing` on
  the stopper, mol/s by the tube's end, not saved): to the gas syringe or a tube over water, or into a liquid it bubbles
  through; none to a pressure sensor (nothing flows). While playing, 1–5 small dark pockets slide along the tube (SVG
  animateMotion along its path, turned along it), more the faster. Reduced motion (asked of the browser): none.
- Then (asked): the gas syringe filling. While gas comes into it (its `fizz`, set when gas is collected there) and the
  clock runs, four soft puffs enter at its nozzle and drift to the piston, spreading and fading (the piston moves as
  before). Reduced motion: none.
- Then (asked): evaporation inside the glass. While the clock runs and the liquid is warm (from 40 °C; more when boiling),
  faint wisps rise from its surface into the space over it (narrowing with the glass, as high as there is room), and drops
  condense on the walls over the liquid and slide back down: many when the vapour cannot get out (stoppered, a reflux
  condenser, the distillation set-up), two in an open container once it is hot. Drawn from the content's temperature and
  vapourRoute; nothing new is stored. Reduced motion: still.
- Then (asked): the liquid being poured. The stream (a realistic pour, a burette's or a separating funnel's stopcock held
  open) runs: lighter streaks move down it (faster in a thick pour); where it lands (the liquid's surface, or the bench)
  two rings spread and two droplets jump. Reduced motion: still, no rings.
- Then (asked): a pipette emptying. Delivering stays instant in the store; the scene (formation.ts `drainCount`, outside
  React like the precipitate's count) sees the pipette's volume drop and draws what it held over its new level once more,
  its top coming down over 1.5 s (clip-path inset, so the glass's shape is kept: scaling squashed the bulb), with two rings
  spreading from its tip. Not on opening a bench; a graduated pipette's part delivery too. Reduced motion: none.
- Then (asked): the burette dripping. A drop let out ("1 drop", and the last one as a held stopcock closes) swells at the
  tip, falls faster and faster and rings the surface where it lands, once (formation.ts `drainCount` replays it on each
  drop, for any stopcock). Held open at the Slow rate it drips (`ui.flowSlow`): drops one after another instead of a
  stream; Medium and Fast stay a stream. Reduced motion: none.
- Then (asked): the thermometer rising. Its column is drawn full length and scaled to the reading, so it glides to a new
  one (a 1.2 s transition) as the liquid warms or cools; moved into another liquid it is drawn anew, so it also starts
  from its last shown reading (formation.ts `lastReading`, kept after each drawing) and rises or falls from there. Not on
  opening a bench. Reduced motion: it jumps, as before.
- Then (asked): the hot plate heating up. One plate whose colour warms from grey to its own over 2.5 s when switched on
  (deeper red the hotter it is set; back to grey as slowly when switched off), a soft glow over it fading in then pulsing,
  and heat shimmering up at its two ends (drawn in the steam layer, out of the components' white outline, which boxed
  them). The exam look: a white plate, no glow or shimmer. Reduced motion: none of it moves.
- Then (asked): the heating mantle heating up, as the hot plate: its bowl warms from dark grey to a glowing red-brown over
  2.5 s (deeper the hotter it is set), two dashed heating wires inside it turn from dark to glowing orange and pulse, and
  heat shimmers up at its rim. The exam look: no wires, no shimmer. Reduced motion: none of it moves.
- Then (asked): the water bath heating up. Switched on, a coiled heater along its floor turns from dark to glowing orange
  over 2.5 s and pulses, its water takes a faint warm tint over 3 s; from about 60 °C bubbles rise from the heater and
  steam drifts off the water (more the hotter). The ice bath: unchanged. The exam look: no glow, its water as before.
- Then (asked): the ice bath cooling. Its ice cubes bob gently in the water (each out of step), and a low pale mist drifts
  sideways along the water's surface and fades. Always (an ice bath is always cold). The exam look: no mist. Reduced
  motion: still.
- Then (asked): the stopper popping. When it pops (past POP_P), runTicks keeps where it flew from (`Item.popFrom`: its
  container's mouth and the wall-clock time; not saved, so reopening a bench does not replay it). For 1.5 s the scene draws
  it flying from there, spinning up about 45 mm and down to where it lies beside the container, with a burst of short
  lines and a puff of gas at the mouth. Reduced motion: it just lies there, as before.
- Then (asked): limewater turning milky. While a gas bubbles in through a delivery tube (a stopper's `flowing` to it) and a
  precipitate is there (CaCO3 from the CO2), soft clouds in its colour swell up from the bottom and spread through the
  liquid, fading as they mix in (with the flakes and the clouding the colour model already gave). Reduced motion: none.
- Then (asked): an indicator changing colour. Every liquid's colour now changes over 0.8 s (a CSS transition on its fill),
  not at once; and when it turns markedly (an RGB distance over 45 from the colour last counted: an indicator at the end
  point; a slow change counts once it adds up), a ring of the new colour spreads over its surface, once (formation.ts
  `colourTurns`; first sight and a refill after emptying are not turns). Reduced motion: at once, no ring.

## After step 12: reaction heat

- Asked by the user (2026-11-25), with the "reaction heating up" animation: reactions now warm or cool the liquid (they did
  not: everything stayed at 25 °C). core/thermo.ts: a ledger of heat contents H = ΔfH° (aqueous, standard tables) +
  285.83·nO, counted from water, H3O+ (as H+) and the elements other than oxygen, so the water a reaction makes or uses (not
  tracked) counts nothing. ΔH = H(after) − H(before) of what a container holds (with the gas it gave off); ΔT = −ΔH / (m·c),
  m the liquid's mass, c 4.18 J/(g·K). Applied where contents change by reaction: dissolve (pouring a solid in), settle
  (acid–base, the instant reactions, precipitates), realistic mixing's gradual dissolving, each slow-reaction step. The
  liquid then drifts back to its surroundings (as before: the room's time constant 1200 s).
- In the table: the ions, H2O2, carbonates, oxalates, ammonia, the gases, the metals and marble, the precipitates (Cu2O
  left out: Fehling's complex is not in it), soluble solids by their heat of dissolving (NaOH −44.5 kJ/mol, NaHCO3 +16.7,
  CuSO4·5H2O +11.5, anhydrous −66.5, NaCl +3.9). Left out (counting nothing): organic species (esterification and the like
  give out next to nothing), indicators, complexes, dibromine, chromium. A species is left out rather than half its
  reactions counted. Ethanoyl chloride given its reaction's ≈ −94 kJ/mol; R-Cl's hydrolysis taken as giving out nothing
  (no reliable value; the t½ test at 25 °C holds).
- Checked: neutralisation of 50 mL + 50 mL at 1 mol/L +6.7 °C (the textbook value); 4 g of NaOH in 100 mL +10.6 °C; 8.4 g
  of NaHCO3 −4.0 °C; 0.24 g of Mg in 50 mL of HCl 1 mol/L warms past 35 °C, then cools back.
- The animation: a liquid warmer than 27 °C (or colder than 23 °C) away from any heater or bath shows a glow along the
  glass, pulsing, orange (blue when cold), and heat rippling up through it when warm. Not in the exam look. Reduced motion:
  still.
- Then (asked): the reaction cooling down. A warm liquid cooling back (its temperature lower than when last drawn, the
  clock running; formation.ts `lastTemp`, kept after each drawing) shows its heat rising off its surface, within the glass,
  as its glow fades. A liquid colder than the room (a reaction that took heat in) shows, with its blue glow, dew forming on
  the outside of the glass under its level, some drops trickling down. Not in the exam look. Reduced motion: still.
- Then (asked): a solid dissolving. Realistic mixing (it dissolves bit by bit): its grains on the floor shimmer and shrink,
  and streaks of the solution rise from them (its colour, toward grey for a white solid), until it is gone. Instant mixing
  (it dissolves as it is poured from its jar into water; the pour panel marks it, `ui.dissolveFx`): its grains seen on the
  floor shrinking and fading, with the streaks, once (not again within a second while it is poured spoonful after
  spoonful). Reduced motion: none.
- Fixed on the way: the grains of what lies on a container's floor were drawn under its liquid (opaque), so solids under a
  liquid (marble in acid, a precipitate's grains) were not seen; they are now drawn over it, under its front veil. A trace
  of a precipitate (under a milligram: copper sulfate in pure water gives one in the model) shows no grains and starts no
  flakes (half a milligram more, at least).

## After step 12: the burner

- Asked by the user (2026-11-26): the burner was on the shelf but could not be put on the bench (no spec). Now: the Bunsen
  burner (its air hole open: a blue flame, 55 mm, heating to 650 °C; shut: yellow, 80 mm, 450 °C; switched on and the air
  hole set in Properties), and a new Tripod and gauze (175 mm; glassware stands on its gauze). The burner stands under the
  tripod, between its legs (the two take no room from each other), or on a stand's base under a clamp.
- Heating (heat.ts): glassware on a tripod over a lit burner heats as on a strong hot plate (0.55 × the flame, τ 150 s); what
  has its bottom in the flame (a test tube held in a clamp) heats fast (the flame's temperature, τ 25 s). The gauze glows.
- Heating solids (kinetics.ts THERMAL, from a temperature, rate k·(T − from) of what is left): sugar chars to carbon (190 °C;
  carbon detection), copper sulfate crystals lose their water and turn white (110 °C), copper hydroxide turns to black
  copper oxide (70 °C, in water too), sodium hydrogencarbonate gives sodium carbonate and CO2 (120 °C), copper heated in air
  blackens at its surface (250 °C, slowly; the air's O2 counted in the heat). The water a dry solid gives off leaves as
  vapour at once (as liquid it held the tube at 100 °C and stopped the heating); in a liquid it joins it. New solids:
  carbon, CuO (black; a precipitate in a liquid), Na2CO3 (dissolves).
- Ready benches: "Heating with a burner" (all years: a beaker on the tripod, a thermometer), "Detecting carbon: heating
  sugar" (2AS: sugar in a test tube held over the burner, the burner off to start).
- On the shelf without a place on the bench (the holder and the glass rod were added next): tools that are actions here
  (the cable and the delivery tube: the Connect tool; the spatula: pouring from a jar; the dropper: the indicator bottles;
  the pipette filler: Fill; the stopwatch: the clock; the electrolyser: electrodes in a beaker).

## After step 12: 2AS organic chemistry (haloalkane, dehydration, hydration)

- Asked by the user (2026-11-26, "continue what's missing"). New reagents: 2-methylpropan-2-ol (2AS) and concentrated
  sulfuric acid (95 %, d 1.84; 2AS, 3AS). New species: 2-methylpropan-2-ol as a liquid (it was a dissolved product of R-Cl's
  hydrolysis), cyclohexanol, cyclohexanone, ethene (a gas), 1,2-dibromoethane.
- Alcohol → haloalkane: R-OH + H3O+ + Cl- → R-Cl + 2 H2O, v = 1.5·10⁻⁴·[ROH]·[H3O+] (Cl- above 0.5 mol/L), Ea 80 kJ: in
  concentrated HCl (12 mol/L) most of it in ≈ 15–20 min; in dilute acid nothing. The R-Cl separates as a layer on top
  (layers.ts); the hydrolysis takes it back slowly (equilibrium far towards R-Cl).
- Dehydration: C2H5OH → C2H4 + H2O, first order, only in acid at least 5 mol/L in H3O+ (concentrated sulfuric acid), Ea
  150 kJ: t½ ≈ 4 min at 170 °C, hours at 140 °C, nothing at 100 °C. In such acid the alcohol is held (evaporation.ts: not
  volatile), so the mixture boils far above 78 °C; the water boils off and it climbs to ≈ 170 °C. Ethene bubbling through
  bromine water takes its dibromine (C2H4Br2): the colour goes; the rest passes.
- A stopper with a delivery tube the gas goes out through now lets the vapour out with it (vapourRoute follows routeOf:
  closed — to a pressure sensor — it stays); without a tube, it stays (reflux). No steam is drawn at a stoppered mouth.
- Hydration: C6H10 + H2O → C6H11OH in acid at least 1 mol/L, v = 6.9·10⁻⁷·[C6H10]·[H3O+], Ea 75 kJ: in 3 mol/L sulfuric acid
  at 95 °C, most in an hour; nothing at room temperature. Cyclohexanol is oxidised by dichromate or permanganate (as
  propan-2-ol) to cyclohexanone, which DNPH shows.
- Ready benches (2AS): from an alcohol to a haloalkane (a stoppered separating funnel), dehydrating ethanol (the mantle, a
  delivery tube to bromine water), hydrating an alkene (reflux; bromine water and dichromate to test).
- Ethanol over hot alumina and ethene with permanganate: added later (see "the small gaps").

## After step 12: the test-tube holder and the glass rod

- Asked by the user (2026-11-26, "continue"): the last two shelf items that could not be put on the bench.
- The test-tube holder (shelf id "tongs", family "holder"): a new place, held in the hand (Rel "hand": it stays where it is
  let go, in the air; put down at the table it lies). A test tube let go at its wire loop goes into it ("held" by it, at the
  holder itself, not at a clamp's arm's end); moving the holder moves the tube. So a tube is held in a burner's flame
  without a stand. Drawn: the wire loop round the tube, the wooden handle out to the side.
- The glass rod: it goes into a container (as a pipette, down to its floor), sharing a wide one with a thermometer, probes,
  electrodes (the thermometer now shares too). With it in a container, realistic mixing's Swirl is "Stir", and the rod
  sweeps round once when stirred. In instant mixing it is only there (everything is mixed at once already).

## After step 12: the action tools

- Asked by the user (2026-11-26): the shelf's tools that are actions here (not things on the bench) now start them, dragged
  onto the bench (on what they are let go on: ui/actionTools.ts, the smallest thing under the pointer) or clicked on the shelf
  (with nothing chosen): the cable and the delivery tube → the Connect tool (from the sensor, the stopper or stoppered
  container let go on); the spatula → pouring from the solid's jar let go on; the dropper → from the indicator bottle; the
  pipette filler → fills the pipette let go on (standing in a liquid); the stopwatch → starts or stops the clock; the
  electrolyser → graphite electrodes where it is let go (into the container there; double-clicked: the bench's middle).
  Every shelf item is now placeable or an action tool (a test holds it).
- Fixed (2026-11-26): the delivery tube dropped on a flask closed with the solid stopper started a tube from it, and the
  scene crashed drawing it from a hole it does not have.
- Changed (2026-11-26, the user: "the delivery tube isn't working"): the solid stopper silently refused every delivery tube
  (Connect tool, the delivery tube card), and it is the first stopper on the shelf and the one some ready benches use. Now
  any stopper starts a tube; laid from the solid one, that stopper becomes the one-hole stopper (bored, the tube through it;
  one undo step brings it back). The tube being laid is drawn from its middle, where the hole will be.

## After step 12: 1AS products and the copper cycle

- Asked by the user (2026-11-26, "continue what's missing"), from the 1AS program: chemical tests on natural and
  manufactured products, and copper conserved through a series of reactions.
- Products (1AS, both streams), as near as the lab's species allow: orange juice (glucose 0.25 mol/L, citric acid and
  citrate: pH ≈ 3.3, K+, an orange colouring), milk (lactose 0.14 mol/L, Ca2+ 0.03, K+ 0.04, Cl- 0.1 — more chloride than real
  milk, to balance its charges —, its proteins and fat clouding it white: a species' `white`, colorOf), a soda (glucose 0.3,
  dissolved CO2 0.12 mol/L that bubbles out, citric acid, caramel colouring). Their bottle labels say only "—" (what they
  hold is what the tests find). New: citric acid's family in the acid–base solver (pKa 3.13, 4.76, 6.40); Fehling's with
  lactose. The tests: pH paper and indicators, Fehling's (warm), silver nitrate (chloride), ammonium oxalate (calcium),
  limewater (the soda's CO2 through a delivery tube), anhydrous copper sulfate (water).
- The copper cycle (1AS sciences): nitric acid (4 mol/L, adjustable) attacks copper: Cu + 4 H3O+ + 2 NO3- → Cu2+ + 2 NO2
  - 6 H2O (a surface reaction that also uses the nitrate: SurfaceReaction `also`), the brown NO2 fumes drawn brown;
    sodium hydroxide gives Cu(OH)2; heated (burner, tripod) it turns to black CuO (already there); CuO dissolves in an acid
    (new: CuO + 2 H3O+ → Cu2+ + 3 H2O); zinc deposits the copper again (already there; with just enough acid, or the acid
    dissolves the zinc first).
- Ready benches: "Testing drinks: juice, milk, soda" (1AS) and "The copper cycle" (1AS sciences).
- 2AS ion migration on wet filter paper: added next (see below).

## After step 12: ion migration (2AS)

- Asked by the user (2026-11-26). A new "Ion migration strip" (2AS, Instruments → electricity): a glass plate, a strip of
  wet filter paper (its salt not modelled: only its resistance, 2 kΩ), a clip at each end (terminals a and b, wired like
  any other). It holds only a drop (≈ 0.16 mL; more runs off), put in its middle with the dropper or Pour.
- In the circuit it is a 2 kΩ branch; the voltage across it (DC; with an AC generator the ions only go to and fro: 0) is
  integrated while the clock runs (Item.migration, V·s, from a to b, saved). core/migration.ts: each coloured ion of the drop
  moves by its mobility × that (copper(II) 1.4·10⁻³ mm per V·s: ≈ 15 mm in 15 min at 12 V, as in class; permanganate 1.8,
  dichromate 1.5, iron(III) 1.5), cations towards the − clip, anions towards the + clip, up to the clips; a coloured species
  with no charge (diiodine) stays. The spots spread as they go; colourless ions are not seen.
- Ready bench (2AS): "Ion migration on wet paper": a drop of copper(II) sulfate and potassium permanganate, the DC supply at
  12 V wired.
- With this, every lab activity of the program read on 2026-11-22 has its place in the lab.

## After step 12: flame tests (1AS) and the reducing power of metals (2AS)

- Asked by the user (2026-11-26, "continue what's missing"): two gaps found against the program — the emission spectra
  unit (1AS) had no experiment in the lab, and the reducing power of metals (2AS) had only zinc and iron in copper(II).
- Flame tests: a new wire loop (1AS; tools). Let go into a container it is dipped (and takes up its metal ions:
  Item.sample, from what it holds — so dipped into hydrochloric acid it is clean again); let go elsewhere it is held in the
  hand (Rel "hand", as the test-tube holder) or lies on the table. Held in a lit burner's flame (core/flame.ts), the flame
  takes the colour of its sample (sodium yellow-orange — it masks the others —, calcium brick red, copper green, barium
  apple green, potassium lilac), the whole flame (its own blue envelope hidden, its inner cone kept). The burner's
  Properties show the flame's emission spectrum (380–780 nm, each ion's main visible lines). New: calcium chloride
  solution (1AS, 2AS). Ready bench: "Flame tests" (1AS).
- The reducing power of metals: every favourable pair of Mg > Zn > Fe > Cu > Ag is now a surface reaction (the metal takes
  the ions, the other metal deposits: copper in silver nitrate gives silver, zinc in iron(II) gives iron, magnesium in any
  of them); the other way round, nothing. Ready bench (2AS): the four ions in test tubes, the four metals' jars.

## After step 12: the small gaps and the simplifications

- Asked by the user (2026-11-26).
- Ethene over hot alumina: a new jar, alumina (2AS). Ethanol with alumina in a container heated past 300 °C by what heats
  it (a test tube in the flame: its surroundings, not the liquid held at its boiling point) dehydrates, first order, faster
  the hotter (k up to 0.03 s⁻¹): ethene leaves through the delivery tube.
- Ethene through permanganate: acidified (H3O+ above 0.01 mol/L), 5 C2H4 + 12 MnO4- + 36 H3O+ → 10 CO2 + 12 Mn2+ (the purple
  goes); not acidified, 3 C2H4 + 2 MnO4- + 4 H2O → 3 C2H4(OH)2 + 2 MnO2 + 2 HO- (brown MnO2). Bromine water as before.
- A stoppered container's vents: each vent since it was stoppered is counted (Item.vents); the next shake fills the head
  with 0.3 to that power of the vapour (the air already holds it; what comes is the hands' warmth). Unstoppered, forgotten.
- Diiodine through a still interface (realistic mixing): it goes towards the partition with a time constant of 4 h of the
  clock (as in reality: hours), as well as at once when shaken.
- A flame test's sample burns off: 10 s of the clock in the flame (Item.sampleLeft), then the flame is its own colour again.
- The ion-migration strip comes wet with 0.1 mol/L potassium nitrate (0.1 mL); its resistance is now its paper's length
  over the conductivity of what wets it times its cross-section (≈ 65 kΩ: a fraction of a mA at 12 V); dry, it does not
  conduct.
- R-Cl's hydrolysis gives out ≈ 11 kJ/mol (ΔfH: (CH3)3CCl(l) −246.9, (CH3)3COH(aq) −376.4): it warms a few tenths of a
  degree and goes ≈ 1 % faster than at 25 °C (its test allows it).
- Milk as real milk is: free calcium 0.012 mol/L (most is held by its proteins), K+ 0.04, Na+ 0.022, Cl- 0.03, citrate 0.009,
  phosphate 0.026 (a new weak family, pKa 2.15, 7.20, 12.35): pH ≈ 6.7.
