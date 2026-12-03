import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? arquivos(p) : /\.(ts|tsx|js|mjs)$/.test(n) ? [p] : [];
  });
}

describe("isolamento do three", () => {
  const raiz = process.cwd();
  const todos = [...arquivos(join(raiz, "src")), ...arquivos(join(raiz, "config"))];

  it("só src/cena/ importa three", () => {
    const fora = todos.filter((f) => {
      const rel = relative(raiz, f).split(sep).join("/");
      if (rel.startsWith("src/cena/")) return false;
      return /from\s+["']three(\/[^"']*)?["']|import\(\s*["']three/.test(readFileSync(f, "utf8"));
    });
    expect(fora).toEqual([]);
  });

  it("a cena entra só por import() dinâmico", () => {
    const main = readFileSync(join(raiz, "src", "main.ts"), "utf8");
    expect(main).toMatch(/import\(\s*["']\.\/cena\/index["']\s*\)/);
    expect(main).not.toMatch(/^import\s+[^(]*["']\.\/cena\//m);
  });
});
