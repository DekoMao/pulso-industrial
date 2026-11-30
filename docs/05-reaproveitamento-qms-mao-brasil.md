# 05 — O que reaproveitar do QMS MAO Brasil

Análise de código da branch `main` de [DekoMao/qms-mao-brasil](https://github.com/DekoMao/qms-mao-brasil), em 29/11/2026, para evolução do Pulso Industrial 1.2. O projeto de origem foi consultado, sem alterações.

## Arquivos examinados

- `README.md` e `package.json`: escopo declarado e dependências.
- `shared/defectLogic.ts`: cálculo de etapa, responsável, aging e prazo.
- `drizzle/schema.ts`: ocorrência, dono, prazo, evidências, comentários, auditoria, custos e SLA.
- `client/src/App.tsx`: organização das rotas.
- `client/src/pages/DefectDetail.tsx`: ficha, referências, histórico e upload de anexos.
- `client/src/pages/Kanban.tsx`: acompanhamento visual por etapa.
- `client/src/pages/SlaSettings.tsx`: prazos configuráveis.
- `server/routers.ts`, trecho `defect.advanceStep`: avanço, datas e registro de movimento.
- `server/defectLogic.test.ts`: cenários unitários de etapa e aging. Os testes do QMS não foram executados nesta análise.

O README declara recursos e testes. A avaliação aqui é do código selecionado, não de toda a operação em produção ou das integrações externas. A licença MIT é declarada no README/package; o caminho `LICENSE` não foi encontrado. O novo módulo é uma adaptação dos conceitos com implementação própria, sem cópia integral da stack ou dos arquivos do QMS.

## Matriz de reaproveitamento

| Elemento encontrado | Aplicação no Pulso | Estado na v1.2 |
| --- | --- | --- |
| Ficha de ocorrência e vínculo a produto | Dossiê PNC vinculado a apontamento, lote, requisito, revisão e local segregado | Implementado |
| Responsável e prazo | Dono do dossiê, responsável informado por movimentação, aging e vencimento | Implementado localmente |
| Kanban por etapa | Lista e quadro por situação, com etapas derivadas dos saldos/parcelas | Implementado sem arrastar e soltar |
| Evidências e histórico | Referência de registro, resultado/justificativa, pessoa informada e data | Implementado; sem upload de anexos e sem assinatura |
| Separação análise / validação | Julgamento, execução, reinspeção e liberação como eventos distintos | Implementado |
| Testes da lógica de negócio | Testes determinísticos para saldo, etapas, reinspeção e impacto no OEE | Implementado no motor do Pulso |
| Custos de má qualidade (`defectCosts`) | Separar descarte, retrabalho e reinspeção, com unidade e origem de custo | Próxima evolução; não copiar custos estimados como realizados |
| SLA configurável por severidade | Políticas por etapa e severidade em vez de um único prazo | Próxima evolução; nesta entrega há prazo por dossiê |
| Banco, anexos remotos e RBAC | Gestão de equipe e responsabilidades autenticadas | Depende de arquitetura de backend, fora desta entrega |
| Portal de fornecedor e notificações | Colaboração externa | Fora desta entrega; não há e-mails ou convites automáticos |
| Agentes/IA e predição | Apoio à triagem após validação de dados | Não incorporado; nenhuma decisão de conformidade foi delegada à IA |

## O que exige adaptação

O `calculateStep` da origem infere etapa por datas, verificadas em ordem reversa. O trecho `defect.advanceStep` recebe a próxima etapa e preenche a data correspondente. Essas rotinas não foram transplantadas como critério suficiente de liberação física de PNC.

No Pulso, uma data preenchida não fecha o caso. Cada parcela tem quantidade distinta, decisão, evidência e uma sequência permitida. Retrabalho executado exige reinspeção; reinspeção aprovada exige liberação registrada. Descarte decidido exige confirmação separada. Reprovação retorna para decisão de novo retrabalho ou descarte.

O histórico implementado é local e exportável. Não é equivalente ao banco/controle de acesso do QMS, não autentica pessoas e não é inviolável. A interface informa essas limitações.

## Impacto no OEE

PNC sem dossiê, com divergência de origem ou com parcela sem encerramento bloqueia o recorte. A projeção aplica os destinos encerrados ao cálculo sem somar novas peças. Retrabalhadas liberadas não passam a boas na primeira passagem. O dashboard informa quantos recortes entraram no OEE; um valor parcial não representa validação da população completa.
