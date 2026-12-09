import ts from 'typescript';
import { isOfficialBookletQuestion } from '../../src/core/official-booklet.js';
import { scopeFamily, scopeForQuestion, validScope } from './booklet-scope.mjs';
export const RECORD_KINDS = ['questions', 'templates', 'sets', 'exams', 'sources', 'rights', 'assets'];
const stable = value => JSON.stringify(value);
const strings = value => typeof value === 'string' ? [value] : Array.isArray(value) ? value.flatMap(strings) : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
const add = (target, values) => { const before = target.size; for (const v of values)
    target.add(v); return target.size !== before; };

// A display module can be owned by a family only behind a reviewed host gate.
// Changes to the host or to the module's import boundary use the normal plan.
export const SCOPED_DISPLAYS = {
    'src/ui/SubjectBProgram.tsx': {
        family: 'b',
        host: 'src/ui/Content.tsx',
        imports: ['src/ui/ContentText.tsx'],
        specifiers: ['./ContentText'],
    },
};
function inertInitializer(node) {
    if (!node) return false;
    if (ts.isStringLiteral(node) || ts.isRegularExpressionLiteral(node) || ts.isNumericLiteral(node) ||
        ts.isArrowFunction(node) || ts.isFunctionExpression(node)) return true;
    if (ts.isArrayLiteralExpression(node)) return node.elements.every(inertInitializer);
    if (ts.isObjectLiteralExpression(node)) return node.properties.every(p =>
        ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) && inertInitializer(p.initializer));
    return false;
}
export function inertModuleSource(file, bytes, specifiers) {
    if (!bytes) return false;
    const source = ts.createSourceFile(file, bytes.toString(), ts.ScriptTarget.Latest, true);
    return !source.parseDiagnostics.length && source.statements.every(s =>
        ts.isImportDeclaration(s) && s.importClause && ts.isStringLiteral(s.moduleSpecifier) && specifiers.includes(s.moduleSpecifier.text) ||
        ts.isFunctionDeclaration(s) || ts.isTypeAliasDeclaration(s) || ts.isInterfaceDeclaration(s) ||
        ts.isVariableStatement(s) && Boolean(s.declarationList.flags & ts.NodeFlags.Const) &&
        s.declarationList.declarations.every(d => ts.isIdentifier(d.name) && inertInitializer(d.initializer)));
}
export function inertDisplaySource(file, bytes) {
    const owner = SCOPED_DISPLAYS[file];
    return !!owner && inertModuleSource(file, bytes, owner.specifiers);
}
export function scopedDisplayImports(file, imports) {
    const owner = SCOPED_DISPLAYS[file];
    return owner && stable(imports[file]) === stable(owner.imports) &&
        stable(Object.keys(imports).filter(consumer => imports[consumer].includes(file))) === stable([owner.host]);
}
/** Infer only a narrowing that is justified by an explicit year/term/section.
 * Year-wide legacy modules intentionally select both terms and both sections. */
export function scopesForOwnedPath(file, available) {
    const initial2016Review = /^scripts\/(?:source-evidence\/stage3-s3-00([12])-review\.json|prepare-s3-00([12])\.ts)$/.exec(file);
    if (initial2016Review) {
        const term = (initial2016Review[1] ?? initial2016Review[2]) === '1' ? 'spring' : 'autumn';
        return available.filter(scope => scope === `2016-${term}-am`);
    }
    const wrapper = /^tests\/booklets\/([^/]+)\/random-bindings\.test\.ts$/.exec(file);
    if (wrapper)
        return validScope(wrapper[1]) ? [wrapper[1]] : [];
    const nativeUI = /Legacy(20\d{2})(Spring|Autumn|Special)(Am|Pm|Afternoon)/.exec(file);
    const year = /(?:legacy-|stage[123]-|stage-|spring-|autumn-)(20\d{2})(?:[-.]|$)/.exec(file)?.[1] ?? nativeUI?.[1];
    if (year) {
        const term = /autumn|Autumn/.test(file) ? 'autumn' : /spring|Spring/.test(file) ? 'spring' : /special|Special/.test(file) ? 'special' : null;
        const section = /(?:^|-)am(?:[-.]|$)|-morning|-fundamentals/.test(file) || nativeUI?.[3] === 'Am' ? 'am' : /(?:^|-)pm\d*(?:[-.]|$)|-afternoon/.test(file) || nativeUI ? 'pm' : null;
        return available.filter(scope => scope.startsWith(year + '-') && (!term || scope.includes('-' + term + '-')) && (!section || scope.endsWith('-' + section)));
    }
    if (/april/.test(file))
        return available.filter(s => s === '2022-april-b');
    if (/december/.test(file))
        return available.filter(s => s.startsWith('2022-december-') && (!/-a(?:[-.]|$)/.test(file) || s.endsWith('-a')));
    return [];
}
/** Catalogue pack order/packing does not define test ownership. Actual logical
 * records do. Shared rights, sources and assets inherit every consuming scope. */
export function distributionOwnership(catalog, records) {
    const entries = new Map(), owners = new Map(), questionScopes = new Map();
    for (const kind of RECORD_KINDS)
        for (const record of records[kind] ?? []) {
            if (!record || typeof record.id !== 'string' || entries.has(record.id))
                throw Error('CI_SCOPE duplicate/invalid distribution ID');
            entries.set(record.id, { kind, record });
            owners.set(record.id, new Set());
        }
    for (const q of records.questions ?? []) {
        const scope = scopeForQuestion(q);
        if (!scope)
            throw Error('CI_SCOPE unknown question ownership: ' + q.id);
        owners.get(q.id).add(scope);
        questionScopes.set(q.id, scope);
    }
    for (const t of records.templates ?? []) {
        const scope = questionScopes.get(t.baseQuestionRef?.questionId);
        if (!scope)
            throw Error('CI_SCOPE missing template base ownership: ' + t.id);
        owners.get(t.id).add(scope);
    }
    // Sets and exams are consumers, so derive their own scopes from questions
    // before propagating consumer ownership into shared material metadata.
    for (const s of records.sets ?? [])
        for (const ref of s.questionRefs ?? []) {
            const scope = questionScopes.get(ref.questionId);
            if (!scope)
                throw Error('CI_SCOPE missing set question: ' + s.id);
            owners.get(s.id).add(scope);
        }
    for (const e of records.exams ?? []) {
        for (const s of records.sets ?? []) {
            if (e.id === s.id.replace(/^set-/, 'exam-') + '-' + e.mode || e.id === s.id.replace(/^set-annual-/, 'exam-') + '-' + e.mode)
                add(owners.get(e.id), owners.get(s.id));
        }
    }
    const refs = new Map([...entries].map(([id, { record }]) => [id, [...new Set(strings(record))].filter(v => v !== id && entries.has(v))]));
    let changed = true;
    while (changed) {
        changed = false;
        for (const [id, dependencies] of refs)
            for (const dep of dependencies)
                if (['assets', 'rights', 'sources'].includes(entries.get(dep).kind))
                    changed = add(owners.get(dep), owners.get(id)) || changed;
    }
    const assets = new Map();
    for (const asset of records.assets ?? []) {
        const file = 'public/data/' + asset.path;
        if (!assets.has(file))
            assets.set(file, new Set());
        add(assets.get(file), owners.get(asset.id));
    }
    return { entries, owners, assets, scopes: [...new Set(questionScopes.values())].sort(), catalog };
}
export function compareDistribution(before, after) {
    const scopes = new Set(), changedRecords = [], unknown = [];
    const catalogFields = value => Object.fromEntries(Object.entries(value).filter(([k]) => !['revision', 'files'].includes(k)));
    if (stable(catalogFields(before.catalog)) !== stable(catalogFields(after.catalog)))
        unknown.push('public/data/catalog.json: non-pack metadata changed');
    for (const id of new Set([...before.entries.keys(), ...after.entries.keys()])) {
        const a = before.entries.get(id), b = after.entries.get(id);
        if (stable(a) === stable(b))
            continue;
        const appendScopes = a?.kind === 'sets' && b?.kind === 'sets' ? appendedSetScopes(a.record, b.record, after) : null;
        const owned = new Set(appendScopes ?? [...(before.owners.get(id) ?? []), ...(after.owners.get(id) ?? [])]);
        if (!owned.size || a && b && a.kind !== b.kind)
            unknown.push('unowned distribution record: ' + id);
        else
            add(scopes, owned);
        changedRecords.push({ id, kind: b?.kind ?? a?.kind, scopes: [...owned].sort(), change: a ? b ? 'modified' : 'deleted' : 'added' });
    }
    return { scopes: [...scopes].sort(), changedRecords, unknown };
}
/** A logical pool append retains every previous reference/binding and other
 * field. Global pool-contract tests still execute; only new families require
 * repeated exhaustive generation work. A batch may include one revision
 * per appended reference. Any edit, reorder or removal widens the selection. */
export function appendedSetScopes(before, after, ownership) {
    const fields = r => Object.fromEntries(Object.entries(r).filter(([k]) => !['revision', 'questionRefs', 'generationBindings'].includes(k)));
    if (stable(fields(before)) !== stable(fields(after)) || !Number.isSafeInteger(before.revision) || !Number.isSafeInteger(after.revision))
        return null;
    const a = before.questionRefs, b = after.questionRefs, revisions = after.revision - before.revision;
    if (!Array.isArray(a) || !Array.isArray(b) || revisions < 1 || revisions > b.length - a.length ||
        stable(b.slice(0, a.length)) !== stable(a) || new Set(b.map(stable)).size !== b.length)
        return null;
    const added = b.slice(a.length), addedIDs = new Set(added.map(ref => ref.questionId));
    const oldBindings = before.generationBindings, bindings = after.generationBindings;
    if (oldBindings !== undefined || bindings !== undefined) {
        if (!Array.isArray(oldBindings) || !Array.isArray(bindings) || bindings.length - oldBindings.length !== added.length || stable(bindings.slice(0, oldBindings.length)) !== stable(oldBindings))
            return null;
        if (bindings.slice(oldBindings.length).some(binding => !addedIDs.has(binding.questionRef?.questionId)))
            return null;
    }
    const scopes = new Set();
    for (const ref of added) {
        const owned = ownership.owners.get(ref.questionId);
        if (!owned?.size)
            return null;
        add(scopes, owned);
    }
    return [...scopes].sort();
}
export const EXTENSION_DECLARATIONS = {
    'src/core/generators/afternoon-booklet-extensions.ts': { type: 'AfternoonBookletExtension', contract: './afternoon-booklet-extension-contract', variable: 'bookletExtensions', property: 'definitions', module: /^(legacy-(20\d{2})-(spring|autumn|special)-afternoon)$/ },
    'src/core/generators/legacy-morning-supplements.ts': { type: 'LegacyMorningSupplement', contract: './legacy-morning-supplement-contract', variable: 'legacyMorningSupplements', property: 'definitions', module: /^(legacy-(201[6-9])-(spring|autumn)-(am)-adaptations)$/ },
    'src/core/generators/stage3-morning-booklet-extensions.ts': { type: 'MorningBookletExtension', contract: './stage3-morning-booklet-extension-contract', variable: 'morningBookletExtensions', property: 'booklet', module: /^(legacy-(20\d{2})-(spring|autumn|special)-(am))$/ },
    'src/core/booklet-figure-extensions.ts': { type: 'BookletFigureExtension', contract: './booklet-figure-extension-contract', variable: 'bookletFigureExtensions', property: 'figures', module: /^(generators\/legacy-(20\d{2})-(spring|autumn|special)-(am|pm)-figures)$/ },
    'src/ui/booklet-figure-renderers.ts': { type: 'BookletFigureRendererExtension', contract: './booklet-figure-renderer-contract', variable: 'bookletFigureRenderers', property: 'renderers', module: /^(Legacy(20\d{2})(Spring|Autumn|Special)(Am|Pm)Figures)$/ },
};
const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function parseBookletExtensions(text, file = 'src/core/generators/afternoon-booklet-extensions.ts') {
    const config = EXTENSION_DECLARATIONS[file];
    if (!config || typeof text !== 'string')
        return null;
    text = text.replace(/\/\/[^\r\n]*/g, '');
    const type = new RegExp(`import\\s+type\\s*\\{\\s*${config.type}\\s*\\}\\s*from\\s*['"]${escapeRegex(config.contract)}['"]\\s*;`, 'g');
    if ([...text.matchAll(type)].length !== 1)
        return null;
    let rest = text.replace(type, '');
    const imports = new Map();
    const statement = /import\s*\{\s*([A-Za-z_$][\w$]*)\s*\}\s*from\s*['"]\.\/([^'"]+)['"]\s*;/g;
    for (const m of rest.matchAll(statement)) {
        const owned = config.module.exec(m[2]);
        if (!owned || imports.has(m[1]))
            return null;
        const section = owned[4]?.toLowerCase() ?? 'pm';
        imports.set(m[1], { module: m[2], scope: `${owned[2]}-${owned[3].toLowerCase()}-${section}` });
    }
    rest = rest.replace(statement, '');
    const declaration = new RegExp(`^\\s*export\\s+const\\s+${config.variable}\\s*:\\s*readonly\\s+${config.type}\\[\\]\\s*=\\s*\\[([\\s\\S]*)\\]\\s*;\\s*$`).exec(rest);
    if (!declaration)
        return null;
    const entries = [], body = declaration[1], row = new RegExp(`\\{\\s*scope\\s*:\\s*['"]([^'"]+)['"]\\s*,\\s*${config.property}\\s*:\\s*([A-Za-z_$][\\w$]*)\\s*\\}`, 'g');
    for (const m of body.matchAll(row)) {
        const imported = imports.get(m[2]);
        if (!imported || imported.scope !== m[1] || entries.some(e => e.scope === m[1]))
            return null;
        entries.push({ scope: m[1], symbol: m[2], module: imported.module });
    }
    if (body.replace(row, '').replaceAll(',', '').trim() || imports.size !== entries.length)
        return null;
    if (entries.length && !/^\s*\{[\s\S]*\}\s*,?\s*$/.test(body))
        return null;
    return entries;
}
export function appendOnlyExtensionScopes(beforeText, afterText, file) {
    const before = parseBookletExtensions(beforeText, file), after = parseBookletExtensions(afterText, file);
    if (!before || !after || after.length <= before.length || stable(after.slice(0, before.length)) !== stable(before))
        return null;
    return after.slice(before.length).map(e => e.scope);
}
// The single-row choice matrix is a reviewed renderer with a source-only gate.
export const ANSWER_CHOICE_MATRIX_HOST = 'src/ui/AnswerChoices.tsx';
export function answerChoiceMatrixAppendScopes(beforeText, afterText, beforeOwnership, afterOwnership) {
    const dispatch = "  if (q.origin.kind!=='official_reprint' && q.origin.sourceRefs.some(r=>\n";
    const anchor = "r.locator.timeSlot==='午前' && r.locator.questionNumber==='18')";
    const mount = '))\n    return <Legacy2018AmChoiceMatrix';
    const gate = / \|\|\n    \(r\.sourceId==='source-ipa-(20\d{2})h(\d{2})([ha])-fe-am-qs' && r\.locator\.year===\1 && r\.locator\.period==='(春期|秋期)' &&\n      r\.locator\.timeSlot==='午前' && \[((?:'(?:[1-9]|[1-7]\d|80)', )*'(?:[1-9]|[1-7]\d|80)')\]\.includes\(r\.locator\.questionNumber \?\? ''\)\)/g;
    const parse = text => {
        if (typeof text !== 'string' || text.split(dispatch).length !== 2 || text.split(anchor).length !== 2 || text.split(mount).length !== 2)
            return null;
        const start = text.indexOf(anchor) + anchor.length, end = text.indexOf(mount);
        if (text.indexOf(dispatch) >= start || start > end) return null;
        const rows = text.slice(start, end), matches = [...rows.matchAll(gate)], gates = [];
        if (matches.map(match => match[0]).join('') !== rows) return null;
        for (const [, year, era, term, period, numbers] of matches) {
            if (Number(year) < 2004 || Number(year) - 1988 !== Number(era) ||
                period !== (term === 'h' ? '春期' : '秋期')) return null;
            const questionNumbers = [...numbers.matchAll(/'([0-9]+)'/g)].map(match => Number(match[1]));
            if (questionNumbers.some((number, index) => index && number <= questionNumbers[index - 1])) return null;
            const scope = year + '-' + (term === 'h' ? 'spring' : 'autumn') + '-am';
            if (gates.some(gate => gate.scope === scope)) return null;
            gates.push({ scope, year: Number(year), period, questionNumbers, sourceId: `source-ipa-${year}h${era}${term}-fe-am-qs` });
        }
        return { unchanged: text.slice(0, start) + text.slice(end), clauses: matches.map(match => match[0]), gates };
    };
    const before = parse(beforeText), after = parse(afterText);
    if (!before || !after || before.unchanged !== after.unchanged || after.clauses.length <= before.clauses.length ||
        !before.clauses.every((clause, index) => after.clauses[index] === clause)) return null;
    const gates = after.gates.slice(before.gates.length);
    if (beforeOwnership && afterOwnership) {
        const questionRecords = ownership => [...ownership.entries.values()]
            .filter(({ kind }) => kind === 'questions').map(({ record }) => record);
        const previous = questionRecords(beforeOwnership), next = questionRecords(afterOwnership);
        for (const { scope, sourceId, year, period, questionNumbers } of gates) {
            if (!afterOwnership.scopes.includes(scope)) return null;
            if (!beforeOwnership.scopes.includes(scope)) continue;
            // A supplementary gate cannot change any question shipped in the
            // comparison release, including generated bases that share its source.
            for (const number of questionNumbers) {
                const usesSource = question => question.origin.sourceRefs.some(ref => ref.sourceId === sourceId &&
                    ref.locator.year === year && ref.locator.period === period && ref.locator.timeSlot === '午前' &&
                    ref.locator.questionNumber === String(number));
                if (previous.some(usesSource)) return null;
                const admitted = next.filter(usesSource);
                const editions = admitted.filter(isOfficialBookletQuestion);
                if (editions.length !== 1 || editions[0].origin.kind !== 'official_adaptation' ||
                    admitted.length < 2 || admitted.some(question => beforeOwnership.entries.has(question.id) ||
                        scopeForQuestion(question) !== scope)) return null;
            }
        }
    }
    return gates.map(gate => gate.scope);
}

export const AFTERNOON_SELECTION_COUNTS_FILE = 'tests/helpers/generation-paths/issuance.ts';
export function afternoonSelectionCountAppendScopes(beforeText, afterText) {
    const groups = ['preMandatorySecurity', 'twoLanguageSectionPapers'];
    const lookup = 'export function expectedAfternoonSelectionCount(scope: string) {\n  return afternoonPaperSelection(scope).count;\n}';
    const selections = ['  const beforeMandatorySecurity = preMandatorySecurity.has(scope);',
        '  const twoLanguageSections = twoLanguageSectionPapers.has(scope);'];
    const parse = text => {
        if (typeof text !== 'string' || !text.includes(lookup) || selections.some(selection => !text.includes(selection)))
            return null;
        const lists = [], seen = new Set();
        let unchangedSource = text;
        for (const name of groups) {
            const declaration = new RegExp('^const ' + name + ' = new Set\\((\\[[^\\r\\n]*\\])\\);$', 'm');
            const match = declaration.exec(text);
            if (!match || [...text.matchAll(new RegExp('\\b' + name + '\\b', 'g'))].length !== 2)
                return null;
            try {
                const scopes = JSON.parse(match[1]);
                if (!Array.isArray(scopes))
                    return null;
                for (const scope of scopes) {
                    if (scopeFamily(scope) !== 'pm' || seen.has(scope))
                        return null;
                    seen.add(scope);
                }
                lists.push(scopes);
                unchangedSource = unchangedSource.replace(declaration, 'const ' + name + ' = new Set([]);');
            } catch {
                return null;
            }
        }
        return { lists, unchangedSource };
    };
    const before = parse(beforeText), after = parse(afterText);
    if (!before || !after || before.unchangedSource !== after.unchangedSource)
        return null;
    const added = [];
    for (const [index, old] of before.lists.entries()) {
        const current = after.lists[index];
        if (current.length < old.length || stable(current.slice(0, old.length)) !== stable(old))
            return null;
        added.push(...current.slice(old.length));
    }
    return added.length ? added.sort() : null;
}
export function sourceInventoryChangeScopes(beforeText, afterText, beforeOwnership, afterOwnership) {
    let before, after;
    try {
        before = JSON.parse(beforeText);
        after = JSON.parse(afterText);
    }
    catch {
        return null;
    }
    const exact = (value, keys) => value && typeof value === 'object' && !Array.isArray(value) && stable(Object.keys(value).sort()) === stable([...keys].sort());
    const collectionPattern = /^(20\d{2})(?:h(\d{2})|r(\d{2}))([hat]|tokubetsu)-fe-(am|pm)$/;
    const periods = { h: 'spring', a: 'autumn', t: 'special', tokubetsu: 'special' };
    const collectionScope = match => `${match[1]}-${periods[match[4]]}-${match[5]}`;
    const valid = value => {
        if (!exact(value, ['version', 'collections']) || value.version !== 1 || !Array.isArray(value.collections))
            return false;
        const seen = new Set();
        for (const row of value.collections) {
            if (!exact(row, ['collectionId', 'excluded']) || !Array.isArray(row.excluded))
                return false;
            const m = collectionPattern.exec(row.collectionId);
            if (!m || Number(m[1]) < 2004 || Number(m[1]) > 2019 || Number(m[1]) !== Number(m[2] ?? m[3]) + (m[2] ? 1988 : 2018) || (m[4] === 't' || m[4] === 'tokubetsu') && m[1] !== '2011')
                return false;
            const scope = collectionScope(m);
            if (seen.has(scope))
                return false;
            seen.add(scope);
            const numbers = new Set(), maximum = m[5] === 'am' ? 80 : 13;
            for (const held of row.excluded) {
                if (!exact(held, ['number', 'reason', 'sourceId', 'checkedOn']) || !Number.isSafeInteger(held.number) || held.number < 1 || held.number > maximum || numbers.has(held.number) || [...numbers].some(n => n >= held.number) || typeof held.reason !== 'string' || held.reason.trim().length < 10 || held.sourceId !== `source-ipa-${row.collectionId}-qs` || typeof held.checkedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(held.checkedOn) || !Number.isFinite(Date.parse(held.checkedOn + 'T00:00:00Z')) || new Date(held.checkedOn + 'T00:00:00Z').toISOString().slice(0, 10) !== held.checkedOn)
                    return false;
                numbers.add(held.number);
            }
        }
        return true;
    };
    if (!valid(before) || !valid(after) || after.collections.length < before.collections.length)
        return null;
    const scopes = new Set();
    for (const [index, row] of before.collections.entries()) {
        const current = after.collections[index];
        if (row.collectionId !== current.collectionId)
            return null;
        if (stable(row) === stable(current))
            continue;
        const retained = new Set(current.excluded.map(stable));
        if (current.excluded.length >= row.excluded.length || stable(row.excluded.filter(held => retained.has(stable(held)))) !== stable(current.excluded))
            return null;
        const scope = collectionScope(collectionPattern.exec(row.collectionId));
        if (row.excluded.some(held => !retained.has(stable(held)) &&
            !publishedHoldRemoval(row.collectionId, held, scope, beforeOwnership, afterOwnership)))
            return null;
        scopes.add(scope);
    }
    for (const row of after.collections.slice(before.collections.length))
        scopes.add(collectionScope(collectionPattern.exec(row.collectionId)));
    return scopes.size ? [...scopes].sort() : null;
}
/** Removing a hold narrows to its booklet only if the original and generator
 * joined the distributed annual set and the corresponding generation pool. */
function publishedHoldRemoval(collection, held, scope, before, after) {
    if (!before || !after)
        return false;
    const suffix = collection + '-' + held.number;
    const originalId = 'question-ipa-' + suffix, baseId = 'question-template-source-' + suffix;
    const templateId = 'template-source-' + suffix;
    if ([originalId, baseId, templateId].some(id => before.entries.has(id) || !after.owners.get(id)?.has(scope)))
        return false;
    const original = after.entries.get(originalId)?.record, base = after.entries.get(baseId)?.record;
    const template = after.entries.get(templateId)?.record;
    const afternoon = scope.endsWith('-pm');
    const questionSourceId = afternoon ? 'source-ipa-' + suffix + '-qs' : held.sourceId;
    if (afternoon) {
        // The hold is attached to the booklet, while an admitted major has its
        // own source record for a page range from the identical official PDF.
        const booklet = before.entries.get(held.sourceId);
        const retained = after.entries.get(held.sourceId);
        const paper = after.entries.get(questionSourceId);
        if (booklet?.kind !== 'sources' || paper?.kind !== 'sources' ||
            stable(booklet) !== stable(retained) || before.entries.has(questionSourceId) ||
            booklet.record.type !== 'official_problem' || paper.record.type !== 'official_problem' ||
            !/^[a-f0-9]{64}$/.test(booklet.record.sha256 ?? '') ||
            !['url', 'publisher', 'sha256'].every(key => typeof booklet.record[key] === 'string' &&
                booklet.record[key].length > 0 && booklet.record[key] === paper.record[key]))
            return false;
    }
    if (original?.distribution !== 'included' || base?.distribution !== 'included' || template?.distribution !== 'included' ||
        !original.origin || !isOfficialBookletQuestion(original) || base.origin?.kind !== 'official_adaptation' ||
        !original.origin.sourceRefs?.some(ref => ref.sourceId === questionSourceId && ref.locator.questionNumber === String(held.number)) ||
        !base.origin.derivedFrom?.some(ref => ref.questionId === originalId && ref.revision === original.revision) ||
        template.generatorRef?.id !== 'generator-source-' + suffix ||
        template.baseQuestionRef?.questionId !== baseId || template.baseQuestionRef.revision !== base.revision)
        return false;
    const annual = after.entries.get('set-annual-' + (afternoon ? scope : collection))?.record;
    const carriesBinding = setId => {
        const mix = after.entries.get(setId)?.record;
        return mix?.distribution === 'included' &&
            mix.questionRefs.some(ref => ref.questionId === baseId && ref.revision === base.revision) &&
            mix.generationBindings.some(binding => binding.questionRef.questionId === baseId && binding.questionRef.revision === base.revision &&
                binding.templateRef.id === templateId && binding.templateRef.revision === template.revision);
    };
    return annual?.distribution === 'included' &&
        annual.questionRefs.some(ref => ref.questionId === originalId && ref.revision === original.revision) &&
        (afternoon ? carriesBinding('set-mix-b') && carriesBinding('set-mix-' + scope) : carriesBinding('set-mix-a'));
}

/** The older inventory stores its holds in a literal object. A release can
 * remove entries from that object without changing the inventory algorithm. */
export function retainedSourceHoldRemovalScopes(beforeText, afterText, before, after) {
    if (!before || !after)
        return null;
    const parse = (text) => {
        if (typeof text !== 'string')
            return null;
        const source = ts.createSourceFile('source-inventory.ts', text, ts.ScriptTarget.Latest, true);
        if (source.parseDiagnostics.length)
            return null;
        const declarations = source.statements.filter(ts.isVariableStatement)
            .flatMap(statement => [...statement.declarationList.declarations])
            .filter(declaration => ts.isIdentifier(declaration.name) && declaration.name.text === 'sourceExclusions');
        const object = declarations.length === 1 && declarations[0].initializer;
        if (!object || !ts.isObjectLiteralExpression(object))
            return null;
        const rows = new Map();
        for (const row of object.properties) {
            if (!ts.isPropertyAssignment(row) || !ts.isStringLiteral(row.name) || !ts.isObjectLiteralExpression(row.initializer) || rows.has(row.name.text))
                return null;
            const fields = new Map();
            for (const field of row.initializer.properties) {
                if (!ts.isPropertyAssignment(field) || !ts.isIdentifier(field.name) || !ts.isStringLiteral(field.initializer) || fields.has(field.name.text))
                    return null;
                fields.set(field.name.text, field.initializer.text);
            }
            if (fields.size !== 3 || !fields.has('reason') || !fields.has('sourceId') || !fields.has('checkedOn'))
                return null;
            rows.set(row.name.text, { text: row.getText(source), sourceId: fields.get('sourceId') });
        }
        return { shell: text.slice(0, object.getStart(source) + 1) + text.slice(object.end - 1), rows };
    };
    const a = parse(beforeText), b = parse(afterText);
    if (!a || !b || a.shell !== b.shell || b.rows.size >= a.rows.size)
        return null;
    const retained = [...a.rows].filter(([id]) => b.rows.has(id)).map(([id, row]) => [id, row.text]);
    if (stable(retained) !== stable([...b.rows].map(([id, row]) => [id, row.text])))
        return null;
    const scopes = new Set();
    for (const [id, row] of a.rows) {
        if (b.rows.has(id))
            continue;
        const match = /^((20\d{2})(?:h\d{2}|r\d{2})([ha])-fe-am)-([1-9]|[1-7]\d|80)$/.exec(id);
        if (!match)
            return null;
        const [, collection, year, term, number] = match;
        const scope = `${year}-${term === 'h' ? 'spring' : 'autumn'}-am`;
        if (!publishedHoldRemoval(collection, { number: Number(number), sourceId: row.sourceId }, scope, before, after))
            return null;
        scopes.add(scope);
    }
    return [...scopes].sort();
}

// These unchanged hosts select by the source's registered booklet identity.
// Other consumers still fan out.
const historicalBookletHosts = {
    'src/core/generators/legacy-2015-autumn-am-54-80.ts': 'src/core/generators/stage3-morning-install.ts',
    'src/core/generators/legacy-2015-autumn-am-27-53.ts': 'src/core/generators/stage3-morning-install.ts',
    'src/core/generators/legacy-2016-autumn-am-41-80.ts': 'src/core/generators/stage3-morning-install.ts',
    'src/core/generators/legacy-2016-spring-am-57-80.ts': 'src/core/generators/stage3-morning-install.ts',
    'src/core/generators/legacy-2016-spring-am-57-80-study-terms.ts': 'src/core/study-terms.ts',
};
export function historicalBookletHost(file, changed, before, after) {
    const host = historicalBookletHosts[file];
    return host && !changed.includes(host) && before[host]?.includes(file) && after[host]?.includes(file) ? host : undefined;
}
/** Existing booklet wrappers register callbacks from the released data.
 * Their executable source may stay byte-identical when the real workload
 * changes. The common manifest observer checks the exact new callbacks. */
export function dataDependentBookletManifest(file, before, after, changedRecords) {
    const scope = /^tests\/booklets\/([^/]+)\/(?:random-bindings|content-contract)\.test\.ts$/.exec(file)?.[1];
    if (!validScope(scope) || !before || !after || stable(before.scopes) !== stable([scope]) ||
        stable(after.scopes) !== stable([scope]))
        return false;
    const fixed = (entry) => Object.fromEntries(Object.entries(entry).filter(([key]) => !['count', 'names', 'diagnostics', 'coverage'].includes(key)));
    return stable(fixed(before)) === stable(fixed(after)) &&
        changedRecords.some(record => ['questions', 'templates'].includes(record.kind) && stable(record.scopes) === stable([scope]));
}
/** Follow direct imports between owned modules. Generic runtime consumers are
 * full-scope unless they are an explicit, separately tested registry boundary. */
export function expandOwnedDependencies(changed, imports, available, carriers = []) {
    const selected = new Set(), unknown = [], visited = new Set(), queue = [...changed];
    const boundaries = new Set(carriers);
    while (queue.length) {
        const dependency = queue.shift();
        if (visited.has(dependency))
            continue;
        visited.add(dependency);
        for (const [consumer, dependencies] of Object.entries(imports)) {
            if (!dependencies.includes(dependency) || boundaries.has(consumer))
                continue;
            const owned = scopesForOwnedPath(consumer, available);
            if (!owned.length)
                unknown.push(`unowned runtime consumer ${consumer} imports ${dependency}`);
            else {
                add(selected, owned);
                queue.push(consumer);
            }
        }
    }
    return { scopes: [...selected].sort(), unknown: [...new Set(unknown)].sort() };
}
export function classifyScopedChanges({ changed, beforeOwnership, afterOwnership, testEntries, extensionScopes = {}, scopedDisplays = [], forceFull = false }) {
    const selected = new Set(), reasons = [], unknown = [];
    if (forceFull)
        reasons.push('explicit full verification or untrusted comparison base');
    const available = [...new Set([...beforeOwnership.scopes, ...afterOwnership.scopes])].sort();
    const data = compareDistribution(beforeOwnership, afterOwnership);
    add(selected, data.scopes);
    unknown.push(...data.unknown);
    const listedPacks = new Set([beforeOwnership, afterOwnership].flatMap(x => Object.values(x.catalog.files).flatMap(files => files.map(f => 'public/data/' + f.path))));
    for (const file of changed) {
        if (file === 'public/data/catalog.json' || listedPacks.has(file))
            continue;
        const assetOwners = new Set([...(beforeOwnership.assets.get(file) ?? []), ...(afterOwnership.assets.get(file) ?? [])]);
        if (assetOwners.size) {
            add(selected, assetOwners);
            continue;
        }
        // Documentation never authorizes executable or dependency changes.
        if (/^(?:README\.md|AGENTS\.md|NOTICE\.md)$|^docs\/.*\.md$|^\.agents\/skills\/.*\.md$/.test(file))
            continue;
        const addedScopes = extensionScopes[file];
        const reviewedGate = file === ANSWER_CHOICE_MATRIX_HOST ||
            file === AFTERNOON_SELECTION_COUNTS_FILE && addedScopes?.every(scope => !beforeOwnership.scopes.includes(scope));
        if ((Object.hasOwn(EXTENSION_DECLARATIONS, file) || ['scripts/source-inventory-extensions.json', 'scripts/source-inventory.ts'].includes(file) || reviewedGate) &&
            addedScopes?.length && addedScopes.every(scope => afterOwnership.scopes.includes(scope))) {
            add(selected, addedScopes);
            continue;
        }
        if (testEntries[file]) {
            add(selected, testEntries[file].scopes);
            continue;
        }
        if (scopedDisplays.includes(file) && Object.hasOwn(SCOPED_DISPLAYS, file)) {
            const scopes = available.filter(scope => scopeFamily(scope) === SCOPED_DISPLAYS[file].family);
            if (scopes.length) {
                add(selected, scopes);
                continue;
            }
        }
        const owned = scopesForOwnedPath(file, available);
        const preparation = /^scripts\/prepare-legacy-(20\d{2}-(?:spring|autumn|special)-(?:am|pm))\.ts$/.exec(file)?.[1] ??
            (file === 'scripts/prepare-s3-002.ts' ? '2016-autumn-am' : undefined);
        if (preparation && owned.length === 1 && owned[0] === preparation) {
            add(selected, owned);
            continue;
        }
        if (owned.length && /^(?:src\/core\/generators\/legacy-|src\/core\/(?:spring|autumn)-|src\/ui\/(?:Legacy|legacy-)|scripts\/(?:import-legacy-|legacy-|source-evidence\/(?:legacy-|stage3-s3-00[12]-review\.json$))|tests\/fixtures\/)/.test(file)) {
            add(selected, owned);
            continue;
        }
        // Changing the selector, its evidence, dependencies, Schema or a common
        // implementation cannot downgrade itself into a narrow verification.
        unknown.push(file);
    }
    if (unknown.length)
        reasons.push('shared, unknown or unowned changes require all tests');
    const profile = forceFull || unknown.length ? 'full' : selected.size ? 'booklets' : 'common';
    return { profile, scopes: profile === 'full' ? afterOwnership.scopes : [...selected].sort(), changed, unknown: [...new Set(unknown)].sort(), reasons, changedRecords: data.changedRecords };
}
