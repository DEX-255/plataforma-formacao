# Fontes do documento final

As mesmas três famílias da plataforma (`src/app/tipografia.ts`), no subconjunto
latino — o que cobre o português, acentos incluídos.

| Arquivo | Família | Pesos |
|---|---|---|
| `bricolage-grotesque.woff2` | Bricolage Grotesque | 600–800 (variável) |
| `space-grotesk.woff2` | Space Grotesk | 400–700 (variável) |
| `space-mono-400.woff2` | Space Mono | 400 |
| `space-mono-700.woff2` | Space Mono | 700 |

**Por que estão aqui, e não vêm da internet.** O gerador roda fora do Next, e
sem estes arquivos o documento caía para as fontes do sistema. Elas são
embutidas no próprio HTML (e daí no PDF), para o documento sair idêntico daqui a
anos — sem depender de rede, de fonte instalada nem do Google Fonts continuar
servindo a mesma versão (`RF-H3`).

**De onde vieram.** Do build do próprio app (`next/font/google`), que baixa do
Google Fonts. As três são licenciadas sob a SIL Open Font License 1.1, que
permite embutir e redistribuir junto do software.

Para trocar uma fonte, troque o arquivo e mantenha o nome — `documento/gerar.ts`
lê por nome.
