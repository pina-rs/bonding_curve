---
bonding_curve: user
---

# Start fresh launches on the Pina 0.27 build

## User impact

Use clients from this release with a fresh deployment, and create new launches and pools. This release is not a supported upgrade for a deployment made by an earlier one, and pools made by the earlier Pina AMM cannot be read by the new one.

If you call the curve from your own Rust program, pin `pina` to `=0.27.0`. This replaces the earlier advice to pin `=0.26.1`.

If you build the reserved `Migrate` instruction yourself, pass the accounts to migrate as a list in `accounts`.
