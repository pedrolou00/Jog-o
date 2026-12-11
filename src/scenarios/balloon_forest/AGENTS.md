# Cenário: Bosque dos Balões

Este diretório pertence exclusivamente ao cenário Bosque dos Balões. Mantenha
aqui sua entrada, renderização, configuração de chão e recursos visuais. Não
altere cenários vizinhos para implementar conteúdo desta região.

As imagens da vila, do bosque, do lago, da igreja externa e do circo externo
formam o mapa do bosque. A igreja usa `assets/church-exterior.jpg`; o botão de
entrada fica junto à porta da igreja e abre `assets/church-interior.jpg` com um
fade. O jogador pode sair pela porta interna usando a interação. A igreja é
independente do circo e não inicia o Pennywise. O circo externo mantém sua
entrada própria. Suas duas imagens internas só aparecem depois do fade: o salão
e a arena com o foco de energia roxo. O Pennywise nasce no foco roxo e, durante
a luta, os limites de movimentação do jogador cobrem as duas imagens internas.
O chão já está desenhado nas imagens: alinhe a linha de caminhada às coordenadas
de chão do jogador, sem acrescentar uma plataforma genérica.

Na árvore ancestral do bosque, use `living-tree-sheet.png` como uma sequência
de cinco quadros para despertar e atacar, e `assets/living-tree-walk.png` como a
sequência de caminhada de cinco quadros. Depois de despertar, ela espera seis
segundos imóvel, então persegue o jogador pelo chão e pode agarrá-lo e engoli-lo
quando chega perto. Mantenha a lógica e os limites desse encontro dentro deste
cenário.

A música exclusiva do cenário também fica em `assets/` e deve ser iniciada
com `audio.playScenarioMusic('balloon_forest', caminho, { loop: true })`.

Este cenário é solo e não deve iniciar Pennywise ao entrar pelo mapa. Ele só
aparece no final da arena interna, após o jogador entrar no circo e atravessar o
cenário. Integrações devem limitar-se às listas de bootstrap; não mova lógica
exclusiva do cenário para a fase inicial ou para cenários vizinhos.
