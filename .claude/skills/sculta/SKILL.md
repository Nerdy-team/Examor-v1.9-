---
name: sculta
description: Generate 3D objects (.glb) for Examor's Labs, lessons and exam pictures with Sculta, the headless modelling engine installed as a dev tool. Use when a 3D prop, part, apparatus or machine piece should be modelled as a mesh file instead of built in three.js code, or when the user asks to generate or make a 3D object or model.
---

# Sculta in Examor

Sculta (`sculta-3d`, devDependency, GPL-3.0) turns a short `Sculta-Pipe` script into
watertight meshes. It is a **build tool only**: never import it from `app/`; the app loads
the `.glb` files it writes (those are ours to ship).

## Where things go

| What | Where |
|---|---|
| Model scripts | `sculta/models/<name>.sculta` (one object or small assembly per file) |
| Built meshes (shipped) | `public/models/sculta/<name>.glb` (served at `/models/sculta/<name>.glb`) |
| 4-view previews (not committed) | `sculta/previews/<name>.png` |

Build: `npm run models:sculta` (all) or `npm run models:sculta -- <name>` (one).
It runs `sculta eval --strict --scene`, so every named part goes into the GLB as its own
mesh with its material, and a mesh that is not watertight fails the build.

After a build, **look at the preview PNG** (Read tool) before telling the user it is done.

## Language

Full reference: `node_modules/sculta-3d/SKILL.md`, or `npx sculta spec` (short) and
`npx sculta spec --topic deform|curves|uv|remesh|scene`. Example: `sculta/models/test-tube-rack.sculta`.

When the `sculta` MCP server is connected (`.mcp.json`), use its `eval` tool to iterate
(`out: ["sculta/previews/x.png"]` returns the picture inline), then save the final script
to `sculta/models/` and run the npm build so the source is kept. The server may only write
inside `sculta/` and `public/models/`.

## Conventions and gotchas

- Units are metres and Sculta is **Z-up**; the GLB comes out Y-up for three.js. Model at real
  size (a test tube is ~0.12 m tall) and scale in the scene if needed.
- Name the parts that the app will want to find, colour or animate (`rack`, `tubes`, `lid`);
  prefix helpers with `_` so they stay out of the file. Mesh names in the GLB = part names.
- Comprehensions only take `range(...)`: `for s in [-1, 1]` fails; use `(2 * i - 1) for i in range(2)`.
- `add(_listVariable)` fails with "expected mesh"; use `add(mesh, at=[(x,y,z), ...])` for copies.
- Overlap joined solids slightly; make cutters taller than what they cut.
- `bevel` widths are clamped to the edge geometry (a WARN, not an error); keep them small.
- Glass: `mat("glass", transmission=0.9, ior=1.5, alpha=0.35, roughness=0.05)` gives a
  `MeshPhysicalMaterial` in three.js.
- Loading in R3F: `const { scene } = useGLTF("/models/sculta/<name>.glb")` (drei), then
  `<primitive object={scene.clone()} />` per copy. For lesson dioramas follow
  `app/_lessons/player/diorama/PERFORMANCE.md` (keep vertex counts low: use `segs=` and `decimate`).
