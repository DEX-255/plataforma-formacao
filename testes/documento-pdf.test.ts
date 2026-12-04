import { describe, it, expect } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { acharChrome, abrirImpressora } from "../documento/pdf";
import { montarHtml } from "../documento/gerar";

/**
 * `RF-H3` — saída em PDF, um arquivo por pessoa. O gerador imprime com o
 * Chrome da máquina; aqui se confere que ele acha o Chrome e que o que sai é
 * PDF de verdade.
 */

describe("acharChrome", () => {
  it("CHROME no ambiente vence os caminhos conhecidos", () => {
    expect(acharChrome("/meu/chrome", (c) => c === "/meu/chrome")).toBe("/meu/chrome");
  });

  it("CHROME apontando para nada não cai em outro Chrome sem avisar", () => {
    // Quem definiu a variável quis aquele Chrome. Usar outro em silêncio
    // esconderia o engano.
    expect(acharChrome("/nao/existe", () => false)).toBeNull();
  });

  it("sem variável, usa o primeiro caminho conhecido que existir", () => {
    expect(acharChrome(undefined, (c) => c === "/usr/bin/chromium")).toBe("/usr/bin/chromium");
  });

  it("sem Chrome nenhum, devolve nada — e o gerador segue só com HTML", () => {
    expect(acharChrome(undefined, () => false)).toBeNull();
  });
});

const chrome = acharChrome();

describe.skipIf(!chrome)("a impressão de verdade", () => {
  it("sai um PDF A4 do documento", () => {
    const pasta = mkdtempSync(join(tmpdir(), "dex-teste-pdf-"));
    const impressora = abrirImpressora(chrome!);

    try {
      const html = join(pasta, "doc.html");
      const pdf = join(pasta, "doc.pdf");
      writeFileSync(
        html,
        montarHtml(
          { nome: "Pessoa Teste", email: "t@dex.local", participacaoId: "p", encontros: [] },
          "2026.2",
        ),
      );

      impressora.imprimir(html, pdf);

      const bytes = readFileSync(pdf);
      expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
      // A4 em pontos é 595 × 842; o Chrome escreve 594.95996 × 841.91998.
      const caixa = bytes.toString("latin1").match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
      expect(caixa, "o PDF não declara o tamanho da página").not.toBeNull();
      expect(Math.round(Number(caixa![1]))).toBe(595);
      expect(Math.round(Number(caixa![2]))).toBe(842);
    } finally {
      impressora.fechar();
      rmSync(pasta, { recursive: true, force: true });
    }
  }, 60_000);
});
