# Cenário: Comandante

Este diretório contém a configuração e as regras próprias do encontro com o
Comandante Careca. Mantenha aqui qualquer comportamento que só exista nesta
arena, para evitar efeitos colaterais na fase inicial e nos outros cenários.

## Organização

- `index.js`: registra o cenário `commander`, prepara a arena e inicia o chefe.
- `systems/`: regras futuras do encontro, como fases, gatilhos e condições de
  conclusão, caso cresçam além do arquivo de entrada.
- `render.js`: apresentação exclusiva do cenário, se ele precisar substituir
  ou complementar o desenho padrão.
- `assets/`: imagens, áudio e outros recursos usados exclusivamente por este
  cenário.

Crie esses subdiretórios somente quando houver arquivos para eles. Mantenha
`index.js` como ponto de entrada registrado pelo bootstrap enquanto esse
contrato legado estiver em uso.

## Limites de dependência

- Use `K8.ScenarioRules` para preparação compartilhada de arenas e
  `K8.Scenarios.register('commander', ...)` para integrar o cenário ao jogo.
- Não importe nem altere diretamente outros cenários. Extraia para `shared/`
  apenas regras que realmente sejam usadas por mais de um cenário.
- Não coloque lógica exclusiva do Comandante em `src/app/`, na fase inicial,
  em `src/game/world/` ou em `src/game/entities/`. Se a mudança alterar uma
  entidade ou sistema compartilhado, mantenha esse módulo genérico e deixe a
  configuração do encontro nesta pasta.
- O host deve continuar como autoridade para estado, dano, vitória e progresso
  quando a campanha cooperativa for integrada. O cenário não deve confiar em
  mudanças de estado recebidas diretamente de um cliente.

## Recursos e execução

- Guarde os recursos próprios em `src/scenarios/commander/assets/` e use caminhos
  compatíveis com o carregamento de assets do projeto.
- Guarde a música exclusiva do cenário em `src/scenarios/commander/assets/` e
  reproduza-a por `audio.playScenarioMusic('commander', caminho, opções)`. Esse
  serviço mantém uma única música de cenário ativa e respeita mute/volume global.
- Não altere `src/engine/audio.js` para cadastrar uma faixa do Comandante. A API
  compartilhada já existe; inicie a música ao entrar e pare-a ao sair se o fluxo
  do cenário exigir encerramento antes da troca de região.
- Não duplique recursos que já pertençam a `src/visuals/` ou a outro cenário.
- Verifique o estado do Git antes de editar e preserve mudanças de outras
  tarefas.
- Ao concluir alterações de código, rode `npm run build` e `git diff --check`.
