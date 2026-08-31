# Cesta Farta Supermercados — Guia de estudo Power BI

Dataset sintético com **12,000 vendas** e **111,581 itens**
em 10 lojas, 06/2024 a 06/2026 (24 meses).
Gerado com SEED=42 — reproduzível.

## Ponto de partida obrigatório

O aluno deve começar pela **V1 desnormalizada**. O objetivo é transformar o
tabelão em entidades separadas dentro do Power Query, antes de criar medidas
ou visuais. A V2 é somente um checkpoint opcional: use-a para comparar a sua
proposta de modelo depois de concluir a normalização.

## As três versões

| Pasta | Conteúdo | Objetivo didático |
|---|---|---|
| `v1_desnormalizada_com_erros/` | 1 CSV "tabelão" (grão = item de venda) | Limpeza + **normalizar dentro do Power Query** (extrair dimensões por referência + remover duplicatas) |
| `v2_normalizada_com_erros/` | 6 CSVs sujos | Limpeza tabela a tabela + criação de relacionamentos |
| `v3_normalizada_perfeita/` | 6 CSVs limpos | **Gabarito** para conferência e para praticar só modelagem/DAX |

Relações do modelo: `Cliente 1─N Venda 1─N Item N─1 Produto`;
`Venda N─1 Caixa`; `Venda N─1 Funcionário` (nulo em autoatendimento).
A tabela **caixas** carrega atributos de Loja — extraí-los numa `Dim_Loja`
é exercício de normalização.

## Erros plantados (o que caçar — incidência baixa e irregular, como na vida real)

1. **Espaços e caixa**: nomes de clientes/produtos/lojas com espaços à
   esquerda/direita, espaço duplo, CAIXA ALTA/baixa, acentos removidos.
2. **Datas como texto em formatos mistos**: `DD/MM/AAAA`, `AAAA-MM-DD`,
   `DD-MM-AAAA` e `DD.MM.AA` convivendo na mesma coluna
   (`Data_Venda`, `Data_Nascimento`, `Data_Admissao`).
3. **Números como texto**: `Preco_Tabela`, `Preco_Unitario` e
   `Valor_Total_Venda` com vírgula decimal e alguns valores `R$ 12,90`.
4. **Termos ambíguos**: `Crédito`/`Cartão`/`Cartão de Crédito`;
   `Pix`/`PIX`; `Din`/`Espécie`; `Autoatendimento`/`Self-Checkout`/`AUTO`;
   sexo `M`/`Masc`/`Masculino`; categorias `Hortifrúti`/`HORTIFRUTI`.
5. **Telefones em formatos mistos** (com/sem máscara, com `+55`).
6. **Duplicatas raras** em `vendas`, `itens_venda` e no tabelão
   (registro digitado duas vezes no PDV).
7. **Chave com espaço à direita**: ~1% dos `Produto_ID` em `itens_venda`
   têm um espaço final — o relacionamento com `produtos` "perde" linhas
   até você aplicar `Text.Trim` na chave. Clássico do mundo real.
8. **Quantidades negativas** raras em itens (estorno lançado errado).
9. **Nulos legítimos** (não são erro — decida como tratar): `Cliente_ID`
   nulo (venda sem CPF), `Funcionario_ID` nulo (autoatendimento),
   `Email` faltante.
10. **Vendas canceladas** (`Status_Venda = "Cancelada"`) mantêm seus itens —
    suas medidas devem excluí-las do faturamento.

## Roteiro de limpeza no Power Query (estado ótimo)

1. Importar com delimitador `;`; desligar detecção automática de tipos.
2. `Text.Trim` + `Text.Clean` nas colunas de texto e **nas chaves**
   (`Produto_ID` de itens!) antes de criar relacionamentos.
3. `Capitalize Each Word` (ou `Text.Proper`) em nomes; padronizar categorias
   com **Replace Values** ou coluna condicional.
4. Converter datas mistas: mude o tipo **"Usando localidade → Português
   (Brasil)"**; para os formatos rebeldes (`DD.MM.AA`), trate antes com
   Replace/Coluna Personalizada.
5. Converter valores: remover `R$ `, trocar `,`→`.` (ou tipar com localidade
   pt-BR) e mudar para Número Decimal.
6. Coluna condicional de-para em `Forma_Pagamento`, `Tipo_Caixa` e `Sexo`
   (agrupe as variantes em valores canônicos).
7. **Remover Duplicatas** com critério: em vendas pela chave `Venda_ID`;
   em itens por `Venda_ID`+`Item_Seq`.
8. Tratar quantidades negativas: decidir entre excluir ou marcar como
   "Estorno" numa coluna condicional (discussão de negócio!).
9. Enriquecer: `Faixa_Etaria` a partir de `Data_Nascimento`; `Turno_Venda`
   (Manhã/Tarde/Noite) a partir da hora; `Ticket` = faixa de valor;
   coluna `Margem_Unitaria` = preço − custo.
10. Na **v1**: criar consultas por referência do tabelão, selecionar as
    colunas de cada entidade, remover duplicatas → nasce o modelo estrela.
11. Criar `Dim_Calendario` (`CALENDAR(DATE(2024,7,1), DATE(2026,6,30))`)
    com Ano, Mês, Nº Mês, Dia da Semana e marcar como tabela de datas.
12. Extrair `Dim_Loja` a partir de `caixas` (Loja_ID, Nome, Cidade, UF).

## Medidas DAX sugeridas (da simples à avançada)

```dax
Faturamento = CALCULATE(SUM(itens_venda[Valor_Total_Item]),
                        vendas[Status_Venda] = "Concluída")
Qtd Vendas = CALCULATE(DISTINCTCOUNT(vendas[Venda_ID]),
                       vendas[Status_Venda] = "Concluída")
Ticket Médio = DIVIDE([Faturamento], [Qtd Vendas])
Itens por Venda = DIVIDE(SUM(itens_venda[Quantidade]), [Qtd Vendas])
Custo Total = SUMX(itens_venda,
                   itens_venda[Quantidade] * RELATED(produtos[Custo_Unitario]))
Margem Bruta % = DIVIDE([Faturamento] - [Custo Total], [Faturamento])
% Vendas Identificadas = DIVIDE(
    CALCULATE([Qtd Vendas], NOT ISBLANK(vendas[Cliente_ID])), [Qtd Vendas])
% Cancelamento = DIVIDE(
    CALCULATE(DISTINCTCOUNT(vendas[Venda_ID]),
              vendas[Status_Venda] = "Cancelada"),
    DISTINCTCOUNT(vendas[Venda_ID]))
Faturamento YTD = TOTALYTD([Faturamento], Dim_Calendario[Data])
Var % MoM = VAR ant = CALCULATE([Faturamento],
                DATEADD(Dim_Calendario[Data], -1, MONTH))
            RETURN DIVIDE([Faturamento] - ant, ant)
Faturamento Ano Anterior = CALCULATE([Faturamento],
                SAMEPERIODLASTYEAR(Dim_Calendario[Data]))
Ranking Lojas = RANKX(ALL(Dim_Loja[Loja_Nome]), [Faturamento],, DESC, DENSE)
Clientes Ativos = DISTINCTCOUNT(vendas[Cliente_ID])
```

Desafios extras: cesta média por tipo de caixa; top 10 produtos com
`TOPN`; % de participação de categoria com `ALL(produtos[Categoria])`;
faturamento por operador vs. salário (produtividade).

## Sugestões de visuais

* **Cartões**: Faturamento, Ticket Médio, Margem %, % Cancelamento.
* **Linha**: Faturamento por mês com [Faturamento Ano Anterior] sobreposto
  (repare no pico de dezembro — sazonalidade plantada).
* **Colunas empilhadas**: Faturamento por Loja × Categoria.
* **Barra**: Top 10 produtos; Ranking de lojas.
* **Rosca**: participação por Forma_Pagamento (depois do de-para!).
* **Matriz**: Categoria → Produto com Faturamento, Margem % e ícones
  de formatação condicional.
* **Mapa**: Faturamento por Loja_Cidade/UF (exige a limpeza da cidade).
* **Heatmap (matriz)**: Dia da semana × Hora — mostra os picos de fluxo
  plantados (sexta/sábado, 11h-13h e 17h-20h).
* **Segmentações**: período, loja, tipo de caixa, programa fidelidade.

## Checagens de qualidade (compare com a v3)

* Soma de `Valor_Total_Item` − `Desconto_Venda` = `Valor_Total_Venda`.
* Nenhuma venda de caixa **Rápido** com mais de 12 itens.
* Autoatendimento sempre sem operador; demais caixas sempre com operador.
* Após `Text.Trim` nas chaves, 100% dos itens devem casar com `produtos`.
