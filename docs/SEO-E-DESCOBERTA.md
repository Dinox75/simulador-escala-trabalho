# Descoberta do site público

Auditoria em 24/10/2026. A URL principal é `https://dinox75.github.io/simulador-escala-trabalho/` (`docs/index.html`). `docs/demo/index.html` é apenas uma porta de entrada para o aplicativo, com `noindex` e canonical para a página principal. Essa escolha evita duas apresentações concorrentes. A instalação continua iniciando em `demo/simulador.html`.

## O que foi encontrado

- Antes desta etapa, a raiz continha apenas dois links, enquanto `demo/index.html` também apresentava o produto. Nenhuma página da demo tinha canonical.
- Títulos e descrições existiam, mas incluíam versões e termos técnicos nas páginas de consulta. Resultados de calendário, comparação, relatório e dados locais não devem ser páginas de busca.
- Não havia sitemap nem imagem de compartilhamento. As capturas em `docs/assets/` são do produto em um perfil de teste, não fotos de pessoas. O site explica 5x2, 12x36 e turnos rotativos sem prometer conformidade trabalhista.

## Decisões desta etapa

| URL | Tratamento |
| --- | --- |
| `/simulador-escala-trabalho/` | Página principal, canonical próprio, metadados Open Graph e imagem real do app. |
| `/demo/index.html` | Entrada curta, `noindex`, canonical para a principal. |
| `/demo/modelos.html`, `/demo/sobre.html`, `/demo/documentacao.html` | Conteúdo público distinto, canonical próprio, incluído no sitemap. |
| `/demo/privacidade.html`, `/demo/termos.html` | Informação pública, canonical próprio, incluída no sitemap. |
| Simulador, comparador, relatório, dados, Mais e roadmap | `noindex,follow`; ficam acessíveis por links, mas não entram no sitemap. |

O [sitemap](sitemap.xml) contém somente essas seis URLs públicas. O `robots.txt` está preparado em `/docs`, mas o GitHub Pages deste projeto o serve sob `/simulador-escala-trabalho/robots.txt`, não em `https://dinox75.github.io/robots.txt`. Portanto, **não é uma diretiva de host confiável** enquanto a origem for uma página de projeto. As tags `noindex` das telas pessoais são a proteção de indexação dentro do que este site controla. A política oficial de [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) trata as URLs listadas como preferências, sem garantir indexação; a documentação de [canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) explica a consolidação de duplicatas.

Não foi incluído `SoftwareApplication`/`WebApplication` JSON-LD. A documentação de [resultado rico de software do Google](https://developers.google.com/search/docs/appearance/structured-data/software-app) exige avaliação ou resenha para elegibilidade; o projeto não possui nenhuma e não vai inventá-la. Dados estruturados poderão ser reconsiderados quando houver conteúdo verificável.

## Verificação após uma futura publicação

1. Abra a URL principal, inspecione título, description, canonical, `og:image` e os links internos; confira que os WebP respondem e que telas pessoais contêm `noindex`.
2. No Search Console, verifique a propriedade de prefixo `https://dinox75.github.io/simulador-escala-trabalho/` usando um método de posse disponível. Não há acesso configurado nesta entrega.
3. Envie `https://dinox75.github.io/simulador-escala-trabalho/sitemap.xml` e use a inspeção de URL para a página principal e as páginas públicas do sitemap.
4. Observe os relatórios de indexação ao longo do tempo. Envio e inspeção não provam que uma página foi indexada ou que aparecerá em respostas com IA.

Aqui, “GEO” significa conteúdo preciso e encontrável: páginas com explicações próprias, exemplos reais e URLs coerentes. Não há arquivo especial que garanta citação por sistemas de IA.
