# Biology Lab (3D) — plan

A teaching simulation: see life processes live in 3D, at several levels you zoom through, on one timeline you can pause,
drag back and replay. Opened at `/biology`, from the Labs hub. All its code is in `app/_biology` and imports nothing from
exam making or the other labs (only `app/_lang/appLang.ts` for the app's language).

## Decided (2026-11-29)

- Biology only first. Other sciences maybe later.
- Lessons follow the official Algerian program, starting with **3AS sciences expérimentales**, learning domain I, unit 1:
  **protein synthesis** (site of synthesis, transcription, mRNA, genetic code, tRNA and amino-acid activation,
  translation). Each lesson is separate and is picked from a lesson menu.
- Look: clean and stylised, **black background** (to be looked at again after the prototype).
- Phase names show on screen and can be hidden. Element names (labels) in the scene can be hidden too.
- Clicking an element: a small window in a corner with its name, size, a short definition, what it is doing now, and a
  **small 3D version** of it turning.
- **Zoom into anything that has a deeper level**: levels form a tree (double-click, or "Zoom in" in the window).
- English, French and Arabic, following the app's language.
- No hint sentences in the interface (the definitions are content).

## How it works

- **Time.** Everything on screen is a function of the lesson time `t` (seconds at ×1). Nothing is stepped, so dragging the
  timeline back shows exactly what was there. One clock per lesson, shared by every level: zoom into the nucleus while
  the mRNA leaves and the nucleus level shows it leaving.
- **Phases.** A lesson is cut into phases (marks on the timeline, a click jumps to one; ⏮ ⏭ go phase by phase).
- **Levels.** Each level is its own 3D scene with its own unit and real size (scale bar). Going down: the camera dives
  to the element and fades to black, the inner level comes in diving too. Going up (level bar): the camera pulls back.
- **Elements.** Every clickable thing has an id, names, size, definition, a "now" text by phase, a mini model, and maybe a
  deeper level. All copies of a kind (every mitochondrion) are one element.

## Lesson 1 — protein synthesis

Phases (lesson time, seconds):

| # | Phase | t |
|---|-------|---|
| 1 | Transcription (in the nucleus) | 0–40 |
| 2 | mRNA leaves the nucleus | 40–55 |
| 3 | Initiation | 55–70 |
| 4 | Elongation (polysomes) | 70–125 |
| 5 | Termination | 125–135 |
| 6 | Folding into a 3D protein | 135–150 |

Labelled (radioactive) amino acids enter the cell from the start and gather on the polysomes in the cytoplasm: the
autoradiography result the program starts from (the site of synthesis is the cytoplasm).

Transcription has its own three steps inside phase 1 (shown under the phase name, marks on the timeline):
start 0–7 s, elongation 7–31 s, end 31–40 s.

Levels (tree):

```
Cell ─┬─ Nucleus ── Gene (several polymerases) ── Transcription (bubble) ── Nucleotides (atoms)
      └─ Polysome ── Ribosome (translation: P/A sites, tRNA, peptide bond) ── tRNA (cloverleaf ⇄ L)
Amino-acid activation (enzyme, ATP): its own lesson, offered by a button at the end of this one.
The genetic code: its own lesson, opened from the code table window ("Lesson").
```

The gene is the real human β-globin gene (HBB, NM_000518): codons 1–12 and 142–148 shown, the 387 nucleotides
between them cut out (drawn as a cut). mRNA `AUG GUG CAU CUG ACU CCU GAG GAG AAG UCU GCC GUU … CUG GCC CAC AAG UAU CAC UAA`
→ Met Val His Leu Thr Pro Glu Glu Lys Ser Ala Val … Leu Ala His Lys Tyr His: 147 amino acids, 146 once Met is off.
Later units can reuse it (sickle cell: GAG → GUG at codon 7, counting AUG).

## Phases of the build (the user tests each)

1. **Engine + Cell + Nucleus.** Route, hub tile, lesson menu, timeline (play, pause, drag, speed, phase marks), phase
   title, level bar and scale bar, black stylised scene, picking with highlight, corner window with the mini 3D model,
   labels on/off, dive in / pull out between levels. Cell level live (labelled amino acids, mRNA leaving the nucleus,
   polysomes forming, proteins). Nucleus level live (envelope, pores, chromatin, nucleolus, transcription sites, mRNA
   going out through the pores). **Done 2026-11-30, waiting for the user's test.**
2. **Transcription levels.** **Done 2026-11-30, waiting for the user's test.** Decided with the user from their course
   sheets (BAC 2025 notes): β-globin gene; a Gene level with polytranscription (Christmas tree); the bubble level
   (enzyme comes to the start region, breaks the H-bonds and opens the DNA, reads the template strand 3′→5′, free
   ribonucleotides pair A–U T–A G–C C–G and join 5′→3′, ATP used, DNA closes behind, mRNA leaves; at the end region the
   mRNA and the enzyme come off and the strands join again); a Nucleotide level as in the sheets (one phosphate, ribose
   C5H10O5 vs deoxyribose C5H10O4, purines two rings / pyrimidines one ring, 2 or 3 H-bonds, the bond to carbon 3′), on
   the same clock (the nucleotide joined there is the one joined in the bubble: watch it at 0.25× or drag). Letters on the
   bases where open and on the mRNA, 5′/3′ at the ends. Code: lessons/proteins/tx.ts (sequence + times, pure, tested),
   chem.ts (atoms), gene.tsx, bubble.tsx, nucleotides.tsx, minis2.tsx, els2.ts; engine: Phase.steps, per-level
   `deeper`, view3d/inst.tsx (instanced balls/sticks, text sprites, moving labels).
3. **Translation levels.** **Done 2026-11-30, waiting for the user's test.** Decided: straight polysome (free: β-globin
   stays in the cell); tRNA as an L in the ribosome, the tRNA level folding the cloverleaf into the L; amino acids as
   coloured beads with short names. Polysome (5 ribosomes, 7.5 s apart, chains short → long, each folds), Ribosome (one
   ribosome on the lesson's phases: small subunit, Met-tRNA UAC on AUG in P, large subunit; per codon 3.2 s: tRNA into A,
   peptide bond, move one codon, empty tRNA leaves; the cut crossed in 3.5 s; UAA in A, chain released, Met off, subunits
   apart, folding), tRNA level (yeast tRNA-Phe body, anticodon set per codon, every 16 s cloverleaf ⇄ L). Code:
   code.ts (genetic code + amino-acid names), trl.ts (times, pure, tested), trna.ts (both layouts), trnaDraw.ts,
   polysome.tsx, ribosome.tsx, trnaLevel.tsx, minis3.tsx, els3.ts; Lesson.next + ui/NextLesson.tsx (end-of-lesson
   button, shows once the next lesson exists).
4. **Amino-acid activation lesson.** **Done 2026-11-30, waiting for the user's test.** Its own lesson (lessons/activation),
   1 min, 5 phases from the course sheet (binding, activation with ATP → aa–AMP + P–P → 2 P, tRNA binding, the amino acid
   joined to its tRNA and AMP let go, the complex set free). Levels: Cytoplasm (4 enzymes: Met, Val, His, Leu, each with
   its tRNA, a little out of step) › Enzyme (Met close up: sites, ATP, tRNA seated) › Molecules (atoms: methionine with
   NH₂ COOH R(S), ATP, the bond to the first phosphate, then to the ribose of the tRNA's last A). The two lessons' end
   buttons lead to each other (activation → protein synthesis at the ribosome, 0:55, initiation). station.tsx is shared
   by the two first levels (StationLabels drawn outside scaled groups so labels keep their size).
5. **Genetic code.** **Done 2026-11-30, waiting for the user's test.** Decided: both a table window in protein synthesis
   and its own lesson; the classic grid; codons marked along the strands; the code's properties in the window. Table
   window (ui/CodeTable.tsx, `Lesson.code`): at the Polysome, Ribosome and tRNA levels, toggled in the top bar; the
   codon being read lit (trl.ts `readingAt`), the other codons of its amino acid tinted, a click on a codon picks its
   amino acid (all its codons lit, and its beads and codon bars in the 3D view); under the grid universal, redundant,
   unambiguous, non-overlapping, without gaps, start / stop; a "Lesson" button opens the code lesson. Codons along the
   strands: two tones one codon in two, a bar under each codon (the one read lit) and its number (Ribosome), tones and
   numbers on the mRNA and the matching triplets of the coding strand (Transcription), a striped sleeve over the coding
   part with a few numbers (Polysome). Lesson "The genetic code" (lessons/code, 80 s, one diagram level, no scale bar):
   why three letters (4 tiles, 16, a 64-codon cube coloured by amino acid, against a ring of 20 amino acids), the cube
   unfolds into the table, the β-globin mRNA read under it (a frame slides one nucleotide at a time to AUG, then three by
   three; a line to the codon's cell, the amino acid comes down and joins the chain; the cut crossed), the stop codon
   (lines to the 3 stop cells, the chain set free, the whole strand in view), then Val (GUG, GUU) and His (CAU, CAC)
   with their codons on the strand and in the table. Its end button opens protein synthesis at the ribosome, 0:55.
6. **Exam pictures + polish.** Decided 2026-12-01 (one question at a time): pictures on WHITE (textbook look:
   clean colours, dark outlines); the three label kinds of the Electricity Lab (names / numbers + key table / none);
   what is exported = THIS VIEW (level, moment, camera, microscope), cropped; the side windows (genetic code table,
   Chargaff, comparison) also go to exams as editable tables (Table Studio), filled or with blank cells; speed: BOTH
   automatic quality (lower resolution / lighter effects when the frame rate drops, as the 3D chemistry lab) and a
   Quality setting (Auto / Low / High). Build: 6a picture export, 6b tables to exams, 6c speed.
   **Done 2026-12-01, waiting for the user's test.** 6a: picture button in the top bar (ui/ExportMenu.tsx): to the
   exam's images with names / numbers + key (drawn under the picture) / no labels, or to a PNG file; core/photo.ts
   captures the canvas (labels register their point, hidden while the picture is taken and drawn by the capture),
   `textbook()` turns the glow on black into colours on white with dark outlines, cropped; one item per lesson, level
   and label kind (exported again, it replaces itself). 6b: "Add to the exam" (ui/AddTable.tsx) in the genetic code
   table, the comparison table and Chargaff's window (`panels[].table`): an editable table item in the exam library
   (`ExamTable`, kind "table", added to app/_labkit/examLibrary.ts), filled or blank (amino acids / + − / ratios left
   out). 6c: core/quality.ts (auto / low / high, kept on this computer), Stage `Speed` (adaptive pixel ratio; at most
   30 frames a second when low, or auto when still slow at the fewest pixels), low = no antialiasing (new canvas);
   menu ui/QualityMenu.tsx.

## 2AS — domain «وحدة الكائنات الحية» (decided 2026-11-30)

Source: the ministry's annual progression 2022–23 for 2AS sciences expérimentales (weeks 12–13, 10 h), and the user's
2AS course sheets (prof فراح عيسى) for the words and the drawings. Built before the exam pictures and the polish.

Decided with the user:
1. **Two lessons**, one per unit, with a button at the end of the first to the second:
   - «الخلية وحدة بنيوية» (The cell, structural unit): light microscope (whatever their shapes, cells share one plan: a
     cell membrane around a cytoplasm holding the genetic material, wrapped by a nuclear envelope in eukaryotes), then
     electron microscope (eukaryotic cells share an internal membrane system: organelles bounded by one or two membranes,
     the compartmented structure; prokaryotes are not compartmented), and the organelles at work.
   - «الوحدة البنيوية للـADN» (The structural unity of DNA): the genetic material is DNA in every living being; DNA is a
     chain of nucleotides (base, deoxyribose, phosphoric acid; A T C G); two strands in a double helix, A–T and C–G
     joined by hydrogen bonds; the same structure everywhere.
2. **Six cells in full**, each its own level under a root «Living beings» (the specimens of the program): cheek cells
   (animal), elodea leaf (plant), yeast, paramecium, chlorella, yoghurt bacteria (rods and cocci).
3. **Light ⇄ electron microscope**: a switch in the top bar, and the timeline turns it by itself at each phase.
4. **Cells cut away in 3D** (a quarter removed, the cut faces showing the inside), black glowing look. A whole-cell view
   may be added later.
5. **Organelles at work**: mitochondria (energy), chloroplasts (light, photosynthesis), Golgi (vesicles budding),
   ribosomes on the reticulum (proteins, with a button to the protein synthesis lesson), definitions worded as the
   sheets.
6. **Comparison** animal / plant / bacterium: optional, opened by a button; the shared parts light together.
7. **DNA lesson with its experiments animated**: staining, nuclei treated with ADNase, a chromosome treated with protease,
   the burst bacterium (1.2 µm, 1.5 mm of DNA), partial and total hydrolysis, Chargaff's ratios, Franklin's picture, the
   double helix, transgenesis (a DNA piece of one strain injected into a cell of another).
8. No mesosome (an artefact of preparation).

Build (the user tests each):
- A. Engine (microscope switch + auto by phase, cut-away with cut faces) + lesson 1 root «Living beings» + animal cell.
  **Done 2026-12-01, waiting for the user's test.** Lesson `cell-unit` (lessons/cells, 2 min, first in the menu): phases
  Living beings 0–14, Light microscope 14–44 (stain 15–19, membrane / cytoplasm / nucleus named in turn), Electron
  microscope 44–80 (envelope + pores, chromatin + nucleolus, RER + ribosomes, SER, Golgi, mitochondria, centrosome come
  into view one by one; switching to electron earlier shows them all), At work 80–120 (filled in B). Root: six round
  microscope fields, each with its own scale bar (level unit 0). Engine: `Lesson.scope` + view `scope` (top-bar switch
  Light / Electron, set at each phase change, core/scope.ts cross-fade), view3d/cut.tsx (CUT planes x>0 & z>0, `Cut`,
  cut faces from blob / ellipsoid outlines, `Fade`, `eachRole`), glow shader clips, Pick ignores cut-away or hidden
  hits, `useAfter(t)`. cellParts.tsx is shared with the plant cell.
- B. Plant cell + the organelles at work. **Done 2026-12-01, waiting for the user's test.** Plant level (plant.tsx): an
  elodea cell as a rounded box cut away: pecto-cellulosic wall, membrane against it, a large vacuole (red with neutral red
  under the light microscope), nucleus pushed aside, 34 chloroplasts flat along the walls (grana showing), RER, Golgi by
  the nucleus, ribosomes, SER, mitochondria, no centrosome. Electron phase steps: "The organelles" 44–66, "Compartments
  bounded by membranes" 66–80 (nucleus, RER, Golgi, mitochondria, vacuole, chloroplasts lit in turn). Work phase steps
  (80–120, 7–9 s each): nucleus (mRNA leaving by the pores), ribosomes + RER (vesicles to the Golgi), Golgi (secretion
  vesicles emptying at the membrane), mitochondria (glow + sparks), chloroplasts (light rays, plant only); each organelle
  lit in its step (`Lit` in Pick.tsx, `litAt` in timing.ts) with a "now" text. `ElementDef.lesson` gives a button in the
  window: ribosome → protein synthesis (ribosome, 1:12), RER and mRNA → protein synthesis (cell).
- C. Bacterium, yeast, paramecium, chlorella. **Done 2026-12-01, waiting for the user's test.** All six specimens now
  open their cell. Bacterium (bacterium.tsx, a lactobacillus 3 µm long): capsule (electron only), cell wall, membrane,
  cytoplasm stained violet (light), circular chromosome free in the cytoplasm, 260 ribosomes; nothing lights in the
  compartments step. Yeast (yeast.tsx): wall, membrane, vacuole, nucleus, RER, Golgi, mitochondria, ribosomes, a bud.
  Paramecium (paramecium.tsx, 200 µm): slipper body, 900 beating cilia, oral groove + gullet, macronucleus (cut) and
  micronucleus, two contractile vacuoles filling and emptying, food vacuoles carried round, mitochondria (electron).
  Chlorella (chlorella.tsx): cellulose wall, cup-shaped chloroplast (lathe) with its pyrenoid (dark with iodine under the
  light microscope), nucleus in the cup, small vacuole, mitochondria, Golgi, ribosomes. Shared: `Layer` (surface + cut
  section), `useTints` (section colours per microscope and stain), `surfaceOutline` / `roundedRectOutline` in cut.tsx.
- D. Comparison (button). **Done 2026-12-01, waiting for the user's test.** "Compare" in the top bar (from Living
  beings, the animal cell, the plant cell, the bacterium; again: back out) opens the level `compare` (compare.tsx): the
  three cells side by side at about the same size (diagram, real sizes in their titles), each cut through its own centre
  (`CutOrigin` context in cut.tsx), with the microscope switch. Its table (ui/CompareTable.tsx, `Lesson.compare`): Common
  plan (membrane, cytoplasm, DNA, ribosomes: ✓✓✓) then Differences (nucleus, compartments, mitochondria, reticulum and
  Golgi, wall cellulose / not cellulose, chloroplasts, large vacuole, centrosome, capsule). A row lights its parts in every
  cell (view `marked`, pulsing in Pick.tsx); leaving the level clears it.
- E. DNA lesson «الوحدة البنيوية للـADN» (2AS · Unit 2), its own lesson, opened from the end of the cell lesson.
  Decided 2026-12-01 (one question at a time): experiments BOTH on the lesson's one timeline (program order: staining →
  ADNase and protease → burst bacterium → hydrolysis → Chargaff → Franklin → double helix → transgenesis) AND each
  replayable alone as its own bench; transgenesis = the giant mouse (rat growth-hormone gene injected into a fertilised
  mouse egg); Chargaff in a side window (table + bars for several species, A = T and G = C, A/G varies); Franklin's
  picture shown being made (beam through a DNA fibre, the X pattern builds, then the helix that explains it); pairs as
  coloured blocks in the helix (2 or 3 H-bond lines) AND a deeper atom-level Nucleotides level (reused from 3AS); a DNA
  calculations window to type into (% of a base, number of pairs, length at 0.34 nm per pair; the helix redrawn).
  Build: E1 lesson + Cells (Feulgen staining, ADNase) + Chromosome (protease) + burst bacterium; E2 hydrolysis,
  Chargaff window, Franklin, the double helix (+ Nucleotides level); E3 transgenesis + the experiment benches;
  E4 calculations window.
  **E1 done 2026-12-01, waiting for the user's test.** Lesson `dna-unity` (lessons/dna, second in the menu, the cell
  lesson's end button leads to it), 64 s so far: Staining 0–18 (Feulgen: the chromatin of an animal and a plant cell and
  the bacterium's chromosome turn red-violet), ADNase 18–32 (enzymes come in, the colour goes: what was coloured is DNA),
  Protease 32–48 (level Chromosome: two coiled chromatids with their proteins; the proteins go, the DNA thread comes loose
  in loops), Bacterium 48–64 (level Burst bacterium: the wall breaks in two, the closed DNA ring spreads out far beyond
  the cell; ≈ 1.5 mm for 1.2 µm). Levels: Cells (diagram) › Chromosome, › Burst bacterium.
  **E2 done 2026-12-01, waiting for the user's test.** Lesson now 140 s. Hydrolysis 64–86 (level DNA analysis: two chains
  of 12 nucleotides; partial hydrolysis cuts the links: nucleotides in four groups; total cuts each in three: piles of
  phosphoric acid 24, deoxyribose 24, A 7, T 7, G 5, C 5), Chargaff 86–100 (the piles + the side window: 6 species, %,
  A/T, G/C, (A+T)/(G+C), bars; `Lesson.panel` with `from`, ui/SidePanel.tsx, top-bar switch), Franklin 100–116 (level
  X-ray picture: tube, beam, DNA fibre, plate facing the camera; the spots build an X with arcs, then a helix beside it),
  Double helix 116–140 (level Double helix, Å: a flat ladder of 12 pairs twists into the helix, 10 pairs a turn, 2 nm wide,
  3.4 nm a turn, 5′/3′ antiparallel, A–T 2 H-bonds, G–C 3) › Nucleotides (atoms, from the 3AS chemistry). New engine:
  `Lesson.phaseLevel`: while playing, the view dives to the level of each new phase.
  **E3 done 2026-12-01, waiting for the user's test.** Lesson now 172 s. Transgenesis 140–172 (level Transgenesis,
  mouse.tsx, stylised rodents of our own): the rat, its DNA, restriction enzymes cut out the growth-hormone gene, carried
  into a micropipette; a fertilised mouse egg (two nuclei) held by a pipette, the gene injected into one nucleus; a control
  mouse and the transgenic one, which grows about twice as big. Benches (ui/Benches.tsx): an "Experiments" menu in the
  top bar lists `Lesson.experiments` (Feulgen, ADNase, protease, burst bacterium, hydrolysis, Franklin, transgenesis);
  picking one goes to its level and plays only its stretch (`clock.setRange`: seek and play stay inside, it stops at the
  end; the stretch is outlined on the timeline); a bar under the phase title names it, replays it, or goes back to the
  whole lesson.
  **E4 done 2026-12-01, waiting for the user's test.** "DNA calculations" window at the Double helix (calc.ts pure +
  tested, calcPanel.tsx): type the % of one base (A/T/G/C, 0–50, red when impossible), the number of pairs N, or the
  length L (nm); shown: % of the four bases, nucleotides 2N, how many of each base, hydrogen bonds 2 n(A–T) + 3 n(G–C),
  turns N/10, and the rules. While it is open the helix is drawn with that make-up (up to 40 pairs) and the camera backs
  off to frame it (`view.frame`, `homeZoom`). Engine: `Lesson.panels` (several side windows, each with its top-bar
  switch; closed ones remembered in `panelsShut`).
- then step 6 above (exam pictures + polish).

## 3AS — unit 2 «العلاقة بين بنية ووظيفة البروتين» (decided 2026-12-01)

Program (2020 progression, read from a teacher's unit file): proteins have varied 3D shapes set by the number, kind
and order of their amino acids; an amino acid = an amine (–NH₂) and an acid (–COOH) on carbon α + a side chain R (20
kinds: acidic, basic, neutral); amphoteric: its charge depends on the pH (cation / dipolar ion at pHi / anion),
electrophoresis separates them; the peptide bond CO–NH; the levels of structure (primary, secondary, tertiary,
quaternary); the bonds holding the shape (disulfide, ionic, hydrogen, hydrophobic) at precise places of the chain as the
genetic message sets them; RasTop models; insulin and glucagon compared.

Decided with the user (one question at a time):
1. Both proteins: **hemoglobin** the main one (its β chain = the β-globin of the protein synthesis lesson's HBB gene;
   2α + 2β, heme, carries O₂) and **insulin** (A 21 + B 30 amino acids, disulfide bridges; compared with glucagon).
2. **Electrophoresis as a bench you control**: gel tank, wells, + and − electrodes, buffer pH set by the user;
   amino acids or proteins move toward the anode or the cathode, or stay, by their charge; bands as in exam documents.
3. **A pH window**: a pH slider, the amino acid shown changing form (–NH₃⁺ / –COO⁻), its overall charge, its pHi; a
   table of pHi.
4. **Denaturation as an experiment**: heat (or a strong acid) breaks the bonds of the 3D shape one kind after another,
   the protein unfolds and loses its function; the sequence stays.
5. **Sickle cell, the whole chain of causes**: codon GAG → GUG (linked to the protein synthesis lesson's gene), Glu →
   Val at position 6 of β, hemoglobin S molecules sticking into fibres, the red cell bent into a sickle blocking a
   small vessel.
6. **Beads, then ribbons**: primary structure as beads with short names; secondary / tertiary as ribbons (α helices
   as spirals, β sheets as arrows, bonds marked); down to the atoms of a peptide bond and of side chains.

Build (the user tests each):
- U1. Lesson + levels (Proteins › Chain › Amino acids): shapes and functions, amino acids and their classes, the
  peptide bond, the levels of structure, the bonds, the quaternary structure; insulin beside hemoglobin.
  **Built 2026-12-01** (`lessons/structure/`): seq.ts (real HBB/HBA/insulin sequences, helices, classes), fold.ts
  (primary snake → secondary helices → tertiary up-and-down helix bundle, heme pocket; pure, tested), timing.ts (8
  phases, 142 s), proteins.tsx (hemoglobin's 4 chains apart/together, hemes, O₂; insulin A/B beads + S–S),
  chain.tsx (the β chain folding, H-bonds, ionic bonds, heme), molecules.tsx (general formula, Gly/Val/Ser/Glu/Lys by
  class, peptide bond with water leaving, trans N–H, a third joining), minis.tsx, index.ts (`protein-structure`).
  β sheets are not drawn (globins have none).
- U2. The pH window (amphoteric) and the electrophoresis bench.
  **Built 2026-12-01**: two phases put after the amino acids (program order): "charge" (42–60, the pH sweeps 1 → 13
  then back to the pHi) and "electrophoresis" (60–84, steps deposit / run / reveal); later phases moved by 42 s
  (lesson 184 s). ph.ts (pure, tested: pKa table of 9 amino acids, pHi from the pKa, the course's forms: cation below
  the pHi, dipolar ion at pHi ± 0.2, anion above; the other groups at their own pKa, so Lys +2 / Glu −2 at the ends;
  mobility = charge × √(75 / mass); the shared store: pH by hand or the lesson's, the amino acid shown, 4 lanes).
  molecules.tsx: the picked amino acid at the medium's pH (extra H on –NH₃⁺, H gone from –COO⁻, ± marks, pH and form
  words). gel.tsx: the bench (tank, buffer, gel, cathode − left / anode + right, generator 200 V, wells, pipette,
  ninhydrin spray, violet spots). phPanel.tsx: "pH and charge" window (slider, picker, formula, pH scale, pHi table,
  exam table: charge at pH 2 / 6 / 11) and "Electrophoresis" window (buffer pH, 4 wells, Run, which way each goes,
  exam table). Experiments menu: "An amino acid at different pH", "Electrophoresis of amino acids".
- U3. Denaturation, the sickle-cell chain of causes, insulin vs glucagon.
  **Built 2026-12-02**: three phases after "function" (lesson 282 s, 13 phases). "denature" (chain level: 37 → 70 °C,
  ionic then hydrogen bonds break, helices unwind, the chain opens into a loose coil (fold.ts `coil`), the heme falls
  out; then the names come back: same sequence, work lost). "sickle" with steps that name their own level (BiologyApp
  now follows `phaseLevel[step.id]` first): mutation.tsx (codons 1–8 of the HBB gene from the protein synthesis
  lesson, healthy vs sick, GAG → GTG / GUG, Glu → Val at 6), fibres.tsx (HbA stays apart; HbS without O₂ lines into a
  fibre by its valine patches), blood.tsx (capillaries with a narrow place: biconcave discs fold through, sickles jam
  and block), hbgel on the bench at pH 8.6 (healthy HbA, sick HbS, carrier both; HbS less far toward the anode;
  hemoglobin red, no ninhydrin). Bench runs keyed "aa" / "hb" (timing GEL_RUNS, own lanes and own hand-set pH each).
  "hormones": hormones.tsx (insulin globule, two chains + S–S; glucagon rod, 29 aa, real sequence; each docks into its
  own receptor on a liver cell membrane; blood sugar ↓ / ↑) + hormonePanel.tsx (comparison window + exam table).
  Experiments: denaturation by heat, electrophoresis of HbA and HbS.

## 3AS — unit 3 «النشاط الإنزيمي للبروتينات» (decided 2026-12-02)

Program (teacher's unit sheet «البطاقة الفنية رقم 3», 5 h): the enzyme's role through illnesses (lactase missing:
lactose intolerance; glucose-6-phosphatase missing: low blood sugar); enzyme activity shown by classic experiments
(germinating wheat seeds on starch agar + iodine) and by ExAO (glucose oxidase, oxygen probe: O₂ used when glucose is
added, again after a second dose: the enzyme is not used up; speed vs [glucose] levels off: saturation of the active
sites; fructose: nothing, specificity); RasTop models: active site (binding + catalytic amino acids), enzyme–substrate
complex, complementary shapes; kinds of action (breaking down, building up; glucose oxidase, catalase); effect of pH
(optimum 7: charges of the site's side chains) and of temperature (optimum 35 °C, slow at 10 °C, none at 60–70 °C:
the shape of the site lost), alike and different.

Decided with the user (one question at a time):
1. Both enzymes: **glucose oxidase** the main one (ExAO, site, specificity, pH, temperature), **amylase** for starch.
2. **The ExAO bench you control**: what to inject (glucose at a concentration, fructose, enzyme, a second dose), pH,
   temperature; the O₂ curve drawn live on the computer's screen.
3. **The enzyme as beads, then atoms in the active site** (binding and catalytic amino acids, glucose held).
4. Classic experiments: **wheat seeds on starch agar** (iodine, halo) and **the illnesses as the introduction**.
5. **A results window**: each run's initial speed collected; Vi against [glucose], pH or temperature drawn as in the
   course; curve and table to exams (filled or blank).
6. **Lock and key** as the course: glucose fits, fructose does not.

Build (the user tests each):
- N1. Lesson + levels: the illnesses (intro), the enzyme (folded chain, its pocket), the active site (atoms; glucose
  fits and is changed, fructose does not; the enzyme comes out unchanged), the wheat-seed experiment.
  **Built 2026-12-02** (`lessons/enzymes/`, lesson `enzymes`, 92 s): timing.ts (phases built from lengths: role,
  seeds, enzyme, site; `span`/`T` helpers so N2 can insert the ExAO phase after "seeds"), sugars.tsx (rings for sugars,
  `Rings` pool, glucose and fructose in atoms with real bond lengths), illness.tsx (intestine: lactase / lactose
  intolerance; liver: glucose-6-phosphatase / low blood sugar), seeds.tsx (two dishes, 48 h, iodine, halos round living
  seeds only), enzyme.tsx (glucose oxidase: chain inside a surface with a pocket; glucose after glucose, counter;
  fructose turned away), site.tsx (Arg, Asn, Glu, Tyr hold glucose's OH by H-bonds; two His + FAD take 2 H; O₂ → H₂O₂;
  fructose: no fit). Levels: Enzymes in the body (root) › Glucose oxidase › Active site; Wheat seeds.
- N2. The ExAO bench (beaker, stirrer, O₂ probe, syringes, screen with the live curve) and the results window.
  **Built 2026-12-02**: phase "exao" put after the seeds (lesson 142 s; the site's fructose step renamed "nofit"),
  steps o2 / again / speed / fructose = the course's experiments 1–4, time-lapsed runs of 240 s. exao.ts (pure,
  tested: O₂ 8 mg/L, Vmax 14 mg/L/min, Km 0.3 mmol/L, O₂-limited, pH factor peaked at 7, temperature factor peaked
  near 35 °C and nil above ~50 °C; injections at 30 s and 130 s; initial speed = O₂ used in 15 s), exaoState.ts (draft,
  the user's run replacing experiment 1 while the bench is on, results), chart.ts (O₂ and speed graphs on canvas: screen,
  window, paper), exaoScene.tsx (vessel, stirrer, probe, syringes, computer whose screen texture draws live),
  exaoPanel.tsx (bench + results windows; curve and table to exams). Benches now stop 0.05 s before their end.
- N3. pH and temperature at the active site (charges changed; the site's shape lost by heat), alike and different;
  exam pictures and polish.
  **Built 2026-12-02** (lesson 215 s, 7 phases): "ph" (phcurve on the bench: pH 4…10 series; phsite at the site:
  pH 7 held, pH 3 (Glu loses its charge, His gains one) and pH 10 (Tyr –O⁻) not held, back to 7 held: reversible) and
  "temp" (tcurve: 10…60 °C series; tsite: 10 °C slow but held, 60 °C the site's amino acids shake apart, cooled to
  35 °C still broken: irreversible; compare: comparePanel.tsx window + exam table). timing `siteCondition`,
  `runAt` over all bench steps; results add each series once run, the curve keeps the rows with one factor changed.
  Exam pictures checked (bench, illnesses, site); the site shows glucose in place when visited outside its phase.

## 3AS — immunity «دور البروتينات في الدفاع عن الذات» (decided 2026-12-02)

The unit's documents could not be read online (eddirasa booklet: redirect loop; lycée summary: bad certificate): built
from the official program as known — self/non-self (CMH/HLA I and II, ABO and Rhesus, graft rejection), the humoral
response (antibody structure, antigen–antibody complex, Ouchterlony, B cells → plasma cells, memory), the cell-mediated
response (presentation by CMH, T4 helpers and interleukins, T8 and perforin, cooperation), HIV/AIDS. Ask the user for
their course sheets when a detail is unsure.

Decided with the user (one question at a time):
1. **Three lessons**: (1) self and non-self; (2) the humoral response; (3) the cell-mediated response + HIV.
2. Lesson 1 shows **all four**: skin grafts in mice (same strain accepted, other strain rejected ~10 days, second graft
   faster: memory), **ABO + Rhesus**, **CMH (HLA) molecules** (class I everywhere, class II on presenting cells, the groove
   with its peptide, codominant), **a family's HLA** (haplotypes, 1 in 4 siblings match).
3. **The blood-group test is a bench you control**: choose a group (A, B, AB, O, Rh+/−), drop anti-A, anti-B, anti-D
   sera on a card: agglutination where the antigen is; a transfusion check donor → receiver.
4. **The look: the usual lab look, richer** (from the user's reference pictures): proteins as space-filling clusters of
   small spheres coloured by domain (antibody: VL/VH purple, CL cyan, CH blue, gold S–S, domains named); viruses as
   glowing bumpy spheres with crowned spikes, HIV also in an exploded layered view; bacteria cut away (capsule, wall,
   membrane, nucleoid, pili, flagellum); cells translucent and slightly bumpy with granules and nucleus inside, few
   receptors; glossy biconcave red cells; a see-through body with glowing immune organs for the intro; flat documents
   (blood card, family tree) where the course has documents.

Lesson 1 build (the user tests each):
- I1. Lesson + levels: the body (immune organs, cells), the graft experiment (mice, days, rejection and memory).
  **Built 2026-12-02** (`lessons/self/`, lesson `self`, 72 s; style prototype `immunity-style` kept for now, it holds
  the antibody and HIV for lessons 2 and 3): body.tsx (see-through glowing body; bone marrow, thymus, lymph nodes on
  vessels with lymphocytes travelling, spleen, tonsils, each lit in turn), lessons/immunity/cells.tsx (shared
  Lymphocyte B/T, Macrophage, RedCells in the new look), blood.tsx, grafts.tsx (strain A receiver; donors A, B, B
  again, C; days 0–14; accepted: fur regrows; rejected: inflamed, scab, falls, lymphocytes gathering; day 10 / 5 / 10),
  graftPanel.tsx (results table, filled step by step, exam table). Instances got a `tinted` glow option.
- I2. The identity markers: cells with CMH I / II, the CMH molecule (space-filling, groove, peptide); the HLA family
  (chromosome 6, haplotypes, children, 1 in 4).
  **Built 2026-12-02** (lesson now 126 s): phases markers (cmhcells, cmhmol) and family (haplo, children). Levels
  markers (markers.tsx: body cell CMH I, macrophage CMH I + II, red cell none; `Markers`/`BodyCell` in
  immunity/cells.tsx), cmh (cmh.tsx, Å: beads built with the groove along z then drawn turned so it runs left–right,
  camera from above so the peptides show in the grooves; class II's peptide sticks out of the open ends), family
  (family.tsx: parents a/b × c/d, haplotype inset with DP…A genes, children's chromosomes fly down, comparison with
  child 1; familyPanel.tsx table, also an exam table). Scene words (`textMaterial`) with Arabic now draw right to
  left (a Latin word at the end of an Arabic line was on the wrong side, in every lesson).
- I3. Blood groups: red cells with A/B antigens and Rh, plasma antibodies; the card bench (sera, agglutination) and the
  transfusion check; exam pictures and polish.
  **Built 2026-12-02** (lesson now 190 s): phases bloodgroups (abo, rh, agglut) and card (test, transfusion). abo.ts
  (rules: antigens, antibodies, reacts, readGroup, compatible), bloodArt.tsx (Kit: face-on discs, A knobs / B cubes / D
  beads, free and bridging Y antibodies), groups.tsx, agglut.tsx (anti-B vs anti-A side by side), card.tsx (4 wells,
  dropper, stirring, grains), transfusion.tsx (bag → recipient's vessel, clumping or not), cardState.ts + cardPanel.tsx
  (bench: a group or an unknown sample, Test / Keep / Show the group, results table; donor/recipient, Give the blood,
  ABO grid; both tables go to exams). Scene words: `Texts.put(..., stroke=false)` for words printed on something light
  (kept with the scene in exam pictures, not inked); `bloodWord` keeps "A Rh+" whole in Arabic lines.
  **Polished 2026-12-02**: body view lower (labels clear of the step chip); graft results fill when the scene shows the
  verdict (rows appear when each graft starts); CMH labels beside the molecules (the falling peptides crossed them);
  antigen labels only once antigens show; the serum's antibodies grow in nearby; bead-cluster minis (β2m, α3), plasma
  mini with antibodies; Rh+/Rh− inside Arabic strings wrapped in ⁦…⁩; the card window's test ids are
  `bio-abo-*` (`bio-card` is the element window's).
  **Realistic body 2026-12-02** (from the user's reference picture): lessons/self/anatomy.ts models the body as ~30
  blended shapes (signed distance, mirrored in x) meshed by surface nets (h 0.15, ~40k vertices, ~0.5 s once; a coarse
  0.75 pass drawn as a faint wire mesh, hidden in exam pictures); brain, lungs, heart, liver, stomach, gut (context,
  pick "body"), skeleton (spine, ribs, collarbones, shins, forearms); marrow bones (femurs, humeri, sternum, pelvis) turn
  orange and solid when lit; immune organs, nodes and vessels placed in the new anatomy. __tests__/anatomy.test.ts.
  **Graft surgery 2026-12-02** (user's request): each graft step starts with an operation (OP_LEN 5.5 s; graft steps
  16/18/16/18 s, lesson 210 s): a scalpel cuts a rounded square into the receiver's back (shapes in self/surgery.ts follow
  the haunch ellipsoid), the piece is thrown aside leaving a red bed; the same cut on the donor; the donor's piece peels
  up, is carried and laid flush in the bed (its fur colour, no extra layer) and 16 blue stitches go in. Accepted: short
  fur across the seam, stitches out after day 9. Rejected: graft + skin round it swell (sheets re-laid with a raised
  profile, skirt reddened by vertex colour), scab, falls with its stitches; the wound heals pink. Elements scalpel, suture.

**Program check 2026-12-02** (the user's sheet I-4-1, «الذات واللاذات»): missing were the membrane (fluid mosaic,
immunofluorescence, chemistry, cell fusion, glycoprotein destruction), a B cell with CMH II, gene → CMH on the membrane,
the allele table, grafts tied to the CMH. Done one item at a time, the user giving how and references.
- M1. **The fluid mosaic model, built 2026-12-02** from the user's reference picture (lesson now 230 s): phase membrane
  (step mosaic, 20 s) after the grafts, level membrane (nm). membraneArt.ts (shapes: packed lipids with heads + wavy
  tails, one tail bent in some; cholesterol; crumpled globules; integral capsule with fluted columns and a seam; channel
  of two ribbed halves round a pore; bead chains from branch specs; cytoskeleton filaments), membrane.tsx (instanced
  bilayer moving a little, a dark core behind the cut edges so only the first rows of tails show, parts coming in one
  after the other: bilayer sweep, cholesterol, integral, channel, peripheral, glycoprotein, sugar chains growing bead by
  bead, glycolipid, filaments growing; outside/inside words). Elements bilayer, cholesterol, integral, channel,
  peripheral, glycoprotein, sugarchain, glycolipid, cytoskeleton with minis.
- M2. **The zoom, built 2026-12-02**: phase membrane now 36 s, steps cellview (6, level cell: membraneCell.tsx, a whole
  body cell in µm, glowing membrane, nucleus, mitochondria, vesicles, a ring where the view goes in), mosaic (20), lipid
  (10, level lipid: lipid.tsx, one phospholipid rising out of the dimmed bilayer: head, glycerol, two fatty acids as
  carbon zigzags, one bent at its double bond; named in turn). Levels body › cell › membrane › lipid; double-click the
  cell's membrane → membrane, the bilayer → lipid. Elements nucleus, lipidhead, glycerol, fattyacid, doublebond.
  BiologyApp: the view now follows the phase when the time is moved while paused too (after 250 ms; waits for a dive
  still on its way).

- M3. **Immune labelling, built 2026-12-02** (researched: the Algerian lesson's «تجربة الوسم المناعي», lymphocytes +
  fluorescent antibodies against membrane proteins → fluorescence on the outer surface; capping from the classic papers
  for fluidity). Phase labelling (40 s) before the membrane: labelprep (level labelbench, cm: slide, drop of
  lymphocytes, dropper from the vial, 30 min 4 °C, rinsed, coverslip), fluo (level fluofield, µm: eyepiece field, white
  light → fluorescence rings), labelmol (level labelmol, nm: the membrane model + 3 IgG from immunity/antibody BEADS
  with a fluorescein tag binding to outer proteins), capping (fluofield: patches then a cap at 37 °C). labelling.tsx;
  elements slide, fluoab, fluorescein, dropper, coverslip, fluoring, cap. Per-frame materials live outside React
  (module getters) for the React-compiler lint.

- M4. **The membrane's chemistry, built 2026-12-02** (researched: haemolysis → ghosts; dry mass ≈ 52 % proteins, 40 %
  lipids, 8 % sugars; Gorter and Grendel). Phase chemistry (33 s) after the labelling: ghosts (level ghosts, µm: 9 red
  cells, Evans–Fung biconcave lathe morphing to a sphere, burst: haemoglobin points out, pale ghosts), analysis (level
  analysis: extruded donut chart, proteins left / lipids right / sugars back, a molecule beside each), gorter (level
  trough: lipid film spreading on water to 2 S, then its right half folds over: a bilayer of area S). chemistry.tsx;
  elements ghost, haemoglobin, memproteins, memlipids, memsugars, lipidfilm, cellsurface. Gotcha: a morph-target
  geometry given to an R3F mesh needs `onUpdate={(m) => m.updateMorphTargets()}` (three sets the weights only in the
  constructor).

- M5. **Cell fusion, built 2026-12-02** (researched: Frye and Edidin 1970 — mouse cells labelled green, human red,
  Sendai virus, heterokaryon; mixed in 40 min at 37 °C, blocked by cold; the Algerian sheets: "بعد 40 دقيقة اختلاط
  الفلورة الخضراء مع الحمراء"). Phase fusion (30 s) after the membrane model (the sheet's order): fusecells + mixing
  (level fusionfield, µm: two pairs fuse into two hybrids with two nuclei, labelled dots (normal blending, vertex
  colours) on halves → mixed at 37 °C, still apart at 4 °C, a minutes word), lateral (level fusionmol, nm: a bilayer
  of instanced lipids pushed aside by 12 drifting marked integral proteins). fusion.tsx; elements mousecell, humancell,
  sendai, hybrid, labelled, mouseprotein, humanprotein.

- M6. **Destroying the glycoproteins, built 2026-12-03** (researched: the Algerian course — lymphocytes taken from a
  mouse, glycoproteins destroyed with glycosidase, put back into the same mouse: its macrophages engulf them). Built
  one element at a time, each polished (the user's way of working): bench (glycolab, cm: mouse, rack, tubes, pink
  glycosidase vial), syringe draw + fill, dropper adds the enzyme to tube B, reinjection; glycomol (membrane model with
  `cut` per chain, CHAIN_BASES; 4 glycosidases dock with a flash, chains float away); glycoblood (macrophage reused,
  moving lymphocytes with/without a sugar coat; the untreated touched and let go, the treated wrapped and pulled in).
  glyco.tsx; elements glycomouse, untreated, treated, glycosyringe, glycodropper, glycosidase, selfcell, nonselfcell.

- M7. **B lymphocyte with CMH II, built 2026-12-03**: markers scene re-spaced for four cells (body cell CMH I,
  macrophage and B lymphocyte CMH I + II, red cell none); the shared Lymphocyte now takes children and
  `receptors={false}`; the cmhcells step lights each cell in turn (cellLit/cellsShown) with its words; step name names
  the presenting cells.

- M8. **The HLA genes expressed, built 2026-12-03**: a step genes (14 s) opens the family phase, level expression
  (expression.tsx, a diagram): the nucleus with the two chromosomes 6 (a blue, b green) and DP DQ DR B C A; gene by
  gene (A, C, B, DR, DQ, DP) both copies glow, two messengers curve out to the membrane, a CMH molecule rises in the
  haplotype's colour (class I round head, class II two lobes); then "codominance" and "each person's own set".
  Element hlagene.

- M9. **The alleles table, built 2026-12-03** (counts from IMGT/HLA 2012, Cold Spring Harbor Perspectives: A 1601,
  B 2125, C 1102, DRB1 928, DQB1 153, DPB1 149; the source shown in the scene; swap in the textbook's numbers if
  wanted): step alleles (12 s) in the family phase after genes, level alleles (alleles.tsx: bars rising in turn, counts,
  class words, then "possible haplotypes ≈ 8 × 10¹⁶" and "each one is unique"), allelesPanel.tsx (side table filling,
  exam table, blankable). Element alleles. Gotcha: the single letter "B" drew damaged at a distance (its texture's
  mipmaps); padded with a hair space ( ) it draws clean.

- M10. **Grafts tied to the CMH, built 2026-12-04** (the last missing item of the sheet): phase graftwhy (15 s) after
  the family, level graftcells (graftcells.tsx, µm): a same-strain graft cell (orange CMH, like the receiver's) and
  another strain's (pink CMH); the receiver's T lymphocytes touch them: green flash, left alone; red flash, the foreign
  cell breaks into pieces; "the CMH molecules decide whether a graft is accepted or rejected". Markers got a `tint`.
  Element othercmh. With M1–M10 the lesson follows the whole sheet I-4-1.

## 3AS — immunity, lesson 2: the humoral response (decided 2026-12-02)

Decided with the user (one question at a time):
1. **All four parts**, built **one phase at a time**, each polished, the look richer (the user's reference pictures):
   serum transfer in mice; the Ouchterlony test; the antibody and the immune complex; B cells → plasma cells, memory.
2. **Ouchterlony: a bench you control** (serum in the centre well, chosen antigens round it; arcs of identity, partial
   identity, none; results to exams).
3. **Serum transfer with tetanus toxin** (diphtheria toxin as the specificity control).
4. **Primary / secondary response curves drawn in the 3D scene** (not a side window).
5. **The immune complex: tetanus toxin** bound into a network by antibodies, then engulfed by a macrophage.

Build (the user tests each):
- H1. Lesson `humoral` + the lab: four mice on a bench, syringes, vials (tetanus toxin, anatoxin, diphtheria toxin), a
  centrifuge separating serum; 1 toxin → dies (tetanus: trembling, stiff, then on its side); 2 anatoxin, toxin on day
  15 → survives; 3 serum of 2, then toxin → survives; 4 serum of 2, then diphtheria toxin → dies. Results window (exam).
  **Built 2026-12-02** (lessons/humoral: timing.ts with the syringe's keyframes per step (shot / bleed), dayIn, mouseAt,
  knownAt, tubeAt; transfer.tsx (bench, blue pads, vials, syringe, tube + centrifuge, mice ill → dull coat, nose up,
  trembling → on their side), transferPanel.tsx, minis, index; lesson after `self` in LESSONS; __tests__/humoral.test.ts).
  Phase "transfer" 64 s (toxin 12, anatoxin 17, serum 20, specific 15); camera [0,14.6,31] → [0,2.9,2.8] (the results
  window covers the top left).
- H2. The Ouchterlony bench.
  **Built 2026-12-02**: ouch.ts (antigens as sets of determinants, sera as sets of antibodies; arc where they share one;
  neighbours: identity = same recognised set (fused), non-identity = nothing shared (crossed, both run on 12°), partial =
  one has more (its arc runs on: the spur); arcs lie round the centre, ±30° per well, meeting on the bisectors);
  plate.tsx (glass dish, amber agar, wells cut then filled by a micropipette, halos over 48 h, white arcs growing from
  their middles, relations named at the junctions); ouchState.ts + ouchPanel.tsx (serum, six wells, Run, Lesson's plate;
  the plate read as a table, to exams). Lesson's plate: tetanus+diphtheria serum; toxin | anatoxin | diphtheria | saline
  | fragment | toxin (identity, non-identity, control, partial). Phase 32 s (fill, diffuse, arcs, read).
- H3. The antibody (prototype's space-filling IgG) and the complex with tetanus toxin; phagocytosis.
- H4. Lymph node: clonal selection, plasma cell (RER), memory cells; response curves in the scene.
- H3. **The antibody and the immune complex, built 2026-12-04** (one element at a time, each polished): phase complex
  (35 s): antibody (level antibody, Å: the prototype's space-filling IgG, BEADS/DOMAINS/BRIDGES exported; heavy chains,
  light chains, disulfide bridges, variable regions, constant region named in turn, the rest dimmed by module-level
  materials), binding (level complex, nm: 7 tetanus toxin molecules (3 domains, about the antibody's size) and 9
  antibodies binding two toxins each into a network; the toxin dims, neutralised), engulf (level complexcell, µm: 3
  clumps wrapped and pulled into a macrophage, lysosomes, digested). antibody.tsx, complex.tsx; elements antibody,
  heavychain, lightchain, disulfide, variable, constant, toxinmol, immunecomplex, macrophage. Next: H4 (B cells →
  plasma cells, memory, primary/secondary curves in the scene).
- H4. **B cells, plasma cells, memory, built 2026-12-04** (one element at a time): phase bcells (46 s): selection
  (level lymphnode, µm: 7 B cells with their own receptor-tip colours (Lymphocyte got tip + receptorK), 12 toxin
  molecules pass the others and settle on the matching one, lit), clone (same level: 1 → 2 → 4 → 8 daughters splitting
  from their parent's place, the others make room), plasma (level plasmacell: a B cell grows into a plasma cell, nucleus
  aside with chromatin clumps, RoughER from proteins/parts, antibodies streaming out; a memory cell beside), curves
  (level response: a 3D graph, antibodyLevel(d) primary at day 0 / secondary at day 30, drawn with drawRange and a
  moving dot, the two contacts, the two responses, "immunological memory"). bcells.tsx; elements lymphnode, bcell,
  bcr, clone, plasmacell, memorycell, rer, antibodycurve. The humoral lesson's four parts are all built.

## 3AS — immunity, lesson 3: the cell-mediated response (started 2026-12-04)

Researched (Algerian course opening + adoptive transfer of immunity to tuberculosis): lesson `cellular`
(lessons/cellular/), registered after humoral. Built one element at a time:
- C1. **Lymphocyte transfer, built 2026-12-04**: phase transfer (42 s; steps bcg, split, infect, result), level bench
  (cm): mice A, B, C (Rodent), BCG and virulent bacillus vials, serum and T-lymphocyte tubes (glyco's TestTube/Syringe,
  its `along` keyframes now exported); A immunised (day counter, green aura); A's serum → B, A's T lymphocytes → C;
  the bacillus into C and B; B ill (dull, trembling, red lesions), C protected (aura); transferPanel (exam table).
  Gotcha: a step's own path must end exclusive (`u < dur`), else after the step it still holds the syringe.
Next: recognition (LT8: peptide–CMH I), cooperation (macrophage CMH II → LT4, interleukins), LTc killing (perforin),
HIV (structure, CD4), AIDS curves.
- C2. **Recognition, built 2026-12-04** (one element at a time): phase recognition (34 s): infected + lt8 (level
  infection, µm: viruses (own Virus model) enter a BodyCell, copies inside, red viral peptides on half its CMH I — drawn
  inside the turning cell; a healthy cell; an LT8 (Lymphocyte T, bigger TCR) touches the healthy cell, then binds the
  infected one with a flash), double (level synapse, diagram: two membrane strips, CMH I with viral peptide and one with
  a self peptide, the T8 membrane comes down with TCR α/β and CD8; contact glow; parts named; "double recognition").
  recognition.tsx; elements virus, infectedcell, healthycell, peptidecmh, cmh1, lt8, tcr, cd8, selfpeptide.
- C3. **Cooperation, built 2026-12-04** (one element at a time): phase cooperation (61 s): present + lt4 + interleukins
  (level presentation, µm: a Macrophage (lysosomes kept orange so the red peptides read) engulfs 3 viruses (wrap glow,
  lysosomes, red pieces), CMH II on its real surface (macrophageSpots, from the shared macrophageBody geometry — it was
  re-deformed on each mount before, now cloned once) get the peptides; an LT4 (Lymphocyte glow lavender) docks with a flash,
  stays lit; LT8 and LB come in, 30 interleukins fly to the T4 itself, then the T8, then the B, which light up),
  double4 (level synapse4: CMH II α/β chains with an open groove, TCR, CD4's four domains onto β2, self-peptide CMH II),
  clones (level clones: three columns T4/T8/B divide 1 → 2 → 4, then helper T4s give off interleukins, LTc with perforin
  granules + pink glow, plasma cells with rough reticulum give off antibodies). cooperation.tsx; recognition.tsx now
  exports Strip, Tcr, blob, LOW/HIGH. Gotcha: a per-frame scale on a child overrides its own scale prop — wrap it.
- C4. **LTc killing, built 2026-12-04** (one element at a time): phase killing (48 s): bind + lysis (level killing, µm:
  TargetCell (BodyCell + CMH I with peptides + viruses inside; swells, bursts into 12 caps + spilled contents), Ltc
  (Lymphocyte T + pink aura + perforin granules kept between nucleus and membrane — inside the nucleus they were hidden —
  gathering with a glow on the side facing the target); the LTc docks with a flash, the cell swells and bursts, the LTc
  moves on to a second infected cell), perforin (level pore, nm: LTc membrane, infected membrane with a patch that opens
  where the pore forms; a granule fuses, 10 perforin rods released, inserted, slid into a ring; water + ions stream through),
  specificity (level wells: three glass dishes, LTc of a mouse infected with X; X + same CMH → lysis, X + other CMH (blue)
  and Y (green peptide) + same CMH → no lysis; specificityPanel table + exam export; camera set to the right of the scene
  since the panel opens on the left). killing.tsx, specificityPanel.tsx.
- C5. **HIV, built 2026-12-04**: phase hiv (52 s): structure (level hiv: the immunity prototype's model, now HivModel
  with an `open` function — HivScene keeps its own loop — opened by hivOpenAt, drawn at 0.74 so it fits; the camera
  cannot go past ~560, the far plane cuts it), entry + integrate + budding (level cycle, a diagram not to scale: a T4 as a
  great membrane arc with CD4, nucleus with the cell's DNA (beads); a small HIV binds the top CD4 (flash), its envelope
  flattens into the membrane, the capsid enters and opens; RNA (green) copied bead by bead into orange double DNA with
  the reverse transcriptase running along; carried into the nucleus, the cell's DNA parts and it slides in (provirus);
  viral RNA + proteins go to three bud sites, new HIV grow out with a membrane neck, leave; the T4 greys out). hiv.tsx;
  elements hiv, envelope, gp120, bilayer, matrix, capsid, rna, rt, viraldna, celldna.
- C6. **From infection to AIDS, built 2026-12-04**: phase aids (46 s): primo, silent, disease (level aids: one graph,
  weeks then years on a broken axis, T4 count in /mm³ on the left, viral load and anti-HIV antibodies relative on the
  right; curves drawn step by step through the primary infection, the seropositive years, AIDS below the dashed 200
  line; opportunistic diseases named one by one; panel "HIV infection over time" filled as the curves are drawn, to
  exams with the stage column blank), collapse (level collapse: the LT4 crossed out, viruses everywhere, no
  interleukins, the LT8 and the B cell idle). Elements t4curve, viralload, hivantibodies, opportunistic.
The cell-mediated response lesson is complete (C1–C6).


## 3AS — unit 5 «دور البروتينات في الاتصال العصبي» (decided 2026-12-04)

Program as found (teacher notes + eddirasa video lessons; the user's own sheets settle details): the stretch reflex
(circuit), the resting potential (−70 mV, Na⁺/K⁺ spread, leak channels, Na⁺/K⁺ pump: radioactive Na, ouabain), the
action potential (phases, voltage-gated Na⁺/K⁺ channels, patch clamp, TTX/TEA, threshold, all-or-none, frequency coding,
propagation bare vs myelinated), the synapse (structure, Ca²⁺ and exocytosis, acetylcholine and receptor-channels,
immunofluorescence, acetylcholinesterase, excitatory EPSP vs inhibitory GABA/Cl⁻ IPSP), integration (spatial and temporal
summation in the motor neuron), drugs (morphine/heroin and enkephalins).

Decided with the user (one question at a time):
1. **Three lessons**: (1) the nerve message; (2) the synapse and integration; (3) drugs and the synapse.
2. Lesson 1 opens with the **stretch reflex on a see-through leg + spinal cord cut**: a hammer taps the knee tendon,
   glowing pulses go up the sensory fibre into the cord and down the motor neuron; the quadriceps contracts, the leg
   kicks, the hamstring relaxes through an inhibitory interneuron; EMG recordings in the results panel.
3. **Bench, then zoom** for the potentials: giant squid axon in a dish, two microelectrodes, oscilloscope (−70 mV, then
   the spike); then down into the membrane (Na⁺, K⁺, leak channels, Na⁺/K⁺ pump, voltage-gated channels) with the trace
   kept in a corner in step with the ions.
4. **Propagation as a side-by-side race**: a bare axon (local currents, creeping) and a myelinated one (node to node,
   saltatory) start together; speeds written (~1 m/s vs up to 100 m/s); two recording points show the delay.
5. **A stimulator bench the student controls** (like the blood-group card bench): intensity, duration, number of shocks,
   on one fibre or the whole nerve: below threshold nothing, one fibre all-or-none, the nerve grows by recruitment, a
   stronger stimulus on a receptor gives more spikes per second; recordings to the panel and exams.
6. **The usual lab look**: black and glowing, translucent neurons, glowing axons and myelin, ions as small glowing balls
   (Na⁺ orange, K⁺ purple, Cl⁻ green, Ca²⁺ white), channels and pumps as clusters of small spheres coloured by part, the
   oscilloscope a clean dark screen with a bright trace.
7. Lesson 2 **starts again from the reflex**: zoom into the cord onto the motor neuron covered in synapses: an excitatory
   synapse (Na⁺ in, EPSP), the interneuron's inhibitory one (GABA, Cl⁻ in, IPSP), then the neuromuscular junction at the
   quadriceps (acetylcholine, receptor-channels, acetylcholinesterase); integration on the motor neuron's body.
8. Lesson 2 evidence: **the classic experiments scripted** (no Ca²⁺, ACh injected, receptor immunofluorescence,
   curare/eserine) with recordings to the panel and exams, plus **an interactive summation bench** (two excitatory fibres
   and one inhibitory, stimulated when and as often as the student likes; the motor neuron adds up and fires or not).
9. Lesson 3: **morphine and enkephalins** (the program's core): the pain pathway in the cord, the substance P synapse,
   the enkephalin neuron dampening it, morphine/heroin on the same opioid receptors; then dependence (tolerance, less
   natural enkephalin) and withdrawal.

Build: one element at a time, screenshot and polish each before the next; the user tests each phase.

### Lesson 1, phase 1 — the stretch reflex (built 2026-12-04, not committed)
Lesson id `nerve` (lessons/nerve: timing.ts, leg.ts, reflex.tsx, emgPanel.tsx, minis.tsx, index.ts), level `leg`
(unit 0, a diagram). A seated person's see-through leg (surface-nets skin + faint wire mesh, bones, quadriceps and
hamstring bellies, spindle with the sensory ending wound round it, tendons) and, beside the hip, the spinal cord's
cross-section magnified (×1.3 through `cw`, white matter, grey butterfly, central canal, dorsal root + spinal ganglion,
ventral root, the nerve and its two branches). Four neurons as glowing tubes (sensory, quadriceps motor neuron,
inhibitory interneuron, hamstring motor neuron) with impulses as balls, synapse and end-plate flashes. The reflex runs
three times (slowly step by step; again with both muscles; once more while the arc's five parts are named). Steps: tap,
sensory, motor, inhibit, arc (50 s). Panel "Recordings of the reflex": live traces (sensory fibre, quadriceps EMG,
hamstring EMG with its tone silenced) + exam table (blank: after the tap). 18 elements with minis. Checked EN/FR/AR.

### Lesson 1, phase 2 — the resting potential (built 2026-12-04, not committed)
Phase `resting` (54 s; steps axon, outside, inside at level `bench`; ions, pump at level `membrane`). Bench
(lessons/nerve/bench.tsx, child of `leg`): a glassy squid with its giant axons lit, the isolated axon in a dish of
seawater, two glass microelectrodes on micromanipulators (wires down the stands, along the back of the bench to the
oscilloscope's side), the oscilloscope's screen a canvas texture (0 mV with both tips on the surface, −70 mV once the
recording tip is in). Membrane (membrane.tsx, child of `bench`, the giant axon's "deeper"): bilayer, crowds of Na⁺
(orange), K⁺ (purple), Cl⁻ (green), A⁻ (grey) on their sides, + and − faces, two K⁺ leak channels and one Na⁺ leak
channel (sphere clusters lighting as an ion passes; K⁺ leaves ~3× as often as Na⁺ enters), the Na⁺/K⁺ pump cycling
(3 Na⁺ in its cleft, ATP → ADP + P, turns, out; 2 K⁺ in), its sites drawn at the front of the cleft. Panel "Membrane
potential" at both levels: the trace + the squid axon's concentrations (K⁺ 400/20, Na⁺ 50/440, Cl⁻ 52/560, A⁻ 385/≈0;
exam table, blank: which side is more concentrated). 16 new elements with minis. Checked EN/FR/AR.

### Lesson 1, phase 3 — the action potential (built 2026-12-04, not committed)
Phase `action` (53 s; steps stimulator, spike at level `bench`; depol, repol, hyper at level `membrane`). Bench: a
stimulator box (knob, red button lighting at the shock, a spark) wired to a holder whose two silver stimulating
electrodes drop onto the axon; after the shock's artefact the oscilloscope draws one 5 ms sweep (+30/0/−70 lines,
ms ticks, reading) while a glowing ring runs along the axon. Membrane: a voltage-gated Na⁺ channel (orange, left of the
leaks) with its inactivation ball on a chain and a voltage-gated K⁺ channel (magenta, right of the pump), sphere
clusters that open their pores (`gatesAt(ms)`: m, h, k); Na⁺ streams in from the crowd, down the pore and fans out
inside during depolarisation, K⁺ the other way during repolarisation and (fewer) hyperpolarisation (`flowsAt`); the
± faces flip with the potential. Time is slowed down in the membrane steps (`apMsAt`: 0.3 → 4.4 ms over 30 s). Panel
"Action potential" replaces "Membrane potential" from the phase on (panel `until`): the curve with its phase bands,
the threshold, the reading, and the table of phases (potential, channels open, ions; exam table, blank: channels and
ions). 6 new elements with minis. Checked EN/FR/AR.

### Lesson 1, phase 4 — the propagation (built 2026-12-04, not committed)
Phase `propagation` (52 s; steps local, saltatory, race, speed, all at level `race` "Along the fibres", child of
`bench`; race.tsx, racePanel.tsx). One scene, laid out by the step (`propLayout`): a bare fibre alone (active zone in
cyan with its charges reversed, refractory zone behind in indigo, local currents as comet beads looping forward inside
and back outside); a myelinated fibre alone (sheaths as rounded cushions, 5 nodes of Ranvier; the node firing lit, the
one before refractory, the currents looping from node to node over the sheath); then both stacked and stimulated
together, two recording electrodes R1/R2 30 mm apart on each, counters in real ms (the myelinated impulse shown slowed
far more: 1.4 s against 11 s), then d, Δt and the speed written (30 ms → 1 m/s, 0.3 ms → 100 m/s). Panel "Conduction
speed" (replaces "Action potential"): the race's results (R1 → R2, t, Δt, v) + a table of fibres (thin bare C, squid
giant axon, thin myelinated Aδ, thick myelinated Aα: diameter, myelin, speed; exam table, blank: speeds). 6 new elements
with minis (bare fibre, myelinated fibre, myelin sheath, node of Ranvier, local currents, refractory zone). Checked EN/FR/AR.

### Lesson 1, phase 5 — the stimulation bench (built 2026-12-04, not committed)
Phase `excitability` (60 s; steps threshold, allornone, refractory, recruitment, coding at level `stimbench`, child of
`bench`; stim.ts model, stimState.ts, stimScene.tsx, stimPanel.tsx). A nerve chamber on a stand with one fibre, a frog
sciatic nerve (its section magnified above, each fibre lighting when recruited, thick ones first) or a muscle strip with
a spindle stretched by weights over a pulley; stimulating pair from the stimulator (its setting written over it),
recording pair to the oscilloscope, whose canvas screen superimposes the sweeps (newest bright, older faint). Model:
threshold = rheobase × (1 + chronaxie / length) (1 V, 0.25 ms), all-or-none, refractory (absolute < 1.5 ms, relative to
4.5 ms: a smaller AP needing a stronger shock), 26 nerve fibres with thresholds 1.1–4.5 V (global potential up to 3 mV),
receptor f = 1.75 × weight Hz. The lesson runs its own shocks; the window "Stimulation bench" (icon bench) lets the
student choose what is in the chamber, the intensity, the length, one or two shocks and the gap, or the weight;
Stimulate plays it (view.bench "stim", the student's runs replace the lesson's), Keep adds it to the results. A graph of
the answers (step, recruitment curve, frequency line) with the lesson's points and the student's; results table to exams
(blank: answers; the lesson's runs if none kept). Experiments menu: "The stimulation bench". 6 new elements with minis.
Checked EN/FR/AR (Arabic captions keep "2 V" whole with ⁦…⁩); bench driven by scratchpad bio60.mjs.
Next: lesson 1 is done (5 phases); lesson 2, the synapse and integration.

### Lesson 2 — the synapse and integration (lessons/synapse, id `synapse`, started 2026-12-04)
Planned phases: 1 synapses on the motor neuron; 2 the excitatory synapse (Ca²⁺, exocytosis, receptor-channels, Na⁺ in,
EPSP, the neurotransmitter removed); 3 the inhibitory synapse (GABA, Cl⁻ in, IPSP); 4 the neuromuscular junction
(acetylcholine, acetylcholinesterase); 5 the classic experiments (no Ca²⁺, ACh injected, immunofluorescence, curare,
eserine); 6 integration + the interactive summation bench.

### Lesson 2, phase 1 — synapses on the motor neuron (built 2026-12-04, not committed)
Phase `synapses` (33 s; steps recall at level `leg`, motoneuron and buttons at level `motoneuron`, child of `leg`,
anchored at the quadriceps motor neuron's body BODY_Q; the `motorq` element goes deeper to it). The recall replays the
first lesson's reflex scene on this lesson's time line: ReflexScene now takes `map` (t → the nerve lesson's t),
recallTime maps onto the nerve "arc" step. motoneuron.tsx: the cell body (blob, glow rim), nucleus with nucleolus,
7 tapered dendrites with a side branch each (taperGeometry), the axon hillock, the myelinated axon going down; ~75
buttons (excitatory blue = sensory neurons', inhibitory red = interneurons') on the cell body and the dendrites, each at
the end of a fine branch coming in along the membrane. Volleys of impulses come down the branches and the buttons flash;
after the big excitatory volley the hillock lights and an impulse runs down the axon (FIRE_AT). Labels per step,
caption under the neuron. Elements: the 18 reflex ones (from NERVE_ELEMENTS) + myelin + cellbody, nucleusn, dendrite,
hillock, motoraxon, button, excitatory, inhibitory (minis). No panel yet. Checked EN/FR/AR (scratchpad bio70.mjs
shoots the lesson, bio74.mjs the cards).

### Lesson 2, phase 2 — the excitatory synapse (built 2026-12-04, not committed)
Phase `excitatory` (57 s; steps structure, calcium, exocytosis, binding, removal at level `synapse`, child of
`motoneuron`, anchored at an excitatory button (EXC_ANCHOR); the `excitatory` element goes deeper to it).
synapseScene.tsx: the button (a lathe dome, flattened front to back) with stored vesicles, mitochondria, the 5 vesicles
waiting at the active zone; the presynaptic bilayer (redrawn each frame: it opens where a vesicle fuses, front rows
too), 2 voltage-gated Ca²⁺ channels and a reuptake transporter in it; the cleft with Na⁺/Ca²⁺ crowds and 2 degrading
enzymes; the postsynaptic bilayer with 4 receptor-channels (two binding sites each) and its charges. One impulse slowed
down: the impulse comes down the neck, Ca²⁺ channels open and Ca²⁺ goes in, the vesicles fuse one after the other,
30 molecules cross the cleft, 8 bind (2 per receptor), each receptor opens while both are bound and Na⁺ goes in (the
charges near the receptors flip a little), then every molecule is broken in two by an enzyme or taken back, the channels
close, two vesicles form again and fill. Panel "Synaptic transmission" (synPanel.tsx): the button's AP and the motor
neuron's EPSP (−70 → −62 mV, magnified scale) on one ms axis with the synaptic delay marked, and the 5 events (the
current one lit); exam table blank = the events. 13 new elements with minis (presyn, cleft, postsyn, vesicle,
neurotransmitter — named glutamate here, acetylcholine at the junction —, mitochondrion, cachannel, ca, exocytosis,
receptor, epsp, enzyme, reuptake) + na from lesson 1.
Arabic: ion formulas inside Arabic text are wrapped in U+2066…U+2069 (else "Na⁺" shows as "⁺Na"); done in both lessons.

### Lesson 2, phase 3 — the inhibitory synapse (built 2026-12-04, not committed)
Phase `inhibitory` (44 s; steps inhstructure, inhrelease, chloride, ipsp at level `inhsynapse`, child of `motoneuron`,
anchored at an inhibitory button (INH_ANCHOR); the `inhibitory` element goes deeper to it). The same SynapseScene with
`kind="inh"` (inhScene.tsx): red button, GABA (yellow), GABA receptor-channels (blue) letting Cl⁻ in, Cl⁻ crowds; played
on the excitatory synapse's time line through `inhTime` (structure 9 s, release compressed to 12 s, binding and removal
as they are), so every event (Ca²⁺, exocytosis, binding, removal) is the same code. The charges near the receptors grow
(the inside more negative). Panel "EPSP and IPSP" (inhPanel.tsx): the EPSP dashed (already seen) and the IPSP (−70 →
≈ −75 mV) drawn live, threshold marked; a table comparing the two synapses (presynaptic neuron, neurotransmitter,
channels, ions, membrane, effect), exam blank = the inhibitory column. New elements gaba, gabareceptor, ipsp (+ cl from
lesson 1).

### Lesson 2, phase 4 — the neuromuscular junction (built 2026-12-04, not committed)
Phase `junction` (46 s; steps plate, achrelease, achbinding, ache at level `junction`, child of `leg`, anchored at the
quadriceps end plate PLATE_Q; the `endplate` element goes deeper to it). SynapseScene `kind="nmj"` (nmjScene.tsx, map
`nmjTime`): green terminal, acetylcholine (lilac), ACh receptor-channels (teal) letting Na⁺ in, every molecule split by
acetylcholinesterase into choline (taken back through the choline transporter) and acetate (drifts off); under the
sarcolemma two striped myofibrils (sarcomeres: Z line, A band, I bands) that shorten. The end-plate potential (EPP_MV 20)
reaches the threshold, the muscle action potential (from MUSCLE_AP 2.5 ms) runs both ways along the fibre (two glowing
fronts, the charges flipping where it is), then the fibre contracts (contractionAt) and relaxes. Panel "Neuromuscular
junction" (nmjPanel.tsx): the terminal's AP and the fibre's EPP → muscle AP with the threshold; a table of what is special
here (ACh, receptors, EPP, answer, AChE, choline), exam blank = the answers. 9 new elements (ach, achreceptor, ache,
cholineup, choline, sarcolemma, myofibril, epp, muscleap).

### Lesson 2, phase 5 — the classic experiments (built 2026-12-04, not committed)
Phase `experiments` (96 s; steps noca 20, inject 18, immuno 14, curare 20, eserine 24, all at level `junction`). The
junction level now plays `junctionTime` (nmjTime, then exptTime: each experiment replays the excitatory time line faster
after a 2 s pause; the injection from just before the binding; the immunofluorescence still). SynapseScene reads the
experiment from the raw clock (exptAt) and changes one thing through condition helpers in timing.ts (bindX, fateX, openX,
naFlowsAt(t, x), exptFront, exptContraction): no Ca²⁺ — no Ca²⁺ crowd/flow, no fusion, no EPP; injection — no impulse, a
glass micropipette puffs 30 ACh into the cleft, they bind, EPP + muscle AP + contraction; immunofluorescence — Y-shaped
fluorescent antibodies settle on the receptor-channels only (3 find nothing near the terminal); curare — dumbbell
molecules hold the ACh sites, ACh is released and split without binding, no EPP; eserine — blue molecules in AChE's
groove, ACh stays bound, channels stay open, muscle APs every 4 ms, the fibre stays contracted. Each experiment has two
captions (what is done, then what is seen at EXPT_RESULT). Panel "Experiments on the junction" (exptPanel.tsx, replaces
"Neuromuscular junction" via `until`): the terminal's and the fibre's recordings (exptMv), or for the antibodies a
fluorescence-microscope picture; a results table filled in as each result is seen (experiment, terminal, fibre,
conclusion), exam blank = fibre + conclusion. 4 new elements (micropipette, antibody, curare, eserine); the 5 steps are
listed as the lesson's experiments.

### Lesson 2, phase 6 — integration + the summation bench (built 2026-12-04, not committed)
User decisions: shocks are placed on a time line per fibre then played (not live buttons, not presets); a new bench
level (not the phase 1 neuron, not a flat schema). Phase `integration` (61 s; steps sumsetup 9, single, temporal,
spatial, inhibit 13 each) at level `summation` (child of `motoneuron`, anchored at its cell body). sumScene.tsx: the motor
neuron seen closer (cell body, 8 dendrites, hillock, myelinated axon going right), fibres E1, E2 (excitatory, on two
dendrites) and I (inhibitory, on the cell body by the hillock) from three stimulators, a recording microelectrode in the
cell body. A shock: spark, impulse along the fibre, button flash, a ring spreading from the button; the cell body's
glow follows the potential (yellow-green up, blue down); firing lights the hillock and sends an impulse down the axon.
Model sum.ts: PSP alpha shape (τ 3 ms; EPSP +9, IPSP −7 mV; delay 2.1 ms), threshold −55, refractory 4.4 ms, an action
potential resets the sum (the PSPs that made it fire are spent). Lesson runs: E1 then I alone; E1 far apart then close
(fires); E2 alone then E1+E2 (fires); E1+E2 (fires) then E1+E2+I (does not). Two captions per step (what is done, then
the result at RESULT_MS). Panel "Summation bench" (sumPanel.tsx, icon bench): three clickable time lines (0–26 ms, a
click places or removes a shock), Stimulate / Keep / Clear, a magnified screen (−82…−40 mV, AP tops cut, "AP" marks,
threshold, earlier runs faint), results table (shocks per fibre, outcome); off the bench the time lines follow the
lesson's run. Student runs play in the `inhibit` step's stretch (sumState.ts, view.bench "sumbench"). Exam table: № ·
E1 · E2 · I (ms) · motor neuron (blank: the answer), the lesson's 4 runs if none kept. Elements: efibre, ifibre,
temporal, spatial, integration + stimulator, recelectrode, actionpotential from lesson 1. Experiment "integration".
Driven by scratchpad bio76.mjs. Lesson 2 is complete; next: lesson 3 (drugs: morphine and enkephalins).

### Lesson 3 — drugs and the synapse (lessons/drugs, id `drugs`, decided 2026-12-05)
User decisions (one question at a time, all recommended options): opens on the **see-through leg + spinal cord** of
lessons 1–2 (a pin pricks the shin, the pain fibre carries the message to the dorsal horn, a relay neuron crosses and
climbs to a small brain; an enkephalin interneuron beside the synapse); the synapses in **the same look as lesson 2's
synapse scene** (the pain fibre's button releasing substance P onto the relay neuron, the enkephalin button on the pain
button — axo-axonic — with opioid receptors; fewer Ca²⁺ channels open, less substance P); dependence **scripted over a
calendar of days, then a dose bench** (morphine or naloxone, chosen doses → substance P release, relay firing).
Planned phases: 1 the pain pathway; 2 the substance P synapse; 3 the enkephalin synapse (presynaptic inhibition);
4 morphine and heroin on the opioid receptors; 5 dependence: tolerance, less enkephalin, withdrawal (calendar);
6 the dose bench.

### Lesson 3, phase 1 — the pain pathway (built 2026-12-05, not committed)
Files: lessons/drugs/{timing.ts, painScene.tsx, painPanel.tsx, minis.tsx, index.ts}; `LegAndCord` exported from
nerve/reflex.tsx (the leg and cord standing still); `neuronMini` exported from nerve/minis.tsx. Phase `pain` (42 s;
steps prick 9, ascend 10, relay 11, control 12), one level `leg` (camera [-45,12,222]). A pin pricks the shin
(PRICK_AT), the pain fibre's impulses (one every 0.6 s, 14 s from the skin to the dorsal horn) pass the ganglion into
the cord; a relay neuron crosses and climbs to a small brain (self/anatomy brainGeometry) whose pain area lights
(brainAt); in `control` impulses come down the descending pathway from the brainstem and the enkephalin neuron lets
only one pain impulse in four through (relayed). A magnifier bubble beside the cord shows the dorsal horn (pain
button, relay neuron, enkephalin button). Panel "Pain pathway" (from `ascend`): two scrolling spike trains (pain fibre
entering the cord, relay neuron) + the pathway table (exam export, blank = roles). Elements: the leg/cord ones from
NERVE_ELEMENTS + pin, nociceptor, painfibre, dorsalhorn, relay, brain, enkneuron, descending. Tests
__tests__/drugs.test.ts.

### Lesson 3, phase 2 — the substance P synapse (built 2026-12-05, not committed)
Phase `substancep` (52 s; steps spstructure 11, sprelease 18, spbinding 12, spremoval 11) at level `spsynapse` (child
of `leg`, anchored at the dorsal horn HORN; the `dorsalhorn` element goes deeper to it). Lesson 2's SynapseScene got a
fourth kind `sp` (lessons/synapse/synapseScene.tsx: PAINBUTTON_COLOR #ffcc00, SP_COLOR #ff4d6d, SPR_COLOR #c58cff;
every molecule broken down by the enzyme, no reuptake transporter; words W_SP; labels per step), played through
`spTime` (drugs/timing.ts, maps onto lesson 2's excitatory time line like inhTime/nmjTime). Panel "Substance P
synapse" (spPanel.tsx): the button's AP and the relay neuron's EPSP + a table (exam export, blank = answers). Elements
painbutton, substancep, spreceptor, postsyn/enzyme (definitions rewritten for the relay neuron) + lesson 2's synapse
parts. `gated`, `Ending`, `Strip` exported from synapse/minis.tsx. Lesson 2's "every name drawn" test accepts the
drugs lesson's ids in synapseScene.tsx.

### Lesson 3, phase 3 — the enkephalin synapse (built 2026-12-05, not committed)
Phase `enkephalin` (49 s; steps enkstructure 10, enkrelease 11, enkca 14, enkless 14), same level `spsynapse` (renamed
"The synapse in the dorsal horn"; spScene.tsx switches to EnkSynapseScene from this phase on). Shared synapse timing got
a condition `Cond = Expt | "enk"` (LESS_VES [2,3] fuse, LESS_REC [1,3] open, Ca²⁺ channels ×0.35, one Ca²⁺ in three,
lessEpspMv = half), and SynapseScene props `cond` and `bare` (no caption, no step labels, the pre word moved right).
drugs/enkScene.tsx draws over it: the enkephalin button on the pain button's left flank (contact at y 11.6, normal from
domeR), its axon and impulse, two vesicles fusing, 12 enkephalin molecules (3 bind the opioid receptors, OPIOIDR_COLOR
#5e9cff), a signal of sparks to the Ca²⁺ channels, teal halos on them; captions + labels per step. Timing helpers in
drugs/timing.ts (enkTime, enkImpulseAt, enkFuseAt, enkOut, enkBindAt, enkSignalAt, enkDampAt). Panel "Enkephalin
synapse" (enkPanel.tsx): EPSP without (dashed) and with enkephalin + table; the substance P panel ends at this phase.
Elements enkbutton, enkephalin, opioidreceptor. Phase 4 (morphine/heroin) can reuse EnkButton with other molecules.

### Lesson 3, phase 4 — morphine and heroin (built 2026-12-05, not committed)
Choices made without asking (recommended defaults, reported): morphine injected, carried by the blood, binds the same
opioid receptors while the enkephalin button rests; one pain impulse replayed with the "enk" condition (less substance
P, half EPSP); heroin: the morphine wears off, then more heroin molecules arrive faster, shed their two acetyl groups
(becoming morphine) and bind. Phase `morphine` (52 s; steps drugarrive 10, drugbind 10, drugpain 16, heroin 16) at level
`spsynapse` (EnkSynapseScene with opioidTime = enkTime then morphTime). drugs/timing.ts: morphIn/morphBindAt/morphGone,
herIn/herShedAt/herBindAt, opioidBound/opioidSignalAt/opioidDampAt (both phases), morphineBrain/heroinBrain curves.
enkScene.tsx draws the drugs (MORPHINE_COLOR #c8ff5a ring of 5, ACETYL_COLOR grey groups) entering from the left (behind
the panel). Panel "Morphine and heroin" (drugPanel.tsx): drug in the brain after an injection (morphine, then heroin
drawn in its step) + a 3-column table enkephalin/morphine/heroin (exam export, blank = all answers). Elements morphine,
heroin.

### Lesson 3, phase 5 — dependence (built 2026-12-05, not committed)
Explanation as in the textbook (chosen without asking, reported): daily morphine → the enkephalin neurons make less and
less → bigger doses needed (tolerance) → dependence; stopped → no enkephalin, no morphine → much substance P (withdrawal).
Phase `dependence` (54 s; steps depfirst 10, depdays 14, depneed 12, depwithdraw 18) at level `spsynapse`. drugs/timing.ts:
dayAt (1 → 20 → 30, then 31…33), enkMade, doseOn, painFelt, depMolecules, depGone, depTime (rest, then one full pain
impulse in withdrawal), withdrawing (EnkSynapseScene passes cond null then). enkScene.tsx: the enkephalin button dims
and its vesicles go with enkMade, morphine molecules grow with the dose, a "Day N" word (red once stopped). Panel
"Dependence" (depPanel.tsx): an 11-column calendar (dose bars, ✕ once stopped, today outlined; mirrored in Arabic),
curves dose / enkephalin made / pain felt over the days, table of the words (exam export, blank = meanings).

### Lesson 3, phase 6 — the dose bench (built 2026-12-05, not committed) — lesson 3 complete
Choices made without asking (recommended defaults, reported): morphine 0–4 and naloxone 0–3 picked with segmented
buttons, Run plays one pain impulse on the dorsal-horn synapse, Keep adds to results; the lesson's own runs: no drug,
morphine 2, morphine 2 + naloxone 2. Phase `dosebench` (46 s; benchsetup 8, benchnone 12, benchmorph 13, benchnalox 13;
the student's runs play in benchnalox like the summation bench). Model drugs/dose.ts (competition: occM = m/(m+1+n/0.3),
Ca²⁺ open 1 − 0.8·occM, release = Ca², vesicles round(5·release) in the order 2,3,0,1,4, receptor-channels from
BINDERS, rate 0 when no receptor opens). Store doseState.ts (DOSE_BENCH "dosebenchrun", doseRunAt, subscribeRun =
clock + store + view). Shared synapse timing: Cond now also takes a Dose {ves, ca} (vesOn, recOn, caScale, condEpspMv;
"enk" is the dose {2,3}, 0.35). enkScene.tsx draws the run's morphine and naloxone (NALOXONE_COLOR #e040fb) and passes
the run's Dose as the synapse's cond; a student's run gets its own caption. Panel "Dose bench" (benchPanel.tsx, icon
bench): pickers, Run/Keep, readout bars (Ca²⁺, substance P, EPSP, 1 s of impulses, pain), results (exam export, blank =
what each run gives). Experiment "dosebench" in the Experiments menu. Driven by scratchpad bio86.mjs.

## 3AS — domain II, unit 1 «آليات تحويل الطاقة الضوئية إلى طاقة كيميائية كامنة» (photosynthesis, decided 2026-12-05)

All choices were the recommended ones. The user's course sheets were not sent yet: ask for them when a detail is unsure.

Three lessons:

1. **Chloroplast and pigments.**
   - Opens on a plant in sunlight → leaf cross-section (epidermis, palisade, spongy tissue, stomata) → palisade cell full of
     chloroplasts → one chloroplast cut open (envelope, stroma, grana, thylakoids, starch, DNA, ribosomes).
   - Pigments: extraction + paper chromatography as a scripted film (grind, filter, spot, bands rise: carotenes,
     xanthophylls, chlorophyll a, b; Rf values), then ONE bench: light through a prism onto the extract (absorption
     spectrum) or onto an alga with Engelmann's bacteria (action spectrum), the student picks colours, both spectra drawn.
   - Ends inside the thylakoid membrane: a photosystem (antenna → reaction centre, energy passed pigment to pigment) and
     one chlorophyll molecule (porphyrin ring with Mg, phytol tail).
2. **Light phase.**
   - Experiments first as scripted films, each leading to a part of the chain: Ruben ¹⁸O (O₂ comes from water) → Hill
     (isolated chloroplasts + acceptor, O₂ released, DCPIP turns colourless) → Jagendorf (thylakoids pH 4 → pH 8 make ATP
     in the dark). Then a Hill bench: light on/off, acceptor on/off, O₂ probe curve.
   - Full named chain in the thylakoid membrane: PSII (P680) + water splitting → plastoquinone → cytochrome b6f →
     plastocyanin → PSI (P700) → ferredoxin → NADP⁺ reductase, plus ATP synthase; electrons travel, H⁺ pile up in the
     lumen, Z scheme (redox potentials) fills in on the side panel.
3. **Dark phase.**
   - Scripted ¹⁴C: Calvin's flat "lollipop" flask of Chlorella, ¹⁴CO₂ injected, samples into hot alcohol after 2 s, 5 s,
     30 s, autoradiograms (APG first, then trioses, hexoses, RuBP). Then a bench: cut the light or the CO₂ at any moment,
     RuBP and APG curves (the classic exam graph), the cycle slows.
   - Calvin cycle in the stroma as carbon beads: 3 RuBP (C5) + 3 CO₂ → Rubisco (3D) → 6 APG (C3) → ATP + NADPH →
     6 triose-P; 1 leaves (glucose/starch), 5 rebuild 3 RuBP with ATP; carbon counts visible, cycle diagram on the panel.
   - Unit ends with the whole chloroplast: both phases running, ATP + NADPH into the stroma, ADP + NADP⁺ back; then out to
     the leaf (CO₂ in through stomata, O₂ out, starch grains growing) and the overall equation; summary diagram to exams.

Next unit after this: domain II unit 2, respiration and fermentation (reuses ATP synthase and the electron chain).

Style preview built 2026-12-05 (not committed): lesson `photo-style` in lessons/photo — plant → leaf section → chloroplast cut open → thylakoid membrane chain, and the Calvin cycle as carbon beads (child of the chloroplast). Waiting for the user's verdict on the look before phase 1.

### Lesson 1, phase 1 — where photosynthesis happens (built 2026-12-05, not committed)

Lesson `photo1` (lessons/photo1, "Photosynthesis: the chloroplast and its pigments"), phase `site` (49 s): plantlight (plant level: the clay potted plant, leaves lit, the cut square appears) → leafcut (leaf level: tissues lit in turn) → gasflow (CO₂ in / O₂ out through the stoma, water rising in the glass xylem) → palisadecell (new level `cell`: one big glass palisade cell like the user's reference — wall, membrane, vacuole, nucleus, 28 chloroplasts with grana seen through, mitochondria with cristae, vesicles, cytoskeleton threads; light from above). The scenes are the preview's models (lessons/photo) with lesson props (lit, square, gases, light); glass highlight goes through a uHi uniform (Pick's highlight). Shots: scratchpad bio92.mjs.

### Lesson 1, phase 2 — the chloroplast cut open (built 2026-12-05, not committed)

Phase `chloroplast` (46 s, new level `chloroplast` under `cell`, anchored on the front-wall chloroplast A_CELL_CHLORO; the chloroplast opens the cell from the leaf and itself from the cell): chloroopen (whole glass chloroplast, its front half lifts off and fades; inner labels only once open) → envelope (outer membrane, the space between, inner membrane lit in turn: cut rings with their own uHi material so even the dark space lights) → stromaparts (stroma, ribosomes 70S, cpDNA, starch, plastoglobules) → thylakoids (the front granum, then its discs spread apart (`Still` got a per-frame `move`) while the thylakoids are lit, then the lamellae). ChloroplastScene props: lit, open, explode (preview: none, already open).

### Lesson 1, phase 3 — separating the pigments (built 2026-12-05, not committed)

Phase `pigments` (54 s, new level `chroma` under `plant`, unit 1 cm; experiment "chromatography"): lessons/photo1/chroma.tsx, a lab bench film computed from the lesson time. grind (acetone poured into the mortar, pestle grinds leaves + sand, the liquid turns green) → filter (mortar tipped over the funnel on its stand, green liquid through the filter paper, drops into the beaker: crude extract) → spot (capillary dips in the beaker, four drops on the pencil starting line of the strip lying on the bench) → migrate (strip lifted and hung in the tube over petroleum ether + acetone, stopper on, the wet front climbs, bands come apart) → bands (strip taken out to the front, front marked; carotene, xanthophylls, chlorophyll a, chlorophyll b lit in turn; Rf 0.95/0.71/0.53/0.36 as drawn, no numbers shown). Minis in photo1/minis.tsx.

### Lesson 1, phase 4 — light and the pigments (built 2026-12-05, not committed)

Phase `spectrum` (52 s): level `spectrum` (optical bench under `plant`, 1 cm; lessons/photo1/spectrum.tsx) — prism (lamp + slit, white light, glass prism, fan of colours onto a white screen, violet lowest) → absorb (cuvette of crude extract moved into the beam: the screen darkens in violet-blue and red, the beam after it tinted) → curve (board draws the extract's absorption spectrum, then chl a / chl b / carotenoids dashed); level `engelmann` (microscope, 5 µm, under `spectrum`; engelmann.tsx) — Spirogyra filament (glass cells, spiral chloroplast ribbons, nuclei) over a light spread into a spectrum, 320 aerobic bacteria swim then gather (violet/blue and red) → action (board: bacteria counted per colour band over the absorption curve). Model in spectra.ts (Gaussian peaks: chl a 430/662, chl b 455/644, carotenoids 425/450/478; extract = mix; deterministic bacteria per light). Spectrum bench window (specPanel.tsx + specState.ts): Absorption (cuvette: solvent/extract/chl a/chl b/carotenoids, wavelength slider, Measure, Whole curve) and Engelmann (light: spectrum/white/red/green/blue, Light on, Count); exam table per colour band (absorbance, bacteria). Experiment "spectra".

### Lesson 1, phase 5 — pigments in the photosystems (built 2026-12-05, not committed) — lesson 1 done

Phase `photosys` (47 s), three new levels under `chloroplast` (thylakoid opens psmembrane, photosystem opens itself, reaction centre / chl a open the molecule): inmembrane (lessons/photo1/psmembrane.tsx, 1 nm: lipid heads, 7 photosystems as bead clusters, core + antenna, light falling) → antenna (photosystem.tsx: one photosystem, glass proteins (4 LHC, 2 inner antenna, core pair), pigments inside as plates/rods: chl a, chl b, xanthophylls in LHC, carotene in the core, reaction centre pair, primary acceptor; lit in turn) → transfer (photon hits an outer pigment, energy hops inward pigment to pigment (HOPS, each closer to the centre) to the pair) → centre (pair excited, electron to the primary acceptor) → molecule (chlorophyll.tsx, 1 Å, balls and sticks: porphyrin with ring V and its O, Mg held by 4 N, ester + phytol tail; CH3 → CHO turns chl a into chl b, the label follows). Breadcrumb (ui/Bars.tsx): five levels or more show only "…" and the last three.

### Lesson 2 — the light phase: decisions (2026-12-05)

Structure: each historic film, then its part of the chain (in the membrane), then the whole chain, then the end.
1. Ruben (1941): two flasks of Chlorella in the light side by side — H2(18)O + CO2 vs H2O + C(18)O2; heavy O atoms coloured, O2 bubbles read by a counter: only flask 1 gives (18)O2; results table to exams. Then: PSII splits water at the Mn cluster (2 H2O -> O2 + 4 H+ + 4 e-).
2. Hill (1937): stirred cell of isolated chloroplasts, CO2-free, oxygen probe (EXAO-style curve on a screen): dark flat, light flat, + Fe3+ (ferricyanide) O2 rises and Fe3+ -> Fe2+, light off flat. Hill bench: light on/off, add acceptor, add CO2, in any order, curve recorded, table to exams. Then: electrons PSII -> PQ -> b6f -> PC -> PSI -> Fd -> FNR -> NADP+ (the natural acceptor).
3. Jagendorf (1966): thylakoids soaked in the dark in pH 4 (H+ go in, coloured dots), moved to pH 8 + ADP + Pi (ATP made in the dark) and to pH 4 + ADP + Pi (control, none); zoom on one thylakoid: H+ out through ATP synthase -> ATP; table to exams. Then: H+ pumped into the lumen (water splitting, PQ/b6f), ATP synthase.
4. Whole chain running, the preview's bead-protein look (lessons/photo/thylakoid.tsx: beads + glass edge, lipid heads, dotted floor, moving electrons/H+/water/O2/NADPH, turning synthase head).
5. End: pull back to the chloroplast, ATP + NADPH pour into the stroma toward lesson 3; balance: 2 H2O + 2 NADP+ + 3 ADP + 3 Pi -> O2 + 2 NADPH,H+ + 3 ATP; the lesson end offers lesson 3.
Z scheme: side window synced with the 3D (P680 -> P680* -> pheophytin -> PQ -> b6f -> PC -> P700 -> P700* -> Fd -> FNR -> NADP+, energy upward; the electron dot moves with the membrane one, light jumps flash, current part lit); to exams as a picture with names or blank.
Non-cyclic flow only (no cyclic).

### Lesson 2, phase 1 — where the O2 comes from (built 2026-12-05, not committed)

Lesson `photo2` (lessons/photo2, "Photosynthesis: the light phase"), root = the open chloroplast (lesson 1's scene); lesson 1 now ends offering it (next). Phase `oxygen` (41 s): rubensetup → rubenrun → rubenresult at level `ruben` (ruben.tsx, 1 cm: two round flasks of Chlorella, drifting H2O/CO2 with 18O in magenta, a glowing lamp tube between, O2 rising through glass tubes to two counters on the outer sides reading 0.85 % / 0.20 % — Ruben's numbers; results window + exam table rubenPanel.tsx) → splitting at level `psii` under `membrane` (psii.tsx: PSII beads see-through with a window in the front lipid rows, antenna, water-splitting complex, P680 pair, acceptor, TyrZ, Mn4CaO5 cluster; 4 photons, each an electron out and one back from the cluster which charges up; two waters give O2 + 4 H+ to the lumen). Level `membrane` is for now the preview's free-running ThylakoidScene (to be replaced by the lesson-driven chain).

### Lesson 2, phase 2 — an acceptor for the electrons (built 2026-12-06, not committed)

Phase `acceptor` (45 s): hillsetup → hillrun → hillresult at level `hill` (hillScene.tsx, 1 cm: magnetic stirrer + cell of isolated chloroplasts without CO2, O2 probe, desk lamp, Fe3+ and hydrogen-carbonate syringes, laptop drawing the O2 curve; the run's 12 minutes time-lapsed; film: light at 2 min, Fe3+ at 5, dark at 9; the liquid yellow-green while Fe3+ is left, bubbles while O2 rises). Model hill.ts: O2 only with light AND Fe3+ left, one dose used up (plateau), CO2 no effect, no O2 used in the dark. Hill bench window (hillPanel.tsx + hillState.ts): Start, light on/off, + Fe3+, + CO2 clicked live at the run's minute, Keep → table of parts (light, Fe3+, CO2, O2 given off), to exams (blank O2 column). Then electronpath at level `membrane`, now the lesson-driven chain (chain.tsx, the preview's proteins exported from photo/thylakoid.tsx): one electron P680 → P680* (light) → pheophytin → PQ (carried) → b6f → PC (carried) → P700 → P700* (light) → Fd (carried) → FNR → NADP+ → NADPH; refill from water; after the step electrons keep flowing. Z scheme window (zscheme.tsx): 11 points with their potentials and their places in the membrane (zPoint), the electron moving on both together (tripAt), to the exam as a picture with names or blank.

### Lesson 2, phase 3 — the H+ gradient makes ATP (built 2026-12-06, not committed)

Phase `gradient` (45 s): jagsoak + jagtransfer at level `jagendorf` (jagendorf.tsx, a diagram, unit 0: three beakers coloured like universal indicator — pH 4 bath, pH 8 + ADP + Pi, pH 4 + ADP + Pi control — ☾ marks for the dark; 12 thylakoids drawn huge fill with H+ dots in the bath, half move to each beaker; at pH 8 the H+ leave, ADP + Pi are used up, ATP made, the meter fills; at pH 4 nothing; results window + exam table jagPanel.tsx) → jagzoom at level `synthase` under `membrane` (synthase.tsx: the preview's synthase centred, many H+ in the lumen, few in the stroma, H+ through the turning c ring, ADP + Pi → ATP at the head) → pumping at level `membrane` (chain.tsx: H+ pile up in the lumen from water and through b6f, lumenAt, then the synthase turns (turningAt), H+ out through it, ATP into the stroma; H+ have their own instanced mesh/Pick).

### Lesson 2, phase 4 — the whole light phase (built 2026-12-06, not committed)

Phase `whole` (30 s) at level `membrane`: together (16 s: everything running — water to PSII and O2 off into the lumen, electrons to NADP+, H+ pumped and out through the turning synthase, NADPH and ATP into the stroma — the parts lit in the chain's order) → zfollow (14 s: one electron, bigger and gold, makes the trip again among the others with its two light flashes; tripAt runs the same schedule from the zfollow start, so the Z window follows it).

### Lesson 2, phase 5 — what the light phase makes (built 2026-12-06, not committed) — lesson 2 done (3:03)

Phase `end` (22 s) at the root level `chloroplast` (lesson 1's chloroplast + stroma.tsx over it; GRANA and CHLORO_R exported from photo/chloroplast.tsx): pullback (light on the grana, water in and O2 out of the chloroplast, ATP and NADPH from the grana to a turning Calvin-cycle ring in the open stroma, ADP + Pi and NADP+ back) → balance (a board in front of the chloroplast writes 2 H2O + 2 NADP+ + 3 ADP + 3 Pi → (light) O2 + 2 NADPH,H+ + 3 ATP term by term, each in its molecule's colour; text sized to fit). The lesson ends offering lesson 3 (next: photo3, shown once it exists).
