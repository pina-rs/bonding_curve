---
bonding_curve: breaking
---

# Update to Pina 0.27 and reset the schema history

The program, the Rust and CPI clients, the Surfpool tests and the development CLI now use Pina 0.27.0 and `pina_abi` 0.22.0. Programs that call the curve's CPI crate must pin `pina` to `=0.27.0`.

Pina 0.27 writes ABI 0.22 histories, so the curve starts a new one. This is a reset, not a migration. The old history is kept under `programs/pina_bonding_curve/migrations-archive/`, and account, instruction and event layouts are unchanged at schema version `0`.

- The generated `Migrate` builders take a list of accounts and an optional step limit, as Pina 0.27 defines the reserved instruction. The `launch` and `launchConfig` inputs are gone.
- The vendored AMM CPI crate and the AMM the curve graduates into move to the AMM's Pina 0.27 build, whose `Pool` accounts carry schema version `0`. Pools made by earlier AMM builds do not load.
