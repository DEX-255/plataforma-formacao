import type { Framework, Nivel } from "./frameworks";
import { EXPECTATIVA_DA_ESCALA } from "./frameworks";

/**
 * O documento final — `RF-H1`, `RF-H2`, `RF-H3`.
 *
 * **É o momento em que a nota interna deixa de ser interna.** Durante toda a
 * formação `RN-03` a manteve escondida; aqui ela aparece, e para muita gente vai
 * ser a primeira vez que vê um número associado ao próprio desempenho —
 * inclusive quem não passou.
 *
 * Este arquivo guarda a **ordem** e os **textos**, que aqui são regra e não
 * formatação. A ordem errada entrega o número antes das palavras, e quem tirou
 * 2 lê "reprovado" nos primeiros três segundos, sem chegar no resto.
 */

/**
 * `RF-H2` — **condição para o `RF-H1` existir**.
 *
 * Quem lê "2 de 5" sem contexto lê reprovação. A escala da DEX é assimétrica por
 * desenho: a expectativa é que a turma comece em 1 e 2, chegar a 4 é evolução
 * grande, 5 é fora da curva (`RN-16`). Sem essa legenda, entregar o gráfico a
 * quem não passou faz mais mal que bem.
 *
 * O texto é derivado de `EXPECTATIVA_DA_ESCALA`, a mesma fonte que o mentor lê
 * ao pontuar. Se as duas divergirem, o documento explica uma escala que não é a
 * que foi usada.
 */
export const LEGENDA_DA_ESCALA = {
  titulo: "Antes do gráfico: o que estes números querem dizer",
  niveis: ([1, 2, 3, 4, 5] as Nivel[]).map((n) => ({
    nivel: n,
    expectativa: EXPECTATIVA_DA_ESCALA[n],
  })),
  fecho:
    "Um 2 no começo da formação é o ponto de partida esperado, não um problema. O que interessa é o movimento entre um encontro e outro — e é isso que o gráfico mostra.",
} as const;

/**
 * O que o documento é, dito uma vez, no começo.
 *
 * O resultado do PS é comunicado em outro canal, por gente, e o documento
 * **não fala dele em lugar nenhum** — nem para dizer que não fala. Havia um
 * parágrafo avisando que aquilo "não é um veredito"; saiu em dez/2026, por
 * decisão da coordenação: lembrar o processo seletivo na abertura puxava a
 * leitura justamente para o que o documento não trata.
 */
export const O_QUE_ESTE_DOCUMENTO_E = [
  "Este é o registro do que os mentores observaram sobre você ao longo da formação. Cada feedback aqui foi escrito por uma pessoa, logo depois de uma dinâmica, e está assinado.",
  "As notas ficaram escondidas durante a formação de propósito, para que o feedback fosse lido como orientação e não como placar. Elas aparecem agora, com a explicação de como lê-las.",
] as const;

/**
 * O fechamento. Curto: o documento já disse o que tinha a dizer.
 *
 * Termina em agradecimento, num parágrafo próprio, assinado pela equipe de
 * mentores — quem de fato escreveu tudo o que vem antes. Pedir para guardar o arquivo
 * saiu (dez/2026): quem recebe por e-mail já guarda, e o pedido era a última
 * coisa lida.
 */
export const FECHAMENTO = [
  "O que sobra deste processo é o que você faz com ele. As sugestões estão todas aqui, e nenhuma delas depende de estar na DEX para valer.",
  "Obrigado por fazer parte dessa jornada conosco!",
] as const;

/** Quem assina o fechamento — numa linha só, depois dele. */
export const ASSINATURA_DO_FECHAMENTO = "— Equipe de Mentores";

/**
 * As seções, na ordem em que são lidas.
 *
 * A ordem é a decisão central do design doc e mora aqui para poder ser testada:
 * **a legenda da escala vem antes de qualquer número.** Uma refatoração que
 * troque a posição das seções quebra o teste, não a confiança de quem lê.
 *
 * Não existe mais seção de retratos: a dinâmica sem escala aparece no próprio
 * encontro, com a explicação de por que não tem nota. A seção repetia, palavra
 * por palavra, o feedback que já estava em "encontro a encontro".
 */
export const SECOES = [
  "capa",
  "o-que-e",
  "encontro-a-encontro",
  "como-ler-a-escala",
  "evolucao",
  "presenca",
  "fechamento",
] as const;

export type Secao = (typeof SECOES)[number];

export function posicaoDaSecao(secao: Secao): number {
  return SECOES.indexOf(secao);
}

/** `RF-H2` como invariante, não como intenção. */
export function legendaVemAntesDoGrafico(): boolean {
  return posicaoDaSecao("como-ler-a-escala") < posicaoDaSecao("evolucao");
}

/**
 * `RF-H3` — reprodutibilidade.
 *
 * O nome do arquivo entra no teste porque ele também precisa ser estável: gerar
 * de novo tem de sobrescrever o mesmo arquivo, não criar um irmão.
 */
export function nomeDoArquivo(nome: string, edicao: string): string {
  const limpo = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();

  return `${edicao}-${limpo}`;
}

/**
 * Dinâmicas sem escala numérica — bomba e negociação.
 *
 * Os descritores dos eixos delas ainda não foram escritos (`pendencias.md`), e o
 * documento **não inventa número**: mostra o que o mentor escreveu e diz por que
 * não há nota. Um número sem rubrica por trás seria pior que a ausência dele,
 * porque pareceria comparável e não seria.
 */
export function temEscalaNumerica(framework: Framework): boolean {
  return framework === "oratoria";
}

export const POR_QUE_SEM_NOTA_NAS_DINAMICAS =
  "Estas dinâmicas acontecem uma vez e são avaliadas em texto, não em escala. " +
  "O que vale nelas é o retrato do que aconteceu — e um número sem uma régua " +
  "escrita por trás pareceria comparável sem ser.";

/**
 * `RF-H1` — "encontro a encontro" traz só os encontros com feedback para a
 * pessoa.
 *
 * Encontro sem avaliação individual e encontro em que ela faltou ocupavam um
 * bloco inteiro para dizer uma linha — e a lista de presença, no fim, já diz
 * essa linha para todos eles. A ordem é a do vetor recebido: quem chama manda
 * em ordem de número.
 */
export function encontrosComFeedback<E extends { feedbacks: readonly unknown[] }>(
  encontros: readonly E[],
): E[] {
  return encontros.filter((e) => e.feedbacks.length > 0);
}

/** Dito logo abaixo do título, para ninguém achar que um encontro sumiu. */
export const ONDE_ESTAO_OS_OUTROS_ENCONTROS =
  "Aqui estão os encontros em que você recebeu feedback individual. " +
  "Todos os encontros, com a sua presença em cada um, estão no fim.";

/** Para quem não recebeu feedback nenhum — o documento existe para todos. */
export const SEM_FEEDBACK_NA_FORMACAO =
  "Nenhum feedback individual foi registrado para você nesta formação. " +
  "A sua presença em cada encontro está no fim.";

/**
 * `RN-14` — na lista de presença, o encontro sem avaliação individual é
 * marcado como tal. Sem a marca, quem não recebeu feedback ali leria que foi
 * esquecido; com ela, lê que o encontro foi desenhado assim.
 *
 * Não diz "de reflexão": só a abertura é (`dominio/frameworks-dinamicas.md`).
 * Os outros encontros sem avaliação da edição são expositivos, e o
 * encerramento não é nenhum dos dois.
 */
export const SEM_AVALIACAO_INDIVIDUAL = "sem avaliação individual";

/**
 * A legenda junta os níveis que dizem a mesma coisa.
 *
 * O 1 e o 2 têm, de propósito, a mesma expectativa — os dois são ponto de
 * partida. Escritos em duas linhas idênticas, pareciam erro de quem montou o
 * documento. Juntos, dizem o que querem dizer: "1 e 2 são o começo".
 */
export function niveisAgrupados(
  niveis: readonly { nivel: Nivel; expectativa: string }[],
): { niveis: Nivel[]; expectativa: string }[] {
  const grupos: { niveis: Nivel[]; expectativa: string }[] = [];
  for (const n of niveis) {
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.expectativa === n.expectativa) ultimo.niveis.push(n.nivel);
    else grupos.push({ niveis: [n.nivel], expectativa: n.expectativa });
  }
  return grupos;
}
