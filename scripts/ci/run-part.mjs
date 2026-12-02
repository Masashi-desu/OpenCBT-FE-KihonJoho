import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { assertSamePlan, partSpec, requireCI, sha, canonical } from './plan.mjs';
import { readEvents, validateEvents, witnessedTestArguments } from './results.mjs';
export function runPart(plan, part, dir) {
    requireCI(Number(process.versions.node.split('.')[0]) === 24, 'Node.js24 required for witnessed test execution');
    assertSamePlan(plan);
    return executeWitnessedPart(plan, part, dir, () => assertSamePlan(plan));
}

// The local executor brackets each official part with fresh plan checks. Only this
// primitive is shared: argv, Node process, raw reporter and proof validation.
export function executeWitnessedPart(plan, part, dir, confirmInputs) {
    requireCI(Number(process.versions.node.split('.')[0]) === 24, 'Node.js24 required for witnessed test execution');
    requireCI(!process.env.NODE_OPTIONS, 'no inherited test filters/hooks');
    const spec = partSpec(plan, part);
    fs.mkdirSync(dir, { recursive: true });
    const witness = path.resolve(dir, 'events.jsonl');
    const args = witnessedTestArguments(plan, process.cwd(), spec, witness);
    const allocationSettings = plan.localMemoryProfile === 'darwin-low-memory'
        ? { MallocAggressiveMadvise: '1' }
        : {};
    const started = Date.now();
    const child = spawnSync(process.execPath, args, { stdio: 'inherit', env: { ...process.env, ...allocationSettings } });
    // Preserve the actual execution even when a later evidence check rejects it.
    // This record alone is never a successful test/admission result.
    fs.writeFileSync(path.join(dir, 'execution.json'), JSON.stringify({ version: 1, part, commit: plan.commit,
        runId: plan.runId, attempt: plan.attempt, planSHA256: sha(canonical(plan)), root: process.cwd(),
        argv: args, allocationSettings, childPid: child.pid, exitCode: child.status, signal: child.signal,
        error: child.error ? String(child.error) : null, startedAtUTC: new Date(started).toISOString(),
        elapsedMs: Date.now() - started, witness }, null, 2) + '\n');
    const events = readEvents(witness);
    const proof = validateEvents(plan, part, events, child.status);
    confirmInputs();
    const report = { version: 2, part, commit: plan.commit, runId: plan.runId, attempt: plan.attempt, planSHA256: sha(canonical(plan)), root: process.cwd(), witness, argv: args, exitCode: child.status, elapsedMs: Date.now() - started, proof, events };
    const pending = path.join(dir, 'result.pending');
    fs.writeFileSync(pending, JSON.stringify(report, null, 2) + '\n');
    fs.renameSync(pending, path.join(dir, 'result.json'));
    console.log(`${part}: ${proof.passed} actual tests passed`);
    return report;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const [planFile, part, dir] = process.argv.slice(2);
    requireCI(planFile && part && dir, 'plan/part/output arguments');
    runPart(JSON.parse(fs.readFileSync(planFile, 'utf8')), part, dir);
}
