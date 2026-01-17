# Roadmap de Desenvolvimento
## Mundo Vivo: Chronicles 16-bits

---

## FASE 1: MVP (Semanas 1-12)

### Semana 1-2: Protótipo Base
**Objetivo:** Engine básica funcionando
- [x] Setup do projeto (Vite + estrutura)
- [x] Sistema de renderização Canvas 2D
- [x] Controles básicos de movimento
- [x] Sistema de estado (Redux-like)
- [x] Placeholder assets

### Semana 3-4: Jogador e Mundo
**Objetivo:** Personagem funcional em mundo básico
- [ ] Criação de personagem
- [ ] Sistema de atributos
- [ ] Mapa de São Paulo (100×100 tiles)
- [ ] Sistema de câmera
- [ ] Colisões básicas

### Semana 5-6: Sistemas Core
**Objetivo:** Loop de jogo principal funcionando
- [ ] Sistema de tempo (dia/noite)
- [ ] NPCs básicos com rotinas
- [ ] Inventário e itens
- [ ] UI principal (HUD)
- [ ] Sistema de save/load

### Semana 7-8: Economia Real
**Objetivo:** Vida moderna funcionando
- [ ] Sistema de empregos
- [ ] Economia básica (dinheiro, compras)
- [ ] Propriedades (apartamento inicial)
- [ ] Necessidades básicas (fome, sono)
- [ ] Eventos diários

### Semana 9-10: Sistema Mágico MVP
**Objetivo:** Introdução à magia funcional
- [ ] Evento de descoberta da magia
- [ ] 1ª classe desbloqueável (Guerreiro/Mago)
- [ ] Sistema básico de combate
- [ ] 1ª dungeon (Esgotos)
- [ ] Criaturas básicas do folclore

### Semana 11-12: Polimento e Testes
**Objetivo:** MVP jogável e estável
- [ ] Balanceamento inicial
- [ ] Testes de usabilidade
- [ ] Correção de bugs críticos
- [ ] Otimização de performance
- [ ] Build de demonstração

---

## FASE 2: Expansão do MVP (Semanas 13-24)

### Semana 13-16: Quests e Narrativa
- [ ] Sistema de quests principal
- [ ] 10 quests side principais
- [ ] Sistema de diálogo avançado
- [ ] Desenvolvimento de NPCs
- [ ] Eventos especiais

### Semana 17-20: Magia Completa
- [ ] Todas as 8 classes mágicas
- [ ] Sistema de habilidades por classe
- [ ] 3 dungeons adicionais
- [ ] Chefes do folclore brasileiro
- [ ] Dimensões paralelas

### Semana 21-24: Economia Profunda
- [ ] Sistema de crafting completo
- [ ] Mercado dinâmico
- [ ] Investimentos e negócios
- [ ] Sistema de propriedades avançado
- [ ] Eventos econômicos

---

## FASE 3: Expansão de Conteúdo (Meses 6-12)

### Mês 6-8: Novas Regiões
- [ ] Expansão para Rio de Janeiro
- [ ] Região Amazônica
- [ ] Sistema de viagens
- [ ] Novas facções
- [ ] 20+ horas de conteúdo novo

### Mês 9-10: Sistema Social
- [ ] Relacionamentos avançados
- [ ] Sistema de família
- [ ] Eventos sociais dinâmicos
- [ ] Reputação por região
- [ ] Consequências morais

### Mês 11-12: Endgame e Rejogabilidade
- [ ] Conclusão da história principal
- [ ] Múltiplos finais
- [ ] Sistema de New Game+
- [ ] Conquistas e desafios
- [ ] Conteúdo pós-game

---

## FASE 4: Multiplayer e Comunidade (Ano 2)

### Trimestre 1: Multiplayer Cooperativo
- [ ] 2-4 jogadores cooperativo
- [ ] Mundo compartilhado
- [ ] Quests cooperativas
- [ ] Sistema de guildas
- [ ] Economia compartilhada

### Trimestre 2: Ferramentas de Comunidade
- [ ] Sistema de modding
- [ ] Editor de mapas
- [ ] Compartilhamento de builds
- [ ] Leaderboards
- [ ] Eventos sazonais

### Trimestre 3-4: Expansões Pagas
- [ ] "Carnaval das Almas" DLC
- [ ] "Selva de Concreto" DLC
- [ ] "Herança Ancestral" DLC
- [ ] Cross-platform play
- [ ] Versão mobile nativa

---

## FASE 5: Sustentação e Evolução (Ano 3+)

### Manutenção Contínua
- [ ] Atualizações mensais de conteúdo
- [ ] Balanceamento regular
- [ ] Suporte a comunidade
- [ ] Eventos especiais sazonais
- [ ] Integração com plataformas

### Expansões Futuras
- [ ] Capítulo 2: Nordeste Místico
- [ ] Capítulo 3: Sul Ancestral
- [ ] Capítulo 4: Centro-Oeste Proibido
- [ ] Expansão internacional
- [ ] Conteúdo gerado por IA

---

## METAS TÉCNICAS POR FASE

### Fase 1 (MVP)
- **Performance:** 60 FPS em hardware médio
- **Tamanho:** < 50MB bundle
- **Compatibilidade:** Chrome 90+, Firefox 88+
- **Offline:** Sim, com Service Worker
- **Saves:** 10 slots local

### Fase 2 (Completo)
- **Performance:** 60 FPS em hardware baixo
- **Tamanho:** < 200MB com assets
- **Compatibilidade:** Todos navegadores modernos
- **Cloud Saves:** Opcional
- **Modding:** Básico via JSON

### Fase 3 (Polido)
- **Performance:** Otimizado para mobile web
- **Tamanho:** Assets streamados
- **Acessibilidade:** Completa (WCAG 2.1)
- **Localização:** PT-BR, EN, ES, mais 5 idiomas
- **Analytics:** Sistema completo

---

## PRIORIDADES DE DESENVOLVIMENTO

### P0 (Crítico)
1. Engine estável e performática
2. Sistema de save funcional
3. Loop de jogo principal
4. Controles responsivos
5. Sem bugs críticos

### P1 (Alta)
1. Balanceamento de dificuldade
2. Conteúdo narrativo principal
3. Sistema de economia estável
4. UI/UX intuitiva
5. Sistema de combate satisfatório

### P2 (Média)
1. Conteúdo side opcional
2. Sistema de crafting
3. Relacionamentos com NPCs
4. Eventos aleatórios
5. Personalização

### P3 (Baixa)
1. Gráficos polidos
2. Trilha sonora completa
3. Efeitos especiais
4. Easter eggs
5. Documentação

---

## METRICS DE SUCESSO

### Técnicas
- [ ] 95% uptime do jogo
- [ ] < 1% crash rate
- [ ] < 100ms input lag
- [ ] Load times < 5s
- [ ] Memory leaks zero

### Comerciais (pós-lançamento)
- [ ] 10,000 jogadores ativos mensais
- [ ] 4.0+ rating em stores
- [ ] 25% conversão para DLC
- [ ] 80% NPS positivo
- [ ] 50% retenção em 30 dias