# Funil pós-venda do Grupo Rápidos

Linha de chegada que substitui o semáforo da Central. Cada cliente anda numa linha com um ponto por etapa, do fechamento (D0) até a linha de chegada (1º mês e NPS).

- `funil.json`: a estrutura única do funil, que os sites e a Central devem ler. Traz as etapas de cada marca (Criativos, Conteúdos e Sistemas), com prazo, dono, quem faz, critério de concluída, o que fazer se atrasar e a mensagem pronta. Também traz os estados dos pontos, os papéis, o ritmo da semana e as travas resolvidas.
- `index.html`: página que mostra o funil e simula o cartão de um cliente. Lê o `funil.json` e precisa ser servida por http (por exemplo, `python3 -m http.server` nesta pasta).

## Campos de cada etapa

| Campo | O que é |
| --- | --- |
| `id`, `nome` | Identificador e nome da etapa |
| `inicio`, `prazo` | Dias corridos desde o fechamento (D0) |
| `dono` | `agencia` ou `cliente`: de quem a etapa depende |
| `quem` | Papéis envolvidos (ids de `papeis`) |
| `faz`, `cliente` | O que a agência faz e o que o cliente faz |
| `concluida` | Critério para marcar como concluída |
| `seAtrasar` | O que acontece quando passa do prazo |
| `msg` | Mensagem pronta, com variáveis entre chaves |
| `fixo` | A etapa não se move quando as anteriores atrasam (o NPS do 1º mês) |

## Como calcular o ponto de cada etapa

Por cliente, basta guardar a data do fechamento e a data em que cada etapa foi concluída.

```
se concluída                      → concluída
se hoje < início da etapa          → ainda não começou
se hoje > prazo e dono = agência   → atrasada (nossa)
se hoje > prazo e dono = cliente   → cliente passou do prazo
senão                             → com a agência / com o cliente
```

Só a etapa atrasada por nossa causa é alerta. As pendências do cliente nunca viram alarme, como no semáforo atual.

Os prazos são sugestões a partir do processo atual e devem ser confirmados antes de virarem padrão das franquias.
