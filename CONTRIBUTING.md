# Como contribuir

Abra uma issue descrevendo o problema, o comportamento esperado e um exemplo reproduzível com dados simulados. Evite anexar informações de clientes, arquivos industriais reais ou credenciais.

1. Crie uma branch para uma alteração delimitada.
2. Preserve a separação entre interface (`src/components`), cálculo (`src/domain`), utilitários e testes.
3. Quando mudar uma regra de OEE, documente unidade, denominador, cobertura e tratamento de PNC; acrescente um teste que detecte o erro.
4. Execute `npm test` e `npm run build`.
5. Atualize documentação e capturas quando o comportamento visível mudar.
6. Abra um pull request com problema, solução, verificações e limitações.

Não limite desempenho a 100% para ocultar inconsistência. Não transforme vazio em zero. Não use média simples de OEE por linha para consolidar mix de produtos.

Contribuições de código são distribuídas sob a licença MIT deste repositório.
