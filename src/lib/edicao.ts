import type { clienteServidor } from "@/lib/supabase/servidor";
import { edicaoEmFoco } from "@/dominio/encerramento";

/**
 * A edição que as telas do mentor mostram — `RF-A4`.
 *
 * Toda tela de mentor passa por aqui, e não por um `.eq("status", "ativa")`
 * próprio: foi esse filtro, repetido em três telas, que fazia o modo arquivo
 * não existir. A decisão de qual edição mostrar é de `edicaoEmFoco`, no
 * domínio, onde tem teste.
 *
 * Lê todas as edições — são uma por semestre — e deixa a regra escolher.
 */
export async function lerEdicaoEmFoco(
  supabase: Awaited<ReturnType<typeof clienteServidor>>,
) {
  const { data } = await supabase.from("edicao").select("id, nome, status");
  return edicaoEmFoco(data ?? []);
}
