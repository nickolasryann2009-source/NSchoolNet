# Diagnóstico e plano de melhorias — NetSchool

Nada foi alterado. Abaixo, os problemas encontrados e a ordem sugerida de correção.

## 1. Problemas críticos
- **Login inconsistente**: a sessão de demonstração consulta uma tabela `user_roles` que não existe no banco e depende de um usuário conectado. Resultado: o login pode falhar e o menu "Configurações" (restrito a "manager") pode sumir. Contradiz a regra "login só demonstrativo, sem banco".
- **Banco totalmente aberto**: todas as tabelas permitem leitura, cadastro, edição e exclusão por qualquer visitante (aceitável para o projeto acadêmico sem login, mas qualquer pessoa com o link pode apagar dados).

## 2. Banco e relacionamentos
- Nada impede dois pontos na mesma porta do patch panel ou do switch (falta regra de unicidade por porta).
- Não há checagem de que a porta informada está dentro da quantidade de portas do equipamento.
- Não há checagem de que patch panel e switch do ponto pertencem ao rack escolhido.
- Exclusões: excluir rack/switch com itens vinculados gera erro genérico; não há opção clara do que fazer.
- `certifications.cable_category` duplica a categoria do ponto e pode divergir.
- Faltam índices nas colunas de vínculo (point_id, rack_id, switch_id etc.).

## 3. Formulários
- Validação mínima: só obrigatório e "é número". Sem limites (porta ≥ 1, U > 0, IP válido, comprimento ≥ 0).
- Listas de patch panel/switch não são filtradas pelo rack selecionado.
- Código padronizado não é revalidado ao editar.
- Inventário: botão "Editar" leva à tela de Pontos em vez de abrir o ponto preenchido.

## 4. Impressão de etiquetas
- Sem tamanho físico definido (mm) nem regra `@page`; o layout depende da tela.
- Na impressão continuam o menu lateral e o cabeçalho (só parte da página está oculta).
- Sem "selecionar todos", filtros ou busca na lista de pontos.
- Borda/cores usam o tema da tela; podem sair claras demais no papel.

## 5. Navegação
- Páginas internas não verificam a sessão de forma uniforme: é possível abrir links diretos sem passar pelo login.
- Rótulo do app varia (NetSchool / School Cables Connect / NSchoolNet) — definir um nome único.
- Não há página de detalhe de rack ou switch.

## 6. Sistema de temas
- As cores do modo escuro existem no arquivo de estilos, mas não há botão de troca de tema; parte das páginas usa cores que não foram revisadas no escuro.
- Etiquetas e gráficos não têm versão própria para impressão/tema escuro.

## Plano de execução (ordem sugerida)
1. Corrigir o login demonstrativo: remover a consulta a `user_roles`, guardar só o indicador de entrada no navegador, mostrar todos os menus.
2. Proteger a navegação: redirecionar ao login quando não houver entrada demonstrativa.
3. Regras do banco: unicidade de porta por patch panel/switch, índices, checagens de valores.
4. Formulários: validações de faixa, filtro em cascata por rack, edição direta pelo Inventário.
5. Etiquetas: tamanho em mm, `@page`, ocultar menu ao imprimir, selecionar todos/filtros.
6. Temas: botão claro/escuro e revisão de contraste.
7. Unificar o nome do sistema e adicionar detalhes de rack/switch (se aprovado).

## Detalhes técnicos
- `src/components/netschool/DemoSession.tsx` consulta `user_roles` (inexistente) e usa role manager/teacher; `AppShell` filtra `managerOnly`.
- Migração futura: `UNIQUE (patch_panel_id, patch_panel_port)`, `UNIQUE (switch_id, switch_port)`, `CHECK` de portas > 0, índices nas FKs; trigger opcional validando porta ≤ port_count.
- `EntityDialog` sem schema zod; recomenda-se zod por entidade.
- `etiquetas.tsx`: falta `@page { size: A4; margin }` e `print:hidden` no `AppShell`.
