# Arquitetura e qualidade do Escalou

## Como as partes se ligam

- **Site público:** `docs/index.html` apresenta o produto. O exemplo da capa usa o núcleo de cálculo do calendário; não é uma sessão da PWA.
- **PWA:** `docs/demo/simulador.html` é a entrada instalada. `script.js` liga formulários, controles e resultados aos módulos do navegador. `calendar-core.js` calcula e navega períodos; `active-selection.js` trata a referência guardada; `backup-core.js` valida dados de backup.
- **Modo de execução:** `runtime-mode.js` decide a partir do endereço, sem consultar a rede nem ler armazenamento. O site publicado funciona no navegador. Somente servidor estático HTTP em loopback, fora da porta 8000 e sem `?browserOnly`, permite tentar a API local. Se o módulo faltar, o orquestrador conserva o modo navegador.
- **Offline:** `docs/demo/sw.js` lista os recursos da PWA. Ao extrair outro módulo, inclua-o no precache e revise a versão do cache. Não altere o identificador e o escopo da instalação sem uma migração explícita.
- **Python:** a CLI fica em `main.py`, o HTTP em `api/`, as operações sobre escalas em `services/` e a persistência em `repositories/`. O site público não depende do processo Python nem do PostgreSQL.

## Evolução em etapas pequenas

| Etapa | Mudança | Como validar |
| --- | --- | --- |
| 1. Separar o modo de execução | Extrair a decisão de ambiente sem mudar regras de escala, endpoints ou chaves de armazenamento. | Executar a matriz de URLs com Node e conferir que todas as páginas carregam o módulo antes da interface e que o cache offline lista o módulo. |
| 2. Responsividade do caminho principal | Medir a configuração e a consulta no celular; corrigir o primeiro problema reproduzível no formulário ou calendário. | A 320, 390 e 1440 px, sem rolagem horizontal da página: escolher 12×36, preencher início, consultar um dia e chegar ao próximo turno por toque ou teclado. Validar foco visível e zoom a 200%. |
| 3. Reduzir o orquestrador | Extrair um fluxo por PR, a começar pela montagem dos dados de consulta, depois de proteger seus resultados atuais. | Cobrir âncora, projeção e virada de dia, inclusive 12×36; comparar os resultados web e Python nas mesmas entradas. |
| 4. Revisar dados e operação | Registrar riscos de backup local, erros de importação e atualização offline, com responsáveis e respostas. | Confirmar que importação inválida preserva as escalas existentes e que uma versão instalada reabre com cache e dados preservados. |

## Relação com as normas

- [ISO/IEC 25010:2023 — qualidade do produto](https://www.iso.org/standard/78176.html): usar a manutenibilidade como critério para separar responsabilidades com testes. A etapa 1 tem duas evidências: matriz do modo de execução e verificação da inclusão do módulo no cache. A verificação estática do cache não substitui testar reinstalação ou atualização offline no navegador.
- [ISO/IEC 25019:2023 — qualidade em uso](https://www.iso.org/standard/78177.html): além de medir largura de tela, observar se uma pessoa consegue configurar 12×36, explicar a diferença entre início e consulta e localizar a próxima troca sem ajuda. Registrar conclusão, dúvidas e passos que geraram erros. Esta observação com usuários fica pendente.
- [ISO/IEC 27001:2022 — gestão de segurança da informação](https://www.iso.org/standard/27001): referência para um futuro processo de identificar riscos, atribuir responsáveis e acompanhar medidas. A arquitetura local não prova conformidade; armazenamento do navegador não é, por si só, criptografia, controle de acesso ou backup.

As relações acima são referências de engenharia e critérios internos, não uma auditoria nem alegação de certificação.

## Verificação local

Na raiz do repositório, com as dependências de teste instaladas:

```sh
node --test tests/browser/runtime-mode.test.cjs
python -m pytest -q
python -m http.server 8080 --directory docs
```

Abra `http://localhost:8080/demo/simulador.html?browserOnly` para reproduzir a modalidade pública em uma origem local. Retire o parâmetro para testar a possibilidade de uso da API local. Use somente escalas fictícias e um perfil temporário.
