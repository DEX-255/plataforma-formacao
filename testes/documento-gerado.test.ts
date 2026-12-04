import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { montarHtml } from "../documento/gerar";
import type { DadosDoParticipante } from "../documento/dados";
import {
  SEM_AVALIACAO_INDIVIDUAL,
  ONDE_ESTAO_OS_OUTROS_ENCONTROS,
  SEM_FEEDBACK_NA_FORMACAO,
} from "../src/dominio/documento";

/** `RF-H1`, `RF-H2`, `RF-H3`, `D-07` — o documento gerado. */

const RAIZ = join(import.meta.dirname, "..");

const participante: DadosDoParticipante = {
  nome: "Ana Beatriz Rocha",
  email: "ana@dex.local",
  participacaoId: "p1",
  encontros: [
    {
      id: "e0",
      numero: 1,
      tema: "Perfil Empreendedor",
      data: "2026-09-03",
      framework: "nenhum",
      presenca: "presente",
      feedbacks: [],
    },
    {
      id: "e1",
      numero: 2,
      tema: "Modelos de Negócio",
      data: "2026-09-10",
      framework: "oratoria",
      presenca: "presente",
      feedbacks: [
        {
          id: "f1",
          eixo: "fala",
          mentor: "Rafael Moura",
          situacao: "Na apresentação do canvas",
          ponto: "Muletas sonoras em quase toda transição",
          sugestao: "Grave dois minutos e conte as muletas",
          nota: 2,
          naoObservado: false,
        },
      ],
    },
    {
      id: "e2",
      numero: 3,
      tema: "Arte da Oratória",
      data: "2026-09-17",
      framework: "oratoria",
      presenca: "ausente",
      feedbacks: [
        {
          id: "f2",
          eixo: "fala",
          mentor: "Beatriz Lins",
          situacao: "Na roda",
          ponto: "Não deu para observar",
          sugestao: "Sem sugestão desta vez",
          nota: null,
          naoObservado: true,
        },
      ],
    },
    {
      id: "e3",
      numero: 4,
      tema: "Bomba em dupla",
      data: "2026-09-24",
      framework: "bomba",
      presenca: "presente",
      feedbacks: [
        {
          id: "f3",
          eixo: "manual",
          mentor: "Rafael Moura",
          situacao: "Na dinâmica",
          ponto: "Despejou o manual sem diagnosticar",
          sugestao: "Pergunte o que a pessoa está vendo antes de instruir",
          nota: null,
          naoObservado: true,
        },
      ],
    },
  ],
};

const html = montarHtml(participante, "2026.2");

describe("RF-H3 — o mesmo documento, sempre", () => {
  it("duas execuções produzem exatamente o mesmo HTML", () => {
    // Rodar de novo anos depois, a partir dos dados arquivados, tem de produzir
    // o mesmo documento. Qualquer `new Date()` ou ordem indefinida quebraria
    // isto sem ninguém mudar uma linha.
    expect(montarHtml(participante, "2026.2")).toBe(html);
  });

  it("não carrega a data de hoje", () => {
    const hoje = new Date();
    const ano = String(hoje.getFullYear());
    // A única data do documento é a dos encontros, que vem do banco.
    expect(html).not.toContain(hoje.toISOString().slice(0, 10));
    // 2026 aparece porque é a edição e a data dos encontros; o teste acima é o
    // que pega data de geração. Este só documenta o cuidado.
    expect(ano.length).toBe(4);
  });
});

describe("RF-H2 — a legenda vem antes do gráfico, no HTML entregue", () => {
  it("a seção da escala aparece antes da seção de evolução", () => {
    const escala = html.indexOf("o que estes números querem dizer");
    const evolucao = html.indexOf("Evolução em oratória");

    expect(escala, "a legenda da escala sumiu do documento").toBeGreaterThan(-1);
    expect(evolucao).toBeGreaterThan(-1);
    expect(escala).toBeLessThan(evolucao);
  });

  it("e o primeiro número da escala aparece depois da explicação", () => {
    const escala = html.indexOf("o que estes números querem dizer");
    const svg = html.indexOf("<svg");
    expect(escala).toBeLessThan(svg);
  });

  it("as palavras dos mentores vêm antes de tudo isso", () => {
    const encontros = html.indexOf("Encontro a encontro");
    const escala = html.indexOf("o que estes números querem dizer");
    expect(encontros).toBeLessThan(escala);
  });

  it("a legenda e o gráfico não se separam na paginação", () => {
    expect(html).toContain("break-after: avoid");
    expect(html).toContain("break-before: avoid");
  });
});

describe("o conteúdo — RF-H1", () => {
  it("identifica a pessoa e a edição", () => {
    expect(html).toContain("Ana Beatriz Rocha");
    expect(html).toContain("2026.2");
  });

  it("traz o feedback com autoria (RN-04)", () => {
    expect(html).toContain("Rafael Moura");
    expect(html).toContain("Grave dois minutos e conte as muletas");
  });

  it("mostra a nota — é aqui que ela deixa de ser interna", () => {
    // Na tabela de evolução, o 2 da Ana em Fala.
    expect(html).toContain("<td>2</td>");
  });

  it("RN-07 — não observado vira n/o, nunca zero", () => {
    expect(html).toContain("n/o");
    expect(html).not.toContain("<td>0</td>");
  });

  it("encontro sem avaliação lê como desenho, não como falta", () => {
    // Ele não ocupa mais um bloco em "encontro a encontro": aparece na lista
    // de presença, marcado como encontro sem avaliação individual (RN-14).
    const presenca = html.slice(html.indexOf('class="presencas"'));
    expect(presenca).toContain("Perfil Empreendedor");
    expect(presenca).toContain(SEM_AVALIACAO_INDIVIDUAL);
  });

  it("encontro a encontro traz só os encontros com feedback", () => {
    const secao = html.slice(
      html.indexOf("Encontro a encontro"),
      html.indexOf("o que estes números querem dizer"),
    );
    expect(secao).not.toContain("Perfil Empreendedor");
    expect(secao).toContain("Modelos de Negócio");
    expect(secao).toContain(ONDE_ESTAO_OS_OUTROS_ENCONTROS);
  });

  it("a dinâmica sem escala não se repete numa seção à parte", () => {
    // O mesmo feedback aparecia duas vezes: no encontro e em "retratos".
    expect(html.split("Despejou o manual sem diagnosticar")).toHaveLength(2);
  });

  it("dinâmica sem rubrica aparece em texto, sem número inventado", () => {
    expect(html).toContain("Despejou o manual sem diagnosticar");
    expect(html).toContain("régua");
  });

  it("a presença entra", () => {
    expect(html).toContain("Presença");
    expect(html).toContain("ausente");
  });

  it("tem a cara da plataforma: página preta, roxo, as fontes da marca", () => {
    // specs/05 e RF-H1 — o fundo vai na página, para a margem também ser preta.
    const pagina = html.slice(html.indexOf("@page"), html.indexOf(":root"));
    expect(pagina).toContain("background: #14110F");
    expect(html).toContain("#8C52FF");
  });

  it("as fontes vão embutidas: nada depende de rede nem de fonte instalada", () => {
    for (const familia of ["Bricolage Grotesque", "Space Grotesk", "Space Mono"]) {
      expect(html).toContain(`font-family: "${familia}"; font-weight`);
    }
    expect(html.match(/url\(data:font\/woff2;base64,/g)).toHaveLength(4);
    expect(html).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
  });
});

describe("RF-H1 — no gráfico do documento, nenhum ponto esconde outro", () => {
  // Mesma nota no mesmo encontro em dois eixos é o caso comum numa escala de 1
  // a 5. Aqui, Mensagem e Presença empatam no encontro 2 e Fala e Presença no
  // encontro 6 — o retrato exato do exemplo em que a Fala sumia.
  const empatado: DadosDoParticipante = {
    nome: "Caso Empatado",
    email: "empate@dex.local",
    participacaoId: "p2",
    encontros: [2, 6].map((numero) => ({
      id: `e${numero}`,
      numero,
      tema: `Encontro ${numero}`,
      data: "2026-09-10",
      framework: "oratoria" as const,
      presenca: "presente" as const,
      feedbacks: (numero === 2
        ? [["mensagem", 2], ["fala", 1], ["presenca", 2]]
        : [["mensagem", 4], ["fala", 3], ["presenca", 3]]
      ).map(([eixo, n], i) => ({
        id: `f${numero}-${i}`,
        eixo: eixo as string,
        mentor: "Mentor",
        situacao: "S",
        ponto: "P",
        sugestao: "Sugestão",
        nota: n as number,
        naoObservado: false,
      })),
    })),
  };

  it("não há dois marcadores na mesma posição", () => {
    const svg = montarHtml(empatado, "2026.2").match(/<svg[\s\S]*?<\/svg>/)![0];
    const posicoes = [...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)].map(
      (m) => `${m[1]},${m[2]}`,
    );

    expect(posicoes).toHaveLength(6);
    expect(new Set(posicoes).size, `marcadores sobrepostos: ${posicoes}`).toBe(6);
  });
});

describe("RF-H1 — quem não recebeu feedback nenhum também recebe documento", () => {
  // Existe na turma real: gente que saiu no começo. O documento sai para
  // todos, e não pode sair quebrado nem com uma escala explicando números
  // que não existem.
  const semNada = montarHtml(
    {
      nome: "Sem Feedback",
      email: "s@dex.local",
      participacaoId: "p3",
      encontros: [
        { id: "a", numero: 1, tema: "Abertura", data: "2026-09-03", framework: "nenhum", presenca: null, feedbacks: [] },
        { id: "b", numero: 2, tema: "Modelos", data: "2026-09-10", framework: "oratoria", presenca: "ausente", feedbacks: [] },
      ],
    },
    "2026.2",
  );

  it("diz que não houve feedback, em vez de uma seção vazia", () => {
    expect(semNada).toContain(SEM_FEEDBACK_NA_FORMACAO);
  });

  it("não traz escala nem gráfico", () => {
    expect(semNada).not.toContain("o que estes números querem dizer");
    expect(semNada).not.toContain("<svg");
  });

  it("a presença continua inteira, e presença não marcada se diz", () => {
    expect(semNada).toContain("ausente");
    expect(semNada).toContain("não registrada");
  });
});

describe("RF-H1 — na bomba, só o papel que a pessoa fez", () => {
  it("a coluna do outro papel não aparece vazia", () => {
    // O fixture da Ana tem feedback só no Papel A.
    expect(html).toContain("Papel A");
    expect(html).not.toContain("Papel B");
  });
});

describe("o nome no rodapé da página não quebra o CSS", () => {
  it("aspas e fechamento de tag no nome ficam escapados", () => {
    const estranho = montarHtml(
      { nome: 'Ana "Bia" </style> Rocha', email: "x@dex.local", participacaoId: "p4", encontros: [] },
      "2026.2",
    );
    const estilo = estranho.slice(estranho.indexOf("<style>"), estranho.indexOf("</style>") + 8);
    expect(estilo.match(/<\/style>/g)).toHaveLength(1);
    expect(estilo).toContain('content: "Ana \\"Bia\\"');
  });
});

describe("o documento não decide nada", () => {
  const texto = html.toLowerCase();

  it("não diz aprovado nem reprovado", () => {
    for (const palavra of ["aprovado", "reprovado", "aprovada", "reprovada"]) {
      expect(texto).not.toContain(palavra);
    }
  });

  it("não fala do processo seletivo", () => {
    expect(texto).not.toContain("processo seletivo");
  });
});

/**
 * `D-07` — a chave que ignora a RLS existe apenas em variável de ambiente de
 * servidor e é usada **só pelo gerador**. Nenhum componente de cliente, nenhuma
 * rota pública, nenhum arquivo versionado.
 */
describe("D-07 — a service_role vive num lugar só", () => {
  function arquivos(dir: string): string[] {
    const saida: string[] = [];
    for (const nome of readdirSync(dir)) {
      if (nome === "node_modules" || nome === ".next" || nome === "saida") continue;
      const caminho = join(dir, nome);
      if (statSync(caminho).isDirectory()) saida.push(...arquivos(caminho));
      else if (/\.(ts|tsx|js|mjs)$/.test(nome)) saida.push(caminho);
    }
    return saida;
  }

  it("só `documento/dados.ts` menciona a chave de serviço", () => {
    const mencionam = [
      ...arquivos(join(RAIZ, "src")),
      ...arquivos(join(RAIZ, "documento")),
    ].filter((c) => /SERVICE_ROLE/.test(readFileSync(c, "utf8")));

    expect(mencionam.map((c) => c.replace(RAIZ, ""))).toEqual([
      "/documento/dados.ts",
    ]);
  });

  it("o gerador não é importado por nenhuma tela", () => {
    const importam = arquivos(join(RAIZ, "src")).filter((c) =>
      /from\s+["'].*documento\/(dados|gerar|cli)["']/.test(
        readFileSync(c, "utf8"),
      ),
    );

    expect(
      importam,
      "Uma tela importou o gerador. É por aí que a service_role chega ao servidor web.",
    ).toEqual([]);
  });

  it("a chave não está versionada", () => {
    const env = join(RAIZ, ".env.example");
    const conteudo = readFileSync(env, "utf8");
    // O exemplo pode citar o nome da variável, nunca um valor.
    expect(conteudo).not.toMatch(/SERVICE_ROLE_KEY\s*=\s*ey/);
  });
});
