# Western Ghats visual direction

- Geometry: road and vehicle collision follow the existing shared road profile; layer distant ridges behind roadside vegetation without altering driving surfaces.
- Materials: muted, weathered asphalt and foliage; physically based maps use sRGB only for color and linear data for normals and roughness.
- Lighting: soft natural daylight, warm low sun and subdued night; haze separates distant terrain without obscuring the route. Retain one filmic tone-mapping pass.
- Camera: preserve readable chase and cockpit views, with the road horizon and vehicle grounded in frame.
- Composition: Indian Western Ghats cues, irregular vegetation and layered terrain; signs and buildings should support the route rather than repeat mechanically.
- Budgets: retain the existing distribution JavaScript budget. Streamed assets and GPU-memory limits require measurement on representative hardware before setting enforceable numbers; avoid presenting provisional targets as observed performance.
