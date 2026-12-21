# PC Components

Explore **1,106 editable Blender models** on a virtual workbench. The collection includes 1,095 graphics models, with 85 partner designs from EVGA, MSI, ASUS, Sapphire and others, plus 11 ASUS LGA775 motherboards.

| What you want | Download |
| --- | --- |
| One component | [Browse the catalogue by family](catalogue/README.md) or [search the inventory](Inventory.csv) |
| Every Blender model and preview | [PC-Components-Blender.zip](https://github.com/randint000/pc-components/releases/download/v1.0.0/PC-Components-Blender.zip) |
| Cardroom with all models ready to inspect | [Cardroom-Windows.zip](https://github.com/randint000/pc-components/releases/download/v1.0.0/Cardroom-Windows.zip) |
| Check either ZIP | [SHA256SUMS.txt](https://github.com/randint000/pc-components/releases/download/v1.0.0/SHA256SUMS.txt) |

![An EVGA graphics card on the Cardroom desk](docs/desk.jpg)

## Inspect a component

1. Extract the whole viewer ZIP. On 64-bit Windows, launch **Cardroom.exe** with the Microsoft Edge WebView2 Runtime installed. You can also open **Play.html** in Chrome or Edge with WebGL 2 enabled.
2. Press **C** to open the catalogue. Search by name, brand or ID, pick a model and click to place it on the desk.
3. Drag to slide the model, right-drag to turn it and scroll to zoom. Press **Space** to pick it up and rotate it freely. **F** flips it. **S** spins supported fans.
4. Select **Download .blend** to open the editable file from GitHub. Browsing and inspecting the full collection works offline. Only the download link needs the internet.

[All controls](docs/Controls.txt) · [Partner editions](catalogue/15.md) · [Motherboards](catalogue/16.md)

| Find a model | Inspect the details |
| --- | --- |
| ![Cardroom catalogue with a search box and favourite buttons](docs/library.jpg) | ![ASUS P5Q3 Deluxe in inspection mode](docs/board.jpg) |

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

The RTX 5090 Founders Edition is the first model available in all three tiers. The release ZIPs above are the 1.0.0 snapshots. Download the new files from the current catalogue. [LOD standard and downloads](docs/LOD.md)

## Reuse and contribute

- [MIT](LICENSE) covers the original viewer code, tools and documentation.
- [CC BY 4.0](licenses/CC-BY-4.0.txt) covers original model geometry, previews and renders. See [credits, attribution and third-party rights](CREDITS.md) for the scope. Manufacturer trademarks and third-party reference images are excluded.
- [Build the viewer and run checks](dev.md). If you spot an inaccurate part, [open an issue](https://github.com/randint000/pc-components/issues) with the catalogue ID, the detail to change and a reference link.
