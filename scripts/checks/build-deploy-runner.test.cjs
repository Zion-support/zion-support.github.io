"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { format } = require("node:util");

const source = fs.readFileSync(process.env.RUNNER_UNDER_TEST || path.join(__dirname, "build-deploy-runner.cjs"), "utf8");
const retryDelayMs = 15_000;
const commandTimeoutMs = 1_200_000;

// Execute the real CLI source with isolated filesystem, subprocess, timer and
// process dependencies. No build, deployment, network call or real wait occurs.
async function exercise(options = {}) {
  const commands = [];
  const waits = [];
  const output = [];
  const errors = [];
  let state;
  let builds = 0;
  let rejected;
  let failedOutput = false;
  const fakeProcess = {
    env: { PATH: "/fixture/bin", ...(options.noToken ? {} : { GITHUB_TOKEN: "fixture-token" }), ...options.env },
    exitCode: 0,
    chdir() {},
    stdout: {
      write(text) {
        if (options.outputFailure && !failedOutput) {
          failedOutput = true;
          throw new Error("stdout fixture failure");
        }
        output.push(text);
      },
    },
    exit(code) {
      fakeProcess.exitCode = code;
      const error = new Error("fixture process exit");
      error.syntheticExit = true;
      throw error;
    },
  };
  const childProcess = {
    execSync(command, settings) {
      commands.push({ command, settings });
      if (command === "npm run build") {
        builds++;
        if (builds <= (options.buildFailures || 0)) {
          throw new Error("build fixture failure");
        }
        return "built";
      }
      if (command === "node scripts/checks/build-and-verify.cjs") {
        if (options.verifyFailure) {
          throw new Error("verify fixture failure");
        }
        return options.verifyOutput ?? "verified local static export";
      }
      assert.equal(command, "node scripts/deploy-gh-pages-contents.cjs");
      if (options.deployFailure) {
        throw new Error("deploy fixture failure");
      }
      return "deployed";
    },
  };
  const fakeFs = {
    mkdirSync() {},
    writeFileSync(filename, text) {
      assert.equal(filename, path.resolve(__dirname, "../../automation/reports/build-deploy-runner-latest.json"));
      state = JSON.parse(text);
    },
  };
  const context = {
    process: fakeProcess,
    console: {
      log(...args) { fakeProcess.stdout.write(format(...args) + "\n"); },
      error(...args) { errors.push(format(...args)); },
    },
    require(name) {
      if (name === "child_process") {
        return childProcess;
      }
      if (name === "fs") {
        return fakeFs;
      }
      assert.ok(name === "path" || name === "util");
      return require(name);
    },
    setTimeout(resolve, delay) {
      waits.push(delay);
      if (options.timerFailure) {
        throw new Error("timer fixture failure");
      }
      resolve();
    },
  };
  Object.assign(context, { ["__dirname"]: __dirname });
  try {
    await vm.runInNewContext(source, context, { filename: "build-deploy-runner.cjs" });
  } catch (error) {
    if (!error.syntheticExit) {
      rejected = error;
    }
  }
  return { code: fakeProcess.exitCode, commands, waits, output: output.join(""), errors, state, rejected };
}

test("build, verify and deployment succeed in order with the existing command budget", () =>
  exercise().then(result => {
    assert.equal(result.code, 0);
    assert.equal(result.rejected, undefined);
    assert.deepEqual(result.commands.map(item => item.command), [
      "npm run build", "node scripts/checks/build-and-verify.cjs", "node scripts/deploy-gh-pages-contents.cjs",
    ]);
    assert.equal(result.state.buildOk, true);
    assert.equal(result.state.verifyOk, true);
    assert.equal(result.state.deployOk, true);
    for (const { settings } of result.commands) {
      assert.equal(settings.timeout, commandTimeoutMs);
      assert.equal(settings.cwd, path.resolve(__dirname, "../.."));
      assert.equal(settings.env.CI, "1");
      assert.equal(settings.env.NEXT_TELEMETRY_DISABLED, "1");
    }
    assert.doesNotMatch(result.output + JSON.stringify(result.state), /fixture-token/);
  }));

test("missing token retains a successful local build and explicitly skips deployment", () =>
  exercise({ noToken: true }).then(result => {
    assert.equal(result.code, 0);
    assert.equal(result.commands.length, 2);
    assert.equal(result.state.tokenPresent, false);
    assert.equal(result.state.deployOk, false);
    assert.match(result.output, /deploy skipped: missing GITHUB_TOKEN/);
  }));

test("GH_TOKEN remains an accepted deployment credential source", () =>
  exercise({ noToken: true, env: { GH_TOKEN: "fixture-alias" } }).then(result => {
    assert.equal(result.code, 0);
    assert.equal(result.state.tokenPresent, true);
    assert.equal(result.state.deployOk, true);
    assert.doesNotMatch(result.output + JSON.stringify(result.state), /fixture-alias/);
  }));

test("the first build failure retries once after the unchanged delay", () =>
  exercise({ buildFailures: 1 }).then(result => {
    assert.equal(result.code, 0);
    assert.deepEqual(result.waits, [retryDelayMs]);
    assert.equal(result.commands.filter(item => item.command === "npm run build").length, 2);
    assert.equal(result.state.deployOk, true);
    assert.deepEqual(result.state.errors, ["build-attempt-1: build fixture failure"]);
  }));

test("two failed builds stop before verification or deployment", () =>
  exercise({ buildFailures: 2 }).then(result => {
    assert.equal(result.code, 1);
    assert.equal(result.commands.length, 2);
    assert.equal(result.state.buildOk, false);
    assert.equal(result.state.verifyOk, false);
    assert.equal(result.state.deployOk, false);
    assert.equal(result.state.errors.length, 2);
  }));

test("a verification command error stops deployment and fails the runner", () =>
  exercise({ verifyFailure: true }).then(result => {
    assert.equal(result.code, 1);
    assert.equal(result.commands.length, 2);
    assert.equal(result.state.buildOk, true);
    assert.equal(result.state.verifyOk, false);
    assert.deepEqual(result.state.errors, ["verify: verify fixture failure"]);
  }));

test("verification without the required success marker fails before deployment", () =>
  exercise({ verifyOutput: "incomplete export" }).then(result => {
    assert.equal(result.code, 1);
    assert.equal(result.commands.length, 2);
    assert.equal(result.state.verifyOk, false);
    assert.equal(result.state.deployOk, false);
  }));

test("a requested deployment failure cannot report runner success", () =>
  exercise({ deployFailure: true }).then(result => {
    assert.equal(result.code, 1);
    assert.equal(result.rejected, undefined);
    assert.equal(result.state.buildOk, true);
    assert.equal(result.state.verifyOk, true);
    assert.equal(result.state.deployOk, false);
    assert.deepEqual(result.state.errors, ["deploy: deploy fixture failure"]);
    assert.match(result.output, /runner failed/);
    assert.doesNotMatch(result.output, /runner done/);
  }));

test("a failed retry timer is captured and cannot become an unhandled rejection", () =>
  exercise({ buildFailures: 1, timerFailure: true }).then(result => {
    assert.equal(result.code, 1);
    assert.equal(result.rejected, undefined);
    assert.equal(result.commands.length, 1);
    assert.equal(result.state.buildOk, false);
    assert.deepEqual(result.state.errors, [
      "build-attempt-1: build fixture failure", "build-attempt-2: timer fixture failure",
    ]);
  }));

test("unexpected asynchronous main rejection is caught and recorded", () =>
  exercise({ outputFailure: true }).then(result => {
    assert.equal(result.code, 1);
    assert.equal(result.rejected, undefined);
    assert.equal(result.commands.length, 0);
    assert.equal(result.state.buildOk, false);
    assert.equal(result.state.verifyOk, false);
    assert.equal(result.state.deployOk, false);
    assert.deepEqual(result.state.errors, ["runner: stdout fixture failure"]);
    assert.match(result.errors.join("\n"), /runner failed: stdout fixture failure/);
  }));
