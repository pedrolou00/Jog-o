# Instruções para o Jogão

## Antes de preparar ou revisar um prompt sobre o projeto

- Confira o estado atual do repositório oficial em https://github.com/pedrolou00/Jog-o.git. Use a branch indicada no pedido ou a branch padrão do remoto.
- Consulte os arquivos e commits recentes relevantes para atualizar o contexto do prompt. Se o checkout local divergir, consulte o remoto diretamente ou use a referência atualizada com `git fetch`, quando disponível. Preserve as alterações locais.
- Se a consulta falhar, informe que o estado remoto não pôde ser verificado e identifique a referência disponível.

## Divisão de arquivos

- Nicolas cuida de `src/ui/theme.js`, `src/ui/settings.js`, `src/ui/menu.js`, `src/ui/hud.js`, `src/visuals/character_visuals.js`, `src/visuals/sprites.js` e `src/visuals/player_renderer.js`.
- Nicolas é o responsável principal por `index.html`, incluindo CSS, barra de ferramentas e botões HTML. Os scripts do Pedro já estão pré-registrados.
- Pedro cuida de `src/narrative/character_lore.js`, `src/narrative/story.js`, `src/narrative/dialogues.js` e `src/narrative/quests.js`.
- Core e integração são compartilhados. Alterações em `src/core/config.js`, `src/core/events.js`, `src/core/character_registry.js` e `src/core/main.js` dependem de uma mudança de contrato combinada.
- A engine é compartilhada. Alterações em `src/engine/audio.js`, `src/engine/world.js` e `src/engine/entities.js` ficam para tarefas de gameplay combinadas.

Ao escrever o prompt, delimite os arquivos pertinentes ao pedido conforme essa divisão.
