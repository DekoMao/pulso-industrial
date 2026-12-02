# Demonstração PNC — do peso à decisão consultável

## Abrir e executar

No menu do Pulso Industrial, selecione **Demonstração PNC**. O caso é isolado das bases de trabalho e do dashboard: não altera os apontamentos, dossiês existentes ou OEE.

1. Confira a especificação fictícia SIM-DES-01 rev.A: 19,5 a 20,5 g, limites inclusivos. São cinco peças do sublote SIM-PESO-001, todas medidas: 20,8; 20,9; 20,7; 21,0; 20,8 g. Não extrapole para peças não medidas.
2. Clique **Registrar inspeção e segregar 5 peças**. O histórico registra local, pessoa informada e referência SIM-MED-001. Saldo pendente: 5.
3. Confira responsável, justificativa e evidência. Clique **Registrar decisão de descarte**. O critério fictício SIM-DISP-01 rev.A prevê esse destino neste caso; não é regra geral industrial. A decisão não muda o saldo para encerrado.
4. Confira a execução e clique **Confirmar descarte das 5 peças**. O saldo passa para descarte 5, pendente 0. Não existe liberação de produto neste caminho.
5. Pesquise **SIM-PESO-001** em Consulta por lote. Verifique quem julgou, critério, medição, justificativa, evidência e os três eventos datados em Manaus.
6. Clique **Baixar evidências e dossiê**. O JSON inclui medições por peça, especificação/revisão, instrumento fictício, dossiê, histórico e saldo. O arquivo é baixado para a pasta definida no navegador; não vai automaticamente para Drive ou servidor.
7. Recarregue a página e volte à demonstração: o progresso fica no armazenamento deste navegador. Para repetir, use **Reiniciar somente esta demonstração**, com confirmação na tela. Não apaga as bases atuais.

## Aceite

- Julgamento sem responsável é recusado.
- Decisão de descarte mantém 5 pendentes até execução.
- Motor recusa liberação de uma parcela destinada a descarte e confirmação duplicada.
- Consulta pelo lote retorna decisão, critério/revisão e histórico.
- Persistência JSON mantém o vínculo, o responsável e o saldo 5 = 5 descartadas + 0 pendentes.
- Limites inclusivos e valores ausentes têm testes explícitos.

## Reaproveitamento do QMS MAO Brasil

Revisitado em 01/12/2026: shared/defectLogic.ts na main.
https://github.com/DekoMao/qms-mao-brasil/blob/main/shared/defectLogic.ts

A organização por etapa e responsável inspira a consulta; o Pulso usa o próprio motor de disposição da v1.2, que separa decisão e confirmação de execução. A demonstração não copia a inferência de encerramento por datas do QMS nem modifica o repositório de origem. A matriz completa permanece em 05-reaproveitamento-qms-mao-brasil.md.

## Limites

Comparação metrológica didática direta: não foram avaliadas incerteza nem regra de decisão industrial. SIM-BAL-01 e referências são fictícias, sem certificado real. Nenhuma autenticidade de medição é comprovada. Não usar para liberar produto.

Responsáveis são textos editáveis, não usuários autenticados. O histórico é local, editável e exportável, sem assinatura, anexos reais, controle de acesso de equipe, sincronização ou garantia de imutabilidade. Fechar o navegador preserva o estado quando o armazenamento está disponível; limpar os dados do site o remove.

A demonstração não comprova implementação, ganho de produtividade ou contratação. Serve para mostrar a lógica de rastreabilidade a um potencial cliente, sem usar dados industriais confidenciais.

## Verificação desta versão

40 testes de domínio aprovados e build de produção concluído. Fluxo de inspeção, decisão, confirmação e pesquisa pelo lote exercitado no navegador de teste. Demais dados e telas preservados.
