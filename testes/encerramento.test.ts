import { describe, it, expect } from "vitest";
import {
  podeEncerrar,
  confirmacaoConfere,
  CONSEQUENCIAS_DO_ENCERRAMENTO,
  POR_QUE_TODOS_IGUALMENTE,
  O_QUE_ACONTECE_COM_OS_DADOS,
  ENCERRAMENTO_E_IRREVERSIVEL,
  DEPOIS_DO_ENCERRAMENTO,
  AVISO_DO_MODO_ARQUIVO,
  edicaoEmFoco,
  emModoArquivo,
} from "@/dominio/encerramento";

/** `RF-A4`, `RN-13`, `RN-18` — encerramento da edição. */

describe("só edição ativa encerra", () => {
  it("ativa sim", () => {
    expect(podeEncerrar({ status: "ativa" })).toBe(true);
  });
  it("encerrada não — não existe encerrar duas vezes", () => {
    expect(podeEncerrar({ status: "encerrada" })).toBe(false);
  });
});

describe("a confirmação digitada", () => {
  it("aceita a palavra, com ou sem caixa", () => {
    expect(confirmacaoConfere("ENCERRAR")).toBe(true);
    expect(confirmacaoConfere("encerrar")).toBe(true);
    expect(confirmacaoConfere("  Encerrar  ")).toBe(true);
  });

  it("recusa qualquer outra coisa", () => {
    expect(confirmacaoConfere("")).toBe(false);
    expect(confirmacaoConfere("sim")).toBe(false);
    expect(confirmacaoConfere("encerra")).toBe(false);
  });
});

describe("RF-A4 — a confirmação nomeia a consequência", () => {
  const texto = CONSEQUENCIAS_DO_ENCERRAMENTO.join(" ").toLowerCase();

  it("diz que os participantes perdem o acesso", () => {
    expect(texto).toContain("perdem o acesso");
  });

  it("diz que o mentor continua entrando", () => {
    expect(texto).toContain("arquivo");
  });

  it("não se resume a perguntar se tem certeza", () => {
    // "Tem certeza?" não é confirmação: não diz o que acontece, e quem lê
    // responde sim por reflexo.
    expect(texto).not.toContain("tem certeza");
  });

  it("avisa que não há volta", () => {
    expect(ENCERRAMENTO_E_IRREVERSIVEL.toLowerCase()).toContain("reabrir");
  });
});

describe("todo mundo sai junto, e a tela explica por quê", () => {
  it("nomeia aprovados e não aprovados", () => {
    const t = (
      CONSEQUENCIAS_DO_ENCERRAMENTO.join(" ") + POR_QUE_TODOS_IGUALMENTE
    ).toLowerCase();
    expect(t).toContain("aprovados");
  });

  it("dá a razão: a plataforma não pode virar placar", () => {
    expect(POR_QUE_TODOS_IGUALMENTE.toLowerCase()).toContain("placar");
  });
});

describe("RN-18 — encerrar arquiva, não apaga", () => {
  const texto = O_QUE_ACONTECE_COM_OS_DADOS.join(" ").toLowerCase();

  it("diz que nada é apagado", () => {
    expect(texto).toContain("nada é apagado");
  });

  it("diz por que os dados ficam", () => {
    expect(texto).toContain("documento final");
  });

  it("informa o direito de saída", () => {
    // Não há tela para isso na v1; é procedimento manual, e o texto informa
    // para quem pedir em vez de deixar a pessoa sem caminho.
    expect(texto).toContain("exclusão");
  });
});

describe("RF-A4 — a edição em foco nas telas do mentor", () => {
  // O defeito que isto cobre: as telas filtravam por `status = 'ativa'`, e
  // encerrar deixava o mentor diante de "nenhuma edição ativa" — o banco
  // liberava, a tela escondia.

  it("encerrada continua aparecendo — é o modo arquivo", () => {
    const foco = edicaoEmFoco([{ nome: "2026.2", status: "encerrada" as const }]);
    expect(foco?.nome).toBe("2026.2");
  });

  it("entre encerradas, a mais recente", () => {
    const foco = edicaoEmFoco([
      { nome: "2025.2", status: "encerrada" as const },
      { nome: "2026.2", status: "encerrada" as const },
      { nome: "2026.1", status: "encerrada" as const },
    ]);
    expect(foco?.nome).toBe("2026.2");
  });

  it("havendo ativa, ela vem antes de qualquer encerrada", () => {
    // Mesma ordem de `situacao_do_participante()` no banco.
    const foco = edicaoEmFoco([
      { nome: "2027.1", status: "encerrada" as const },
      { nome: "2026.2", status: "ativa" as const },
    ]);
    expect(foco?.nome).toBe("2026.2");
  });

  it("a edição nova do semestre seguinte toma o lugar do arquivo", () => {
    const foco = edicaoEmFoco([
      { nome: "2026.2", status: "encerrada" as const },
      { nome: "2027.1", status: "ativa" as const },
    ]);
    expect(foco?.nome).toBe("2027.1");
  });

  it("sem edição nenhuma, nada — e só aí a tela diz 'nenhuma edição'", () => {
    expect(edicaoEmFoco([])).toBeNull();
  });

  it("devolve o objeto inteiro, com o id que a tela precisa", () => {
    const e = { id: "x", nome: "2026.2", status: "encerrada" as const };
    expect(edicaoEmFoco([e])).toBe(e);
  });

  it("modo arquivo é exatamente a edição encerrada", () => {
    expect(emModoArquivo({ status: "encerrada" })).toBe(true);
    expect(emModoArquivo({ status: "ativa" })).toBe(false);
  });
});

describe("RF-A4 — o modo arquivo diz que dá para editar", () => {
  it("a consequência nomeia a edição pelo mentor", () => {
    const texto = CONSEQUENCIAS_DO_ENCERRAMENTO.join(" ").toLowerCase();
    expect(texto).toContain("editando");
  });

  it("o aviso das telas diz que a mudança chega ao documento final", () => {
    const aviso = AVISO_DO_MODO_ARQUIVO.toLowerCase();
    expect(aviso).toContain("editar");
    expect(aviso).toContain("documento final");
  });

  it("depois do clique, /encerrar avisa o limite de RN-06", () => {
    // Sem isto o mentor tenta corrigir o texto liberado, o banco recusa, e a
    // recusa parece defeito do modo arquivo.
    const texto = DEPOIS_DO_ENCERRAMENTO.join(" ").toLowerCase();
    expect(texto).toContain("editando");
    expect(texto).toContain("travado");
  });
});
