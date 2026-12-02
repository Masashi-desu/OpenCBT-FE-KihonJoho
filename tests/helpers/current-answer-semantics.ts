import test from "node:test";
import assert from "node:assert/strict";
// This independent oracle covers the current and sample canonical definitions.
// AM467 is fully checked by stage1-am-meaning.test.ts.
import { currentPublicDefinitions as additionalDefinitions } from "../../src/core/generators";
import { assertReviewedStemMeaning } from "../fixtures/reviewed-stem-meanings";
import stemReview from "../fixtures/reviewed-stem-cohort.json";
import { parametersForSeed } from "../../src/core/generation";
import { fixture } from "../fixtures";
import type { GeneratedBody } from "../../src/core/generators/definition";
import type { Block } from "../../src/core/types";
import facts from "../fixtures/knowledge-pairs.json";
import { verifyRecoveryAudit } from "../fixtures/2025-b-6-recovery";
import { aprilGeneratorOracle } from "../fixtures/april-generator-oracle";
import { decemberGeneratorOracle } from "../fixtures/december-generator-oracle";
import {decAGeneratorOracle} from "../fixtures/dec-a-generator-oracle";

const text = (b: Block): string =>
  b.type === "paragraph" || b.type === "code"
    ? b.text
    : b.type === "table"
      ? b.rows[0].join("｜")
      : "";
const choices = (b: GeneratedBody) =>
  b.choices.map((c) => c.map(text).join("\n"));
const code = (b: GeneratedBody) =>
  b.prompt
    .filter((x): x is Extract<Block, { type: "code" }> => x.type === "code")
    .map((x) => x.text)
    .join("\n");
const paragraph = (b: GeneratedBody) => b.prompt.map(text).join("\n");
function unique(
  b: GeneratedBody,
  predicate: (choice: string, i: number) => boolean,
) {
  const winners = choices(b).flatMap((c, i) => (predicate(c, i) ? [i] : []));
  assert.deepEqual(winners, [b.correctIndex ?? 0], paragraph(b));
}
const permutation = <T>(v: T[]): T[][] =>
  v.length
    ? v.flatMap((x, i) =>
        permutation(v.filter((_, j) => i !== j)).map((rest) => [x, ...rest]),
      )
    : [[]];
const tables = (b: GeneratedBody) =>
  b.prompt.filter(
    (x): x is Extract<Block, { type: "table" }> => x.type === "table",
  );
const norm = (s: string) => s.replace(/[\s，、]/g, "");
const exprIndex = (s: string, name: string, offset: number) =>
  s === name || norm(s) === norm(`${name}−${offset}`);

function semantic(source: string, b: GeneratedBody, v: number[]) {
  if (assertReviewedStemMeaning(source, b, v)) return;
  if (source.startsWith("sample-2022-dec-a-")) return decAGeneratorOracle(Number(source.split("-").at(-1)),b,v);
  if (source.startsWith("sample-2022-apr-b-")) return aprilGeneratorOracle(Number(source.split("-").at(-1)), b, v);
  if (source.startsWith("sample-2022-dec-b-")) return decemberGeneratorOracle(Number(source.split("-").at(-1)), b, v);
  const cs = choices(b),
    t = tables(b),
    program = code(b),
    prompt = paragraph(b);
  switch (source) {
    case "2023-a-2": {
      const before = t[0].rows,
        after = t[1].rows,
        order = before.map((r) => r[1]);
      const insertAt = [1, 2, 0, 3][v[0]],
        linked = [order[0], order[2], order[1]];
      linked.splice(insertAt, 0, "社員G");
      const address = new Map(after.map((r) => [r[1], r[0]])),
        changed: string[] = [];
      for (const row of before) {
        const i = linked.indexOf(row[1]),
          current = after.find((r) => r[1] === row[1])!;
        for (const [col, other] of [
          [2, i + 1],
          [3, i - 1],
        ])
          if ((address.get(linked[other]) ?? "0") !== row[col])
            changed.push(current[col]);
      }
      unique(b, (c) => norm(c) === changed.sort().join(""));
      return;
    }
    case "2023-a-6": {
      const list = b.prompt.find((x) => x.type === "list")!;
      assert(list.type === "list");
      const deps = list.items
        .filter((s) => !s.startsWith("{"))
        .map((s) => s.split(/ → |[{}，]/).filter(Boolean));
      unique(b, (c) => {
        const [a, mid, end] = c.split(" → ");
        return (
          deps.some((r) => r[0] === a && r.includes(mid)) &&
          deps.some((r) => r[0] === mid && r.includes(end))
        );
      });
      return;
    }
    case "2023-a-10": {
      assert(prompt.includes("最初に検査"));
      const diagram = b.prompt.find(block => block.type === "diagram");
      assert(diagram?.scene.kind === "source_figure");
      assert.deepEqual(diagram.scene.values, v);
      const devices = v[1] === 0
        ? ["ファイアウォール", "SSLアクセラレータ"]
        : ["SSLアクセラレータ", "ファイアウォール"];
      const terminator = devices.find(device => prompt.includes("TLSの復号を" + device + "で行い"));
      assert(terminator);
      const firstPlain = devices[0] === terminator ? "b" : "c";
      assert.deepEqual(choices(b), ["a", "b", "c", "d"]);
      assert(diagram.alt.includes(devices.join("、")));
      assert(diagram.alt.includes("位置記号は上からa、b、c、d。"));
      assert(diagram.alt.includes("TLSを" + terminator + "で復号する"));
      unique(b, choice => choice === firstPlain);
      assert(b.explanation.includes("直後の" + firstPlain));
      return;
    }
    case "2023-a-11": {
      const target = [...prompt.matchAll(/[①②③④⑤⑥]/g)].map(
        (m) => "①②③④⑤⑥".indexOf(m[0]) + 1,
      );
      const trace = (x: number, y: number) => {
        const path = [1, 2];
        while (x !== y) {
          path.push(3, x > y ? 4 : 5, 2);
          if (x > y) x -= y;
          else y -= x;
        }
        return [...path, 6];
      };
      const values = [
        [2, 1],
        [1, 2],
        [3, 2],
        [2, 3],
      ];
      unique(
        b,
        (_, i) =>
          JSON.stringify(trace(...(values[i] as [number, number]))) ===
          JSON.stringify(target),
      );
      return;
    }
    case "2023-a-13": {
      const diagram = b.prompt.find((x) => x.type === "diagram")!;
      assert(
        diagram.type === "diagram" && diagram.scene.kind === "source_figure",
      );
      const days = diagram.scene.values;
      const duration = (d: number[]) =>
        Math.max(
          d[0] + d[1] + d[4] + d[6],
          d[0] + d[2] + d[6],
          d[0] + d[3] + d[5] + d[6],
        );
      const candidates = "ABCDEFG"
        .split("")
        .map((task, i) => {
          const shorter = [...days];
          shorter[0]++;
          shorter[i]--;
          return {
            task,
            ok: duration(shorter) <= duration(days),
            cost: Number(t[0].rows[i][1]),
          };
        })
        .filter((r) => r.ok);
      const cheapest = Math.min(...candidates.map((r) => r.cost));
      unique(b, (c) =>
        candidates.some((r) => r.task === c && r.cost === cheapest),
      );
      return;
    }
    case "2024-a-3": {
      const [[, cx, cy], [, mx, my]] = t[0].rows;
      const h =
        (Number(my) - Number(mx)) /
        (Number(cx) - Number(cy) + Number(my) - Number(mx));
      unique(b, (c) => Math.abs(Number(c) - h) < 1e-9);
      return;
    }
    case "2024-a-19":
      unique(b, (_, i) => i === v[0]);
      return; // Geometric covariance tested independently in full-coverage.
    case "2024-a-20": {
      const rights = new Set(["特許権", "実用新案権", "意匠権", "商標権"]);
      assert(prompt.includes("産業財産権と総称される四つの権利"));
      assert(cs.every((c) => c.split("、").length === 4));
      unique(b, (c) => {
        const parts = c.split("、");
        return new Set(parts).size === 4 && parts.every((p) => rights.has(p));
      });
      return;
    }
    case "2025-a-3": {
      // In-order traversal of the drawing's topology, with mirrored children.
      const tree: [number | undefined, number | undefined][] = [
        [1, 2],
        [3, 4],
        [5, 6],
        [undefined, undefined],
        [undefined, undefined],
        [undefined, undefined],
        [undefined, undefined],
      ];
      const visit = (i: number): number[] => {
        const [left, right] = v[1] ? [...tree[i]].reverse() : tree[i];
        return [
          ...(left === undefined ? [] : visit(left)),
          i,
          ...(right === undefined ? [] : visit(right)),
        ];
      };
      const expected = visit(0)
        .map((i) => "abcdefg"[(i + v[0]) % 7])
        .join("＜");
      unique(b, (c) => c === expected);
      return;
    }
    case "2025-a-4": {
      const [bf, tr, delta, years] = v,
        available = bf + delta * years,
        repair = tr - delta * years;
      unique(
        b,
        (c) =>
          Number(c) === Number((1 - repair / (available + repair)).toFixed(4)),
      );
      return;
    }
    case "2025-a-6": {
      const input = program.match(/'M\d+'/g)!.map((x) => x.slice(1, -1));
      const rows = t[0].rows.map((r) => r[2]),
        query = (c: string) => {
          const parts = c.match(/仕入先ID (>=|<=|<>|=|<|>) '(M\d+)'/g)!;
          const truth = (part: string, id: string) => {
            const m = / (>=|<=|<>|=|<|>) '(M\d+)'/.exec(part)!;
            switch (m[1]) {
              case "=":
                return id === m[2];
              case "<>":
                return id !== m[2];
              case ">=":
                return id >= m[2];
              case "<=":
                return id <= m[2];
              case "<":
                return id < m[2];
              default:
                return id > m[2];
            }
          };
          return rows.map((id) =>
            c.includes(" OR ")
              ? parts.some((p) => truth(p, id))
              : parts.every((p) => truth(p, id)),
          );
        };
      const expected = rows.map((id) =>
        v[0] === 0
          ? input.includes(id)
          : v[0] === 1
            ? !input.includes(id)
            : v[0] === 2
              ? id >= input[0] && id <= input[1]
              : id < input[0] || id > input[1],
      );
      unique(b, (c) => JSON.stringify(query(c)) === JSON.stringify(expected));
      return;
    }
    case "2025-a-7": {
      const [gb, rate, minutes, overhead] = v;
      const bits = BigInt(gb) * 8000000000n * BigInt(100 + overhead),
        capacity = BigInt(rate) * 1000000n * BigInt(minutes) * 60n;
      const rounded = Number((bits * 2n + capacity) / (2n * capacity));
      unique(b, (c) => Number(c) === rounded);
      return;
    }
    case "2025-a-14": {
      const edges = [
        [0, 1, v[0]],
        [1, 2, v[1]],
        [2, 3, v[2]],
        [3, 4, v[3]],
        [1, 6, v[4]],
        [6, 2, 0],
        [1, 3, v[5]],
        [2, 7, v[6]],
        [7, 3, 0],
        [2, 4, v[7]],
        [4, 5, v[8]],
      ];
      const paths = (n: number, total: number): number[] =>
        n === 5
          ? [total]
          : edges
              .filter(([from]) => from === n)
              .flatMap(([, next, time]) => paths(next, total + time));
      unique(b, (c) => Number(c) === Math.max(...paths(0, 0)));
      return;
    }
    case "2026-a-1": {
      const [, x, y] = t[0].rows[0],
        [, z, w] = t[0].rows[1];
      const groups = t[0].columns[0].startsWith("入力")
        ? [
            [x, y],
            [z, w],
          ]
        : [
            [x, z],
            [y, w],
          ];
      unique(b, (c) => groups.every(([a, d]) => c.includes(`${a}＋${d}＝1`)));
      return;
    }
    case "2026-a-6": {
      unique(b, (_, i) => {
        const diagram = b.choices[i][0];
        assert(
          diagram.type === "diagram" && diagram.scene.kind === "source_figure",
        );
        const signals = diagram.scene.values;
        return signals.slice(14).every((y, j) => {
          const a = Boolean(signals[j]) !== Boolean(v[0] & 1),
            d = Boolean(signals[j + 7]) !== Boolean(v[0] & 2);
          const mid = (a && d) !== Boolean(v[0] & 4);
          return Number(mid !== Boolean(v[0] & 8)) === y;
        });
      });
      return;
    }
    case "2026-a-7": {
      unique(b, (c) => {
        const rows = t[0].rows.map((r) => [...r]);
        if (c.startsWith("DELETE")) return false;
        if (c.startsWith("INSERT"))
          rows.push([/VALUES \('([^']+)'/.exec(c)?.[1] ?? "NULL"]);
        else {
          const newKey = /SET 商品コード = '([^']+)'/.exec(c)![1];
          for (const row of rows)
            if (
              c.includes("在庫数 >= 20")
                ? Number(row[4]) >= 20
                : c.includes(`WHERE 商品コード = '${row[0]}'`)
            )
              row[0] = newKey;
        }
        const keys = rows.map((r) => r[0]);
        return keys.includes("NULL") || new Set(keys).size !== keys.length;
      });
      return;
    }
    case "2026-a-9": {
      const factor = (s: string) =>
        /パスワード|PIN|暗証番号|秘密の質問/.test(s)
          ? "knowledge"
          : /静脈|指紋|顔/.test(s)
            ? "biometric"
            : "possession";
      unique(b, (c) => new Set(c.split("、").map(factor)).size === 2);
      return;
    }
    case "2026-a-18":
      unique(b, (c) => !c.includes("学習"));
      return;
    case "2026-a-20": {
      assert(prompt.includes("利用を行う上で生じる制約"));
      const constraints = [
        "著作権の譲渡だけでは、B社の著作者名をA社の著作者名へ変更することは認められない。",
        "著作権の譲渡だけでは、B社の意に反する図の改変が自由に認められるわけではない。",
        "社内利用だけの許諾では、A社が未公表の図を公表することは認められない。",
        "複製の許諾を受けていないA社は、B社に留保された複製権に基づく許諾を得る必要がある。",
      ];
      assert(
        prompt.includes(
          v[0] >= 2 ? "著作権をB社に留保" : "著作権を全てA社へ譲渡",
        ),
      );
      if (v[0] === 2) {
        assert(prompt.includes("社内での利用だけを許諾"));
        assert(prompt.includes("公開に同意していない"));
      }
      unique(b, (c) => c === constraints[v[0]]);
      assert(cs.every((c) => c.endsWith("。")));
      return;
    }
    case "2023-b-1": {
      assert.match(program, /for \(j を 2 から iの正の平方根の整数部分 まで 1 ずつ増やす\) \/\/ α/);
      unique(b, (c) => {
        const [upper, condition] = c.split("｜");
        const max = /^maxNum(?: − (\d+))?( ＋ 1)?$/.exec(upper);
        assert(max);
        assert.match(condition, /^i ÷ j の(?:余りが 0 と等しい|商が 1 と等しくない)$/);
        const testedMaxima = [v[0] + 2, v[0] + 3, v[1], 50];
        return testedMaxima.every((limit) => {
          const end = limit - Number(max[1] ?? 0) + Number(!!max[2]);
          const actual = Array.from({ length: end - 1 }, (_, n) => n + 2).filter((i) => {
            for (let j = 2; j * j <= i; j++) {
              if (condition.includes("余り") ? i % j === 0 : Math.floor(i / j) !== 1)
                return false;
            }
            return true;
          });
          const primes: number[] = [];
          for (let n = 2; n <= limit - v[0]; n++)
            if (primes.every((p) => n % p !== 0)) primes.push(n);
          return actual.join() === primes.join();
        });
      });
      return;
    }
    case "2023-b-2": {
      const procedures = new Map(
        program
          .split("○")
          .filter(Boolean)
          .map((s) => {
            const [name, ...lines] = s.trim().split("\n");
            return [name, lines.map((s) => s.trim())] as const;
          }),
      );
      const expand = (name: string): string[] =>
        procedures
          .get(name)!
          .flatMap((s) =>
            s.endsWith("()") ? expand(s) : [/"([ABC])"/.exec(s)![1]],
          );
      unique(b, (c) => norm(c) === expand("proc2()").join(""));
      return;
    }
    case "2023-b-3": {
      assert.match(program, /整数型: pivot, i, j\s+pivot ← data\[\(first ＋ last\) ÷ 2 の商\]/);
      const input = /data ← \{([^}]+)\}/
        .exec(program)![1]
        .split(",")
        .map(Number);
      const array = [NaN, ...input],
        pivot = array[3];
      let left = 1,
        right = 5;
      for (let step = 0; step < 20; step++) {
        while (array[left] < pivot) left++;
        while (array[right] > pivot) right--;
        if (left >= right) break;
        [array[left], array[right]] = [array[right], array[left]];
        left++;
        right--;
      }
      unique(b, (c) => c === array.slice(1).join(" "));
      return;
    }
    case "2023-b-4": {
      const slots = new Map<number, number>();
      const size = v[0];
      for (const n of v.slice(2)) {
        const positions = [n % size, (n + v[1]) % size];
        const empty = positions.find((i) => !slots.has(i));
        if (empty !== undefined) slots.set(empty, n);
      }
      const expected = `{${Array.from({ length: size }, (_, i) => slots.get(i) ?? -1).join(", ")}}`;
      unique(b, (c) => c === expected);
      return;
    }
    case "2023-b-5": {
      assert.match(program, /実数型: similarity, numerator, denominator, temp ← 0\n {4}整数型: i\n {4}numerator ← 0/);
      assert.match(program, /denominator ← tempの正の平方根/);
      assert.match(program, /similarity ← numerator ÷ denominator\n {4}return similarity/);
      const loop = /for \(i を (.+) から (.+) まで 1 ずつ(増やす|減らす)\)\n\s+numerator ← numerator ＋ 【a】/.exec(program);
      assert(loop);
      assert.equal(loop[3], v[1] ? "減らす" : "増やす");
      const formula = b.prompt.find((block) => block.type === "formula");
      assert(formula);
      assert.equal(formula.text, String.raw`\frac{a_1 b_1 + a_2 b_2 + \cdots + a_n b_n}{\sqrt{a_1^2 + a_2^2 + \cdots + a_n^2}\sqrt{b_1^2 + b_2^2 + \cdots + b_n^2}}`);
      assert.equal(new Set(cs).size, 9);
      const probes = [
        [[2], [3]],
        [[-2], [3]],
        [[0, -3], [4, 1]],
        [[1, 2, 3], [2, 1, 4]],
      ];
      unique(b, (c) => {
        const [a, d] = c.split("｜");
        const subscripts = [...a.matchAll(/\[i(?: − (\d+))?\]/g)];
        assert.equal(subscripts.length, a.endsWith("の2乗") ? 1 : 2);
        return probes.every(([x, y]) => {
          const bound = (s: string) => {
            const n = /^vector1の要素数(?: ＋ (\d+))?$/.exec(s);
            return n ? x.length + Number(n[1] ?? 0) : Number(s);
          };
          const step = loop[3] === "増やす" ? 1 : -1;
          const [start, end] = [bound(loop[1]), bound(loop[2])];
          assert.equal(end, start + step * (x.length - 1));
          let numerator = 0;
          for (let i = start; i !== end + step; i += step) {
            const element = (vector: number[], index: number) =>
              vector[i - Number(subscripts[index][1] ?? 0) - 1];
            const first = element(x, 0);
            const term = a.endsWith("の2乗") ? first ** 2 : first * element(y, 1);
            numerator += a.endsWith("の正の平方根") ? Math.sqrt(term) : term;
          }
          const [firstNorm, secondNorm] = [Math.hypot(...x), Math.hypot(...y)];
          const denominator = d.startsWith("denominator ×") ? firstNorm * secondNorm :
            d.startsWith("denominator ＋") ? firstNorm + secondNorm : secondNorm;
          const innerProduct = x.reduce((sum, value, i) => sum + value * y[i], 0);
          return Math.abs(numerator / denominator - innerProduct / firstNorm / secondNorm) < 1e-12;
        });
      });
      return;
    }
    case "2024-b-1": {
      const variables = ["x", "y", "z"],
        returned = variables[v[1]],
        fallback = variables[(v[1] + 1) % 3],
        last = variables[(v[1] + 2) % 3];
      const evalCondition = (s: string, env: Record<string, number>) => {
        const terms = s.split(/ and | or /).map((p) => {
          const [a, op, d] = p.split(" ");
          return op === ">" ? env[a] > env[d] : env[a] < env[d];
        });
        return s.includes(" or ") ? terms.some(Boolean) : terms.every(Boolean);
      };
      unique(b, (c) =>
        permutation([1, 2, 3]).every((values) => {
          const env = Object.fromEntries(
            variables.map((name, i) => [name, values[i]]),
          );
          const result = evalCondition(c, env)
            ? env[returned]
            : (v[0] ? env[fallback] < env[last] : env[fallback] > env[last])
              ? env[fallback]
              : env[last];
          return result === (v[0] ? Math.min(...values) : Math.max(...values));
        }),
      );
      return;
    }
    case "2024-b-2": {
      // A candidate is a correct algorithm only if it converts all witnesses,
      // not merely the displayed example (one-digit/palindrome coincidences).
      const run = (c: string, digits: string) => {
        let result = 0;
        for (let i = 1; i <= digits.length; i++) {
          const digit = Number(
            digits[c.includes("length − i") ? digits.length - i : i - 1],
          );
          if (c.startsWith("result ×")) result = result * v[0] + digit;
          else
            result +=
              digit *
              (c.includes("^i")
                ? v[0] ** i
                : c.includes("^(i − 1)")
                  ? v[0] ** (i - 1)
                  : 1);
        }
        return result;
      };
      unique(b, (c) =>
        Array.from({ length: 256 }, (_, n) => n).every(
          (n) => run(c, n.toString(v[0])) === n,
        ),
      );
      return;
    }
    case "2024-b-3":
      unique(b, (c) => {
        const index = (n: string) => (v[0] ? `${n} − ${v[0]}` : n);
        return (
          c ===
          `adjMatrix[${index("u")}, ${index("v")}] ← 1\nadjMatrix[${index("v")}, ${index("u")}] ← 1`
        );
      });
      return;
    case "2024-b-4": {
      const match = /merge\(\{([^}]+)\}, \{([^}]+)\}\)/.exec(prompt)!;
      const a = match[1].split(",").map(Number),
        d = match[2].split(",").map(Number);
      // Remaining data2 consists exactly of its elements larger than max(data1).
      unique(
        b,
        (c) => Number(c) === d.filter((x) => x > Math.max(...a)).length,
      );
      return;
    }
    case "2024-b-5": {
      assert.match(code(b), /allItems ← ordersに含まれる文字列を重複なく辞書順に格納した配列/);
      assert.match(code(b), /otherItems ← allItemsの複製から値がitemである要素を除いた配列/);
      assert.match(code(b), /実数型: valueL, maxL ← −∞/);
      assert.match(code(b), /relatedItem ← otherItems\[i\]/);
      const orders = t[0].rows.map((r) => r[1].split(", "));
      unique(b, (c) => {
        const [a, d, scale] = c.split("｜");
        return ["A", "B", "C", "D", "E"].every((item) => {
          const kx = orders.filter((o) => o.includes(item)).length;
          return ["A", "B", "C", "D", "E"]
            .filter((x) => x !== item)
            .every((other) => {
              const ky = orders.filter((o) => o.includes(other)).length,
                m = orders.filter(
                  (o) => o.includes(item) && o.includes(other),
                ).length;
              const countM = a === "arrayM[i]" ? m : ky,
                countK = d === "arrayK[i]" ? ky : m;
              const factor =
                scale === "ordersの要素数"
                  ? orders.length
                  : scale === "arrayK[i]"
                    ? countK
                    : scale === "itemCount"
                      ? kx
                      : scale === "1"
                        ? 1
                        : scale === "otherItemsの要素数"
                          ? 4
                          : scale === "allItemsの要素数"
                            ? 5
                            : (kx * countK) / orders.length;
              const actual = (countM * factor) / (kx * countK),
                expected = [
                  (m * orders.length) / (kx * ky),
                  m / kx,
                  m / orders.length,
                  m / ky,
                ][v[0]];
              return (
                Number.isFinite(actual) && Math.abs(actual - expected) < 1e-9
              );
            });
        });
      });
      return;
    }
    case "2025-b-3":
      unique(b, (c) => {
        const [a, d] = c.split("｜");
        return exprIndex(a, "stackPos", v[0]) && d === "stackPos − 1";
      });
      return;
    case "2025-b-4": {
      assert.match(code(b), /整数型: i, j, lenData, lenKey/);
      assert.match(code(b), /lenData ← dataの要素数/);
      assert.match(code(b), /lenKey ← keyの要素数/);
      assert.match(code(b), /\(lenData − lenKey \+ 1\)が0以下のときは、繰返し処理を実行しない/);
      assert.doesNotMatch(code(b), /1からdataの要素数/);
      const match = /search\(\{([^}]+)\}, \{([^}]+)\}\)/.exec(prompt)!;
      const strings = match
        .slice(1)
        .map((s) => [...s.matchAll(/"([abc])"/g)].map((m) => m[1]).join(""));
      let count = 0;
      for (let i = 0; i <= strings[0].length - strings[1].length; i++)
        for (let prefix = 1; prefix <= strings[1].length; prefix++) {
          if (strings[0].slice(i, i + prefix) !== strings[1].slice(0, prefix))
            break;
          count++;
        }
      unique(b, (c) => Number(c) === count);
      return;
    }
    case "2025-b-6": verifyRecoveryAudit(b); return;
    case "2025-b-5": {
      assert.match(code(b), /整数型: row ← dataの行数/);
      assert.match(code(b), /整数型: col ← dataの列数/);
      assert.match(code(b), /整数型: r, c/);
      assert.match(code(b), /for \(r を 1 から row まで 1 ずつ増やす\)/);
      assert.match(code(b), /for \(c を 1 から col まで 1 ずつ増やす\)/);
      assert.match(code(b), /result\[r, c\] ← \(dataの行番号rの要素の和\) ×\s+\(dataの列番号cの要素の和\) ÷ t/);
      const rows = t[0].rows.map((r) => r.slice(1).map(Number)),
        total = rows.flat().reduce((a, d) => a + d, 0);
      const expected = rows.map((row, i) =>
        Number(
          (
            (row.reduce((a, d) => a + d, 0) *
              rows.reduce((sum, r) => sum + r[i], 0)) /
            total
          ).toFixed(2),
        ),
      );
      unique(b, (c) =>
        c
          .split("｜")
          .map(Number)
          .every((n, i) => n === expected[i]),
      );
      return;
    }
    case "2026-b-1": {
      assert.match(code(b), /整数型: len ← dataの要素数/);
      if (v[0] === 1) assert.match(code(b), /top ← data\[len\]/);
      const bound = (raw: string) => {
        const s = raw.replace(/\s/g, "");
        if (s === "len") return v[1];
        const minus = /^len−(\d+)$/.exec(s);
        if (minus) return v[1] - Number(minus[1]);
        assert.match(s, /^\d+$/);
        return Number(s);
      };
      unique(b, (c) => {
        assert.match(c, /len/);
        const match = /^(.+)から(.+)まで1ずつ(減らす|増やす)$/.exec(c);
        assert.ok(match);
        const start = bound(match[1]),
          end = bound(match[2]),
          a = Array.from({ length: v[1] }, (_, i) => i + 1),
          top = a.slice(-v[0]),
          step = match[3] === "減らす" ? -1 : 1;
        for (
          let i = start;
          step < 0 ? i >= end : i <= end;
          i += step
        )
          a[i - 1] = a[i - v[0] - 1];
        a.splice(0, v[0], ...top);
        return (
          JSON.stringify(a) ===
          JSON.stringify([
            ...top,
            ...Array.from({ length: v[1] - v[0] }, (_, i) => i + 1),
          ])
        );
      });
      return;
    }
    case "2026-b-4":
      unique(b, (c) => {
        const [a, d] = c.split("｜");
        return a === "pointerList[p]" && exprIndex(d, "pointerList[p]", v[0]);
      });
      return;
    case "2026-b-5":
      assert.match(code(b), /整数型の配列: tempVector\n/);
      unique(b, (c) => {
        const [a, d] = c.split("｜");
        const i = v[0] ? `i − ${v[0]}` : "i",
          j = v[0] ? `j − ${v[0]}` : "j";
        return (
          a === `colors[${i}]` &&
          d === `colors[${j}] が colorVector[k] と等しい`
        );
      });
      return;
    case "2023-b-6": {
      const all = b
        .contexts!.flatMap((c) =>
          c.blocks.flatMap((x) => (x.type === "list" ? x.items : [])),
        )
        .join("\n");
      const risks = [
        all.includes("初期設定のまま"),
        all.includes("暗号化せず") &&
          all.includes("配送区間は暗号化されていない"),
        all.includes("平文で社内サーバ") && all.includes("認証しない"),
        all.includes("全社員の配布リスト") &&
          all.includes("復号鍵は業務の担当者以外"),
      ];
      unique(b, (_, i) => risks[i]);
      return;
    }
    case "2024-b-6": {
      const goals = [
          /不正ログイン/,
          /業務データの保存/,
          /本人が特定できない/,
          /通信の盗聴/,
        ],
        protections = [
          /2要素/,
          /ダウンロードとコピーを禁止/,
          /従業員ごとのID/,
          /TLS/,
        ];
      const goal = goals.findIndex((g) => g.test(prompt));
      unique(b, (c) => protections[goal].test(c));
      return;
    }
    default:
      throw Error(`Missing semantic oracle: ${source}`);
  }
}

const knowledgeIds = new Set(facts.map((r) => r.source));

import type { Bundle } from "../../src/core/types";
import { scopeForQuestion } from "../../scripts/ci/booklet-scope.mjs";

/** Canonical current/sample semantic oracles are a separate domain from
 * historical AM/PM oracles. Metadata ownership is checked against real sources. */
export function answerSemanticsInventory(bundle: Bundle) {
  const groups = new Map<string, {scope:string; sourceIds:string[]; names:string[]}>();
  assert.equal(new Set(additionalDefinitions.map(d => d.source)).size, additionalDefinitions.length);
  assert.equal(new Set(facts.map(f => f.source)).size, facts.length);
  for (const fact of facts) assert(additionalDefinitions.some(d => d.source === fact.source), fact.source);
  for (const d of additionalDefinitions) {
    const templates = bundle.templates.filter(t => t.generatorRef.id === "generator-source-" + d.source);
    assert.equal(templates.length, 1, d.source + ": semantic source has one distributed template");
    const ref = templates[0].baseQuestionRef, base = bundle.questions.find(q => q.id === ref.questionId && q.revision === ref.revision);
    assert(base, d.source);
    const scope = scopeForQuestion(base); assert(scope, d.source + ": semantic source has explicit booklet ownership");
    const group: {scope:string; sourceIds:string[]; names:string[]} = groups.get(scope) ?? {scope, sourceIds:[], names:[]};
    group.sourceIds.push(d.source);
    group.names.push(d.source + (knowledgeIds.has(d.source)
      ? ": every knowledge target preserves its source question and has one correct answer"
      : ": independent solution and uniqueness at baseline/bounds/64 seeds"));
    groups.set(scope, group);
  }
  return [...groups.values()].sort((a,b) => a.scope.localeCompare(b.scope));
}

export function registerBookletAnswerSemantics(scope: string) {
  const owned = answerSemanticsInventory(fixture()).find(group => group.scope === scope);
  assert(owned && owned.sourceIds.length, scope + ": no applicable canonical semantic oracle");
  const sources = new Set(owned.sourceIds);
for (const fact of facts.filter(fact => sources.has(fact.source)))
  test(`${fact.source}: every knowledge target preserves its source question and has one correct answer`, () => {
    const d = additionalDefinitions.find((d) => d.source === fact.source)!;
    const review = stemReview.rows.find(row => row.source === fact.source && row.outcome === "revised");
    const previousVersion = ["2024-a-5", "2024-a-10", "2025-a-1", "2026-a-11", "2026-a-12"].includes(d.source)
      ? "3.5.0"
      : ["2025-a-13", "2025-a-16", "2025-a-17", "2026-a-8", "2026-a-15"].includes(d.source) || d.source.includes("-b-") || d.source === "2023-a-10" ? "3.4.0" : "3.2.0";
    assert.equal(d.version, review ? "3.7.0" : previousVersion);
    assert.equal(d.fields[0].maximum + 1, fact.pairs.length + (review ? 1 : 0));
    for (const [target, pair] of fact.pairs.entries())
      for (let rotation = 0; rotation < 3; rotation++) {
        const b = d.build([target, rotation]);
        assert(!paragraph(b).includes("誤っている"));
        if (fact.answerForm === "audit") {
          assert(paragraph(b).includes("指摘事項として監査報告書に記載すべき"));
          const failures = "failures" in fact ? fact.failures! : [];
          unique(b, (choice) => failures.includes(choice));
          assert(choices(b).includes(failures[target]));
          assert(
            choices(b).every(
              (choice) =>
                failures.includes(choice) ||
                fact.pairs.some(([, meaning]) => meaning === choice),
            ),
          );
        } else if (fact.answerForm === "statements") {
          assert(paragraph(b).includes("LAN間接続装置に関する記述"));
          unique(b, (choice) =>
            fact.pairs.some(
              ([name, meaning]) => choice === `${name}は、${meaning}。`,
            ),
          );
        } else if (fact.answerForm === "comparison") {
          assert.match(paragraph(b), /HTTPとHTTPS.*HTTPSだけ/);
          const shared = "sharedFeatures" in fact ? fact.sharedFeatures! : [];
          unique(b, (choice) =>
            fact.pairs.some(([, meaning]) => choice === meaning),
          );
          assert(choices(b).includes(pair[1]));
          assert(
            choices(b).every(
              (choice) => choice === pair[1] || shared.includes(choice),
            ),
          );
        } else {
          const termChoice =
            fact.answerForm === "term" || fact.answerForm === "purpose";
          const promptSubjects = "promptSubjects" in fact ? fact.promptSubjects : undefined;
          assert(paragraph(b).includes(promptSubjects?.[target] ?? pair[termChoice ? 1 : 0]), d.source);
          assert(
            choices(b).every((choice) =>
              fact.pairs.some((pair) => choice === pair[termChoice ? 0 : 1]),
            ),
          );
          unique(b, (choice) => choice === pair[termChoice ? 0 : 1]);
        }
        assert(b.explanation.includes(pair[0]));
        assert(b.explanation.includes(pair[1]));
      }
    if (review) {
      const selector = fact.pairs.length;
      assert.equal(review.selector, selector);
      const values = [selector, ...review.reference.slice(1)];
      assert(assertReviewedStemMeaning(d.source, d.build(values), values));
    }
  });

for (const d of additionalDefinitions.filter(
  (d) => !knowledgeIds.has(d.source) && sources.has(d.source),
))
  test(`${d.source}: independent solution and uniqueness at baseline/bounds/64 seeds`, async () => {
    const t = fixture().templates.find(
      (t) => t.generatorRef.id === `generator-source-${d.source}`,
    )!;
    const values = [
      d.reference,
      ...d.fields.flatMap((f, i) =>
        [f.minimum, f.maximum].map((n) =>
          d.reference.map((x, j) => (i === j ? n : x)),
        ),
      ),
    ];
    for (let seed = 0; seed < 64; seed++)
      values.push(
        (await parametersForSeed(seed.toString(16).padStart(32, "0"), t))
          .values,
      );
    for (const value of values) {
      let body: GeneratedBody;
      try {
        body = d.build(value);
      } catch (e) {
        if (e instanceof Error && e.message === "PARAMETER_CONSTRAINT")
          continue;
        throw e;
      }
      semantic(d.source, body, value);
    }
  });
}
