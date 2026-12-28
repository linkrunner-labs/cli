import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import inquirer from "inquirer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { promptAndInsertCode } from "./code-inserter.js";

vi.mock("inquirer", () => ({ default: { prompt: vi.fn() } }));

let directory: string;
let project: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "lr-insert-"));
  project = join(directory, "project");
  mkdirSync(project);
  vi.mocked(inquirer.prompt).mockReset();
});

afterEach(() => {
  rmSync(directory, { force: true, recursive: true });
});

it("previews and inserts into a regular project file after confirmation", async () => {
  const target = join(project, "app.ts");
  writeFileSync(target, "export {};\n");
  vi.mocked(inquirer.prompt).mockResolvedValue({ apply: true });

  const applied = await promptAndInsertCode(
    project,
    { file: "app.ts", line: 1, code: "const ready = true;" },
    "example"
  );

  expect(applied).toBe(true);
  expect(readFileSync(target, "utf8")).toBe("const ready = true;\nexport {};\n");
  expect(readFileSync(`${target}.bak`, "utf8")).toBe("export {};\n");
});

it("skips files that resolve outside the project before prompting", async () => {
  const target = join(directory, "shared.ts");
  writeFileSync(target, "export {};\n");
  symlinkSync(target, join(project, "shared.ts"));

  const applied = await promptAndInsertCode(
    project,
    { file: "shared.ts", line: 1, code: "const ready = true;" },
    "example"
  );

  expect(applied).toBe(false);
  expect(inquirer.prompt).not.toHaveBeenCalled();
  expect(readFileSync(target, "utf8")).toBe("export {};\n");
});
