# Plano revisado — NetSchool (sem mexer em autenticação/segurança)

Nada foi implementado. Autenticação, `user_roles`, perfis manager/teacher e RLS ficam intactos.

## Aviso importante: divergência entre o banco conectado aqui e o descrito
Examinei o banco real ligado a este projeto Lovable e ele **não** corresponde ao que você descreveu:
- A tabela `public.user_roles` **não existe** neste banco.
- As 7 tabelas têm apenas a política `public_all` (acesso total para anon e authenticated).
- Só existe a função `set_updated_at` (nenhuma `has_role`).

Provavelmente o app publicado na Vercel usa **outro projeto Supabase**, diferente deste. O código (`DemoSession.tsx`) já consulta `user_roles`, então, rodando contra este banco, o login/perfis falham aqui na pré-visualização. Antes de qualquer mudança de banco, é preciso confirmar qual banco é o oficial. Nenhuma alteração de segurança está proposta neste plano.

## Esquema real verificado (relacionamentos)
- `network_points` → sectors, racks, patch_panels, switches (ON DELETE SET NULL).
- `patch_panels` e `switches` → racks (SET NULL).
- `certifications` → network_points (ON DELETE CASCADE: excluir um ponto apaga o histórico de testes).
- Códigos únicos em todas as tabelas; `certification_criteria.category` única.
- Índice só em `certifications(point_id, tested_at)`.

## 1. Validações (banco — apenas aditivas, não destrutivas)
- Impedir duas tomadas na mesma porta: índice único parcial em `(patch_panel_id, patch_panel_port)` e `(switch_id, switch_port)` quando não nulos. Antes, consultar se já há duplicatas.
- Checagens: portas ≥ 1, `port_count` ≥ 1, `size_u` ≥ 1, medições ≥ 0.
- Gatilho de validação: porta ≤ quantidade de portas do equipamento; patch panel/switch no mesmo rack do ponto.
- Índices nas colunas de vínculo (sector_id, rack_id, patch_panel_id, switch_id).
- Avaliar trocar CASCADE das certificações por RESTRICT (preserva histórico) — só com sua aprovação.

## 2. Formulários
- Validação por entidade (formato do código R01-PP01-P12, IP de gerenciamento, faixas numéricas).
- Listas de patch panel e switch filtradas pelo rack escolhido; portas já ocupadas sinalizadas.
- Inventário: "Editar" abre o próprio ponto preenchido.
- Mensagens de erro amigáveis para porta duplicada e violação das novas regras.
- Formulários e botões ocultos/desabilitados para professor (leitura), mantendo a regra atual.

## 3. Etiquetas
- Tamanho físico em mm e `@page` (A4, margens); grade fixa por folha.
- Ocultar menu e cabeçalho ao imprimir; cores em preto sobre branco no papel.
- "Selecionar todos", busca e filtro por rack/setor.

## 4. Navegação e organização
- Guarda de rota única para páginas internas (redirecionar ao login sem sessão), reaproveitando a autenticação atual.
- Unificar o nome do sistema (NetSchool / School Cables Connect / NSchoolNet).
- Páginas de detalhe de rack e switch (equipamentos e portas usadas) — se aprovado.
- Corrigir os comentários/nomes de "demonstração" que não refletem mais a autenticação real.

## 5. Temas
- O modo escuro já tem cores definidas, mas não há botão de troca: adicionar alternância claro/escuro salva no navegador.
- Revisar contraste de gráficos, selos PASS/FAIL e etiquetas no escuro.

## Ordem sugerida
1. Confirmar qual banco é o oficial (bloqueia tudo que envolve banco).
2. Formulários e Inventário. 3. Etiquetas. 4. Navegação/nome. 5. Temas.
6. Regras aditivas no banco, após checar duplicatas.
