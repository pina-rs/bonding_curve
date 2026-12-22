# Migration archive

Historical records only, and nothing here should be edited. The active history is [`../migrations/`](../migrations/).

No build or `pina` command reads these files. The devnet guard in `deploy:program` does: it reads every archived `manifest.json` to refuse an archived program id, and it stops if `abi-0.21/manifest.json` is missing. The guard's tests use temporary fake manifests, not these files. See [deploying](../../../docs/deploying.md#deploy).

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

The new history has no publication receipt, so the CLI cannot check a later build against what the receipt recorded. Do not reuse the devnet identity named in the receipt: `deploy:program devnet` refuses it. Devnet needs a [fresh program identity](../../../docs/deploying.md#program-identity).
