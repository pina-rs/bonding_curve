---
pina_bonding_curve_client_typescript: major
---

# Update Pina to 0.26.0 and the vendored AMM to 0.2.2 (breaking for CPI callers)

Track Pina 0.26.0 across the program, clients, CLI and Surfpool tests, and regenerate every checked-in client with its CLI. The vendored `pina_amm` CPI crate is re-imported from `pina-rs/amm` v0.2.2 (`0a7dcf8f`), which moves it onto Pina 0.26 without changing the AMM instruction or account interface. Pina 0.26 upgrades the Pinocchio suite to 0.12, defaults `pina_test` to Transaction v1, and switches the entrypoints to the SIMD-0449 account-pointer table, so the Surfpool harness now enables that feature and uses `surfpool-sdk` 1.9.0.

**Breaking:** the published `pina_bonding_curve_cpi` crate's instruction builders take `pina` account views in their public signatures, so callers must move to Pina 0.26 together with this release; mixing it with Pina 0.25 resolves two incompatible `pina` versions. The on-chain instruction and account layouts are unchanged. The regenerated TypeScript codec module also adds bounded-bytes helpers.
