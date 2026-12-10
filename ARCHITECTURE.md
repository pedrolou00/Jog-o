# Arquitetura do Jog-o

## Objetivo

Manter o jogo atual em JavaScript e Canvas, executá-lo como aplicativo desktop e
preparar uma campanha cooperativa para dois jogadores. O computador que hospeda
a campanha é a autoridade da simulação e mantém o arquivo de progresso. O
convidado envia comandos de jogo e recebe atualizações; ao encerrar o host, a
sessão termina.

## Decisões

1. **Monólito modular:** a primeira versão não precisa de microserviços. O jogo
   terá módulos com responsabilidades claras e um serviço online pequeno para
   convites e sinalização.
2. **Simulação separada de apresentação:** regras de campanha não leem DOM,
   Canvas, arquivos ou estado global de teclado. Recebem estado, comandos e
   tempo de simulação.
3. **Autoridade do host:** somente a sessão host aplica comandos à campanha e
   persiste seu progresso. O cliente convidado envia intenções, não alterações
   arbitrárias ao estado.
4. **Transporte substituível:** a sessão depende de uma interface de transporte,
   não diretamente de WebRTC. WebRTC DataChannels é o primeiro adaptador; uma
   futura integração Steam pode ser outro.
5. **Saves fora da instalação:** no desktop, a ponte segura com o processo
   principal grava saves versionados no diretório de dados do usuário. Atualizar
   ou reinstalar o jogo não deve apagar a campanha.
6. **Servidor sem progresso da campanha:** o serviço online mantém convites e
   dados temporários de sinalização. Não executa a simulação nem guarda o save.
7. **Migração compatível:** cada refatoração preserva os cenários atuais e as
   interfaces usadas por narrativa, UI e engine até que a substituição esteja
   integrada.

## Mapa de módulos desejado

```text
apps/
  desktop/                 # processo Electron, janela, preload e empacotamento
server/
  signaling/               # salas temporárias, convites e negociação WebRTC
src/
  app/                      # inicialização, loop e coordenação de telas/sessões
  game/
    world/                  # estado do mundo e renderização da fase inicial
    entities/               # jogador, aldeões, inimigos, chefes e animais
    sessions/               # solo, host e convidado
      transports/            # WebRTC e transporte local de desenvolvimento
    protocol/               # mensagens e versão do protocolo de jogo
    saves/                  # formato, validação e migração de campanha
  scenarios/
    shared/                  # regras e preparação comuns entre cenários
    <scenario>/              # entrada, sistemas, renderização e assets próprios
  rendering/                # composição Canvas, mundo, personagem e efeitos
  ui/
    screens/                 # título, seleção, lobby, pausa e fim de jogo
    world_map/
    hud/
    settings/
  platform/                 # áudio, relógio, entrada e adaptadores de arquivo
  narrative/                # lore, diálogos, história e missões
  visuals/                  # renderizadores e dados visuais compartilhados
```

## Estado atual da migração

- O projeto usa módulos ES carregados por `src/app/bootstrap.js`; as fachadas
  `src/core/main.js`, `src/engine/world.js` e `src/engine/entities.js` mantêm
  compatibilidade com a organização anterior.
- Para abrir o ZIP do código por duplo clique em `index.html`, existe um caminho
  local em `src/app/file_bootstrap.js`. Ele carrega scripts clássicos da pasta
  extraída porque navegadores bloqueiam imports ES locais em `file://`. O modo
  Electron/Vite continua usando o bootstrap modular.
- Para abrir o ZIP do código por duplo clique em `index.html`, existe um caminho
  local em `src/app/file_bootstrap.js`. Ele carrega scripts clássicos da pasta
  extraída porque navegadores bloqueiam imports ES locais em `file://`. O modo
  Electron/Vite continua usando o bootstrap modular.
- O controlador de cenas foi movido para `src/app/game_controller.js`, e a tela
  inicial para `src/ui/screens/title_menu.js`. A lógica interna continua no
  formato legado e pode ser separada em ciclos menores sem mudar o jogo de uma
  vez.
- As entidades agora têm arquivos próprios em `src/game/entities/`. O mundo da
  fase inicial separa construção de estado/regras em `src/game/world/model.js`
  e desenho em `src/game/world/render.js`.
- Há um contrato versionado de save e repositório em `src/game/saves/`, além da
  ponte segura para salvar em `userData` no desktop. O jogo ainda precisa ligar
  seu estado real de campanha a esse repositório antes de oferecer continuar
  campanha após reiniciar.
- Há um protocolo versionado, uma sessão host com validação de comandos e um
  transporte local em memória em `src/game/protocol/` e `src/game/sessions/`.
  Eles são fundação arquitetural; lobby, sincronização real do estado e conexão
  WebRTC entre redes ainda dependem de integração e infraestrutura.
- Cada cenário tem seu diretório em `src/scenarios/`; `forgotten_castle` mantém
  renderização e regras separadas da fase inicial.
- A trilha própria de um cenário usa a API exclusiva
  `K8.Audio.playScenarioMusic(id, source, options)`. O mixer mantém apenas uma
  trilha de cenário ativa, respeita o mute/configuração de música e encerra a
  faixa na troca de região. Assets novos ficam dentro da pasta do cenário; o
  mixer compartilhado não precisa ser editado para cada faixa.

`apps/desktop` não contém regras do jogo. O processo Electron cria a janela,
expõe operações autorizadas pelo `preload` e acessa os arquivos locais. O
renderer continua sendo a interface Canvas atual. Um eventual cliente web pode
reutilizar `src/` sem carregar o processo desktop.

## Fluxo de dependências

```text
Entrada física -> InputMapper -> comandos de jogo -> Session
Session host -> Simulation.step(estado, comandos, dt) -> novo estado/eventos
Session convidado -> transporte -> comandos no host
Host -> snapshots/eventos -> convidado -> renderização -> Canvas
Host -> SaveRepository -> adaptador desktop -> save local versionado
UI -> AppController -> Session (a UI não altera o mundo diretamente)
Scenario -> hooks do ciclo/simulação/renderização compartilhados
Signaling -> dados temporários de convite e negociação, sem save
```

## Regras de fronteira

- `app/` coordena módulos, mas não implementa combate, construção ou IA.
- `game/simulation/` não importa UI, DOM, Canvas, Electron, WebRTC ou arquivos.
- `game/sessions/` converte mensagens da rede em comandos validados para a
  simulação; nunca passa objetos arbitrários recebidos para o mundo.
- Apenas `game/saves/` define o formato de campanha. O adaptador desktop fornece
  leitura/escrita sem expor acesso geral ao sistema de arquivos.
- `scenarios/<id>/` pode substituir sistemas ou renderização por contratos
  documentados; não adiciona `if (id === ...)` em `app/` ou `game/`.
- UI recebe estado e emite ações. Renderizadores desenham estado, sem decidir
  vitória, dano ou progresso.
- Mensagens online incluem `protocolVersion`, `sessionId` e tipo explícito;
  comandos e snapshots têm limites de tamanho e validação.

## Próximos limites de implementação

1. Dividir o controlador de cenas em entrada, atualização, renderização e telas,
   extraindo sistemas de gameplay sem quebrar os ganchos dos cenários.
2. Definir um modelo serializável de campanha e ligar checkpoints/eventos do
   jogo ao `CampaignRepository`, incluindo migração de saves existentes.
3. Executar comandos cooperativos dentro do ciclo de simulação do host e enviar
   snapshots incrementais; cobrir desconexão/reentrada do convidado.
4. Implementar lobby e transporte WebRTC com serviço de sinalização e TURN,
   testar conexão entre redes diferentes e manter o save somente no host.
5. Completar distribuição Windows com ícone/metadados do produto e validar o
   fluxo de atualização do aplicativo.

## Escopo desta arquitetura

Esta migração organiza o código e prepara contratos desktop/co-op, mas não
declara o modo cooperativo como funcional. Um servidor de sinalização e um
serviço TURN são infraestrutura online separada. O estado real da campanha
precisa ser conectado ao repositório de saves antes do progresso persistir.
