# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.0](https://github.com/pina-rs/bonding_curve/releases/tag/v0.4.0) (2026-12-22)

Grouped release for `bonding_curve`.

### Breaking changes

#### Update Pina to 0.26.1 and remove unused TypeScript codecs

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #46](https://github.com/pina-rs/bonding_curve/pull/46)

Pin `pina` and the Surfpool harness's `pina_test` to `=0.26.1`. The development shell now uses the matching Pina CLI for client generation. The program's account layouts and instruction formats are unchanged.

The generated TypeScript client no longer exports unused helpers such as `getPinaPodBoundedStringEncoder` and `getPinaPodBoundedStringDecoder` from `pinaPodCodecs.ts`. Use `getLaunchDecoder()` to decode launch accounts. For standalone strings, use a codec that preserves the original UTF-8 byte limit and rejects strings that do not round-trip through UTF-8, including strings with lone surrogates.

#### Update to Pina 0.27 and reset the schema history

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #48](https://github.com/pina-rs/bonding_curve/pull/48)

The program, the Rust and CPI clients, the Surfpool tests and the development CLI now use Pina 0.27.0 and `pina_abi` 0.22.0. Programs that call the curve's CPI crate must pin `pina` to `=0.27.0`.

Pina 0.27 writes ABI 0.22 histories, so the curve starts a new one. This is a reset, not a migration. The old history is kept under `programs/pina_bonding_curve/migrations-archive/`, and account, instruction and event layouts are unchanged at schema version `0`.

- The generated `Migrate` builders take a list of accounts and an optional step limit, as Pina 0.27 defines the reserved instruction. The `launch` and `launchConfig` inputs are gone.
- The vendored AMM CPI crate and the AMM the curve graduates into move to the AMM's Pina 0.27 build, whose `Pool` accounts carry schema version `0`. Pools made by earlier AMM builds do not load.

## [0.3.0](https://github.com/pina-rs/bonding_curve/releases/tag/v0.3.0) (2026-12-06)

Grouped release for `bonding_curve`.

### Breaking changes

#### Update Pina to 0.26.0 and the vendored AMM to 0.2.2

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #42](https://github.com/pina-rs/bonding_curve/pull/42)

Track Pina 0.26.0 across the program, clients, CLI and Surfpool tests, and regenerate every checked-in client with its CLI. The vendored `pina_amm` CPI crate is re-imported from `pina-rs/amm` v0.2.2 (`0a7dcf8f`), which moves it onto Pina 0.26 without changing the AMM instruction or account interface. Pina 0.26 upgrades the Pinocchio suite to 0.12, defaults `pina_test` to Transaction v1, and switches the entrypoints to the SIMD-0449 account-pointer table, so the Surfpool harness now enables that feature and uses `surfpool-sdk` 1.9.0.

**Breaking:** the published `pina_bonding_curve_cpi` crate's instruction builders take `pina` account views in their public signatures, and the workspace pins `pina` to `=0.26.0`. Callers must use `pina = "=0.26.0"` with this release; mixing it with Pina 0.25 resolves two incompatible `pina` versions. The on-chain instruction and account layouts are unchanged. The regenerated TypeScript codec module also adds bounded-bytes helpers.

## [0.2.2](https://github.com/pina-rs/bonding_curve/releases/tag/v0.2.2) (2026-11-27)

Grouped release for `bonding_curve`.

### Fixes

- **Update Pina AMM to 0.2.1 and regenerate CPI docs.** Regenerate `pina_bonding_curve_cpi` with `pina` CLI 0.25.1, adding program-level doc comments to `PINA_BONDING_CURVE_ID` with no wire or public API changes. The vendored `pina_amm` CPI crate is re-imported against `pina-rs/amm` v0.2.1 (`0ca40de5`) on `pina` 0.25, dropping the duplicate `pina 0.23.0` dependency from `Cargo.lock` so the deployed program binary shrinks by 48 bytes (`116,240 -> 116,192 B`) and `graduate` drops 16.84% in compute units (`68,581 -> 57,032 CU`). No API or source changes occur in the Rust, TypeScript, or Dart clients or the CLI.
  _Packages:_ 🟢 _pina_bonding_curve_cpi_
  _Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #39](https://github.com/pina-rs/bonding_curve/pull/39)

## [0.2.1](https://github.com/pina-rs/bonding_curve/releases/tag/v0.2.1) (2026-11-27)

Grouped release for `bonding_curve`.

### Fixes

- **Update Pina to 0.25.1.** Track the Pina 0.25.1 release so the program, CPI crate, clients, CLI and Surfpool tests build against the current framework. 0.25.1 removes the binary-size and compute-unit regressions 0.25.0 introduced for shared account structs and optional mutable accounts. The performance workflow records the compute-unit and binary-size effect against the pull request's base.
  _Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #36](https://github.com/pina-rs/bonding_curve/pull/36)

## [0.2.0](https://github.com/pina-rs/bonding_curve/releases/tag/v0.2.0) (2026-11-06)

Grouped release for `bonding_curve`.

### Breaking changes

#### Require accepted creator handovers

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #30](https://github.com/pina-rs/bonding_curve/pull/30)

`SetLaunchCreator` adds a required `new_creator_signer` account matching the requested creator. Both creators sign, preventing handovers to deterministic graduation accounts that cannot accept them. Reject the base mint as a successor and reject launch creation when a nonzero LP recipient aliases that mint. The CLI adds `--new-creator-keypair`.

#### Assign canonical mint roles before trading

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #31](https://github.com/pina-rs/bonding_curve/pull/31)

Launch creation requires the base mint to sort after the quote mint by address bytes. Since a base mint has one launch PDA, each accepted launch now uniquely identifies the AMM's unordered pair and tier; reciprocal launches fail before minting supply or accepting trades. The CLI generates compatible mint keys automatically and checks existing mint addresses. Graduation uses the established quote-as-token-0 invariant directly, removing its two-way mint-role selection.

#### Reject unrepresentable migration thresholds

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #29](https://github.com/pina-rs/bonding_curve/pull/29)

Configuration creation rejects a migration threshold when flooring its derived price would raise less quote than requested. Curve designs previously accepted with an inexact threshold must choose an exactly representable amount. Every accepted threshold equals the quote used to derive migration supply and complete a full buy.

Track the actual quote still required through each segment instead of maintaining a second accumulated total. A partial segment must consume the exact remaining amount before the configuration is accepted.

#### Require explicit trade output limits

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #27](https://github.com/pina-rs/bonding_curve/pull/27)

CLI buys require `--minimum-base-out` and sales require `--minimum-quote-out`, both nonzero. Remove `--slippage-bps`: simulation events from the selected RPC are advisory and never determine the signed floor. Display the exact minimum before signing and in the result.

#### Harden graduation payouts and creator handover

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #9](https://github.com/pina-rs/bonding_curve/pull/9)

- A partner who launches under their own configuration no longer bricks graduation: when the launch creator and the partner are the same address, the creator and partner LP shares are paid as one transfer to that address's LP token account instead of naming the same writable account twice, which the runtime rejects.
- `SetLaunchCreator` rejects the default address, which could otherwise hold creator rights that can never sign, leaving fees and the vested allocation unclaimable forever.
- `Graduate` asserts the launch's price equals the configuration's migration price before seeding the pool, turning any future state drift into a failed transaction instead of a mispriced pool.

#### Creator-handover events and a dust sweep

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #10](https://github.com/pina-rs/bonding_curve/pull/10)

- `SetLaunchCreator` emits `LaunchCreatorChanged` with the previous and new creator, so indexers follow creator-rights changes without polling accounts.
- A new permissionless `SweepQuoteDust` instruction splits quote that arrived in a launch's quote vault above its accounting — a donation or a mis-sent transfer — into the creator's and partner's fee balances by the configuration's `creator_fee_share`. The reserve and accrued fees are never touched, and it works in every launch status. Emits `DustSwept`.
- Clients, IDL, and ABI layout regenerated for the new instruction and events.

#### Move the program to its mainnet identity and graduate into the mainnet AMM

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #18](https://github.com/pina-rs/bonding_curve/pull/18)

The program id is now `Curve1GqpqznjxpJzH313L9CRhAehHaikb4SJMFQeBvP`, so every PDA moves with it: the AMM authority that graduation tiers must restrict pool creation to is now `HUjATWLMQR85P71zHVoHgbRPTY7xx4gEdyDg7EMin7XX`. `pina migrations create` rebound the unpublished migration history to the new id; `publications.json` still has no receipts.

Graduation now calls the Pina AMM at `pAMMzVPRwtrxQs2CjLTUUpfCAp9XdvVmwwVhpAuCobi`. `amm.rev` pins the AMM commit that carries that identity, and `vendor/pina_amm` is re-imported from its IDL. The CPI, Rust, TypeScript, and Dart clients are regenerated with both ids, and `addresses.rs`, the docs, the website, and the tests name the new addresses.

The deployed binary now embeds a `security.txt` through `solana-security-txt` 1.1.3, only under `bpf-entrypoint`. It names the project, the private advisory form as contact, `SECURITY.md` as policy, and the source repository.

#### Reject the launch itself as its creator

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #16](https://github.com/pina-rs/bonding_curve/pull/16)

`SetLaunchCreator` now fails with the new append-only error `LaunchAsCreator` (24) when `new_creator` is the launch's own address. The launch PDA can never sign, so its creator fees and vested allocation would be unclaimable, and with a nonzero `creator_lp_share` its LP payout targets the launch's own LP token account. `Graduate` then names that writable account twice, which Pina rejects as `DuplicateMutableAccount`, so no account list could graduate the launch and every trader's quote would stay locked in a completed launch. The Surfpool suite covers the rejection, and `docs/instructions.md` now lists error codes 22 to 24.

### Features

#### Client journeys and a performance gate

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #11](https://github.com/pina-rs/bonding_curve/pull/11)

- Every instruction now has one ordered journey on a live Surfnet through the generated Rust client (`every_instruction_runs_in_one_journey`) and through the generated TypeScript client (`typescript_client_runs_every_instruction`), which the Rust side drives with funded fixtures — the restricted AMM tier, both mints, and every derived address — and then checks the resulting on-chain state, so the TypeScript client's wire format is proven end to end against the deployed program beside the pinned AMM. The TypeScript journey asserts its PDA helpers reproduce the Rust-derived addresses before sending anything.
- The journeys' keypairs are seeded, so identical binaries measure identical compute units.
- A `performance` workflow benchmarks the pull request against its base (each side against its own `amm.rev`): deployed binary size plus every instruction's compute units (median of three journey runs), posted as one consolidated PR comment. The policy fails the check on any binary-size increase or a compute-unit regression above 2%, unless the pull request carries `performance-approved`. `scripts/benchmark.ts` and `scripts/compare-benchmarks.ts` run the same pipeline locally.
- `docs/performance.md` documents the pipeline and the policy.

### Fixes

- **Update Pina to 0.24.0.** Track the Pina 0.24.0 release so the program, CPI crate, clients, CLI and Surfpool tests build against the current framework.
  _Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #32](https://github.com/pina-rs/bonding_curve/pull/32)
- **Trim the deployed program and trade compute.** Stops repricing configuration work on every trade: stored curves are trusted instead of revalidated, the 256-bit division is compiled once, trades copy only the pricing fields out of a configuration, and signer seeds are built through one shared helper. The deployed binary shrinks by about 11 KB and buys and sells get about 830 and 760 compute units cheaper. No account, instruction, event, or wire format changes.
  _Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #15](https://github.com/pina-rs/bonding_curve/pull/15)
- **Keep RPC simulations unsigned.** The CLI constructs simulation transactions with zero signatures and a placeholder blockhash. Only the send path fetches a recent blockhash and signs, preventing an RPC from broadcasting a quote or preview transaction.
  _Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #25](https://github.com/pina-rs/bonding_curve/pull/25)
#### Patch audited dependencies and document compression reachability

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #28](https://github.com/pina-rs/bonding_curve/pull/28)

Upgrade the CLI and separate Surfpool test workspace's transitive `zstd-sys` dependency to 2.1.2. Record three API-specific advisory exceptions for the SDK's required zstd 0.13 / zstd-safe 7 versions, with the exact unaffected RPC decoder path and disabled seekable feature documented in the security guide. All other advisory checks remain enforced.

Update the website's Zod and Undici dependencies to patched releases. Miniflare's exact Undici pin receives a version-specific override on the same 7.x line; the other updates stay within their existing parent ranges. No JavaScript advisory is suppressed.

## [0.1.0](https://github.com/pina-rs/bonding_curve/releases/tag/v0.1.0) (2026-10-08)

Grouped release for `bonding_curve`.

### Features

#### Launch the Pina Bonding Curve program, clients, and CLI

_Owner:_ [@ifiokjr](https://github.com/ifiokjr) · _Review:_ [PR #1](https://github.com/pina-rs/bonding_curve/pull/1)

The first release of the Pina Bonding Curve: self-serve launchpads built with Pina 0.23 that graduate into the Pina AMM.

- **Program** (`CurveqeE6jzkyHQMcWaGENzd7jrd8m9R1u4dZ17GnSa9`): immutable partner configurations with up to 16 concentrated-liquidity curve segments in Q64.64 square-root prices, fixed-supply launches that revoke the mint authority, buys and sells with a linearly decaying anti-sniping fee split between creator and partner, completion at the derived migration price with partial fills, permissionless graduation into a Pina AMM tier restricted to the curve's AMM authority PDA (price-continuous seeding, migration fee, LP payout or burn, surplus base burn), vested creator allocations, and fee claims. A buy costs about 8,400 compute units.
- **`pina_bonding_curve_client`**, **`pina_bonding_curve_cpi`**, **`@pina-rs/bonding-curve`**, and **`pina_bonding_curve`** (Dart): generated from the program IDL with the version-0 migration baseline.
- **`pina_bonding_curve_cli`**: the `pina-curve` binary, which designs curves offline, previews configurations by simulation, quotes trades by simulation, applies slippage limits, and wraps SOL for wrapped-SOL launches.

The Pina AMM dependency is pinned in `amm.rev` and vendored as a generated CPI crate. Unit and property tests cover the curve math and rounding; an end-to-end Surfpool suite deploys the curve beside the pinned AMM, drives every instruction through the generated Rust client and the CLI, and enforces compute-unit ceilings.
