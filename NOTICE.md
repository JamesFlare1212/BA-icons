# Icon sources

The original 1,466 hand-drawn SVGs use the unit thumbnails, interface symbols, weapons,
ammunition and flags distributed in
[BA-ReCard assets](https://github.com/JohnJinHM/BA-ReCard/tree/7764fc33ab41790e36182222bbbb0372a6fbb242/public/assets).

The pinned `weapons/KH31P.png` contains corrupted pixel data. The drawing
for `WeaponKh31PIcon` follows the [last intact image in the parent revision](https://github.com/JohnJinHM/BA-ReCard/blob/b10428b5f3dfceef90b4bf4f57f5b01b57f32a1d/public/assets/weapons/KH31P.png).
The asset key and source inventory still refer to the pinned revision.

Search labels, aliases and in-game classifications also draw on the
[BA-ReCard unit, loadout and equipment tables](https://github.com/JohnJinHM/BA-ReCard/tree/7764fc33ab41790e36182222bbbb0372a6fbb242/public/data/tables).
They describe the illustrated subjects and may differ from the current game balance.

The six unit icons added in 2.1.0 use the standard label textures from
Broken Arrow 1.5.0.2 (Steam build 27569374). Under
`Assets/Resources_moved/Images/Labels/`, the source folders are
`DLC3` for BARS and Chaborz, `DLC4` for CRRC and Tomahawk Strike, and
`Icons` for the EST and USMC officers. The revision and source hashes in
`icons.json` describe the original BA-ReCard snapshot.

Game version metadata and icon bindings are derived from the
[BA-Units archive](https://github.com/JamesFlare1212/BA-Units) and its
per-build asset catalogs. Version parsing and fallback rules were adapted
from BA-Units 1.3.0 and 1.4.1 under the upstream MIT license below.
The source catalog digests and Steam build and manifest IDs are
recorded in `metadata/versions.json`. Per-version source image digests in
`metadata/history.json` identify the references for historical drawings.
Historical drawings use the archived references. Where only edge rendering changed, the historical variants refine the existing vector masters. The review tool reads local BA-Units assets. The three drawings for
`WeaponTowM41AeroIcon` reference the default and outline TOW_M41_AERO
textures from the public test build 27097349. No client images are bundled.

AI agents draw the Outline and Compact variants individually and review
each pair against the source at high magnification and at display sizes.
References include the line art and silhouettes in Broken Arrow 1.5.0.2,
the pinned BA-ReCard assets and the reviewed Solid drawings. When line
art is missing or depicts a different model, the matching silhouette
guides the drawing. Fine strokes and cutouts are adjusted for legibility.
Both variants use a single color, including for flags.

When several weapon or ammunition models use the same game artwork,
the model entries in `icons.json` under `copies` reuse all three reviewed
drawings. Each entry has its own component name and model metadata.

Broken Arrow, its maps, unit names, designs, images and other game
materials belong to their respective rights holders. The following
license applies to the upstream BA-ReCard and BA-Units projects and
does not relicense the game materials.

## Upstream MIT License

Copyright (c) 2026 Starfall

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
