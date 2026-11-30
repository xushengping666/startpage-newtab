# Material Color Utilities

- Source: https://github.com/material-foundation/material-color-utilities
- Package: `@material/material-color-utilities@0.4.0`
- License: Apache-2.0 (see `LICENSE`)

`monet.js` is a browser bundle exposing `window.MCU`, generated from the upstream npm package. It provides HCT, quantization, scoring, dynamic schemes and Material color roles used by the Monet/Dynamic Color feature.

We do not vendor a modified algorithm: `app.js` calls upstream `Hct`, `QuantizerCelebi`, `Score`, and `SchemeTonalSpot` / `SchemeVibrant` directly.
