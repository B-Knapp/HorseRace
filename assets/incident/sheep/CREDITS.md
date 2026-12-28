# Incident flock models

Nine flock members alternate three breeds (three each). All three models are local GLB files, CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/).

- `blackface.glb`: tevy **Sheep**, source and license: https://tevy.dev/models/sheep — original LOD1 https://tevy.dev/models/sheep/v1/lod1.glb . Original 6,000 triangles, 29-joint mesh and idle/graze/trot/walk clips retained. Converted Meshopt compression and Basis KTX2 textures to ordinary local GLB/JPEG for no additional runtime decoders; source maps 1K colour, 512 normal, 256 roughness.
- `white.glb`: Mint **White Sheep**, source and license https://mint.gg/free-3d-models/white-sheep — original https://mint.gg/free-3d-models/download/white-sheep.glb . Original static 19,756 triangles (Mint Modeler AI-generated). HorseRace version decimated to 6,200 triangles, UV/material retained, added 10-joint skeletal rig from measured leg/neck geometry and custom deterministic trot.
- `valais.glb`: Mint **Valais Blacknose Sheep**, source and license https://mint.gg/free-3d-models/valais-blacknose-sheep — original https://mint.gg/free-3d-models/download/valais-blacknose-sheep.glb . Original static 19,630 triangles (Mint Modeler AI-generated); same adaptation to 6,199 triangles and custom articulation.

Static Mint donors were modified to make them animate rather than requiring paid/limited animation downloads. No animal source files, poses, or runtime model loads require a third-party account or paid license.
