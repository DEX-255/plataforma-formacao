import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  SECOES,
  LEGENDA_DA_ESCALA,
  O_QUE_ESTE_DOCUMENTO_E,
  FECHAMENTO,
  ASSINATURA_DO_FECHAMENTO,
  POR_QUE_SEM_NOTA_NAS_DINAMICAS,
  ONDE_ESTAO_OS_OUTROS_ENCONTROS,
  SEM_FEEDBACK_NA_FORMACAO,
  SEM_AVALIACAO_INDIVIDUAL,
  encontrosComFeedback,
  niveisAgrupados,
  temEscalaNumerica,
} from "../src/dominio/documento";
import {
  seriesPorEixo,
  segmentosContinuos,
  canalDoEixo,
  deslocamentoDoCanal,
  DISTANCIA_ENTRE_CANAIS,
  mediaPorEixo,
  type NotaDeEixo,
} from "../src/dominio/cobertura";
import { acharEixo, FRAMEWORKS } from "../src/dominio/frameworks";
import { ROTULO_DE_PRESENCA } from "../src/dominio/presenca";
import type { DadosDoParticipante } from "./dados";

/**
 * O documento final, em HTML — `RF-H1`, `RF-H2`, `RF-H3`.
 *
 * **Com a cara da plataforma.** Fundo preto, roxo, as três famílias da marca e
 * o cartão de borda dura com sombra roxa. O documento é lido na tela — vai por
 * e-mail — e a regra de cor é a mesma do app: a cor segue o fundo. Sobre preto,
 * texto pequeno em roxo usa o roxo claro (`specs/05`); o roxo cheio fica para
 * número grande, traço de gráfico e símbolo.
 *
 * **Compacto.** "Encontro a encontro" só traz encontro com feedback, e os
 * feedbacks de um encontro ficam lado a lado, uma coluna por eixo. O resto da
 * trajetória está na lista de presença.
 *
 * A função é pura: recebe dados, devolve string. É o que permite testar
 * reprodutibilidade (`RF-H3`) sem abrir navegador nenhum. As fontes são lidas
 * uma vez, de `documento/fontes/`, e embutidas no HTML.
 */

/** As cores do app escuro (`src/app/globals.css`). */
const COR = {
  fundo: "#14110F",
  superficie: "#1C1917",
  superficieAlta: "#252120",
  papel: "#F3F0E8",
  neutro: "#8A857E",
  roxo: "#8C52FF",
  roxoClaro: "#B08CFF",
  borda: "rgba(243,240,232,.12)",
  /** `--color-serie-1..3` — a mesma cor do mesmo eixo, no app e aqui. */
  serie: ["#8C52FF", "#3A86C8", "#C9821F"],
} as const;

// ── Fontes e símbolo, embutidos ────────────────────────────────────────────

const PASTA_DAS_FONTES = join(import.meta.dirname, "fontes");

const FONTES: readonly [familia: string, peso: string, arquivo: string][] = [
  ["Bricolage Grotesque", "600 800", "bricolage-grotesque.woff2"],
  ["Space Grotesk", "400 700", "space-grotesk.woff2"],
  ["Space Mono", "400", "space-mono-400.woff2"],
  ["Space Mono", "700", "space-mono-700.woff2"],
];

const FONTES_EMBUTIDAS = FONTES.map(
  ([familia, peso, arquivo]) =>
    `@font-face { font-family: "${familia}"; font-weight: ${peso}; font-style: normal; ` +
    `src: url(data:font/woff2;base64,${readFileSync(join(PASTA_DAS_FONTES, arquivo)).toString("base64")}) format("woff2"); }`,
).join("\n");

/**
 * O símbolo da DEX — os mesmos traços de `src/componentes/marca/Simbolo.tsx`.
 *
 * Entra como imagem, não como svg solto no HTML: o primeiro svg do documento
 * tem de ser o gráfico, e o teste de `RF-H2` confere que ele vem depois da
 * legenda da escala.
 */
const SIMBOLO =
  "data:image/svg+xml;base64," +
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 224" fill="${COR.roxo}">` +
      `<path d="M23.5 51.5 112 0l88.5 51.5-28 16L112 32 51.5 67.5Z"/>` +
      `<path d="M15 69.5V168l87 56v-32l-59.5-40V86Z"/>` +
      `<path d="M209 69.5V168l-87 56v-32l59.5-40V86Z"/>` +
      `<path d="M101.5 61.5 61.5 84.5v48l40-23Z"/>` +
      `<path d="M122.5 61.5l40 23v48l-40-23Z"/>` +
      `<path d="M112 126.5l40.5 23L112 173.5 71.5 149.5Z"/>` +
      `</svg>`,
  ).toString("base64");

// ── Utilitários ────────────────────────────────────────────────────────────

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Texto dentro de uma string de CSS — o rodapé de página leva o nome. */
function stringDeCss(texto: string): string {
  return `"${texto
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/</g, "\\3C ")
    .replace(/[\r\n]+/g, " ")}"`;
}

function formatarData(iso: string): string {
  const [ano, mes, dia] = iso.split("-").map(Number) as [number, number, number];
  return `${String(dia).padStart(2, "0")}/${String(mes).padStart(2, "0")}/${ano}`;
}

const doisDigitos = (n: number) => String(n).padStart(2, "0");

const corDoEixo = (eixo: string) =>
  COR.serie[canalDoEixo("oratoria", eixo)] ?? COR.serie[0];

// ── O gráfico ──────────────────────────────────────────────────────────────

/**
 * SVG à mão, com as cores do app.
 *
 * A lógica é a mesma da tela — `seriesPorEixo`, `segmentosContinuos`,
 * `canalDoEixo` e `deslocamentoDoCanal` vêm do domínio, então a ordem dos
 * eixos, a cor e o lugar de cada um são idênticos aos do app.
 *
 * `RN-07`: "não observado" fica **fora da escala**, numa faixa própria. Dentro
 * dela seria lido como nota — e este é o documento que a pessoa guarda.
 */
function svgDaEvolucao(notas: readonly NotaDeEixo[]): string {
  const series = seriesPorEixo("oratoria", notas);
  if (series.length === 0) return "";

  const encontros = [
    ...new Set(series.flatMap((s) => s.pontos.map((p) => p.encontro))),
  ].sort((a, b) => a - b);

  const L = 40;
  const D = 20;
  const T = 12;
  const A = 112;
  const FAIXA = 28;
  const largura = 620;
  const altura = T + A + FAIXA + 24;

  // As pontas recuam a distância de um canal: deslocado para a esquerda, o
  // primeiro encontro encostaria nos números da escala.
  const inicio = L + DISTANCIA_ENTRE_CANAIS;
  const util = largura - L - D - 2 * DISTANCIA_ENTRE_CANAIS;
  const x = (e: number) =>
    encontros.length === 1
      ? inicio + util / 2
      : inicio + (encontros.indexOf(e) / (encontros.length - 1)) * util;
  const y = (n: number) => T + A - ((n - 1) / 4) * A;

  const grade = [1, 2, 3, 4, 5]
    .map(
      (n) =>
        `<line x1="${L}" y1="${y(n)}" x2="${largura - D}" y2="${y(n)}" stroke="${COR.papel}" stroke-opacity="0.12" stroke-width="1"/>` +
        `<text x="${L - 10}" y="${y(n) + 4}" text-anchor="end" font-size="11" fill="${COR.neutro}">${n}</text>`,
    )
    .join("");

  const rotuloFaixa = `<text x="${L - 10}" y="${T + A + FAIXA / 2 + 4}" text-anchor="end" font-size="10" fill="${COR.neutro}">n/o</text>`;

  const eixoX = encontros
    .map(
      (e) =>
        `<text x="${x(e)}" y="${altura - 6}" text-anchor="middle" font-size="11" fill="${COR.neutro}">${doisDigitos(e)}</text>`,
    )
    .join("");

  const linhas = series
    .map((serie) => {
      const cor = corDoEixo(serie.eixo);
      // RF-H1 — nenhum ponto esconde outro: cada canal anda para o lado.
      const dx = deslocamentoDoCanal("oratoria", serie.eixo);

      const segmentos = segmentosContinuos(serie.pontos)
        .map(
          (seg) =>
            `<polyline fill="none" stroke="${cor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${seg
              .map((p) => `${x(p.encontro) + dx},${y(p.nota!)}`)
              .join(" ")}"/>`,
        )
        .join("");

      const pontos = serie.pontos
        .map((p) =>
          p.nota === null
            ? `<circle cx="${x(p.encontro) + dx}" cy="${T + A + FAIXA / 2}" r="4.5" fill="none" stroke="${cor}" stroke-width="1.5" stroke-dasharray="2 2"/>`
            : `<circle cx="${x(p.encontro) + dx}" cy="${y(p.nota)}" r="4.5" fill="${cor}" stroke="${COR.superficie}" stroke-width="2"/>`,
        )
        .join("");

      return segmentos + pontos;
    })
    .join("");

  const legenda = series
    .map((s) => {
      const nome = acharEixo("oratoria", s.eixo)?.nome ?? s.eixo;
      return `<span class="chave"><span class="bola" style="background:${corDoEixo(s.eixo)}"></span>${escapar(nome)}</span>`;
    })
    .join("");

  return `
    <svg viewBox="0 0 ${largura} ${altura}" class="grafico" role="img"
         aria-label="Evolução por eixo. Os valores estão na tabela logo abaixo.">
      ${grade}${rotuloFaixa}${eixoX}${linhas}
    </svg>
    <p class="legenda">${legenda}<span class="eixo-x">encontro</span></p>`;
}

function tabelaDaEvolucao(notas: readonly NotaDeEixo[]): string {
  const series = seriesPorEixo("oratoria", notas);
  if (series.length === 0) return "";

  const medias = mediaPorEixo(notas);
  const encontros = [
    ...new Set(series.flatMap((s) => s.pontos.map((p) => p.encontro))),
  ].sort((a, b) => a - b);

  const cabecalho = encontros.map((e) => `<th>${doisDigitos(e)}</th>`).join("");

  const corpo = series
    .map((s) => {
      const m = medias.get(s.eixo);
      const celulas = encontros
        .map((e) => {
          const p = s.pontos.find((x) => x.encontro === e);
          // RN-07 — nunca zero, nunca célula vazia sem explicação.
          return `<td>${p === undefined ? "—" : (p.nota ?? "n/o")}</td>`;
        })
        .join("");

      return `<tr><th scope="row"><span class="bola" style="background:${corDoEixo(s.eixo)}"></span>${escapar(
        acharEixo("oratoria", s.eixo)?.nome ?? s.eixo,
      )}</th>${celulas}<td class="media">${
        m?.media != null ? m.media.toFixed(1) : "—"
      }</td></tr>`;
    })
    .join("");

  return `
    <table class="notas">
      <thead><tr><th scope="col">Eixo · encontro</th>${cabecalho}<th scope="col">Média</th></tr></thead>
      <tbody>${corpo}</tbody>
    </table>
    <p class="nota-rodape"><strong>n/o</strong> — não observado: naquele encontro
    ninguém teve como observar aquele eixo. Não é nota baixa e não entra na média.</p>`;
}

// ── As seções ──────────────────────────────────────────────────────────────

type Encontro = DadosDoParticipante["encontros"][number];
type Feedback = Encontro["feedbacks"][number];

function cartaoDeFeedback(f: Feedback): string {
  return `
    <div class="feedback">
      <p class="autor">${escapar(f.mentor)}<span> · ${escapar(f.situacao)}</span></p>
      <p class="ponto">${escapar(f.ponto)}</p>
      <div class="sugestao">
        <p class="rotulo">O que fazer a seguir</p>
        <p>${escapar(f.sugestao)}</p>
      </div>
    </div>`;
}

/**
 * Uma coluna por eixo, **na ordem dos eixos do framework** — a identidade do
 * eixo manda, como no gráfico. Mensagem antes de Fala antes de Presença, em
 * todos os encontros e em todos os documentos: quem lê passa a reconhecer o
 * modelo pela posição, que é o que o agrupamento por eixo existe para ensinar.
 *
 * Na oratória as três colunas aparecem sempre, mesmo vazias: é onde a posição
 * se compara entre encontros, e um eixo sem feedback é informação. Nas
 * dinâmicas sem escala, só aparecem os eixos com feedback — na bomba cada
 * pessoa faz um papel só, e a coluna do outro papel vazia pareceria falha.
 */
function colunasDoEncontro(e: Encontro): string {
  const definicao = FRAMEWORKS[e.framework];
  const conhecidos = definicao.eixos.map((x) => x.id);
  const estranhos = [
    ...new Set(e.feedbacks.map((f) => f.eixo).filter((id) => !conhecidos.includes(id))),
  ];
  const todos = [...conhecidos, ...estranhos];
  const eixos = temEscalaNumerica(e.framework)
    ? todos
    : todos.filter((id) => e.feedbacks.some((f) => f.eixo === id));
  const comCor = e.framework === "oratoria";

  const colunas = eixos
    .map((id) => {
      const nome = acharEixo(e.framework, id)?.nome ?? id;
      const daqui = e.feedbacks.filter((f) => f.eixo === id);
      const bola = comCor
        ? `<span class="bola" style="background:${corDoEixo(id)}"></span>`
        : "";

      return `
        <div class="coluna">
          <p class="eixo">${bola}${escapar(nome)}</p>
          ${daqui.length ? daqui.map(cartaoDeFeedback).join("") : `<p class="sem-registro">Sem feedback neste eixo.</p>`}
        </div>`;
    })
    .join("");

  return `<div class="colunas" style="grid-template-columns: repeat(${eixos.length}, minmax(0, 1fr))">${colunas}</div>`;
}

function secaoEncontros(p: DadosDoParticipante): string {
  const comFeedback = encontrosComFeedback(p.encontros);

  if (comFeedback.length === 0) {
    return `
      <section class="secao">
        <h2><span class="kicker">01</span>Encontro a encontro</h2>
        <p class="chamada">${escapar(SEM_FEEDBACK_NA_FORMACAO)}</p>
      </section>`;
  }

  const blocos = comFeedback
    .map((e) => {
      const semEscala = !temEscalaNumerica(e.framework)
        ? `<p class="sem-escala">${escapar(POR_QUE_SEM_NOTA_NAS_DINAMICAS)}</p>`
        : "";

      return `
        <article class="encontro">
          <header>
            <span class="numero">${doisDigitos(e.numero)}</span>
            <h3>${escapar(e.tema)}</h3>
            <span class="meta">${formatarData(e.data)} · ${escapar(FRAMEWORKS[e.framework].nome)}</span>
          </header>
          ${semEscala}
          ${colunasDoEncontro(e)}
        </article>`;
    })
    .join("");

  return `
    <section class="secao">
      <h2><span class="kicker">01</span>Encontro a encontro</h2>
      <p class="chamada">${escapar(ONDE_ESTAO_OS_OUTROS_ENCONTROS)}</p>
      ${blocos}
    </section>`;
}

function secaoEscala(): string {
  const niveis = niveisAgrupados(LEGENDA_DA_ESCALA.niveis)
    .map(
      (g) =>
        `<li><span class="nivel">${g.niveis.join("·")}</span><span>${escapar(g.expectativa)}</span></li>`,
    )
    .join("");

  return `
    <section class="secao escala">
      <h2><span class="kicker">02</span>${escapar(LEGENDA_DA_ESCALA.titulo)}</h2>
      <div class="cartao">
        <ul class="niveis">${niveis}</ul>
        <p class="fecho">${escapar(LEGENDA_DA_ESCALA.fecho)}</p>
      </div>
    </section>`;
}

function secaoEvolucao(notas: readonly NotaDeEixo[]): string {
  if (notas.length === 0) return "";
  return `
    <section class="secao evolucao">
      <h2><span class="kicker">03</span>Evolução em oratória</h2>
      <div class="cartao">
        ${svgDaEvolucao(notas)}
        ${tabelaDaEvolucao(notas)}
      </div>
    </section>`;
}

function secaoPresenca(p: DadosDoParticipante, comNotas: boolean): string {
  const linhas = p.encontros
    .map((e) => {
      const status = e.presenca ? ROTULO_DE_PRESENCA[e.presenca] : "não registrada";
      const semAvaliacao =
        FRAMEWORKS[e.framework].eixos.length === 0
          ? `<span class="sem-avaliacao">${escapar(SEM_AVALIACAO_INDIVIDUAL)}</span>`
          : "";
      return `
        <li>
          <span class="numero">${doisDigitos(e.numero)}</span>
          <span class="tema">${escapar(e.tema)}${semAvaliacao}</span>
          <span class="status${e.presenca === "presente" ? " presente" : ""}">${status}</span>
        </li>`;
    })
    .join("");

  return `
    <section class="secao presenca">
      <h2><span class="kicker">${comNotas ? "04" : "02"}</span>Presença</h2>
      <ul class="presencas">${linhas}</ul>
    </section>`;
}

// ── O documento ────────────────────────────────────────────────────────────

export function montarHtml(
  p: DadosDoParticipante,
  edicao: string,
): string {
  const notasDeOratoria: NotaDeEixo[] = p.encontros
    .filter((e) => e.framework === "oratoria")
    .flatMap((e) =>
      e.feedbacks.map((f) => ({
        eixo: f.eixo,
        nota: f.nota,
        encontro: e.numero,
      })),
    );

  const comNotas = notasDeOratoria.length > 0;

  /**
   * A ordem das seções vem de `SECOES`, no domínio, e não da ordem em que estão
   * escritas aqui. `RF-H2` é condição para o documento existir: a legenda da
   * escala precede o gráfico, e uma refatoração que troque as seções de lugar
   * quebra o teste antes de quebrar a leitura de alguém.
   */
  const conteudo: Record<string, string> = {
    capa: `
      <header class="capa">
        <div class="marca">
          <img class="simbolo" src="${SIMBOLO}" alt="">
          <span>DEX · Hub de Empreendedorismo e Inovação · INF-UFG</span>
        </div>
        <h1>${escapar(p.nome)}</h1>
        <p class="selo">Formação DEX · Edição ${escapar(edicao)}</p>
      </header>`,
    "o-que-e": `
      <section class="abertura">
        ${O_QUE_ESTE_DOCUMENTO_E.map((l) => `<p>${escapar(l)}</p>`).join("")}
      </section>`,
    "encontro-a-encontro": secaoEncontros(p),
    "como-ler-a-escala": comNotas ? secaoEscala() : "",
    evolucao: secaoEvolucao(notasDeOratoria),
    presenca: secaoPresenca(p, comNotas),
    fechamento: `
      <section class="fechamento">
        <img class="simbolo" src="${SIMBOLO}" alt="">
        <div>
          ${FECHAMENTO.map((l) => `<p>${escapar(l)}</p>`).join("")}
          <p class="assinatura">${escapar(ASSINATURA_DO_FECHAMENTO)}</p>
        </div>
      </section>`,
  };

  const corpo = SECOES.map((s) => conteudo[s] ?? "").join("\n");
  const rodape = stringDeCss(`${p.nome} · Formação DEX · Edição ${edicao}`);

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${escapar(p.nome)} · Formação DEX ${escapar(edicao)}</title>
<style>
  ${FONTES_EMBUTIDAS}

  /* O fundo vai na página, não no corpo: assim a margem de cada folha também
     fica preta, em vez de uma moldura branca em volta do conteúdo. */
  @page {
    size: A4;
    margin: 14mm 14mm 16mm;
    background: ${COR.fundo};
    @bottom-left {
      content: ${rodape};
      font-family: "Space Mono", ui-monospace, monospace;
      font-size: 7pt;
      color: ${COR.neutro};
    }
    @bottom-right {
      content: counter(page) " / " counter(pages);
      font-family: "Space Mono", ui-monospace, monospace;
      font-size: 7pt;
      color: ${COR.neutro};
    }
  }

  :root {
    --fundo: ${COR.fundo};
    --superficie: ${COR.superficie};
    --superficie-alta: ${COR.superficieAlta};
    --papel: ${COR.papel};
    --neutro: ${COR.neutro};
    --roxo: ${COR.roxo};
    --roxo-claro: ${COR.roxoClaro};
    --borda: ${COR.borda};
  }

  * { box-sizing: border-box; }

  html {
    background: var(--fundo);
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  body {
    margin: 0;
    background: var(--fundo);
    color: var(--papel);
    font-family: "Space Grotesk", ui-sans-serif, system-ui, sans-serif;
    font-size: 9.5pt;
    line-height: 1.5;
  }

  /* Na tela não existe página: sem isto o texto vai de ponta a ponta do
     monitor, justamente na conferência que precede o envio. */
  @media screen {
    body { max-width: 190mm; margin: 0 auto; padding: 28px 22px 60px; }
  }

  p { margin: 0; }
  h1, h2, h3 { font-family: "Bricolage Grotesque", ui-sans-serif, sans-serif; margin: 0; }

  .bola { width: 7pt; height: 7pt; border-radius: 50%; display: inline-block; flex: none; }

  /* ── Capa ── */
  .capa {
    position: relative;
    padding: 4pt 0 16pt;
    border-bottom: 2.5px solid var(--papel);
    background-image: radial-gradient(rgba(243,240,232,.22) 1.1px, transparent 1.3px);
    background-size: 9px 9px;
    background-position: right top;
  }
  .capa::before {
    /* O halftone some em direção ao nome: textura na borda, leitura no centro. */
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, var(--fundo) 40%, rgba(20,17,15,.25) 100%);
  }
  .capa > * { position: relative; }
  .marca { display: flex; align-items: center; gap: 7pt; font-family: "Space Mono", monospace; font-size: 7pt; letter-spacing: .16em; text-transform: uppercase; color: var(--neutro); }
  .simbolo { width: 16pt; height: 16pt; }
  h1 { font-weight: 800; font-size: 30pt; line-height: 1.02; letter-spacing: -0.02em; margin: 16pt 0 10pt; }
  .selo { display: inline-block; font-family: "Space Mono", monospace; font-weight: 700; font-size: 7.5pt; letter-spacing: .14em; text-transform: uppercase; color: var(--roxo-claro); border: 1.5px solid var(--roxo); border-radius: 999px; padding: 3pt 9pt; }

  /* ── Abertura: o cartão de borda dura com sombra roxa ── */
  .abertura {
    margin: 18pt 6pt 0 0;
    padding: 12pt 14pt;
    border: 2.5px solid var(--papel);
    border-radius: 10pt;
    background: var(--superficie);
    box-shadow: 6pt 6pt 0 var(--roxo);
  }
  .abertura p { max-width: 70ch; }
  .abertura p + p { margin-top: 5pt; }

  /* ── Seções ── */
  .secao { margin-top: 18pt; }
  h2 { display: flex; align-items: baseline; gap: 8pt; font-weight: 800; font-size: 15pt; letter-spacing: -0.01em; margin-bottom: 4pt; }
  .kicker { font-family: "Space Mono", monospace; font-weight: 700; font-size: 8pt; letter-spacing: .1em; color: var(--roxo-claro); }
  .chamada { color: var(--neutro); max-width: 75ch; margin-bottom: 8pt; }

  .cartao { background: var(--superficie); border: 1px solid var(--borda); border-radius: 10pt; padding: 11pt 13pt; }

  /* ── Encontro a encontro ── */
  .encontro { margin-top: 12pt; break-inside: avoid; }
  .encontro header { display: flex; align-items: baseline; gap: 7pt; padding-bottom: 5pt; margin-bottom: 7pt; border-bottom: 1px solid var(--borda); break-after: avoid; }
  .encontro .numero { font-family: "Space Mono", monospace; font-weight: 700; font-size: 8pt; color: var(--fundo); background: var(--roxo); border-radius: 4pt; padding: 1pt 4pt; }
  .encontro h3 { font-weight: 600; font-size: 11.5pt; }
  .meta { margin-left: auto; font-family: "Space Mono", monospace; font-size: 7pt; letter-spacing: .06em; text-transform: uppercase; color: var(--neutro); white-space: nowrap; }
  .sem-escala { font-size: 8pt; color: var(--neutro); margin: -2pt 0 7pt; max-width: 90ch; }

  .colunas { display: grid; gap: 8pt; }
  .coluna { display: flex; flex-direction: column; gap: 6pt; min-width: 0; }
  .eixo { display: flex; align-items: center; gap: 5pt; font-family: "Space Mono", monospace; font-weight: 700; font-size: 7pt; letter-spacing: .1em; text-transform: uppercase; color: var(--roxo-claro); }
  .feedback { background: var(--superficie); border: 1px solid var(--borda); border-radius: 7pt; padding: 7pt 8pt; break-inside: avoid; display: flex; flex-direction: column; gap: 4pt; }
  .autor { font-size: 7.5pt; font-weight: 700; color: var(--papel); }
  .autor span { font-weight: 400; color: var(--neutro); }
  .ponto { font-size: 8.5pt; }
  .sugestao { border-left: 2.5px solid var(--roxo); padding: 1pt 0 1pt 6pt; }
  .sugestao .rotulo { font-family: "Space Mono", monospace; font-weight: 700; font-size: 6.5pt; letter-spacing: .1em; text-transform: uppercase; color: var(--roxo-claro); margin-bottom: 1pt; }
  .sugestao p:last-child { font-size: 8.5pt; font-weight: 500; }
  .sem-registro { font-size: 8pt; color: var(--neutro); padding: 7pt 0; }

  /* ── Escala e evolução. RF-H2 — a legenda e o gráfico não se separam. ── */
  .escala { break-after: avoid; break-inside: avoid; }
  .evolucao { break-before: avoid; break-inside: avoid; margin-top: 12pt; }
  .niveis { list-style: none; padding: 0; margin: 2pt 0 8pt; display: grid; grid-template-columns: 1fr 1fr; gap: 5pt 16pt; }
  .niveis li { display: flex; gap: 8pt; align-items: baseline; }
  .nivel { font-family: "Bricolage Grotesque", sans-serif; font-weight: 800; font-size: 14pt; line-height: 1; color: var(--roxo); min-width: 24pt; }
  .fecho { max-width: 80ch; }

  .grafico { width: 100%; height: auto; display: block; font-family: "Space Mono", monospace; }
  .legenda { display: flex; flex-wrap: wrap; gap: 12pt; font-size: 8pt; color: var(--neutro); margin: 2pt 0 8pt; }
  .chave { display: inline-flex; align-items: center; gap: 5pt; }
  .eixo-x { margin-left: auto; font-family: "Space Mono", monospace; font-size: 7pt; text-transform: uppercase; letter-spacing: .08em; }

  table { border-collapse: collapse; width: 100%; font-size: 8.5pt; }
  th, td { text-align: right; padding: 2.5pt 6pt; border-bottom: 1px solid var(--borda); font-family: "Space Mono", monospace; }
  thead th { font-size: 7pt; letter-spacing: .08em; text-transform: uppercase; color: var(--neutro); font-weight: 400; }
  th[scope="row"], thead th:first-child { text-align: left; font-family: "Space Grotesk", sans-serif; }
  th[scope="row"] { font-weight: 500; }
  th[scope="row"] .bola { margin-right: 6pt; vertical-align: 0; }
  .media { font-weight: 700; color: var(--papel); }
  .nota-rodape { font-size: 7.5pt; color: var(--neutro); max-width: 90ch; margin-top: 6pt; }

  /* ── Presença: a trajetória inteira, em duas colunas ── */
  .presencas { list-style: none; padding: 0; margin: 4pt 0 0; columns: 2; column-gap: 18pt; }
  .presencas li { display: flex; align-items: baseline; gap: 7pt; padding: 4pt 0; border-bottom: 1px solid var(--borda); break-inside: avoid; }
  .presencas .numero { font-family: "Space Mono", monospace; font-size: 7.5pt; color: var(--neutro); }
  .presencas .tema { flex: 1; min-width: 0; }
  .sem-avaliacao { display: block; font-size: 7pt; color: var(--neutro); }
  .status { font-family: "Space Mono", monospace; font-size: 7pt; letter-spacing: .06em; text-transform: uppercase; color: var(--neutro); white-space: nowrap; }
  .status.presente { color: var(--papel); }

  /* ── Fechamento ── */
  .fechamento { display: flex; gap: 12pt; align-items: flex-start; margin-top: 16pt; padding-top: 10pt; border-top: 2.5px solid var(--papel); break-inside: avoid; }
  .fechamento .simbolo { width: 22pt; height: 22pt; flex: none; }
  .fechamento p { max-width: 70ch; }
  .fechamento p + p { margin-top: 6pt; }
  .fechamento .assinatura { font-weight: 700; color: var(--roxo-claro); }
</style>
</head>
<body>
${corpo}
</body>
</html>`;
}
