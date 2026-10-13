# School Cables Connect

Crie uma aplicação web chamada NetSchool — Gestão da Rede Estruturada Escolar.

CONTEXTO DO PROJETO

Este sistema faz parte de um projeto acadêmico de redes de computadores e gerenciamento de projetos. O objetivo é documentar e gerenciar a infraestrutura de cabeamento estruturado de uma escola.

O sistema deve utilizar posteriormente os dados reais da rede projetada pela equipe no Cisco Packet Tracer.

O sistema NÃO deve ser apenas uma página estática. Deve possuir banco de dados e operações reais de cadastro, consulta, edição e exclusão.

OBJETIVOS DO SISTEMA

O sistema deverá possuir:

Inventário dos pontos de rede.

Relacionamento entre ponto de rede, patch panel, porta do patch panel, switch e porta do switch.

Registro da categoria do cabo utilizado.

Gerador de etiquetas de identificação.

Registro dos testes de certificação.

Validação automática dos testes como PASS ou FAIL.

Dashboard web para acompanhamento do inventário e da certificação.

TECNOLOGIA

Utilize uma arquitetura moderna de aplicação web.

Utilize:

React + TypeScript;

Tailwind CSS;

componentes modernos e responsivos;

banco de dados persistente;

autenticação NÃO é necessária neste momento.

A interface deve funcionar bem em computador e também em telas menores.

IDENTIDADE VISUAL

Crie uma interface profissional relacionada a redes de computadores.

Estilo:

moderno;

limpo;

tecnológico;

adequado para apresentação escolar;

predominância de azul;

fundo claro;

cards com informações importantes;

ícones relacionados a rede, servidores, computadores e cabos.

Nome exibido no sistema:

NetSchool

Subtítulo:

Gestão da Rede Estruturada Escolar

ESTRUTURA PRINCIPAL

Crie um menu lateral com:

Dashboard

Inventário

Pontos de Rede

Racks

Switches

Certificação

Etiquetas

Configurações

DASHBOARD

Criar uma página inicial com indicadores:

Total de pontos de rede

Pontos certificados

Pontos PASS

Pontos FAIL

Total de racks

Total de switches

Categorias de cabo utilizadas

Adicionar gráficos simples mostrando:

Pontos por setor/sala;

PASS x FAIL;

Pontos por categoria de cabo.

Os números devem vir do banco de dados, e não ser valores fixos.

INVENTÁRIO

Criar uma página para consultar toda a infraestrutura cadastrada.

A tabela deve apresentar:

Código do ponto;

Sala/setor;

Rack;

Patch panel;

Porta do patch panel;

Switch;

Porta do switch;

Categoria do cabo;

Status da certificação.

Adicionar:

pesquisa;

filtros;

ordenação;

botão para visualizar detalhes;

botão para editar;

botão para excluir.

PONTOS DE REDE

Criar cadastro de pontos de rede.

Campos:

Código do ponto;

Sala/setor;

Descrição;

Rack;

Patch panel;

Porta do patch panel;

Switch;

Porta do switch;

Categoria do cabo;

Observações.

O código do ponto deve possuir uma nomenclatura padronizada.

Exemplo:

R01-PP01-P12

Não preencher o banco com dados inventados em definitivo. Criar apenas alguns dados de demonstração claramente identificados como dados de teste, caso sejam necessários para visualizar a interface.

RACKS

Criar cadastro de racks.

Campos:

Código;

Nome/identificação;

Localização;

Quantidade de U;

Observações.

Permitir visualizar os equipamentos associados ao rack.

SWITCHES

Criar cadastro de switches.

Campos:

Identificação;

Modelo;

Rack;

Quantidade de portas;

IP de gerenciamento;

Observações.

Permitir relacionar cada switch às portas utilizadas pelos pontos de rede.

CERTIFICAÇÃO

Criar uma área para registrar os testes de certificação dos pontos de rede.

Cada registro deve possuir:

Ponto de rede;

Data do teste;

Técnico/responsável;

Comprimento do enlace;

Categoria do cabo;

Resultado dos testes;

Observações.

Criar validação automática.

O resultado final deve ser:

PASS quando todos os critérios configurados forem atendidos.

FAIL quando pelo menos um critério não for atendido.

Não inventar limites técnicos específicos da norma neste momento. Criar uma estrutura configurável para que os limites possam ser definidos posteriormente de acordo com os critérios adotados pela equipe/professor.

Mostrar PASS em verde e FAIL em vermelho.

Manter histórico dos testes.

ETIQUETAS

Criar um gerador de etiquetas.

A etiqueta deve apresentar:

Nome da escola/projeto;

Código do ponto;

Rack;

Patch panel;

Porta;

Categoria do cabo.

Permitir selecionar um ou vários pontos e gerar uma visualização pronta para impressão.

BANCO DE DADOS

Criar uma estrutura relacional coerente.

As entidades principais devem incluir:

setores/salas;

racks;

patch panels;

switches;

pontos de rede;

certificações.

Criar relacionamentos entre essas entidades.

Um ponto de rede deve conseguir identificar o caminho:

Ponto de rede
→ Patch panel/porta
→ Switch/porta
→ Categoria do cabo.

REGRAS IMPORTANTES

Não criar funcionalidades de login neste momento.

Não criar pagamentos.

Não criar notificações por e-mail.

Não integrar hardware real de certificação.

Não inventar dados reais da infraestrutura da escola.

Manter a aplicação preparada para receber posteriormente os dados reais levantados pela equipe.

Criar código organizado e fácil de manter.

Usar componentes reutilizáveis.

Validar formulários.

Exibir mensagens claras de sucesso e erro.

Usar dados reais do banco para os indicadores do dashboard.

Não colocar informações fictícias como se fossem dados reais da escola.

PRIMEIRA ENTREGA

Neste primeiro momento, implemente:

Estrutura visual completa;

Menu lateral;

Dashboard;

Banco de dados inicial;

CRUD de Pontos de Rede;

CRUD de Racks;

CRUD de Switches;

CRUD de Patch Panels;

Estrutura inicial de Certificação;

Estrutura inicial de Etiquetas.

Depois de implementar, apresente claramente quais partes foram criadas e quais ainda precisam ser implementadas.

Não adicione funcionalidades fora desse escopo sem solicitar confirmação.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/259e9c20-4c57-465c-83d5-90727b5a72ec).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
