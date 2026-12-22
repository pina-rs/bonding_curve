// `deploy:program` must refuse a bad devnet target before it reads any keypair
// setting. These tests run the script text from `devenv.nix` offline, against
// temporary fake manifests, with `pina` replaced by a stub that records its
// arguments.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import test from "node:test";

const ARCHIVED = "A".repeat(32);
const FRESH = "B".repeat(32);
const OTHER = "C".repeat(32);
const PROJECT = "programs/pina_bonding_curve";
const KEYS = {
	PINA_CURVE_PROGRAM_KEYPAIR: "/nonexistent/program.json",
	PINA_CURVE_UPGRADE_AUTHORITY: "/nonexistent/authority.json",
	PINA_CURVE_DEPLOY_KEYPAIR: "/nonexistent/payer.json",
};

/** @returns {string} the `deploy:program` script, unescaped from Nix. */
function deployScript() {
	const match = /"deploy:program"\.exec = ''\n([\s\S]*?)\n {4}'';/.exec(
		readFileSync("devenv.nix", "utf8"),
	);
	assert.ok(match?.[1], "deploy:program not found in devenv.nix");
	const script = match[1].replaceAll("''${", "${");
	assert.ok(!script.includes("''"), "unhandled Nix escape in deploy:program");
	return script;
}

/** @param {string} programId */
function manifest(programId) {
	return JSON.stringify({ programId });
}

/**
 * Run the script in a temporary checkout. A `null` file is left out.
 *
 * @param {string[]} args
 * @param {{
 *   active?: string | null;
 *   declared?: string;
 *   archived?: string | null;
 *   otherArchived?: string;
 *   env?: Record<string, string>;
 * }} [options]
 * @returns {{ status: number | null; stderr: string; pina: string[] | null }}
 */
function deploy(args, options = {}) {
	const {
		active = manifest(FRESH),
		declared = FRESH,
		archived = manifest(ARCHIVED),
		otherArchived,
		env = KEYS,
	} = options;
	const root = mkdtempSync(join(tmpdir(), "deploy-guard-"));
	try {
		const project = join(root, PROJECT);
		const bin = join(root, "bin");
		const record = join(root, "pina-args");
		mkdirSync(join(project, "src"), { recursive: true });
		mkdirSync(join(project, "migrations"));
		mkdirSync(bin);
		writeFileSync(
			join(project, "src/lib.rs"),
			`declare_id!("${declared}");\n`,
		);
		if (active !== null) {
			writeFileSync(join(project, "migrations/manifest.json"), active);
		}
		if (archived !== null) {
			const directory = join(project, "migrations-archive/abi-0.21");
			mkdirSync(directory, { recursive: true });
			writeFileSync(join(directory, "manifest.json"), archived);
		}
		if (otherArchived !== undefined) {
			const directory = join(project, "migrations-archive/abi-0.20");
			mkdirSync(directory, { recursive: true });
			writeFileSync(join(directory, "manifest.json"), otherArchived);
		}
		writeFileSync(
			join(bin, "pina"),
			'#!/bin/sh\nprintf "%s\\n" "$@" > "$PINA_STUB_RECORD"\n',
		);
		chmodSync(join(bin, "pina"), 0o755);

		const result = spawnSync(
			"bash",
			[
				// Without `--norc`, a bash on piped stdin can source system startup
				// files that replace `PATH` and lose the stub.
				"--norc",
				"--noprofile",
				"-c",
				deployScript(),
				"deploy:program",
				...args,
			],
			{
				cwd: root,
				encoding: "utf8",
				env: {
					...env,
					PATH: `${bin}${delimiter}${process.env.PATH}`,
					PINA_STUB_RECORD: record,
				},
			},
		);
		return {
			status: result.status,
			stderr: result.stderr,
			pina: existsSync(record)
				? readFileSync(record, "utf8").trimEnd().split("\n")
				: null,
		};
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
}

/** @param {string} cluster */
function pinaArgs(cluster) {
	return [
		"deploy",
		"--project",
		PROJECT,
		"--build",
		"--cluster",
		cluster,
		"--program-keypair",
		KEYS.PINA_CURVE_PROGRAM_KEYPAIR,
		"--upgrade-authority",
		KEYS.PINA_CURVE_UPGRADE_AUTHORITY,
		"--payer",
		KEYS.PINA_CURVE_DEPLOY_KEYPAIR,
	];
}

test("devnet refuses an archived identity before reading credentials", () => {
	const result = deploy(["devnet"], {
		active: manifest(ARCHIVED),
		declared: ARCHIVED,
		env: {},
	});

	assert.equal(result.status, 1);
	assert.match(result.stderr, /is an archived program id/);
	assert.doesNotMatch(result.stderr, /PINA_CURVE_/);
	assert.equal(result.pina, null);
});

test("devnet accepts a fresh identity and only then asks for keypairs", () => {
	const unset = deploy(["devnet"], { env: {} });
	assert.notEqual(unset.status, 0);
	assert.match(unset.stderr, /set PINA_CURVE_PROGRAM_KEYPAIR/);
	assert.equal(unset.pina, null);

	const set = deploy(["devnet"]);
	assert.equal(set.status, 0, set.stderr);
	assert.deepEqual(set.pina, pinaArgs("devnet"));
});

test("mainnet-beta keeps its flags and is not identity checked", () => {
	const flags = ["--allow-mainnet", "--rehearse"];
	const result = deploy(["mainnet-beta", ...flags], {
		active: manifest(ARCHIVED),
		declared: ARCHIVED,
	});

	assert.equal(result.status, 0, result.stderr);
	assert.deepEqual(result.pina, [...pinaArgs("mainnet-beta"), ...flags]);
});

test("cluster aliases and URLs are refused without being echoed", () => {
	for (
		const cluster of [
			"d",
			"dev",
			"Devnet",
			"mainnet",
			"m",
			"localnet",
			"https://api.devnet.solana.com",
		]
	) {
		const result = deploy([cluster]);

		assert.equal(result.status, 1, cluster);
		assert.match(result.stderr, /exactly devnet or mainnet-beta/);
		assert.doesNotMatch(result.stderr, /https:/);
		assert.equal(result.pina, null, cluster);
	}
});

test("extra flags cannot retarget a checked deployment", () => {
	for (
		const flags of [
			["--cluster", "devnet"],
			["--cluster=devnet"],
			["--env", "devnet"],
			["--env=devnet"],
			["--project", "elsewhere"],
			["--project=elsewhere"],
			["-p", "elsewhere"],
			["-pelsewhere"],
			["--program", "elsewhere.so"],
			["--program=elsewhere.so"],
			["--remote-command", "elsewhere"],
			["--remote-command=elsewhere"],
		]
	) {
		for (const cluster of ["devnet", "mainnet-beta"]) {
			const result = deploy([cluster, ...flags]);

			assert.equal(result.status, 1, `${cluster} ${flags.join(" ")}`);
			assert.match(result.stderr, /would override the checked target/);
			assert.equal(result.pina, null);
		}
	}
});

test("devnet refuses an identity from any archive", () => {
	const result = deploy(["devnet"], {
		active: manifest(OTHER),
		declared: OTHER,
		otherArchived: manifest(OTHER),
		env: {},
	});

	assert.equal(result.status, 1);
	assert.match(result.stderr, /is an archived program id/);
	assert.equal(result.pina, null);
});

test("devnet fails closed when the identity cannot be established", () => {
	const cases = {
		"source and manifest disagree": { declared: ARCHIVED },
		"missing active manifest": { active: null },
		"malformed active manifest": { active: "{" },
		"active manifest without an id": { active: "{}" },
		"missing archive": { archived: null },
		"missing abi-0.21 manifest beside another archive": {
			archived: null,
			otherArchived: manifest(OTHER),
		},
		"malformed archived manifest": { archived: "{" },
		"archived manifest without an id": { archived: "{}" },
	};
	for (const [name, options] of Object.entries(cases)) {
		const result = deploy(["devnet"], { ...options, env: {} });

		assert.equal(result.status, 1, name);
		assert.match(result.stderr, /refusing devnet/, name);
		assert.equal(result.pina, null, name);
	}
});
