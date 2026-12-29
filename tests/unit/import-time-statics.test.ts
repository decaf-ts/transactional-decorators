import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Metadata } from "@decaf-ts/decoration";
import {
  PACKAGE_NAME,
  SynchronousLock,
  Transaction,
  transactional,
  VERSION,
} from "../../src";

const PACKAGE_ROOT = resolve(__dirname, "../..");
const PACKAGE_VERSION = JSON.parse(
  readFileSync(resolve(PACKAGE_ROOT, "package.json"), "utf8")
).version as string;

const RESTORED_STATICS = {
  transactionals: { name: "", length: 1 },
  isTransactional: { name: "", length: 1 },
} as const;

const REMOVED_EXPORTS = [
  "installTransactionalDecorators",
  "uninstallTransactionalDecorators",
  "TRANSACTIONAL_DECORATORS_EXTENSION",
  "transactionals",
  "isTransactional",
] as const;

type ModuleKind = "esm" | "cjs";

function probeScript(moduleKind: ModuleKind, body: string): string {
  const importMetadata =
    moduleKind === "esm"
      ? 'import { Metadata } from "@decaf-ts/decoration";'
      : 'const { Metadata } = require("@decaf-ts/decoration");';
  const importEntry =
    moduleKind === "esm"
      ? `import * as mod from ${JSON.stringify(
          pathToFileURL(resolve(PACKAGE_ROOT, "lib/esm/index.js")).href
        )};`
      : `const mod = require(${JSON.stringify(
          resolve(PACKAGE_ROOT, "lib/cjs/index.cjs")
        )});`;
  return [importMetadata, importEntry, body].join("\n");
}

function runFreshProcess(moduleKind: ModuleKind, body: string): any {
  const args =
    moduleKind === "esm"
      ? ["--input-type=module", "-e", probeScript(moduleKind, body)]
      : ["-e", probeScript(moduleKind, body)];
  const output = execFileSync(process.execPath, args, {
    cwd: PACKAGE_ROOT,
    encoding: "utf8",
  });
  return JSON.parse(output.trim());
}

function freshImportProbe(moduleKind: ModuleKind) {
  return runFreshProcess(
    moduleKind,
    `
const statics = Object.fromEntries(${JSON.stringify(
      Object.keys(RESTORED_STATICS)
    )}.map((name) => [name, {
  type: typeof Metadata[name],
  name: typeof Metadata[name] === "function" ? Metadata[name].name : null,
  length: typeof Metadata[name] === "function" ? Metadata[name].length : null,
}]));

class ProbeService { work() { return "ok"; } }
const descriptor = Object.getOwnPropertyDescriptor(ProbeService.prototype, "work");
mod.transactional()(ProbeService.prototype, "work", descriptor);
Object.defineProperty(ProbeService.prototype, "work", descriptor);
class PlainService {}

const detachedTransactionals = Metadata.transactionals;
console.log(JSON.stringify({
  library: Metadata.libraries()[mod.PACKAGE_NAME] ?? null,
  version: mod.VERSION,
  packageName: mod.PACKAGE_NAME,
  statics,
  exports: Object.fromEntries(${JSON.stringify(REMOVED_EXPORTS)}.map((name) => [name, typeof mod[name]])),
  behavior: {
    transactionals: Metadata.transactionals(ProbeService),
    isTransactional: Metadata.isTransactional(ProbeService),
    detached: detachedTransactionals(ProbeService),
    plainTransactionals: Metadata.transactionals(PlainService),
    plainIsTransactional: Metadata.isTransactional(PlainService),
  },
}));
`
  );
}

class ImportTimeService {
  @transactional()
  async work() {
    return "result";
  }
}

class PlainService {}

describe("transactional-decorators import-time statics", () => {
  it("installs both restored Metadata statics on import with original arity", () => {
    expect(Metadata.libraries()[PACKAGE_NAME]).toBe(VERSION);
    for (const [name, expected] of Object.entries(RESTORED_STATICS)) {
      const staticFn = (Metadata as any)[name];
      expect(typeof staticFn).toBe("function");
      expect(staticFn.name).toBe(expected.name);
      expect(staticFn.length).toBe(expected.length);
    }
  });

  it("restores Metadata.transactionals and Metadata.isTransactional behavior", async () => {
    expect(
      (Metadata as any).transactionals(ImportTimeService)
    ).toEqual(["work"]);
    expect((Metadata as any).isTransactional(ImportTimeService)).toBe(true);
    expect((Metadata as any).transactionals(PlainService)).toEqual([]);
    expect((Metadata as any).isTransactional(PlainService)).toBe(false);

    const detachedTransactionals = (Metadata as any).transactionals;
    const detachedIsTransactional = (Metadata as any).isTransactional;
    expect(detachedTransactionals(ImportTimeService)).toEqual(["work"]);
    expect(detachedIsTransactional(ImportTimeService)).toBe(true);

    Transaction.setLock(new SynchronousLock());
    await expect(new ImportTimeService().work()).resolves.toBe("result");
    await expect(Transaction.run(() => "ran")).resolves.toBe("ran");
  });

  for (const moduleKind of ["esm", "cjs"] as const) {
    it(`registers library and restores statics on a fresh ${moduleKind} import`, () => {
      const result = freshImportProbe(moduleKind);

      expect(result.packageName).toBe("@decaf-ts/transactional-decorators");
      expect(result.version).toBe(PACKAGE_VERSION);
      expect(result.library).toBe(result.version);
      expect(result.statics).toEqual(
        Object.fromEntries(
          Object.entries(RESTORED_STATICS).map(([name, expected]) => [
            name,
            { type: "function", ...expected },
          ])
        )
      );
      for (const name of REMOVED_EXPORTS) {
        expect(result.exports[name]).toBe("undefined");
      }
      expect(result.behavior).toEqual({
        transactionals: ["work"],
        isTransactional: true,
        detached: ["work"],
        plainTransactionals: [],
        plainIsTransactional: false,
      });
    });
  }
});
