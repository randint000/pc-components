# Levels of detail

| Tier | Intended use |
| --- | --- |
| LOD 0 | Maximum detail, including internals and tiny electronics |
| LOD 1 | Detailed external geometry for close-up renders |
| LOD 2 | Optimized geometry for games and real-time applications |

Use the same catalogue ID, scale, orientation and hardware variant across all three tiers. Each tier is a separate file. Use `LOD0`, `LOD1` and `LOD2` in filenames and list the available tiers on the catalogue entry.

- **LOD 0** keeps the hardware layers editable. Include the visible internals, small electronics, connector contacts and cooling details supported by the available references. Record approximations in the scene notes.
- **LOD 1** preserves the external silhouette, surface finish, lettering and visible details through vents and connectors. Remove the hidden assemblies and retain moving controls used in close-up shots.
- **LOD 2** uses fewer triangles and consolidated geometry. Preserve the silhouette, the mounting and connector positions, and any pivots required by the application. Export a GLB when a portable real-time file is useful. Report measured triangle counts and test the exported file.

Record triangle counts using the assembled asset and evaluated geometry, with untouched modifiers evaluated and studio geometry excluded. The scene and format determine the appropriate real-time budget. Existing catalogue files retain their current downloads until their tiers are made and verified.

## RTX 5090 Founders Edition · 0001

RTX 5090 Founders Edition is the first model with all three tiers. LOD 0 includes a compact central PCB, two daughterboards, a vapour chamber and independent cooler layers. Use frame 1 for the assembled card and frame 76 for the exploded view. LOD 1 keeps the visible fans, fins, trim and ports. LOD 2 keeps two independent fan pivots in the Blender and GLB files.

| Download | Geometry triangles |
| --- | ---: |
| [LOD 0 Blender](https://raw.githubusercontent.com/randint000/pc-components/main/Models/LOD/0001/0001%20RTX%205090%20Founders%20Edition%20-%20LOD0.blend) | 189,280 |
| [LOD 1 Blender](https://raw.githubusercontent.com/randint000/pc-components/main/Models/LOD/0001/0001%20RTX%205090%20Founders%20Edition%20-%20LOD1.blend) | 83,591 |
| [LOD 2 Blender](https://raw.githubusercontent.com/randint000/pc-components/main/Models/LOD/0001/0001%20RTX%205090%20Founders%20Edition%20-%20LOD2.blend) · [LOD 2 GLB](https://raw.githubusercontent.com/randint000/pc-components/main/Models/LOD/0001/0001%20RTX%205090%20Founders%20Edition%20-%20LOD2.glb) | 13,331 |

[File checksums](../Models/LOD/0001/SHA256SUMS.txt) · [Exploded view and PCB](../Previews/LOD/0001.jpg)

The model is a visual reconstruction. Fine traces, some small electronics and hidden cooling geometry are approximate. The comparison uses original project renders. [NVIDIA specifications](https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/) · [GamersNexus teardown photographs](https://gamersnexus.net/gpus/nvidia-geforce-rtx-5090-founders-edition-review-benchmarks-gaming-thermals-power)
