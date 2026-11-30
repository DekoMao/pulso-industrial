# 06 — Como registrar, julgar e acompanhar PNC

Abra **PNC e disposição** no menu. Essa tela tem filtros próprios e não herda os filtros do dashboard. A base inicial usa exemplos explicitamente simulados; há um dossiê em julgamento para demonstrar o bloqueio e exemplos encerrados com evidências fictícias identificadas.

## 1. Registrar a segregação

O apontamento de produção deve ter PNC original maior que zero. Clique **Registrar PNC**, selecione o apontamento e informe lote, motivo, requisito/documento e revisão, local segregado, responsável, abertura, prazo e referência da evidência.

O dossiê preserva um retrato da origem (ID, produto, data, máquina, turno e contagens). Abertura não é julgamento. Um apontamento tem um dossiê, que pode conter várias parcelas distintas para decisões parciais.

## 2. Registrar decisão para uma parcela

Escolha quantidade, disposição, critério de aceitação, resultado observado, pessoa informada, justificativa e evidência.

- **Conforme sem retrabalho:** a avaliação confirma que as peças atendem ao requisito sem intervenção. Aguarda liberação registrada. Não usar essa opção para aprovação por concessão de peças efetivamente não conformes; concessão não é tratada nesta versão.
- **Retrabalho:** aguarda execução, reinspeção e liberação.
- **Descarte:** aguarda confirmação do descarte.

Não é possível decidir mais que o saldo sem decisão, nem repetir as mesmas peças como uma nova parcela.

## 3. Executar e reinspecionar

Após a decisão de retrabalho, registre a execução com responsável, resultado/descrição e referência da evidência. As peças permanecem pendentes.

Registre a reinspeção usando critério/revisão e resultado aprovado ou reprovado, justificativa e evidência. Aprovada aguarda liberação. Reprovada exige nova decisão de retrabalho ou descarte; não pode ser liberada diretamente.

## 4. Liberar ou confirmar descarte

**Registrar liberação** exige responsável, justificativa/resultado e evidência. Retrabalho deve ter reinspeção aprovada. **Confirmar descarte** também exige registro separado da decisão de descartar. Todas as peças da parcela seguem o mesmo resultado; divida em parcelas antes de decidir quando resultados forem diferentes.

## 5. Entender o balanço

PNC original = conformes liberadas sem retrabalho + retrabalhadas e liberadas + descarte confirmado + sem encerramento.

Sem encerramento inclui peças sem decisão, em retrabalho, em reinspeção, reprovadas ou aguardando liberação/descarte. Os destinos não criam nova produção. Uma peça retrabalhada e depois descartada entra apenas em descarte confirmado; seu histórico de retrabalho continua registrado.

## 6. Dados antigos e integração

Valores numéricos anteriores de PNC são preservados. Sem dossiê técnico, eles não comprovam liberação e o recorte fica fora do OEE. Não se fabricam decisões ou evidências para dados industriais existentes.

Apenas os registros idênticos ao cenário sintético original recebem dossiês de exemplo, explicitamente identificados como simulados. Registros editados ou importados não recebem julgamento automático. A nova versão deixa um dossiê simulado aberto: a cobertura inicial fica em 269/270, informada no dashboard.

Se o apontamento for alterado depois da abertura, a divergência bloqueia sua integração. Nesta versão não há correção/reabertura formal de dossiê encerrado pela interface; preserve a exportação e revise o vínculo antes de qualquer uso operacional.

## Armazenamento e limites

Dossiês ficam em localStorage (`pulso-v12-pnc`), na mesma origem e no mesmo navegador. Chaves anteriores de produção e ações são preservadas. A exportação da base de trabalho inclui `pncCases`; há também **Exportar dossiês**. Importar dossiês mescla IDs novos e rejeita sobrescrita de dossiês existentes. Limite do arquivo específico: 8 MB e 10 mil dossiês.

O histórico registra pessoa informada, data, quantidade, justificativa e referência. Não autentica identidades, não tem assinatura digital, não garante separação de funções e não é inviolável. Referências não garantem que o documento existe ou está acessível. Não há anexos de arquivo, backend compartilhado ou decisão automática de conformidade. Mudanças devem ser avaliadas por quem possui autoridade no processo real.
