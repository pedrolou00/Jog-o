# Cenários

Cada cenário novo deve ter seu próprio diretório em `src/scenarios/`, com o
`index.js` como ponto de registro e seus recursos em `assets/`. O cenário pode
adicionar `config.js`, `render.js` e `systems.js` quando o código crescer.

O registro em `registry.js` associa o id usado no mapa a uma definição de
cenário. O núcleo (`core/main.js`) chama os hooks disponíveis:

- `enter(context)`: prepara o cenário quando o jogador entra.
- `update(context)`: executa a atualização própria do cenário.
- `updateMode: 'exclusive'`: indica que o cenário controla a atualização desse
  quadro e substitui os sistemas de reino compartilhados. Sem esse modo, o
  núcleo executa a simulação comum; cenários podem usar hooks pontuais sem
  interromper o ciclo geral.
- `isComplete(context)`: informa quando um cenário compartilhado alcança sua
  condição própria de conclusão.
- `beforeBossUpdate(context)`: atualiza uma apresentação específica da arena
  antes do ciclo compartilhado do chefe.
- `onKeyDown(context)`: permite que a arena consuma uma tecla específica e
  retorne `true`; se não consumi-la, o núcleo aplica o comportamento comum.
- `renderWorld(context)`: assume a composição das camadas do cenário antes do
  personagem. Sem este hook, o núcleo desenha o fundo, estruturas, objetos,
  entidades e efeitos compartilhados. Cenários que assumem a composição própria
  também deixam de receber os reflexos compartilhados.
- `getInteractionPrompt(context)`: substitui as interações comuns.

Opções de apresentação:

- `standalone: true` inicia o cenário com a configuração de região isolada.
- `showNarrative: false` oculta as caixas comuns de missão e diálogo.

O contrato recebe objetos compartilhados por `context` para o personagem,
mundo, entrada, áudio e interface. Evite adicionar condições específicas de um
cenário em `engine/` ou `ui/`; se um recurso comum precisar de um novo controle,
adicione uma opção genérica ao contrato e documente-a aqui.

## Migração gradual

O Castelo Esquecido, a Fase 1, o Acampamento Inicial e a Fase 2 têm definições
próprias. O castelo mantém sua composição visual em
`forgotten_castle/render.js` e a entrada e atualização em `index.js`; as outras etapas
declararam seus objetivos e condições de conclusão, mas continuam usando mundo,
controles, combate, construção e interações compartilhados. Regras comuns às
campanhas ficam em `shared/`. As arenas do Comandante, Isaac Nigan e Pennywise
também usam módulos próprios e compartilham apenas a preparação geométrica da
arena e o ciclo de combate.
