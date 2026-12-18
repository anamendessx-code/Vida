---
name: novo-cliente
description: Cadastra um cliente novo do Grupo Rápidos (Criativos, Conteúdos ou Sistemas Rápidos) no funil pós-venda e atualiza o andamento dos clientes. Use quando disserem "cliente novo", "fechou com", "passo 1, passo 2, passo 3", ou avisarem que um cliente assinou, pagou, conectou, aprovou, que algo foi ao ar, que o mês ficou pronto ou que chegou um pedido extra.
---

# Cliente novo e andamento do funil

Tudo vive em `funil-pos-venda/`:
- `funil.json`: o modelo (etapas, prazos, ordem de criação, ciclo do mês, mensagens). Não muda por cliente.
- `clientes.json`: os clientes. Só é alterado pelo comando abaixo.
- `scripts/cliente.js`: o comando. Rode sempre de dentro de `funil-pos-venda/`.

## Cliente novo em 3 passos

Peça (ou tire da conversa) estes dados. Não invente nenhum: o que faltar, pergunte em uma mensagem só.

1. **Quem é**: nome da empresa (ou do fundador), nome do contato e a marca: `criativos`, `conteudos` ou `sistemas`.
2. **O que fechou**: data do fechamento (padrão: hoje), plano, prazo do contrato em meses (3, 6 ou 12) e se tem tráfego.
3. **Pagamento**: valor, forma (InfinitePay ou Pix) e, se já pagou, a data. Sistemas: número de parcelas.

Depois rode:

```
node scripts/cliente.js novo --nome "Empresa" --contato "Nome" --marca criativos \
  --fechou AAAA-MM-DD --meses 6 --trafego sim --plano "Grade completa" --valor 2500 --forma Pix
```

Se já pagou, em seguida rode `node scripts/cliente.js pago <slug> 1 --data AAAA-MM-DD`. O dia do primeiro pagamento vira o dia fixo de cobrança, e as parcelas seguintes se ajustam sozinhas.

Entregue ao usuário, nesta ordem:
- o nome do grupo de WhatsApp e a descrição, prontos para copiar;
- a mensagem de boas-vindas com as datas preenchidas;
- o cronograma: datas da linha de chegada, dos próximos meses e dos pagamentos;
- o link da página do cliente (veja Publicar).

Lembre o usuário de que nenhuma mensagem sai para o cliente sem o OK do Luiz.

## Atualizações do dia a dia

| O usuário diz | Comando |
| --- | --- |
| "A Clínica assinou o contrato" | `concluir <slug> contrato` |
| "Pagou", "mandou o comprovante" | `pago <slug> <número da parcela>` |
| "Conectou o Instagram" | `concluir <slug> conexao` |
| "Aprovou a 1ª quinzena" | `concluir <slug> aprovacao` |
| "O mês ficou pronto" | `concluir <slug> mespronto` (no mês 1) ou `concluir <slug> pronto --mes N` |
| Passo de um mês seguinte | `concluir <slug> loteA --mes N` (loteA, aprovA, loteB, aprovB, pronto) |
| "Pediu uma arte extra" | `demanda <slug> "texto" --prazo AAAA-MM-DD` |
| "Entregamos a demanda" | `demanda-feita <slug> <número>` |
| "Como está o cliente X?" | `ver <slug>` |
| "Como está a Central?" | `status` |

Use `--data AAAA-MM-DD` quando o fato não aconteceu hoje. Os ids das etapas de cada marca estão em `funil.json`. O comando lista os ids válidos se você errar. Para achar o slug de um cliente, rode `status`.

Pedido fora da grade é sempre demanda à parte. Ele não mexe na linha do cliente nem o faz subir na Central.

## Publicar

Depois de criar ou atualizar clientes, republique a página do funil para a Central e as páginas dos clientes mostrarem os dados novos. Envie `index.html`, `app.js`, `motor.js`, `funil.json` e `clientes.json`, que é o artefato "Funil pós-venda Rápidos". A página de cada cliente é o link do artefato com `#<slug>` no fim. Se a página estiver hospedada no site da agência, o link é o endereço da pasta com `#<slug>`.

Antes do primeiro cliente real, remova os exemplos com `remover <slug>` (os que têm `"exemplo": true`).

Faça commit das mudanças em `clientes.json` para não perder o histórico.
