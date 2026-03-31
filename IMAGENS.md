# Quiz Supremo v4 — Guia de Imagens

Todas as imagens abaixo são **opcionais** — o jogo funciona sem elas
(fallback para ícones SVG / gradientes de cor). Quando adicionares
uma imagem com o nome exacto indicado, ela aparece automaticamente.

---

## assets/images/icons/  (PWA — obrigatórias para instalar)
Já existem da versão anterior. Mantém os mesmos ficheiros:
  icon-72.png
  icon-96.png
  icon-128.png
  icon-144.png
  icon-152.png
  icon-192.png
  icon-384.png
  icon-512.png

---

## assets/images/avatars/  (fotos de perfil seleccionáveis)
  avatar_01.jpg  … até  avatar_08.jpg
  (podes adicionar avatar_09.jpg, avatar_10.jpg, etc.)

---

## assets/images/rewards/  (prémios das conquistas diárias/semanais)
  prize_bronze.png    → Prémio Bronze (conquistas fáceis)
  prize_silver.png    → Prémio Prata
  prize_gold.png      → Prémio Ouro
  prize_diamond.png   → Prémio Diamante (conquistas difíceis)
  prize_daily.png     → Recompensa diária
  prize_weekly.png    → Recompensa semanal
  prize_streak.png    → Recompensa de streak

---

## assets/images/badges/  (emblemas do perfil e ecrã de resultado)
  badge_first.png       → Primeira Vitória
  badge_streak3.png     → 3 Dias Seguidos
  badge_streak7.png     → Semana de Fogo
  badge_streak30.png    → Mês de Elite
  badge_perfect.png     → Jogo Perfeito (100%)
  badge_perfect5.png    → 5 Jogos Perfeitos
  badge_combo10.png     → Combo x10
  badge_combo15.png     → Lendário (Combo x15)
  badge_speed.png       → Velocista (5 respostas < 3s)
  badge_survivor.png    → Sobrevivente (completa modo Sobrevivência)
  badge_lightning.png   → Relâmpago (completa modo Relâmpago com 80%+)
  badge_scholar.png     → Estudioso (500 acertos)
  badge_veteran.png     → Veterano (25 partidas)
  badge_coins.png       → Colecionador (100 coins acumulados)

  Tamanho sugerido: 128×128 px, fundo transparente (PNG)

---

## assets/images/modes/  (imagens de fundo dos cards da Home e Desafios)
  home_challenges.png     → Fundo do botão "Desafios" na home
                            (sugestão: efeito de relâmpago/energia)
  home_conquistas.png     → Fundo do botão "Conquistas" na home
                            (sugestão: estrelas/troféus)
  mode_relampago.png      → Fundo do card do modo Relâmpago
                            (sugestão: relâmpago, vermelho/laranja)
  mode_sobrevivencia.png  → Fundo do card do modo Sobrevivência
                            (sugestão: coração, escuro/azul)
  mode_combo.png          → Fundo do card do modo Combo Rush
                            (sugestão: chamas, roxo/dourado)
  profile_card_bg.png     → Fundo do cartão de perfil partilhável
                            (sugestão: padrão abstracto/geométrico)

  Tamanho sugerido: 600×300 px para os cards de modo;
                    430×220 px para os da home

---

## assets/images/shop/  (imagens dos itens da loja)
  shop_shield.png       → Escudo de Streak (30 coins)
  shop_lifeline.png     → Pack de Lifelines (20 coins)
  shop_unlock.png       → Acesso Antecipado (100 coins)
  shop_boost.png        → XP Boost x2 (50 coins)
  shop_frame_gold.png   → Moldura Ouro (60 coins)
  shop_frame_neon.png   → Moldura Neon (80 coins)
  shop_frame_fire.png   → Moldura Fogo (80 coins)

  Tamanho sugerido: 256×256 px, fundo transparente

---

## assets/images/frames/  (molduras do avatar — activadas pela loja)
  frame_gold.png   → Moldura dourada (border do avatar)
  frame_neon.png   → Moldura neon
  frame_fire.png   → Moldura de fogo

  Tamanho sugerido: 128×128 px, PNG transparente no centro
  (o círculo/quadrado central deve ser transparente para ver o avatar)

---

## assets/audio/  (manter da versão anterior)
  menu.wav        → Música do menu
  game.mp3        → Música durante o jogo
  winAns.wav      → Som de resposta correcta
  loseAns.wav     → Som de resposta errada
  levelPas.wav    → Som de nível superado
  loseGame.mp3    → Som de derrota
  excelent.wav    → Som de resultado excelente

---

## Notas
- Todos os caminhos são relativos à pasta raiz do projecto (game_v4/)
- O jogo usa onerror nos <img> para esconder a imagem se não existir
- Nunca deixa de funcionar por falta de imagens
- Formatos aceites: PNG (recomendado para transparência), JPG, WebP
