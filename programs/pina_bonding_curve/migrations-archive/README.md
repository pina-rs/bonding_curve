# Migration archive

Historical records only. Nothing here is read by a build, a test, or the `pina` CLI, and nothing here should be edited. The active history is [`../migrations/`](../migrations/).

## `abi-0.21/`

The migration history written by Pina 0.25 and 0.26 (`abiVersion` `0.21`), kept byte for byte.

Pina 0.27 writes `abiVersion` `0.22`. The curve took a breaking reset rather than keep the old history: no deployed data needed to survive, and the pre-release policy in [`AGENTS.md`](../../../AGENTS.md) allows it. The active history is a new version-0 baseline created with the Pina 0.27.0 CLI.

| Path                | Contents                                           |
| ------------------- | -------------------------------------------------- |
| `manifest.json`     | Every schema and version up to the reset           |
| `publications.json` | The devnet publication receipt recorded by the CLI |
| `.lock`             | The CLI's empty lock file                          |

### What the reset changes on chain

The account, instruction, and event schemas in the new baseline are the same as the last ones in the archive, and every contract was already at version `0`. Two things still differ:

- The reserved `Migrate` instruction has a new wire format: it takes a list of accounts and an optional step limit.
- The curve graduates into an AMM whose own history was reset, so its `Pool` accounts carry schema version `0` instead of `1`.

The new history has no publication receipt, so the CLI cannot check a later build against what the receipt recorded. Do not upgrade the deployment named in the receipt in place: deploy a fresh program identity, or first confirm that nothing on it needs to be kept.
