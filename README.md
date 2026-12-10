# Reino 8-Bit: Novas Terras

Jogo 2D de ação e estratégia feito em JavaScript e Canvas, empacotado para
Windows com Electron.

## Jogar sem instalar ferramentas de desenvolvimento

Baixe o ZIP portátil na seção **Releases** deste repositório, extraia a pasta e
abra `Reino 8-Bit - Novas Terras.exe`. O ZIP inclui o runtime necessário; não é
preciso instalar Node.js nem executar um instalador. Use **Releases**, não
**Code → Download ZIP**, que contém apenas o código-fonte.

## Executar e desenvolver a partir do código-fonte

É necessário ter Node.js LTS instalado. Na pasta do projeto, rode:

```bash
npm install
npm run desktop:dev
```

No Windows, `Jogar.bat` prepara as dependências na primeira execução e inicia o
jogo em modo de desenvolvimento.

## Gerar o ZIP portátil para Windows

```bash
npm run desktop:portable
```

O artefato é criado em `release/Reino 8-Bit - Novas Terras-1.0.0-win.zip`.
Publique esse arquivo como asset de uma Release do GitHub para que jogadores
possam baixá-lo sem receber a pasta de desenvolvimento.

## Organização

Consulte [ARCHITECTURE.md](ARCHITECTURE.md) para o mapa dos módulos e as
fronteiras entre app, cenários, jogo, UI e infraestrutura.
