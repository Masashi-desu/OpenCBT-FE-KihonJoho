import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { assertSamePlan, canonical, createPlan, mergeFeatureManifest, partSpec, requireCI, safePath, sha } from './plan.mjs';
import { aggregateProofs, readEvents, validateReport } from './results.mjs';
import { executeWitnessedPart } from './run-part.mjs';

const entry = fileURLToPath(import.meta.url);
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const same = (left, right, why) => requireCI(canonical(left) === canonical(right), why);
const child = (...args) => execFileSync(process.execPath, args, {stdio: ['inherit','inherit','inherit']});
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
const fileSHA = file => sha(fs.readFileSync(file));
function localOnly(plan) {
    requireCI(!process.env.GITHUB_ACTIONS && !process.env.GITHUB_RUN_ID && !process.env.NODE_OPTIONS
        && plan.runId === 'local' && !plan.combineParts && Number(process.versions.node.split('.')[0]) === 24,
        'local, unfiltered Node 24 and the original matrix plan required');
}
function regular(file) {
    requireCI(fs.lstatSync(file).isFile() && fs.realpathSync(file) === path.resolve(file), 'regular evidence file: '+file);
    return file;
}
function atomic(file, value) {
    const temp = file+'.pending';
    fs.writeFileSync(temp, JSON.stringify(value,null,2)+'\n', {flag:'wx'});
    fs.renameSync(temp,file);
}
function readManifest(plan) {
    const publicFile='scripts/ci/public-test-manifest.json', privateFile='scripts/ci/private-test-manifest.json';
    const entries = read(publicFile).files;
    const result = fs.existsSync(privateFile) ? mergeFeatureManifest(entries,read(privateFile),false) : entries;
    same(sha(canonical(result)),plan.manifestSHA256,'same complete manifest');
    return result;
}
// The full comparison has already hashed all inputs, including dirty and untracked
// files. Between boundaries Git supplies the dirty paths; hash their actual bytes
// and modes, plus the ignored generated validator and Node runtime identity.
let cachedRuntime;
function runtimeIdentity() {
    const stat = fs.statSync(process.execPath);
    const identity = canonical([stat.dev, stat.ino, stat.size, stat.mtimeMs]);
    if (cachedRuntime?.identity !== identity) {
        const hash = createHash('sha256'), chunk = Buffer.allocUnsafe(128 * 1024);
        const handle = fs.openSync(process.execPath,'r');
        try {
            let bytes;
            while ((bytes = fs.readSync(handle,chunk)) > 0) hash.update(chunk.subarray(0,bytes));
        } finally { fs.closeSync(handle); }
        cachedRuntime = {identity, hash:hash.digest('hex')};
    }
    return [process.version, process.execPath, cachedRuntime.hash, process.execArgv, process.platform, process.arch];
}

function workingState(plan) {
    const head = git('rev-parse','HEAD').trim();
    same(head,plan.commit,'checkout still at verified commit');
    const dirty = git('status','--porcelain=v1','-z','--untracked-files=all','--no-renames').split('\0').filter(Boolean).map(row => {
        const name=safePath(row.slice(3)), stat=fs.lstatSync(name,{throwIfNoEntry:false});
        if (stat) requireCI(stat.isFile(),'regular dirty input '+name);
        return [row,stat ? stat.mode & 0o111 : null,stat ? fileSHA(name) : null];
    });
    const hidden=git('ls-files','-v','-z').split('\0').filter(row=>/^[a-zS] /.test(row)).map(row=>{
        const name=safePath(row.slice(2)); const stat=fs.lstatSync(name,{throwIfNoEntry:false});
        return [row,stat ? stat.mode & 0o111 : null,stat ? fileSHA(name) : null];
    });
    return sha(canonical([process.cwd(),head,dirty,hidden,runtimeIdentity(),
        fileSHA('src/generated/validators.js'), fs.existsSync('node_modules/.package-lock.json') ? fileSHA('node_modules/.package-lock.json') : null]));
}
export function projectFiles(plan, part, entries, stamp) {
    const spec=partSpec(plan,part), parentSHA=sha(canonical(plan));
    const each = Object.fromEntries(spec.files.map(file => {
        const pick = map => Object.hasOwn(map ?? {},file) ? {[file]:map[file]} : {};
        const fileSpec={ files:[file], expectedByFile:pick(spec.expectedByFile), expectedNames:pick(spec.expectedNames),
            expectedDeclarations:pick(spec.expectedDeclarations), expectedCount:spec.expectedByFile[file],
            requiredDiagnostics:entries[file].diagnostics ?? [], coverage:pick(spec.coverage), filters:spec.filters };
        return [file,{version:2,profile:'local-file',commit:plan.commit,runId:plan.runId,attempt:plan.attempt,
            parentPlanSHA256:parentSHA,parentPart:part,baselineCommit:plan.baselineCommit,inputsSHA256:plan.inputsSHA256,
            runtimeAndWorktreeSHA256:stamp,
            ...(process.platform === 'darwin' ? { localMemoryProfile: 'darwin-low-memory' } : {}),
            parts:['file'],partSpecs:{file:fileSpec}}];
    }));
    const all=Object.values(each).map(p=>p.partSpecs.file);
    same(all.reduce((total,s)=>total+s.expectedCount,0),spec.expectedCount,'complete parent case counts');
    same(all.flatMap(s=>s.requiredDiagnostics),spec.requiredDiagnostics ?? [],'exact per-file diagnostic ownership');
    return each;
}
function receipt(plan, part, dir) {
    const file=regular(path.join(dir,'result.json')), report=read(file), witness=regular(path.join(dir,'events.jsonl'));
    const execution=read(regular(path.join(dir,'execution.json')));
    requireCI(report.version === 2 && execution.version === 1,'typed witnessed reports');
    same(report.part,part,'recorded part'); same(report.root,process.cwd(),'exact working directory');
    same(report.witness,path.resolve(witness),'actual evidence location');
    for(const key of ['part','commit','runId','attempt','planSHA256','root','witness','argv','exitCode'])
        same(execution[key],report[key],'execution identity '+key);
    if (plan.localMemoryProfile === 'darwin-low-memory')
        same(execution.allocationSettings, { MallocAggressiveMadvise: '1' }, 'macOS local memory settings');
    requireCI(execution.signal === null && execution.error === null && Number.isSafeInteger(execution.childPid)
        && execution.childPid>0 && Number.isFinite(Date.parse(execution.startedAtUTC)) && execution.elapsedMs>=0,
        'completed child process');
    const events=readEvents(witness);
    same(events, report.events, 'actual raw reporter file');
    const summaryFiles=events.filter(e=>e.type==='test:summary' && e.data?.file).map(e=>path.relative(process.cwd(),e.data.file)).sort();
    same(summaryFiles,partSpec(plan,part).files,'exactly one native summary for each invoked file');
    return validateReport(plan,report);
}
// An unfinished execution has no accepted proof. At retry time retain only
// the accepted attempt and attempts whose owner could still be running.
function pruneAbandoned(dir, accepted) {
    for (const item of fs.readdirSync(dir,{withFileTypes:true})) {
        if (!item.isDirectory() || !/^attempt-[a-zA-Z0-9]{6}$/.test(item.name)) continue;
        const attempt = path.join(dir,item.name);
        const marker = path.join(attempt,'owner.json');
        if (!fs.existsSync(marker)) continue;
        const {pid} = read(regular(marker));
        requireCI(Number.isSafeInteger(pid) && pid > 0,'valid attempt owner');
        try { process.kill(pid,0); continue; }
        catch (err) { if (err.code !== 'ESRCH') continue; }
        // A concurrent finisher may have published since enumeration.
        if (fs.existsSync(accepted) && read(regular(accepted)).attempt === item.name) continue;
        fs.rmSync(attempt,{recursive:true});
    }
}

function recoverFile(projected, dir, stamp, official, run) {
    if(run) fs.mkdirSync(dir,{recursive:true});
    requireCI(fs.realpathSync(dir)===path.resolve(dir),'plain recovery directory');
    const accepted=path.join(dir,'accepted.json');
    if (run) pruneAbandoned(dir,accepted);
    if (!fs.existsSync(accepted)) {
        requireCI(run,'missing completed file '+dir);
        same(workingState(official),stamp,'unchanged before file');
        const attempt=fs.mkdtempSync(path.join(dir,'attempt-'));
        atomic(path.join(attempt,'owner.json'),{pid:process.pid});
        executeWitnessedPart(projected,'file',attempt,()=>same(workingState(official),stamp,'unchanged after file'));
        receipt(projected,'file',attempt);
        const note={version:1,attempt:path.basename(attempt),files:Object.fromEntries(
            ['execution.json','events.jsonl','result.json'].map(f=>[f,fileSHA(path.join(attempt,f))]))};
        const sealed=path.join(attempt,'seal.json'); atomic(sealed,note);
        // A crashed process leaves only an unsealed or unreferenced attempt. A
        // concurrent finisher cannot replace an already accepted immutable proof.
        try {fs.linkSync(sealed,accepted);} catch (err) {if(err.code!=='EEXIST')throw err;}
    }
    const seal=read(regular(accepted));
    requireCI(seal.version===1 && /^attempt-[a-zA-Z0-9]{6}$/.test(seal.attempt),'specific local attempt');
    const attempt=path.join(dir,seal.attempt);
    for(const f of ['execution.json','events.jsonl','result.json'])
        same(fileSHA(regular(path.join(attempt,f))),seal.files[f],'sealed '+f);
    return receipt(projected,'file',attempt);
}
export function recoveredPart(plan, part, dir, stamp, run) {
    localOnly(plan);
    const spec=partSpec(plan,part), files=projectFiles(plan,part,readManifest(plan),stamp);
    const filesDir=path.join(dir,'files');
    if(fs.existsSync(path.join(dir,'result.json'))) {
        requireCI(!fs.existsSync(filesDir),'no mixture of whole-part and per-file evidence');
        // Earlier one-process reports omit the runtime/ignored-validator stamp.
        // A conventional CI report stays valid under its own original protocol,
        // but cannot become a same-runtime local resume here without this record.
        same(read(regular(path.join(dir,'runtime-state.json'))),{planSHA256:sha(canonical(plan)),stamp},'previous original-part runtime evidence');
        return receipt(plan,part,dir);
    }
    if(run) fs.mkdirSync(filesDir,{recursive:true});
    const keys=new Set(spec.files.map(f=>sha(f)));
    requireCI(fs.realpathSync(filesDir)===path.resolve(filesDir),'plain evidence directory');
    for(const item of fs.readdirSync(filesDir,{withFileTypes:true}))
        requireCI(item.isDirectory() && keys.has(item.name),'only planned file receipts');
    const cases=[],diagnostics=[];
    for(const file of spec.files) {
        const dir = path.join(filesDir,sha(file));
        if (run && !fs.existsSync(path.join(dir,'accepted.json'))) console.log(`Running ${part}: ${file}`);
        const result=recoverFile(files[file],dir,stamp,plan,run);
        cases.push(...result.cases);
        for(const m of spec.requiredDiagnostics ?? []) diagnostics.push(...result.diagnostics.filter(d=>d===m));
    }
    same(cases.length,spec.expectedCount,'complete original part work');
    same(diagnostics.sort(),[...(spec.requiredDiagnostics ?? [])].sort(),'every original part diagnostic exactly once');
    return {part,passed:cases.length,cases};
}

export function runLocalSelection(args, baseArg, bookletArg) {
    const options={forceFull: args.includes('--full'), baseCommit: baseArg?.slice(7) ?? null, bookletScope: bookletArg ?? null};
    const runner=entry;
    const output=path.resolve('output'); fs.mkdirSync(output,{recursive:true});
    // No previous successful run is reused by a new ordinary invocation.
    const resume=process.env.OPENCBT_RESUME_TEST_DIRECTORY;
    const dir=resume ? fs.realpathSync(resume) : fs.mkdtempSync(path.join(output,'ci-local-'));
    const planFile=path.join(dir,'plan.json');
    const request=path.join(dir,'request.json');
    if(resume) same(read(regular(request)),options,'same requested test mode and base');
    else {
        atomic(request,options);
        child(runner,'create',planFile,JSON.stringify(options));
    }
    const plan=JSON.parse(fs.readFileSync(planFile,'utf8'));
    console.log(`Verification: ${plan.profile}; ${plan.selectedFiles.length}/${plan.files.length} files, ${plan.expectedCount}/${plan.fullTestCount} cases; ${(plan.features ?? plan.scopes).join(', ')}`);
    console.log(`Resume this run with OPENCBT_RESUME_TEST_DIRECTORY=${JSON.stringify(dir)} and the same test command.`);
    const results=path.join(dir,'results');
    for(const part of plan.parts) execFileSync(process.execPath,[runner,'part',planFile,part,path.join(results,part)],{stdio:'inherit'});
    const aggregated=execFileSync(process.execPath,[runner,'aggregate',planFile,results],{encoding:'utf8'});
    const result=JSON.parse(aggregated);
    fs.writeFileSync(path.join(dir,'aggregate.json'),aggregated);
    console.log(JSON.stringify({...result,evidenceDirectory:dir},null,2));
    return result;
}

export function runLocal(args) {
    const [action,planFile,partOrDir,target]=args;
    if(action==='create') {
        const [opts]=args.slice(2);
        const p=createPlan(JSON.parse(opts));localOnly(p);atomic(planFile,p);return;
    }
    const plan=read(planFile);localOnly(plan);
    if(action==='confirm') {assertSamePlan(plan);return;}
    requireCI(['part','verify-part','aggregate'].includes(action),'known local recovery operation');
    const stamp=workingState(plan);
    // Planning loads the whole catalogue. Its process exits before any test runs.
    child(entry,'confirm',planFile);
    same(workingState(plan),stamp,'stable planning boundary');
    if(action==='aggregate') {
        const dirs=fs.readdirSync(partOrDir,{withFileTypes:true});
        requireCI(dirs.every(d=>d.isDirectory()),'planned part result directories');
        same(dirs.map(d=>d.name).sort(),[...plan.parts].sort(),'exact original part set');
        const proofs=plan.parts.map(p=>recoveredPart(plan,p,path.join(partOrDir,p),stamp,false));
        const result=aggregateProofs(plan,proofs);
        same(workingState(plan),stamp,'stable final evidence');
        console.log(JSON.stringify(result,null,2)); return result;
    }
    const result=recoveredPart(plan,partOrDir,target,stamp,action==='part');
    child(entry,'confirm',planFile);
    same(workingState(plan),stamp,'stable end of part');
    console.log(partOrDir+': '+result.passed+' actual tests passed');
}
if (process.argv[1] && path.resolve(process.argv[1])===entry) runLocal(process.argv.slice(2));
