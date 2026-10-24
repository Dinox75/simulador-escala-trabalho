# Desempenho da primeira consulta

Medição local em 24/10/2026, antes e depois das mudanças desta branch. Chrome pessoal headless com **perfil temporário novo** em cada medição, página `docs/demo/simulador.html?browserOnly` servida por `http.server` em loopback, viewport 390 × 844, latência emulada de 150 ms e download de 200.000 bytes/s no DevTools. Cronometragem: `performance.getEntriesByType('navigation')[0].duration`; transferências: `PerformanceResourceTiming.transferSize` para recursos da pasta `docs/demo/`. A segunda visita foi feita no mesmo perfil, já sob controle do service worker. São **amostras únicas**, não percentis de usuários ou Lighthouse.

| Medida | Antes | Depois |
| --- | ---: | ---: |
| Duração da primeira navegação | ~3.542 ms | 1.794 ms |
| Soma aproximada de `transferSize` dos recursos de `docs/demo/` registrados na página | ~646 KB | ~302 KB |
| Duração da volta sob service worker | ~32 ms | 26 ms |
| Transferência registrada desses recursos na volta | 0 B | 0 B |

A economia de recursos da **página** veio sobretudo da retirada do script Lucide de 357.808 bytes do simulador, comparador e relatório, onde não era necessário para a consulta. A legenda do calendário agora usa texto, e os controles principais mantêm rótulos legíveis. `script.js` continua grande (~166 KB após a evolução); dividi-lo sem alterar seus consumidores exige migração e medição próprias. O service worker **ainda inclui Lucide no pacote offline**, porque outras páginas da documentação o usam: portanto, a economia acima **não equivale à redução de todos os bytes baixados na instalação**. A instalação também busca os demais HTML, scripts e ícones do pacote. Não há CDN necessária no simulador.

As duas imagens WebP do site são capturas reais da interface com escala fictícia em perfil temporário: `previa-calendario.webp` (21.688 B) e `compartilhar.webp` (28.072 B). Cada uma fica abaixo de 300 KB. A primeira é conteúdo acima da dobra na página pública e carrega imediatamente; não há foto de pessoa, vídeo ou depoimento.

Não foi executado Lighthouse/PageSpeed nem medido aparelho celular físico, rede móvel real, consumo de bateria ou tempo de instalação do pacote completo. Antes de publicar, repetir medição em dispositivo pessoal e conferir o painel de rede para distinguir recursos da navegação do precache em segundo plano.
