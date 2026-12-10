# Reino 8-Bit: Novas Terras

Jogo 2D de ação e estratégia feito em JavaScript e Canvas, empacotado para
Windows com Electron.

## Jogar sem instalar ferramentas de desenvolvimento

Baixe o projeto pelo botão **Code → Download ZIP**, extraia a pasta e abra
`index.html` (ou `Jogar.bat`). O jogo inicia no navegador padrão; não é preciso
instalar Node.js nem executar um instalador.

## Executar e desenvolver a partir do código-fonte

É necessário ter Node.js LTS instalado. Na pasta do projeto, rode:

```bash
npm install
npm run desktop:dev
```

No Windows, `Jogar.bat` é um atalho para abrir `index.html`.

## Gerar o ZIP portátil para Windows

```bash
npm run desktop:portable
```

O artefato é criado em `release/Reino 8-Bit - Novas Terras-1.0.0-win.zip`.
Esse ZIP é uma alternativa para quem prefere um aplicativo desktop empacotado.

## Organização

Consulte [ARCHITECTURE.md](ARCHITECTURE.md) para o mapa dos módulos e as
fronteiras entre app, cenários, jogo, UI e infraestrutura.
