# 02 — Arquitetura e regras

`src/index.jsx` inicia React; `App.jsx` coordena as páginas e os estados. Componentes ficam em `src/components`, estilos em `src/styles`, cálculo puro em `src/domain/engine.mjs` e formatação em `src/utils`. Os testes não acessam sistemas industriais.

## Unidades

- Contagem: peças distintas, inteiras e não negativas.
- Ciclo padrão: segundos por injeção.
- Cavidades: peças de referência por injeção.
- Tempo planejado e operação: minutos.
- Tempo ideal por peça: ciclo padrão / cavidades / 60, em minutos.

## Balanço de peças

Total distinto = aprovadas originais + scrap original + PNC original.

Boas na primeira passagem = aprovadas originais − aprovadas que passaram por retrabalho + PNC confirmadas boas sem retrabalho.

PNC original = boas sem retrabalho + retrabalhadas + descartadas + pendentes. O uso de PNC boas sem retrabalho pressupõe que a avaliação confirmou conformidade sem intervenção corretiva; não transforma uma peça retrabalhada em boa de primeira passagem.

Destinos PNC não somam novas peças. O scrap original do dashboard não é atualizado automaticamente por destinações de PNC.

## Consolidação

D = soma operação / soma planejado.
P = soma tempo ideal de todas as peças / soma operação.
Q = soma tempo ideal das boas / soma tempo ideal de todas as peças.
OEE = soma tempo ideal das boas / soma planejado = D × P × Q.

Q consolidada é ponderada pelo tempo ideal; em mix de produtos pode diferir da proporção simples de peças boas. Não calcular OEE global como média simples dos OEEs dos turnos.

## Bloqueios

Vazios de contagem, referência incompleta, tempos impossíveis, falta de conferência, PNC sem destinação, retrabalho maior que aprovadas, desempenho acima de 100% e duplicidades bloqueiam o recorte. Desempenho acima de 100% permanece visível para diagnóstico, sem corte artificial. O global usa apenas recortes válidos e informa a cobertura. Recorte validado sem produção mantém seu planejado no denominador.

## Dossiês PNC na versão 1.2

`src/domain/pnc.mjs` projeta apenas os destinos encerrados sobre os apontamentos. Sem dossiê, saldo técnico aberto ou divergência do retrato de origem, o recorte é bloqueado no motor. `src/components/PncControl.jsx` apresenta a interface. O Laboratório OEE continua independente e explicitamente simulado.
