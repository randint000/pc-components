# PC Components

**[Download Cardroom 1.1.1 for Windows](https://github.com/randint000/pc-components/releases/download/v1.1.1/Cardroom-Windows.zip)** to inspect 1,167 components offline. The viewer includes 1,095 graphics models and 72 Intel LGA775 and LGA1156 motherboards. The RTX 5090 Founders Edition opens with three selectable detail levels.

Cardroom 1.1.1 fixes rear connector clipping and other component overlaps across the 72 motherboards. The 11 editable motherboard downloads and their previews also include the fixes.

The editable library contains 1,106 Blender models, including 11 of the motherboards. The other 61 boards are available in the viewer.

| What you want | Download |
| --- | --- |
| One component | [Browse the catalogue by family](catalogue/README.md) or [search the inventory](Inventory.csv) |
| Blender library snapshot (1.0.0) | [PC-Components-Blender.zip](https://github.com/randint000/pc-components/releases/download/v1.0.0/PC-Components-Blender.zip) |
| Cardroom 1.1.1 with all 1,167 components | [Cardroom-Windows.zip](https://github.com/randint000/pc-components/releases/download/v1.1.1/Cardroom-Windows.zip) |
| Check a ZIP | [Viewer checksum](https://github.com/randint000/pc-components/releases/download/v1.1.1/SHA256SUMS.txt) · [Blender library checksum](https://github.com/randint000/pc-components/releases/download/v1.0.0/SHA256SUMS.txt) |

![An EVGA graphics card on the Cardroom desk](docs/desk.jpg)

## Inspect a component

1. Extract the whole viewer ZIP. On 64-bit Windows, launch **Cardroom.exe** with the Microsoft Edge WebView2 Runtime installed. You can also open **Play.html** in Chrome or Edge with WebGL 2 enabled.
2. Press **C** to open the catalogue. Search by name, brand or ID, pick a model and click to place it on the desk.
3. Drag to slide the model, right-drag to turn it and scroll to zoom. Press **Space** to pick it up and rotate it freely. **F** flips it. **S** spins supported fans.
4. Press **G** to float the component in the studio. Use **B** to pause the hover, **T** to rotate and **A / D** to move the light.
5. Sort the catalogue by full or light detail or filter by LOD. Change the level under the model name to compare meshes in place.
6. Where available, select **Download .blend** to open the editable file from GitHub. Browsing and inspecting the full collection works offline. Only the download link needs the internet.

[All controls](docs/Controls.txt) · [Partner editions](catalogue/15.md) · [Motherboards](catalogue/16.md)

| Find a model | Inspect the details |
| --- | --- |
| ![Cardroom catalogue with LOD filters](docs/catalogue-1.1.png) | ![ASUS P7P55D LE in Float](docs/motherboard-1.1.png) |

## Open a model in Blender

Open any `.blend` directly in Blender. The collection was checked in Blender 5.3.1. The Blender ZIP contains individual scenes, previews, the inventory, a catalogue and [per-file SHA-256 checksums](Models/SHA256SUMS). The viewer ships its own converted meshes, so you can use either download independently.

These are visual reconstructions. Some models share geometry, and some entries represent chips, mobile modules or compute assemblies. Check the reference column before relying on a particular detail. Dimensions and finishes are approximate. Motherboard dimensions describe the PCB. Use manufacturer drawings for fit or clearance decisions.

## Levels of detail

The library uses three tiers for components with dedicated detail variants.

| Tier | Intended use |
| --- | --- |
| LOD 0 | Maximum detail, including internals and tiny electronics |
| LOD 1 | Detailed external geometry for close-up renders |
| LOD 2 | Optimized geometry for games and real-time applications |

Cardroom 1.1 includes the RTX 5090 Founders Edition at all three tiers. Every motherboard has full and light viewer meshes. Single-mesh models appear under Original. The Blender ZIP remains the 1.0.0 snapshot. Download the new 5090 files separately. [LOD standard and downloads](docs/LOD.md)

## Reuse and contribute

- [MIT](LICENSE) covers the original viewer code, tools and documentation.
- [CC BY 4.0](licenses/CC-BY-4.0.txt) covers original model geometry, previews and renders. See [credits, attribution and third-party rights](CREDITS.md) for the scope. Manufacturer trademarks and third-party reference images are excluded.
- [Build the viewer and run checks](dev.md). A clean build uses the editable library. To retain the extra viewer meshes, extract the Cardroom 1.1.1 folder into `outputs/` before rebuilding. If you spot an inaccurate part, [open an issue](https://github.com/randint000/pc-components/issues) with the catalogue ID, the detail to change and a reference link.
