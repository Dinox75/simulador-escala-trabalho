# Escalou: primeira visita com um exemplo que ensina

O visitante quer saber se trabalha ou folga em determinada data. No fluxo anterior, “Abrir o aplicativo” levava ao calendário vazio antes de oferecer o primeiro passo, e o guia pedia duas datas no mesmo momento.

## Decisão

Manter uma capa plana e substituir a captura decorativa por um calendário que responde. A versão com profundidade discreta foi escolhida em vez da versão inteiramente plana. Não usar WebGL: um movimento curto de camada nos controles nativos basta para indicar seleção, sem manter animação contínua.

- Capa: “Testar com exemplo” em destaque; “Montar minha escala” e “Abrir minha escala salva” continuam disponíveis. Exemplo sem dados reais e sem salvar nenhum dado.
- A pessoa escolhe 5×2 ou 12×36 e seleciona um dia. O exemplo por hora mostra os períodos no detalhe em vez de atribuir um estado a todo o dia.
- Configuração inicial: escolher modelo → informar o início real → conferir e consultar outras datas. O calendário aparece quando houver resultado.
- Não mudar cálculo, formato de dados, rotas antigas, escalas salvas, nem publicar o site a partir deste PR.
- A interação deve funcionar por teclado e toque. Texto e estado acessível não podem depender de cor, movimento ou perspectiva. Respeitar a preferência de movimento reduzido.

## Validação com usuários

Em celular, sem explicar onde clicar: (1) mostre qual foi a primeira folga no exemplo 5×2; (2) diga em que horário acaba o plantão no segundo dia do 12×36; (3) monte uma escala nova com datas de teste. Registre primeiro clique, tempo até achar a resposta e onde pediu ajuda. Meta inicial: ao menos 4 de 5 pessoas chegam a cada resposta sem orientação, sem tomar o exemplo por uma escala salva.

Referências: [GOV.UK Start using a service](https://design-system.service.gov.uk/patterns/start-using-a-service/), [When I Work: visualização de escala pessoal](https://help.wheniwork.com/articles/viewing-your-personal-schedule-computer/), [W3C: Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions).
