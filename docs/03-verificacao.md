# 03 — Roteiro de verificação

1. Abra a demonstração inicial e confirme 270 de 270 recortes válidos.
2. Selecione S02. O total de lançamentos e os gráficos devem acompanhar o filtro.
3. Volte a todas as máquinas. Abra Bases de dados e pesquise D1-1-1.
4. Abra o Laboratório OEE. Exemplo inicial: planejado 240 min, paradas 30 min, ciclo 24 s/injeção, 2 cavidades, 950 aprovadas, 40 scrap, 10 PNC destinadas a retrabalho. Resultado: D 87,50%; P 95,24%; Q 95%; OEE 79,17%.
5. Altere PNC retrabalhadas para zero: devem surgir 10 pendentes e OEE N/D.
6. Restaure o exemplo. Reduza planejado para 60 min e paradas para zero: desempenho acima de 100% deve exigir revisão, sem ser limitado a 100%.
7. Cadastre uma ação sem evidência e tente concluí-la. A conclusão deve ser bloqueada.
8. Exporte a base, preserve uma cópia e importe o JSON exportado. Confirme a contagem de recortes.

`npm test` verifica as regras em casos determinísticos. `npm run build` verifica a compilação. A configuração `.github/workflows/testes.yml` executa ambos quando o GitHub Actions estiver habilitado no repositório. A existência do arquivo não comprova uma execução remota aprovada.
