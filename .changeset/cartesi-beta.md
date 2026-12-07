---
"@deroll/wallet": patch
"@deroll/create-app": patch
"@deroll/decoder": patch
---

follow the Cartesi beta stack (rollups-node 2.0.0-beta.1, rollups-contracts 3.0.0-beta.1, machine emulator 0.23.0): move every `@cartesi/*` dependency from its alpha to its beta release.

- `@deroll/wallet`: `@cartesi/rollup` 1.0.0-beta.1 (peer) and `@cartesi/codec` 1.0.0-beta.1. The contracts were redeployed, so the portal addresses the wallet recognizes deposits from have changed, and `@cartesi/codec` now declares Node `^22.12 || ^24 || >=26`.
- `@deroll/create-app`: scaffolded applications depend on the `beta` tag of `@cartesi/rollup`, and the Dockerfile installs machine-guest-tools 0.18.1.
- `@deroll/decoder`: `@cartesi/client` 2.0.0-beta.1 and `@cartesi/codec` 1.0.0-beta.1. The re-exported records are unchanged.
