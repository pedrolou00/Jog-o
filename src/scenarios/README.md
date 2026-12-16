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
- `getInteractionPrompt(context)`: substitui as interações comuns; recebe também
  `openEquipment()` para abrir a tela compartilhada de escolha de classe.
- `getPlatformFloor(context)`: informa o topo de plataformas próprias do cenário
  para colisão e aterrissagem.
- `constrainEnemyX({ previousX, nextX })`: limita o movimento horizontal dos
  inimigos do percurso. `enemyMeleeVerticalReach` limita a diferença de altura
  em que eles podem acertar o herói.
- `afterPlayerUpdate(context)`: roda mecânicas depois do movimento do herói e
  pode retornar `true` para encerrar o quadro após um reinício controlado.
- `renderForeground(context)`: desenha objetos do cenário sobre o fundo e sob o
  personagem.
- `renderPlayer(context)`: pode desenhar uma pose própria do cenário. Ao
  retornar `true`, substitui o desenho normal do herói naquele quadro.
- `retryEntry(context)` e `nextRegion`: controlam o ponto de retorno ao perder e
  o próximo destino depois da vitória.

Opções de apresentação:

- `standalone: true` inicia o cenário com a configuração de região isolada.
- `showNarrative: false` oculta as caixas comuns de missão e diálogo.
- `disableWaterReflection: true` desativa o reflexo aquático padrão em cenários
  com subsolo próprio sob o piso.
- `waterReflectionEdge: false` usa a textura da margem na junção com a água e
  dispensa as linhas horizontais do reflexo padrão.
- `waterReflectionEdge: 'soft'` mistura o reflexo com as últimas linhas da
  textura da margem.

O contrato recebe objetos compartilhados por `context` para o personagem,
mundo, entrada, áudio e interface. Evite adicionar condições específicas de um
cenário em `engine/` ou `ui/`; se um recurso comum precisar de um novo controle,
adicione uma opção genérica ao contrato e documente-a aqui.

## Migração gradual

O Castelo Esquecido, as Fases 1 a 5 e o Acampamento Inicial têm definições
próprias. As Fases 2 a 5 usam a fábrica `shared/expedition.js` para compartilhar
movimento de plataformas, fogueiras de checkpoint, mecanismos em sequência,
armadilhas temporizadas, ondas de inimigos, guardião final e saída. Cada fase
mantém em seu `index.js` a rota, o ritmo, os perigos, os inimigos, a arte e a
progressão exclusivos. A ordem atual é Fase 1 → Pântano das Correntes → Vila
Sitiada → Mata dos Ecos → Subida da Fortaleza → Comandante. Regras comuns às
campanhas ficam em `shared/`. As arenas de Isaac Nigan e Pennywise também usam
módulos próprios e compartilham apenas a preparação geométrica da arena e o
ciclo de combate.
