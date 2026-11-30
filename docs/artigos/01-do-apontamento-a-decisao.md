# Do apontamento à decisão: o que precisa fechar antes de confiar no OEE

Por Wanderley Bezerra Uchôa — Qualidade que se Aplica

Um dashboard pode apresentar um OEE com duas casas decimais e ainda esconder uma dúvida básica: todas as peças do denominador foram contadas e classificadas?

O Pulso Industrial foi organizado para tornar essa pergunta visível. A aplicação reúne produção, scrap, paradas e um laboratório de cenários, com separação entre regra de cálculo e apresentação. Este artigo descreve a demonstração do projeto; não apresenta resultado de cliente nem ganho industrial obtido.

## Um cenário simulado que pode ser conferido

Considere os seguintes dados simulados, em um único recorte e para um único produto:

| Entrada | Valor |
| --- | ---: |
| Tempo planejado | 240 min |
| Paradas dentro do planejado | 30 min |
| Ciclo padrão | 24 s por injeção |
| Cavidades de referência | 2 peças por injeção |
| Aprovadas originais, sem retrabalho | 950 peças |
| Scrap original | 40 peças |
| PNC original | 10 peças |
| Destino das PNC | 10 retrabalhadas |

As categorias originais são distintas. As 10 PNC não são somadas novamente quando recebem destino. Peça retrabalhada não entra nas boas da primeira passagem.

O tempo de operação é 240 − 30 = 210 minutos. O ciclo padrão por peça é 24 / 2 = 12 segundos, equivalente a 0,2 minuto por peça.

A quantidade total distinta é 950 + 40 + 10 = 1.000 peças. O tempo ideal total é 1.000 × 0,2 = 200 minutos. O tempo ideal das boas na primeira passagem é 950 × 0,2 = 190 minutos.

## O resultado sustentado pelos dados

Disponibilidade = 210 / 240 = 87,50%.

Desempenho = 200 / 210 = 95,24%, após arredondamento.

Qualidade = 950 / 1.000 = 95,00%.

OEE = 190 / 240 = 79,17%, após arredondamento. A multiplicação de D, P e Q sem arredondar produz o mesmo resultado.

O número descreve esse cenário e essas premissas. Ele não comprova causa de falha, capacidade estável, retorno financeiro ou desempenho mensal de uma organização.

## O que acontece quando falta uma decisão

Agora retire a destinação das 10 PNC. Elas continuam segregadas e aguardam avaliação ou retrabalho. O sistema identifica 10 pendentes e bloqueia o OEE final do recorte.

Isso evita que uma classificação indefinida apareça silenciosamente como conformidade confirmada. O mesmo cuidado vale para células vazias: uma contagem desconhecida não pode ser transformada em zero por conveniência da fórmula.

Se o desempenho calculado ultrapassar 100%, a aplicação apresenta a inconsistência para revisão. Cortar o resultado em 100% esconderia uma possível divergência de ciclo, cavidades, quantidade ou tempo.

## Um cuidado adicional ao consolidar produtos

Em mix de produtos, os ciclos podem ser diferentes. O Pulso Industrial soma tempos de operação, planejados e ideais antes de calcular as razões consolidadas. A qualidade global é ponderada pelo tempo ideal, preservando a identidade D × P × Q = tempo ideal bom / tempo planejado.

Essa qualidade ponderada pode diferir da proporção simples de peças boas. O rótulo deve comunicar a diferença. Também é necessário manter os turnos validados sem produção no denominador de tempo planejado.

## O que você pode experimentar

No Laboratório OEE, altere ciclo, cavidades, contagens e destinos PNC. Compare o balanço de peças e o resultado antes de interpretar o indicador. No dashboard, filtre máquina, turno e período para explorar a demonstração simulada. Nas ações, registre uma hipótese separadamente da evidência que poderá sustentá-la.

A versão atual salva alterações no navegador e permite exportar a base. Não possui sincronização automática com Excel, integração MES/ERP ou gestão multiusuário. As bases de eventos e produção exigem reconciliação antes de uso operacional.

Antes de levar um OEE para a reunião, confira três pontos: o tempo tem a mesma base, cada peça aparece uma única vez e a primeira passagem está identificada? Se uma resposta estiver pendente, a prioridade é resolver a evidência que falta.

---

Projeto: [Pulso Industrial](../../README.md). [Instalação](../guia-instalacao.md). [Regras e unidades](../02-arquitetura-e-calculos.md). [Roteiro de verificação](../03-verificacao.md).

Todos os números do exemplo são simulados. As regras descritas representam o modelo implementado no projeto; este material não declara conformidade ou certificação por norma de OEE.
