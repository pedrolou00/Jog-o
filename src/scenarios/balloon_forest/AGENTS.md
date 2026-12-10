# Cenário: Bosque dos Balões

Este diretório pertence exclusivamente ao cenário Bosque dos Balões. Mantenha
aqui sua entrada, renderização, configuração de chão e recursos visuais. Não
altere cenários vizinhos para implementar conteúdo desta região.

As imagens em `assets/` definem, nesta ordem, a vila, o bosque, o lago do
parque, o parque e o circo externo que já aparecia no jogo. O botão de entrada
fica nesse trecho externo. Ao interagir, faça um fade para o salão do circo e
depois revele o personagem nele. As duas imagens internas são o salão e a arena
com o foco de energia roxo. O Pennywise nasce no foco roxo e, durante a luta,
os limites de movimentação do jogador cobrem essas duas imagens. O chão já está desenhado nas imagens: alinhe a
linha de caminhada às coordenadas de chão do jogador, sem acrescentar uma
plataforma genérica.

A música exclusiva do cenário também fica em `assets/` e deve ser iniciada
com `audio.playScenarioMusic('balloon_forest', caminho, { loop: true })`.

Este cenário é solo e não deve iniciar Pennywise ao entrar pelo mapa. Ele só
aparece no final da arena interna, após o jogador entrar no circo e atravessar o
cenário. Integrações devem limitar-se às listas de bootstrap; não mova lógica
exclusiva do cenário para a fase inicial ou para cenários vizinhos.
