import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * O PDF do documento final — `RF-H3`.
 *
 * É o Chrome imprimindo o HTML, como `specs/06` escolheu: o navegador é o melhor
 * motor de tipografia disponível. A diferença é que agora o gerador manda
 * imprimir, em vez de deixar para alguém abrir cinquenta arquivos e apertar
 * Ctrl+P em cada um.
 *
 * Usa o Chrome que já está na máquina — nenhuma dependência nova. Sem Chrome, o
 * HTML continua saindo e a mensagem diz como imprimir à mão.
 */

const CAMINHOS_CONHECIDOS = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];

/** `CHROME` no ambiente vence; senão, o primeiro caminho conhecido que existir. */
export function acharChrome(
  ambiente: string | undefined = process.env.CHROME,
  existe: (caminho: string) => boolean = existsSync,
): string | null {
  if (ambiente) return existe(ambiente) ? ambiente : null;
  return CAMINHOS_CONHECIDOS.find(existe) ?? null;
}

/**
 * Uma sessão de impressão: um perfil temporário do Chrome, usado para todos os
 * documentos e apagado no fim. Perfil próprio porque o Chrome de quem gera pode
 * estar aberto — e imprimir não tem nada que encostar nas abas, nos logins e no
 * histórico dessa pessoa.
 */
export function abrirImpressora(chrome: string) {
  const perfil = mkdtempSync(join(tmpdir(), "dex-documento-"));

  return {
    imprimir(html: string, pdf: string) {
      execFileSync(
        chrome,
        [
          "--headless=new",
          "--disable-gpu",
          "--no-first-run",
          `--user-data-dir=${perfil}`,
          "--no-pdf-header-footer",
          "--print-to-pdf-no-header",
          `--print-to-pdf=${pdf}`,
          pathToFileURL(html).href,
        ],
        { stdio: "ignore", timeout: 60_000 },
      );
    },
    fechar() {
      rmSync(perfil, { recursive: true, force: true });
    },
  };
}
