# PC Components development

The [1.0.0 release](https://github.com/randint000/pc-components/releases/tag/v1.0.0) ships a Blender library and an independent Cardroom viewer. [Inventory.csv](Inventory.csv) is the source of truth for IDs, groups, dimensions in millimetres, reference basis and paths. Keep existing IDs stable because the viewer saves favourites and the last placement by ID.

## Files and formats

- `Models/` holds one standalone Blender scene per component. `Previews/` holds 1,095 JPEGs and 11 motherboard PNGs. There are no Git LFS pointers.
- `Desk/catalog.py` copies previews and builds the offline catalogue. `Desk/convert.py` loads the graphics collections in Blender and preserves movable rotors. `Desk/motherboards.py` bakes evaluated motherboard meshes, text and transforms. The viewer loads one compressed JavaScript mesh at a time from `cards/` and keeps the previous model during placement.
- `Desk/game.js`, `cards.js`, `room.js`, `ui.js`, `room.css` and `Play.html` implement the workbench. `Cardroom.cs` hosts it in WebView2. The launcher allows user-initiated links to this repository's raw Blender files. If you fork the project, update the URL in the launcher, UI and catalogue generator together.
- `outputs/`, test profiles and local dependency folders are ignored. Build in a clean checkout to avoid packaging stale files.

## Build from source

Tested with Blender 5.3.1, Python 3.12, Node.js with npm, and 64-bit Windows. Run in PowerShell at the repository root with Blender on PATH. The Blender conversions use Blender's Python and NumPy. The standalone Python audit requires NumPy and Pillow.

```powershell
npm.cmd ci --prefix Desk
py -3.12 Desk/catalog.py
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P Desk/convert.py --
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P Desk/motherboards.py
node Desk/bundle.cjs
```

Open `outputs/Cardroom/Play.html` to run the browser build. The GPU converter accepts IDs or inclusive ranges after `--`. It skips existing outputs unless the environment variable `FORCE_CARDS` is set. The motherboard converter rebuilds all boards.

The Windows launcher uses the .NET Framework 4.x 64-bit compiler and the Microsoft.Web.WebView2 NuGet package, version 1.0.4370.26. With the NuGet CLI available, run the following from the same directory.

```powershell
nuget install Microsoft.Web.WebView2 -Version 1.0.4370.26 -OutputDirectory .\work\sdk -NonInteractive
```

The build script also accepts the global package cache at `$HOME\.nuget\packages\microsoft.web.webview2\1.0.4370.26`. If the package is already there, skip installation. Run `.\Desk\win.ps1` to build `outputs/Cardroom/Cardroom.exe` and copy the runtime libraries and notices.

## Validate and package

The interaction tests use Playwright with locally installed Chrome on Windows. The browser check captures screenshots in `Desk/tests`. Run these steps after building.

```powershell
py -3.12 -m pip install numpy pillow playwright
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P Desk/check_blends.py
py -3.12 Desk/audit.py
py -3.12 Desk/playtest.py
py -3.12 Desk/check.py
.\outputs\Cardroom\Cardroom.exe --smoke
py -3.12 Desk/package_models.py
py -3.12 Desk/pack.py
```

Check `Desk/tests/smoke2.txt` for startup and inspection logs. The model packager regenerates the family indexes and `Models/SHA256SUMS` and verifies each archived model. The viewer packager checks both asset counts and the integrity of the ZIP. Publish both ZIPs from `outputs/` together with their SHA-256 digests.

## Version 1.0.0 checks

Blender loaded 1,106 files. The viewer audit validated all 1,106 payloads and previews, totalling 69,639,451 triangles and 920 animated rotors across 707 models. Rebuilding IDs 1, 930, 1011 and 1015 produced byte-identical viewer payloads. Windows launch and inspection passed. Browser tests covered catalogue filters, favourites, placement, rotation, zoom, flipping, fans, inspection, cancellation, saved state, lighting, clearing the desk, a small window and the P5Q3 Deluxe Blender link.

The source references include 216 related or uncertain entries and two original approximations. Checks verify structure and representative interactions. Visual accuracy has not been independently confirmed for every product. Contributions should identify the model ID, cite a specific reference and include a preview or screenshot of the change. See [CREDITS.md](CREDITS.md) for attribution.

## RTX 5090 detail tiers

The LOD files live under Models/LOD/0001. The base catalogue link and 1.0.0 viewer use the existing Cardroom model. The GLB is a standalone real-time asset. Blender reimport verified 13,331 triangles, three meshes and two independent fan pivots. See the [LOD standard](docs/LOD.md) for triangle counts and downloads.

Generate the three tiers from the detailed Blender model with this command.

    blender --background --factory-startup --python-exit-code 1 --python Desk/make_lods.py -- "Models/LOD/0001/0001 RTX 5090 Founders Edition - LOD0.blend" "outputs/RTX 5090 tiers"

Check the generated files before copying changes into Models/LOD/0001 and regenerate SHA256SUMS.txt for the four model files.
