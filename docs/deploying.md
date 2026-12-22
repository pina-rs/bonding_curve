# Deploying

This is the runbook for deploying the program and preparing the Pina AMM tier its launches graduate into. Every release upgrades devnet automatically (see [Devnet on every release](#devnet-on-every-release)). Every other deployment, including the first deployment anywhere and every mainnet deployment, is a manual, deliberate step: no other script, hook, or CI job deploys.

## Keys

| Key               | Purpose                                        | Where it lives                                                                           |
| ----------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Program keypair   | The program's address, the `declare_id!` value | Offline backup; locally at `target/deploy/pina_bonding_curve-keypair.json` (git-ignored) |
| Upgrade authority | Upgrades the program                           | A hardware wallet or multisig                                                            |
| Fee payer         | Pays deployment rent and fees                  | Any funded wallet                                                                        |

Never commit a keypair. `pina keys show` compares the local keypair with `declare_id!` in `programs/pina_bonding_curve/src/lib.rs`. Unlike the AMM, the curve's upgrade authority has no other powers: there are no admin instructions.

## Program identity

**Do not authorize a devnet deployment of `Curve1GqpqznjxpJzH313L9CRhAehHaikb4SJMFQeBvP`.** That identity has a devnet publication receipt from schema ABI 0.21, now kept in [`migrations-archive`](../programs/pina_bonding_curve/migrations-archive/README.md). The active ABI 0.22 history has no receipt for it, so Pina cannot check an upgrade against what is deployed there. Devnet needs a fresh identity.

Before anyone authorizes a devnet deployment, all of these must be true:

1. The operator holds a new program keypair, stored outside the repository.
2. `declare_id!` and the active `migrations/manifest.json` both carry its public key.
3. The generated clients and every hand-written copy of the old address are updated, reviewed, and merged.
4. The AMM authority PDA is derived from the new address, and the devnet [tier](#the-amm-tier) is restricted to it.
5. The authorization names the new program address and the cluster.

```sh
pina keys new --path programs/pina_bonding_curve --keypair ~/secure/pina_bonding_curve-devnet-keypair.json
pina migrations create --project programs/pina_bonding_curve
devenv shell generate:clients
git grep Curve1GqpqznjxpJzH313L9CRhAehHaikb4SJMFQeBvP   # copies to review by hand
```

Do not pass `--force` to `pina keys new`: it replaces an existing keypair, which may be the only copy of an upgradeable program's address key.

## Deploy

The curve calls the Pina AMM during graduation, so deploy against a cluster where the AMM at `pAMMzVPRwtrxQs2CjLTUUpfCAp9XdvVmwwVhpAuCobi` is live.

```sh
export PINA_CURVE_PROGRAM_KEYPAIR=~/secure/pina_bonding_curve-devnet-keypair.json # the fresh identity
export PINA_CURVE_UPGRADE_AUTHORITY=~/secure/upgrade-authority.json
export PINA_CURVE_DEPLOY_KEYPAIR=~/.config/solana/id.json

devenv shell deploy:program devnet
devenv shell deploy:program mainnet-beta --allow-mainnet
```

Set `PINA_CURVE_PROGRAM_KEYPAIR` to the keypair for the address the checkout declares.

Before it reads any keypair setting, `deploy:program` checks its target offline:

- The cluster must be exactly `devnet` or `mainnet-beta`. Aliases and RPC URLs are refused.
- Extra flags cannot include `--cluster`, `--env`, `--project`, `-p`, `--program`, or `--remote-command`, with or without `=`. They would retarget the deployment, swap the artifact built from this project, or replace the deploy command.
- On devnet, `declare_id!` must match the active manifest, and that address must not appear in any archived manifest. A missing or unreadable file also stops the deployment, and `migrations-archive/abi-0.21/manifest.json` must exist even when other archives do.

The guard does not check the program identity for `mainnet-beta`, and running `pina deploy` yourself skips it.

`deploy:program` wraps `pina deploy --build`, which builds the artifact, prints the complete plan, asks for confirmation, and **records the migration publication** in `programs/pina_bonding_curve/migrations/publications.json`. Commit that file after every deployment: it freezes the schema versions now live on chain, so a later change to an account layout must ship a migration instead of silently rewriting history. Never deploy with `solana program deploy` directly.

If a deployment fails after it started, rerun the same command: it reconciles the pending receipt it left behind.

Before upgrading a live deployment, rehearse it against recent traffic:

```sh
devenv shell deploy:program mainnet-beta --allow-mainnet --rehearse
```

## Devnet on every release

Merging a release pull request dispatches `deploy-devnet.yml` on the new `v*` tag. The job runs `deploy:program:upgrade devnet --yes`, which builds the tagged program and upgrades the devnet deployment through `pina deploy --upgrade-only`. It then runs `pina migrations check` and opens a `chore(release): record the v{version} devnet publication` pull request with the new receipt. Merge that pull request to commit the receipt. A run that fails is retried from the Actions tab or with `gh workflow run deploy-devnet.yml --ref v{version} --field tag=v{version}`. Runs queue one at a time, and only the newest `v*` tag deploys: a queued or retried older tag is skipped, so devnet never moves backwards. A retry updates the open receipt pull request instead of opening another.

The job upgrades by the declared program ID and never holds the program keypair, which also controls `Curve1GqpqznjxpJzH313L9CRhAehHaikb4SJMFQeBvP` on mainnet. Its one key is a devnet-only keypair that is both the devnet upgrade authority and the fee payer, so a leak can reach nothing beyond devnet. The first devnet deployment, and every mainnet deployment, stays manual.

A maintainer sets this up once:

1. Create a devnet-only keypair, and use it for nothing else:

   ```sh
   solana-keygen new --no-bip39-passphrase --outfile ~/secure/devnet-ci-authority.json
   ```

2. Hand it the devnet upgrade authority, signing with the current authority:

   ```sh
   solana program set-upgrade-authority Curve1GqpqznjxpJzH313L9CRhAehHaikb4SJMFQeBvP -u devnet \
     --upgrade-authority ~/secure/upgrade-authority.json \
     --new-upgrade-authority ~/secure/devnet-ci-authority.json
   ```

3. Fund it: an upgrade temporarily holds the program's size in a rent-exempt buffer, about 1 SOL for this program, so keep a few SOL on it.

   ```sh
   solana transfer -u devnet --allow-unfunded-recipient "$(solana-keygen pubkey ~/secure/devnet-ci-authority.json)" 5
   ```

4. Create a `devnet` environment in the repository settings, restrict it to tags matching `v*`, and store the keypair file's contents as its `DEVNET_DEPLOY_KEYPAIR` secret:

   ```sh
   gh secret set DEVNET_DEPLOY_KEYPAIR --env devnet --repo pina-rs/bonding_curve < ~/secure/devnet-ci-authority.json
   ```

## The AMM tier

Every configuration names a Pina AMM fee tier restricted to the curve's AMM authority PDA. Only the AMM's upgrade authority can create tiers, so whoever operates the AMM deployment creates one (or a few, with different fee levels) for the curve:

```sh
# The curve's AMM authority: PDA [b"amm_authority"] under the curve program.
pina-amm -u mainnet -k ~/secure/amm-upgrade-authority.json \
  config create --index 100 --trade-fee-rate 2500 --protocol-fee-rate 160000 \
  --creator-fee-rate 5000 --pool-creator-authority <CURVE_AMM_AUTHORITY> \
  --authority <TIER_MULTISIG>
```

The PDA is deterministic. Derive `<CURVE_AMM_AUTHORITY>` from the address you are deploying, with a client generated for that address (`findAmmAuthorityPda()` in TypeScript) or with the Solana CLI:

```sh
solana find-program-derived-address <PROGRAM_ID> string:amm_authority
```

A deployment with a different program id has a different PDA.

The tier's trade, protocol, and creator fee rates become every graduated pool's fees. Partners then pass the tier's address (printed by `pina-amm config show --index 100`) as `--amm-config`, and `CreateConfig` rejects any tier that is not restricted to the curve.

## Your first launchpad

With the program deployed and a tier available, create a configuration (see [launchpads.md](launchpads.md)) and launch a test token on devnet:

```sh
pina-curve -u devnet config create --index 0 --quote-mint So11111111111111111111111111111111111111112 \
  --amm-config <AMM_TIER> --terms terms.json
pina-curve -u devnet launch create --config <CONFIG>
pina-curve -u devnet buy --base-mint <MINT> --quote-amount 100000000 --minimum-base-out <MINIMUM_BASE_UNITS>
pina-curve -u devnet launch show --base-mint <MINT>
```

## Verify

```sh
pina-curve -u mainnet config show --config <CONFIG>
pina build --verify     # deterministic build to compare with the deployed bytes
```

## Running your own deployment

Nothing in the program is tied to this repository's deployment. To run a separate instance, generate a new identity with `pina keys new`, run `pina migrations create --project programs/pina_bonding_curve` to rebind the migration history to the new address, regenerate the clients, and deploy. The AMM program id is fixed in the vendored CPI crate, which `generate:clients` imports with `pina import --program-id`. To graduate into your own AMM deployment, change that id in `devenv.nix`, point `PINA_AMM_SOURCE` at your AMM checkout, run `devenv shell fetch:amm` and `devenv shell generate:clients`, and create the restricted tier in your AMM.
