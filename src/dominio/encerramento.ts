import type { Edicao } from "./tipos";

/**
 * Encerramento da edição — `RF-A4`, `RN-13`, `RN-18`.
 *
 * A transição `ativa → encerrada`: o PS acabou, o acesso dos participantes é
 * revogado, e os dados permanecem para que os documentos possam ser gerados de
 * novo anos depois.
 */

export function podeEncerrar(edicao: Pick<Edicao, "status">): boolean {
  return edicao.status === "ativa";
}

/**
 * `RF-A4` — a edição que as telas do mentor mostram.
 *
 * A ativa, se houver; senão, a encerrada mais recente — é o modo arquivo. As
 * telas filtravam por `status = 'ativa'`, e encerrar deixava o mentor diante
 * de "nenhuma edição ativa" justamente na hora de fechar o semestre: o banco
 * liberava tudo, a tela escondia. O teste de banco passava, porque quem
 * decidia era a tela.
 *
 * Mesma ordem que `situacao_do_participante()` usa no banco: ativa primeiro,
 * depois o nome mais recente.
 */
export function edicaoEmFoco<E extends Pick<Edicao, "nome" | "status">>(
  edicoes: readonly E[],
): E | null {
  let foco: E | null = null;

  for (const e of edicoes) {
    if (!foco) {
      foco = e;
      continue;
    }
    const eAtiva = e.status === "ativa";
    const focoAtiva = foco.status === "ativa";
    if (eAtiva !== focoAtiva) {
      if (eAtiva) foco = e;
      continue;
    }
    if (e.nome > foco.nome) foco = e;
  }

  return foco;
}

/** `RF-A4` — encerrada, o mentor continua dentro, editando. */
export function emModoArquivo(edicao: Pick<Edicao, "status">): boolean {
  return edicao.status === "encerrada";
}

/**
 * O que as telas do mentor dizem em modo arquivo.
 *
 * Uma linha, sem alarme: o mentor que chega aqui sabe que encerrou. O que ele
 * precisa saber é que pode continuar mexendo, e onde isso vai parar.
 */
export const ROTULO_DO_MODO_ARQUIVO = "encerrada · modo arquivo";

export const AVISO_DO_MODO_ARQUIVO =
  "Edição encerrada: os participantes não acessam mais. Você continua podendo editar — " +
  "o que mudar aqui entra no documento final na próxima vez que ele for gerado.";

/**
 * `RF-A4` — a confirmação **nomeia a consequência**.
 *
 * "Tem certeza?" não é confirmação: não diz o que acontece, e quem lê responde
 * sim por reflexo. Aqui cada linha é uma coisa que muda no mundo no instante do
 * clique.
 */
export const CONSEQUENCIAS_DO_ENCERRAMENTO = [
  "Todos os participantes perdem o acesso — aprovados e não aprovados igualmente.",
  "A trajetória deles deixa de abrir, e a caixa anônima também.",
  "Os mentores continuam acessando e editando tudo, em modo arquivo.",
] as const;

/**
 * O que `/encerrar` diz depois do clique. Mora aqui, e não na tela, porque
 * descreve uma regra — se o modo arquivo mudar, este texto muda junto, e o
 * teste avisa.
 */
export const DEPOIS_DO_ENCERRAMENTO = [
  "Os participantes desta edição não acessam mais a plataforma. Ao tentarem entrar, " +
    "a tela explica que a formação terminou e como receber o documento final.",
  "Você continua vendo e editando tudo em modo arquivo: encontros, turma, feedbacks, " +
    "notas e presenças. O texto de um feedback já liberado continua travado — a pessoa leu.",
] as const;

/**
 * **Aprovados e não aprovados perdem o acesso igualmente**, e isso é decisão de
 * produto, não limitação técnica.
 *
 * Manter aprovado dentro e não aprovado fora transformaria a plataforma em
 * placar: quem continua entrando saberia que passou, e quem perdeu o acesso
 * descobriria o resultado pela porta fechada. O que sobra para todos é o mesmo
 * documento.
 */
export const POR_QUE_TODOS_IGUALMENTE =
  "Todo mundo sai junto, aprovado ou não. Se só quem passasse continuasse entrando, " +
  "a plataforma viraria placar — e a pessoa descobriria o resultado pela porta fechada.";

/**
 * `RN-18` — encerrar arquiva, não apaga. A tela diz isso em vez de deixar
 * implícito: a retenção é escolha, e quem lê tem direito de saber por quê e
 * por quanto tempo.
 */
export const O_QUE_ACONTECE_COM_OS_DADOS = [
  "Nada é apagado. Os feedbacks, as notas e as presenças continuam guardados.",
  "Eles ficam porque o documento final precisa poder ser gerado de novo — inclusive anos depois, se alguém pedir a segunda via.",
  "Quem quiser a exclusão dos próprios dados pode pedir a um mentor. Não há tela para isso; é procedimento manual, feito a pedido.",
] as const;

export const ENCERRAMENTO_E_IRREVERSIVEL =
  "Não há botão para reabrir. Devolver o acesso depois de avisar que acabou faria a plataforma desmentir o que disse.";

/** A palavra que a pessoa digita para confirmar. */
export const PALAVRA_DE_CONFIRMACAO = "ENCERRAR";

export function confirmacaoConfere(digitado: string): boolean {
  return digitado.trim().toLocaleUpperCase("pt-BR") === PALAVRA_DE_CONFIRMACAO;
}
