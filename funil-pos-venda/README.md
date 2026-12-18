# Funil pós-venda do Grupo Rápidos

Linha de chegada que substitui o semáforo da Central. Cada cliente anda numa linha com datas reais, do fechamento (D0) até o **mês pronto**: o 1º mês inteiro aprovado e agendado. Depois disso o cliente desce na Central e a equipe só acompanha o grupo. Pedidos extras viram **demandas à parte**.

## Telas (index.html)

- `#central`: a fila de prioridade. A ordem é resolver hoje (atraso nosso), em implantação, mês em produção e, por último, mês pronto (só acompanhar o grupo). Mostra também as demandas à parte e os pagamentos vencendo.
- `#<slug-do-cliente>`: a página que o próprio cliente acompanha. Tem o cronograma com datas, o que depende dele, as próximas datas, a ordem do que vamos criar, os pagamentos e os meses.
- `#criativos`, `#conteudos`, `#sistemas`: o modelo de cada marca, com etapas, prazos, ordem de criação, ciclo do mês, mensagens e papéis.

A página precisa ser servida por http (por exemplo, `python3 -m http.server` nesta pasta).

## Arquivos

- `funil.json`: o modelo único. Traz as etapas de cada marca (prazo, dono, quem faz, critério de concluída, o que fazer se atrasar, mensagem), a ordem de criação, o ciclo dos meses seguintes, os estados, as faixas da Central, os papéis, o ritmo da semana e os feriados.
- `clientes.json`: os clientes, com a data do fechamento, as etapas concluídas, os pagamentos e as demandas à parte.
- `motor.js`: calcula datas, previsões, estados e prioridade. É usado pela página e pelo comando.
- `app.js`: desenha as telas.
- `scripts/cliente.js`: o comando que cria e atualiza clientes.

## Comando

```
node scripts/cliente.js novo --nome "Clínica Lux" --contato "Marina" --marca criativos --fechou 2026-12-18 --meses 6 --trafego sim
node scripts/cliente.js concluir clinica-lux-criativos contrato
node scripts/cliente.js pago clinica-lux-criativos 1
node scripts/cliente.js demanda clinica-lux-criativos "Arte do Natal" --prazo 2026-12-22
node scripts/cliente.js status
```

No Claude, basta dizer "cliente novo" e passar os 3 passos (quem é, o que fechou, pagamento). A skill `.claude/skills/novo-cliente` faz o resto.

## Regras das datas

- D0 é o dia do fechamento. Prazos em dias corridos. Domingo e feriado nacional passam para o próximo dia.
- Uma etapa atrasada empurra a previsão das seguintes. As exceções, marcadas com `naoTrava`, são o contrato, que não trava a produção, e a conexão do Instagram, que tem plano B.
- Só vira alerta o que está atrasado por nossa causa. O que depende do cliente vira lembrete.
- O dia do primeiro pagamento vira o dia fixo de cobrança.
- Do mês 2 em diante, cada mês é produzido inteiro antes de começar. A produção começa 14 dias antes e o mês fica pronto 2 dias antes.

Os prazos são sugestões a partir do processo atual e devem ser confirmados antes de virarem padrão das franquias.
