# Team Livery Kit

**Live app:** https://oblivionspeak.github.io/team-livery-kit/

Define a team's visual identity once — palette, stripe/split/block motifs, number
roundel, sponsor slots — and export a consistent livery **base** for every car in
the fleet. Built for running one design language across a multi-class grid (e.g.
an endurance league) without rebuilding it from scratch per car.

Everything runs in your browser. Nothing is uploaded.

## What it is (and honestly isn't)

iRacing custom paints are flat template images (usually 2048×2048) that wrap onto
each car via that car's **UV map** — and every car's UV layout is different. There
is no public, per-car UV data to map a design onto automatically; doing it properly
is the 3D-template problem that dedicated tools don't solve either.

So Team Livery Kit is deliberately a **design-system tool**, not a fake per-car
mapper. It gives you:

- A reusable **brand kit** (`design.json`, schema `team-livery-kit/design@1`) — your
  palette and motif rules in one shareable file.
- A live **flat template-space** render, Trading Paints ready.
- A **batch export** of that base at each iRacing template size, plus the kit JSON,
  zipped.

The intended workflow: build the identity here → export the base → **finish
placement per car** in [Clearcoat](https://oblivionspeak.github.io/clearcoat/) or the
official iRacing template, where the car's real geometry is in front of you. Pair the
motifs with patterns from [SimTex Pro](https://oblivionspeak.github.io/simtex-pro/).

## Using it

1. Set your **palette** (base / secondary / accent / metal).
2. Stack **motif layers** — stripes (angle/width/offset), splits, blocks, gradients —
   each bound to a palette color, reorderable, with opacity.
3. Add the **number roundel** and **sponsor** text slots.
4. Pick an export size and hit **Export PNG**, or **Export all sizes (.zip)** for the
   whole set. **Save kit (.json)** captures the design to reload or share.

Your work autosaves to the browser (localStorage).

## Development

No build step — plain ES modules. Serve `docs/` with any static server, or open
`docs/index.html`. Pure logic lives in `docs/js/lib/` and is covered by a
dependency-free Node harness:

```bash
node docs/tests/run-tests.mjs
```

Covers color math, motif geometry (stripe/split/block/roundel), design
serialization round-trips, the renderer (via a mock 2D context), and the ZIP/CRC32
writer.

## License

MIT.
