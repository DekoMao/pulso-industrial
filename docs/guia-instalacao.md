# Instalação e execução

## Pré-requisitos

Node.js 22 ou superior, npm e Git. A aplicação funciona em Windows, Linux e macOS; não exige Docker, Python ou banco de dados.

```bash
git clone https://github.com/DekoMao/pulso-industrial.git
cd pulso-industrial
npm ci
npm run dev
```

Abra o endereço informado pelo Vite. Para testar e gerar os arquivos de distribuição:

```bash
npm test
npm run build
```

O build é criado em `dist/`. Nenhum segredo ou arquivo `.env` é necessário. Não use `npm run dev` como servidor de produção.

## Dados e cópias

A demonstração inicia com três máquinas, três turnos e trinta dias simulados. A base editável e as ações ficam no localStorage deste navegador e desta origem. Mudar de navegador, limpar dados do site ou abrir outra origem não transfere essas alterações.

Exporte a base JSON antes de trocar de computador. As ações são exportadas separadamente. Importar JSON substitui a base editável: preserve antes uma cópia da versão anterior. Use `docs/exemplo-base-simulada.json` ou a exportação da própria aplicação para conhecer o esquema.

A distribuição para GitHub não contém dados históricos de empresas. Uma instalação privada pode manter o arquivo histórico de consulta fora da distribuição. O motor não usa a base de scrap mensal como denominador de contagens parciais de produção.

## Restrições desta versão

Sem autenticação própria de equipe, banco compartilhado, trilha de auditoria de servidor, sincronização de Excel ou integração MES/ERP. Mais de um produto no mesmo turno precisa de divisão de tempo que esta versão ainda não implementa; recortes com a mesma chave são bloqueados.

A base de scrap e os eventos de parada são independentes dos apontamentos de produção. O formulário de produção não cria esses eventos. O KPI de paradas soma durações de eventos; o OEE usa o tempo de paradas do recorte. Eles exigem reconciliação antes de uso operacional.
