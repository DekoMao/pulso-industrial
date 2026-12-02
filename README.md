# Pulso Industrial

**OEE · Qualidade · Gestão de Perdas**

Aplicação web demonstrativa para organizar apontamentos, explorar scrap e paradas e conferir cenários de OEE. Projeto independente de **Wanderley Bezerra Uchôa**, da iniciativa **Qualidade que se Aplica**.

> Demonstração com dados simulados. Não representa implantação em cliente, desempenho de uma fábrica ou ganho industrial comprovado.

![Dashboard real da aplicação, com dados simulados](assets/screenshots/01-dashboard.jpg)

## Índice

- [O que experimentar](#o-que-experimentar)
- [Instalação](docs/guia-instalacao.md)
- [Artigo: do apontamento à decisão](docs/artigos/01-do-apontamento-a-decisao.md)
- [01 — Contexto e escopo](docs/01-contexto-e-escopo.md)
- [02 — Arquitetura e cálculos](docs/02-arquitetura-e-calculos.md)
- [03 — Roteiro de verificação](docs/03-verificacao.md)
- [04 — Operação e limites](docs/04-operacao-e-limites.md)
- [Anotações de desenvolvimento](docs/aprendizado/anotacoes.md)
- [05 — Reaproveitamento do QMS MAO Brasil](docs/05-reaproveitamento-qms-mao-brasil.md)
- [06 — PNC, disposição e liberação](docs/06-pnc-disposicao-e-liberacao.md)
- [Histórico de versões](CHANGELOG.md)
- [Contribuição](CONTRIBUTING.md)
- [Licença](LICENSE)

## O que experimentar

| Recurso | Uso prático |
| --- | --- |
| Dashboard | Filtrar máquina, turno, produto e período; visualizar scrap por máquina, defeito, produto e dia |
| Bases de dados | Pesquisar produção, scrap e paradas e consultar as pendências da apuração |
| Cadastros | Registrar ciclo padrão, cavidades de referência e custo unitário |
| Laboratório OEE | Alterar premissas e conferir o balanço de peças, tempos e destinos PNC |
| PNC e disposição | Registrar segregação, decisões parciais, retrabalho, reinspeção, liberação e descarte, com evidências e histórico local |
| Plano de ações | Separar problema observado, hipótese, responsável, prazo e evidência |
| Exportação | Salvar base em JSON, tabelas em CSV e ações em arquivo separado |

A demonstração inicial usa **270 recortes**: três máquinas × três turnos × trinta dias. Dados e referências são fictícios. Na versão 1.2, um dossiê PNC do cenário inicial fica em julgamento para demonstrar o bloqueio; a cobertura inicial de OEE é 269/270 recortes. Importações e registros manuais pertencem à base de trabalho do próprio usuário.

## Executar localmente

Requer Node.js 22 ou superior.

```bash
npm ci
npm run dev
```

```bash
npm test
npm run build
```

O build estático fica em `dist/`. A configuração do GitHub Actions executa testes e build em push e pull request. Consulte os resultados de cada execução no próprio GitHub; o arquivo de configuração, isoladamente, não é evidência de aprovação remota.

## Telas reais

As imagens abaixo são capturas do software funcionando na demonstração, sem dados de empresas.

![Laboratório OEE com cenário simulado](assets/screenshots/02-laboratorio-oee.jpg)

![Bases de dados com registros simulados](assets/screenshots/03-bases-de-dados.jpg)

## Estrutura

```text
pulso-industrial/
├── .github/workflows/testes.yml
├── assets/screenshots/
├── docs/
│   ├── artigos/01-do-apontamento-a-decisao.md
│   ├── aprendizado/anotacoes.md
│   ├── guia-instalacao.md
│   └── exemplo-base-simulada.json
├── src/
│   ├── components/Button.jsx
│   ├── components/Simulator.jsx
│   ├── components/ui.jsx
│   ├── data/historical.json
│   ├── domain/engine.mjs
│   ├── styles/estilo.css
│   ├── utils/format.mjs
│   ├── App.jsx
│   └── index.jsx
├── tests/engine.test.mjs
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── package.json
└── README.md
```

Os nomes dos exemplos de pastas foram adaptados aos componentes efetivamente utilizados em React; não há arquivos fictícios apenas para preencher a estrutura. O arquivo histórico desta distribuição tem listas vazias. Dados de empresas ficam fora do repositório de portfólio.

## Cálculo e limites

OEE consolidado = soma do tempo ideal das boas na primeira passagem / soma do tempo planejado dos recortes válidos. Disponibilidade, desempenho e qualidade ponderada são calculados a partir das somas dos tempos, sem média simples dos percentuais.

PNC sem dossiê ou sem encerramento técnico, ausência de contagens, cadastro incompleto, tempos inconsistentes e duplicidades bloqueiam o recorte. Desempenho acima de 100% exige revisão, sem ser limitado artificialmente. Recortes validados sem produção mantêm seu tempo planejado no denominador.

**Armazenamento local no navegador.** A versão atual não tem backend de equipe, sincronização com Excel, autenticação própria de usuários ou integração MES/ERP. O formulário de produção não cria eventos nas bases independentes de scrap e paradas. Conferir a reconciliação antes de uso operacional. Mais de um produto no mesmo turno exige uma divisão de tempo ainda não implementada nesta versão.

O módulo PNC exige critério, resultado e referência de evidência por movimentação. Retrabalho executado, reinspeção aprovada e liberação são etapas diferentes. Identidades são informadas manualmente, sem autenticação; histórico local não é inviolável. Não há upload de anexos. [Como usar](docs/06-pnc-disposicao-e-liberacao.md).

A aplicação hospedada permanece com acesso privado enquanto a divulgação aberta não for autorizada.

## Licença

Código e documentação original: [MIT](LICENSE). Dependências conservam suas próprias licenças.

### Controle de PNC — demonstração v1.2

![Dossiê simulado de PNC e histórico de movimentações](assets/pulso-pnc-v1.2.jpg)

## Demonstração de PNC por lote (v1.3)

No menu **Demonstração PNC**, acompanhe cinco peças com peso fora da especificação até a consulta do julgamento. O caso é simulado, separado das bases atuais, e exporta medições e histórico em JSON. [Guia do caso e limites](docs/07-demonstracao-pnc-peso.md).
