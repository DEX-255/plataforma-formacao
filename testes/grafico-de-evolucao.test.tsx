import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { GraficoDeEvolucao } from "@/componentes/ui/GraficoDeEvolucao";
import { seriesPorEixo, type NotaDeEixo } from "@/dominio/cobertura";

/**
 * `RF-H1` — o gráfico que o mentor vê na plataforma segue a mesma regra do
 * documento: nenhum ponto esconde outro. É nele que a turma é lida antes do
 * corte, e um eixo escondido ali engana o mentor do mesmo jeito.
 */

const nota = (eixo: string, n: number | null, encontro: number): NotaDeEixo => ({
  eixo,
  nota: n,
  encontro,
});

describe("GraficoDeEvolucao — RF-H1", () => {
  it("dois eixos com a mesma nota no mesmo encontro ficam visíveis", () => {
    const series = seriesPorEixo("oratoria", [
      nota("mensagem", 2, 2),
      nota("fala", 1, 2),
      nota("presenca", 2, 2),
      nota("mensagem", 4, 6),
      nota("fala", 3, 6),
      nota("presenca", 3, 6),
    ]);

    const { container } = render(
      <GraficoDeEvolucao framework="oratoria" series={series} />,
    );
    const posicoes = [...container.querySelectorAll("circle")].map(
      (c) => `${c.getAttribute("cx")},${c.getAttribute("cy")}`,
    );

    expect(posicoes).toHaveLength(6);
    expect(new Set(posicoes).size, `marcadores sobrepostos: ${posicoes}`).toBe(6);
  });

  it("o buraco do 'não observado' também não se esconde", () => {
    const series = seriesPorEixo("oratoria", [
      nota("mensagem", null, 3),
      nota("fala", null, 3),
    ]);

    const { container } = render(
      <GraficoDeEvolucao framework="oratoria" series={series} />,
    );
    const xs = [...container.querySelectorAll("circle")].map((c) => c.getAttribute("cx"));

    expect(new Set(xs).size).toBe(2);
  });
});
