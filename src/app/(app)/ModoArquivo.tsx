import { Chip } from "@/componentes/ui";
import type { Edicao } from "@/dominio/tipos";
import {
  emModoArquivo,
  ROTULO_DO_MODO_ARQUIVO,
  AVISO_DO_MODO_ARQUIVO,
} from "@/dominio/encerramento";

/**
 * O cabeçalho das telas do mentor em modo arquivo — `RF-A4`.
 *
 * Duas peças, e nenhuma grita: o rótulo ao lado do nome da edição e uma linha
 * dizendo que dá para continuar editando. O mentor que chega aqui sabe que
 * encerrou; aviso que dispara em toda tela sem motivo passa a ser ignorado.
 */

type Props = { edicao: Pick<Edicao, "nome" | "status"> };

export function RotuloDaEdicao({ edicao }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="font-mono text-kicker uppercase text-neutro">
        Edição {edicao.nome}
      </p>
      {emModoArquivo(edicao) && <Chip tom="neutro">{ROTULO_DO_MODO_ARQUIVO}</Chip>}
    </div>
  );
}

export function AvisoDoArquivo({ edicao }: Props) {
  if (!emModoArquivo(edicao)) return null;
  return <p className="text-secundario text-neutro">{AVISO_DO_MODO_ARQUIVO}</p>;
}
