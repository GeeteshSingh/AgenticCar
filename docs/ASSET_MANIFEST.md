# Asset manifest

| Asset | Source and author | License | Downloaded size | Delivered size | Processing |
| --- | --- | --- | ---: | ---: | --- |
| Asphalt 01 diffuse | [Poly Haven](https://polyhaven.com/a/asphalt_01); Charlotte Baglioni (photography), Dario Barresi (processing) | [CC0](https://polyhaven.com/license) | 739,513 bytes (1K JPEG) | 44,424 bytes | Resized to 512 × 512 and encoded WebP, quality 90. Color texture uses sRGB. |
| Asphalt 01 OpenGL normal | Same | CC0 | 1,237,059 bytes (1K JPEG) | 112,222 bytes | Resized to 512 × 512 and encoded WebP, quality 90. Linear data. |
| Asphalt 01 roughness | Same | CC0 | 344,964 bytes (1K JPEG) | 1,016 bytes | Resized to 512 × 512 and encoded WebP, quality 90. Linear data. |

Sizes are individual files. These maps are loaded only by the highway scene; the generated asphalt texture is the fallback while loading or if the color map fails. The vehicle asset is documented below.

| Asset | Source and author | License | Downloaded size | Delivered size | Processing |
| --- | --- | --- | ---: | ---: | --- |
| Muddy off-road 4×4 | [Innerscene SUV library entry](https://www.innerscene.com/tools/library/3d-parts/suv-dc972cab); publisher supplied by user, individual author unspecified | CC0 1.0, publisher-stated by user | 3,117,676 bytes | 3,352,260 bytes | Original PBR images and vertices retained; `scripts/prepare-suv.py` partitions the single mesh into a body and four wheel nodes. No compression added. Texture and model inspected; no obvious logos found. |
| Kloppenheim 06 HDRI, 1K | [Poly Haven](https://polyhaven.com/a/kloppenheim_06); author unspecified in supplied metadata | CC0 1.0, user-supplied provenance | 1,485,234 bytes | 1,485,234 bytes | Original 1024 × 512 Radiance RGBE file; used for Ghats reflections, not the visible sky. SHA-256: `e3f27189b1e8fdeeaa7aa1f4dc4aad54a4c4294870dc89ad23479d563e3a0f70`. |

| Asset | Source and author | License | Supplied size | Delivered size | Processing |
| --- | --- | --- | ---: | ---: | --- |
| Pachira aquatica 01, variant B | [Poly Haven Pachira Aquatica 01](https://polyhaven.com/a/pachira_aquatica_01); Rico Cilliers (modeling), Rob Tuytel (scanning) | CC0 1.0 | 5,140,245 bytes | 368,404 bytes | Selected 5,091-triangle variant, retained bark and leaf geometry, resized textures from 1K to 512 px and repacked as GLB. |
| Pachira distant card | Rendered from the supplied Pachira asset above | CC0-derived | — | 40,192 bytes | Transparent, cropped rendering used for distant instanced trees. |
| Grass clump C | [TerrainTale Plant Grass Clump C](https://terraintale.com/library/polyhaven-props/plant-grass-clump-c); Poly Haven | CC0 1.0 | 71,980 bytes | 171,904 bytes | 1,215-triangle GLB; embedded WebP maps converted to PNG/JPEG for loader compatibility, node transform baked at runtime for instancing. |

The supplied Pachira and Tree Small 02 archives match all publisher-listed component MD5 checksums (8/8 and 11/11 respectively). The grass GLB matches TerrainTale’s download by SHA-256 (`44ab889d3d6f552b8f5e633cd12268274df58b62ea139b5f1a8f56c985be1ebd`). [Tree Small 02](https://polyhaven.com/a/tree_small_02), by Rico Cilliers, is CC0 1.0 and remains in `assets-incoming/`; it is not integrated. Checksums verify file identity, not the independent legal status of third-party claims.

## User-supplied integration batch (pending license verification)

The following GLBs were supplied by the user into `assets-incoming/` and copied unmodified into `public/assets/` for local prototyping (`assets-incoming/` originals preserved). Verify source attribution and license terms before any public release or deployment.

- **Traffic (`public/assets/vehicles/traffic/`, ~18 MB total)**: `auto-rickshaw.glb`, `blue-hatchback-car.glb`, `classic-indian-sedan-car.glb`, `cream-hatchback-car.glb`, `indian-decorated-truck.glb`, `indian-state-transport-bus.glb`, `indian-tourist-bus.glb`, `minivan.glb`, `white-taxi-sedan.glb`.
- **Vegetation (`public/assets/vegetation/`, ~15 MB total)**: `bamboo-grove-cluster.glb`, `banana-plant-tree.glb`, `banyan-tree.glb`, `jungle-rainforest-tree.glb`, `plant_fern_b.glb`, `plant_grass_clump_c.glb`, `plant_grass_tall_large_a.glb`, `shrub_04.glb`, `tropical_tree.glb`.
- **Props & buildings (`public/assets/props/`, ~11 MB total)**: `cliff_face_02.glb`, `indian-bus-stand.glb`, `indian-tea-stall.glb`, `rocks_mossy_b_rock10.glb`, `steel-highway-guardrail.glb`, `traditional-kerala-house.glb`.
