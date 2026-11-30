# Atlas de emissões de CO₂

Painel para estudantes e leitores interessados em comparar trajetórias de emissões, identificar os maiores emissores em um ano e investigar a relação das emissões com PIB e população.

## Executar

Com o Node.js instalado, abra o terminal na raiz do projeto e execute:

```sh
npm ci
npm run dev
```

Acesse o endereço exibido pelo Vite, normalmente [http://localhost:5173/](http://localhost:5173/). Para gerar e testar uma versão de produção localmente, execute `npm run build` e `npm run preview`. O Vite serve os arquivos estáticos. O navegador carrega e consulta o CSV com DuckDB-Wasm e desenha os gráficos com D3.js.

## Explorar o painel

- O **indicador de emissões** alterna os três gráficos entre o total, em milhões de toneladas (Mt), e o valor por habitante, em t/hab.
- O **período da série** define o intervalo da linha do tempo. O **ano de referência** move o marcador na série e atualiza o ranking e a dispersão. Para mudar o ano, use a lista, os botões de anterior e seguinte ou clique na linha do tempo.
- Selecione até cinco **países em comparação** na lista, no ranking ou na dispersão. A cor de cada país selecionado é compartilhada pelos gráficos. O ranking mantém os maiores emissores da base naquele ano, e a dispersão mantém os países com observações válidas para os dois eixos. Assim é possível situar os países selecionados no conjunto de observações.
- Use **Limpar países** para esvaziar a comparação ou **Restaurar** para retornar à visão inicial. Por teclado, use Tab para entrar no ranking ou na dispersão, as setas para percorrer as marcas e Enter ou Espaço para selecionar.

## Percursos para a demonstração

1. **Mudança de posição ao longo do tempo.** Parta de 2020 com o indicador total e mude o ano de referência para 2000. Os Estados Unidos aparecem à frente da China em 2000, e a China aparece à frente em 2020. A série histórica contextualiza essa inversão.
2. **Total e por habitante.** Em 2020, alterne o indicador para emissões por habitante. Na série, os Estados Unidos ficam acima da China (cerca de 13,83 e 7,62 t/hab., respectivamente), embora a China esteja à frente no total daquele ano.
3. **Cobertura do PIB.** Mude o ano de referência para 2025. Com PIB, a dispersão fica vazia. Com população, aparecem 218 países. Selecione uma barra do ranking para levar o país à série histórica e destacá-lo na dispersão quando houver dados.

## Dados e implementação

O arquivo [public/emissoes_co2.csv](public/emissoes_co2.csv) acompanha o código e foi obtido do [Our World in Data](https://github.com/owid/co2-data). Cada linha representa uma entidade e um ano. O painel usa país, código ISO, ano, CO₂ total, CO₂ por habitante, PIB e população. As colunas de carvão, petróleo e gás do recorte são preservadas no CSV.

`src/co2.js` carrega o CSV, converte os atributos numéricos e restringe a análise às entidades com código ISO de três caracteres. `src/main.js` mantém o estado dos filtros e usa o mesmo recorte nas consultas pertinentes a cada gráfico. `src/line.js`, `src/bar.js` e `src/scatter.js` representam, respectivamente, trajetórias, ranking anual e associação entre variáveis.

A série preserva lacunas. O ranking compara os valores disponíveis, com eixo linear que parte de zero. Os dois eixos da dispersão usam escala logarítmica para acomodar diferenças de ordens de grandeza, o que requer valores positivos. A cobertura varia por ano e atributo. As escalas numéricas se ajustam ao recorte exibido, por isso as comparações entre recortes devem considerar seus eixos e valores.

O relatório do grupo é entregue separadamente.
