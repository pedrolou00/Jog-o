# Instruções para o Jog-o

## Antes de preparar ou revisar um prompt sobre o projeto

- Confira o estado atual do repositório oficial em https://github.com/pedrolou00/Jog-o.git. Use a branch indicada no pedido ou a branch padrão do remoto.
- Consulte os arquivos e commits recentes relevantes para atualizar o contexto do prompt. Se o checkout local divergir, consulte o remoto diretamente ou use a referência atualizada com `git fetch`, quando disponível. Preserve as alterações locais.
- Se a consulta falhar, informe que o estado remoto não pôde ser verificado e identifique a referência disponível.

## Regras de trabalho

- Consulte `ARCHITECTURE.md` antes de reorganizar módulos ou criar novas áreas.
- Preserve alterações locais existentes. Antes de editar, confira o estado do Git e leia os arquivos relevantes.
- Separe o trabalho por responsabilidade e caminho do código, sem atribuir arquivos a pessoas específicas.
- Mantenha cada cenário em `src/scenarios/<id>/`. Regras genéricas compartilhadas ficam em `src/scenarios/shared/` ou em módulos de jogo apropriados.
- Evite colocar regras específicas de um cenário em `src/app/`, na fase inicial ou em sistemas globais. Use os hooks registrados no sistema de cenários.
- Música exclusiva deve ficar em `src/scenarios/<id>/assets/` e ser iniciada por `K8.Audio.playScenarioMusic(id, caminho, opções)`. Não adicione faixas diretamente ao mixer global; `K8.Audio.stopScenarioMusic(id)` encerra a faixa ao sair do cenário.
- O projeto está migrando para módulos ES. `src/app/bootstrap.js` define a ordem de carregamento; algumas fachadas ainda preservam o namespace legado `K8`.
- A abertura direta de `index.html` usa `src/app/file_bootstrap.js` como compatibilidade `file://`; mantenha a ordem de dependências alinhada com `src/app/bootstrap.js`.
- Preserve as interfaces existentes entre cenários, UI, narrativa e engine enquanto a migração não substituir formalmente esses contratos.
- Ao concluir alterações de código, rode `npm run build` e `git diff --check`, e informe claramente qualquer validação que não pôde ser feita.
- Não inclua `dist/`, `node_modules/` ou `release/` em alterações versionadas; são artefatos locais de build e empacotamento.
