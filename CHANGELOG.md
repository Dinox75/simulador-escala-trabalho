## [Não lançado]

### Adicionado

- Capa pública Escalou em Órbita: mosaico ligado à rolagem, carrossel com pausa, mascote e cenários no exemplo fictício.
- Ajustes pessoais de status e observações por dia na vista mensal, salvos localmente sem mudar o ciclo da escala.
- Menu Mais com seções expansíveis e respeito à preferência por movimento reduzido.

A atualização mantém os endereços e o armazenamento do simulador instalado. Notas e ajustes pontuais não são exportados no backup atual.

### Corrigido

- O armazenamento JSON sinaliza tipos de escala incompatíveis sem sobrescrever o arquivo original.
- O README aponta para a licença vigente no repositório, sem alterar seu conteúdo.

---

## [v0.14.0] - Simulação de escalas salvas pela API

### Adicionado

- Endpoint `POST /api/v1/escalas/{nome}/simulacao/status`.
- Endpoint `POST /api/v1/escalas/{nome}/simulacao/proximos-dias`.
- Simulação de escalas salvas dos tipos `ciclo_dias`, `ciclo_horas` e `turno_rotativo`.
- Schemas próprios para consulta de status e próximos dias de escalas salvas.
- Validação de datas no formato `dd/mm/aaaa`.
- Validação de horários no formato `HH:MM` para ciclos por horas.
- Limite de `1` a `60` dias na consulta de próximos dias.
- Testes automatizados para os novos endpoints.
- Integração da demo com simulação de escalas salvas pelo nome.
- Modo público sem backend para criar, listar, aplicar, simular e excluir escalas no navegador.
- Dados de escalas locais separados da lista persistida pela API.
- Linha do tempo e calendário iniciados na data consultada, mantendo a data inicial como âncora do ciclo.
- Compatibilidade retroativa: `data_consulta` é opcional em próximos dias e assume `data_inicio` quando omitida.
- Casos de teste para virada de mês e ciclo por horas consultado em data futura.

### Alterado

- Versão da aplicação FastAPI atualizada para `0.14.0`.
- Endpoint `/health` atualizado para retornar `0.14.0`.
- Demo passou a diferenciar modelo pronto, escala salva aplicada e escala manual.
- Escalas salvas aplicadas pela lista agora priorizam cálculo pelo backend.
- Fallback local mantido para configurações manuais ainda não salvas.
- Textos da demo atualizados para refletir a nova integração.
- Documentação esclarece que a API usa JSON em `data/escalas.json` por padrão; PostgreSQL não é necessário.
- Demo e README documentam como experimentar o modo público e executar a API/testes localmente.

### Corrigido

- Corrigido o formulário de cadastro que não enviava a escala ao backend.
- Corrigido `ReferenceError: tipo is not defined` no `script.js`.
- Corrigido o payload de criação para usar `tipo: type`.
- Melhorado o feedback visual durante o cadastro de escala.
- Melhorada a atualização da lista após o `POST /api/v1/escalas`.

### Testado

- Criação e listagem de escalas pelo Thunder Client.
- Simulação de ciclo por dias salvo.
- Simulação de ciclo por horas salvo.
- Simulação de turno rotativo salvo.
- Escala inexistente.
- Data inválida.
- Horários obrigatórios ausentes.
- Quantidade de dias acima do limite.
- Integração manual entre demo web e API local.

### Limitações conhecidas

- Sem API, os cadastros da demo ficam apenas no armazenamento local do navegador.
- Ainda não existe autenticação, cadastro de usuários ou vínculo com colaboradores.
- A demo publicada não envia operações de escrita para uma API pública.

---

## [v0.13.0] - Demo web consumindo API local

### Adicionado

- Configuração de CORS para permitir a integração entre a demo web e a API local.
- Card de status da API na página `simulador.html`.
- Consumo do endpoint `GET /health` pela demo para verificar se o backend está online.
- Consumo do endpoint `GET /api/v1/modelos` pela demo para carregar modelos prontos.
- Consumo do endpoint `GET /api/v1/escalas` pela demo para listar escalas salvas.
- Cadastro de escalas salvas pela demo usando `POST /api/v1/escalas`.
- Exclusão de escalas salvas pela demo usando `DELETE /api/v1/escalas/{nome}`.
- Simulação de modelos prontos pela demo usando `POST /api/v1/simulacao/status`.
- Exibição de próximos dias pela demo usando `POST /api/v1/simulacao/proximos-dias`.
- Arquivo `docs/api_requests.http` atualizado com exemplos manuais da API v0.13.0.

### Alterado

- Endpoint `GET /api/v1/modelos` passou a retornar também a configuração completa dos modelos.
- Health check atualizado para retornar versão `0.13.0`.
- Página `docs/demo/simulador.html` atualizada para comunicar a integração com API local.
- Script da demo atualizado para priorizar dados vindos do backend.
- Textos da demo ajustados para deixar claro que a simulação via API funciona com modelos prontos.

### Corrigido

- Correção na renderização de escalas salvas vindas da API.
- Correção no botão de recarregar escalas da API, evitando sobrescrever a lista com dados locais.
- Ajuste no tratamento de respostas vazias da API em requisições como `DELETE`.

### Limitações conhecidas

- A simulação pela API ainda usa `modelo_id` dos modelos prontos.
- Escalas personalizadas salvas podem ser cadastradas, listadas, aplicadas visualmente e excluídas pela demo, mas ainda não são simuladas por nome pela API.
- A API ainda não possui autenticação, login, usuários ou vínculo entre escala e colaborador.

### Testes

- Testes automatizados executados com `python -m pytest`.
- Testes manuais realizados com Thunder Client.
- Fluxos principais validados na demo web:
  - conexão com API;
  - listagem de modelos;
  - listagem de escalas salvas;
  - cadastro de escala;
  - exclusão de escala;
  - simulação 6x3;
  - simulação 12x36;
  - simulação da escala real de 24 dias.


## [0.12.1] - Ajustes de documentação e limpeza dos testes

### Corrigido

* Atualizado o `README.md` para refletir corretamente a versão `v0.12.0`.
* Corrigidas informações antigas que ainda citavam a `v0.11.0` como versão atual.
* Atualizado o roadmap do projeto para considerar a `v0.12.0` como versão já entregue.
* Corrigida a seção de limitações atuais do projeto.
* Atualizada a documentação `docs/API.md` com os endpoints de CRUD de escalas salvas.
* Atualizado o exemplo do `/health` para retornar a versão `0.12.0`.
* Atualizado o arquivo `docs/api_requests.http` com exemplos manuais dos endpoints de escalas salvas.
* Ajustados os testes da API para limpar as escalas criadas durante a execução.
* Evitado que testes deixem dados temporários no arquivo `data/escalas.json`.

### Testado

* Testes automatizados executados com `pytest`.
* Resultado obtido: `192 passed, 5 skipped, 1 warning`.

### Observações

* Esta versão não adiciona novas funcionalidades de produto.
* O foco da `v0.12.1` é organizar documentação, exemplos de requisição e estabilidade dos testes antes do início da `v0.13.0`.

## [0.12.0] - API com CRUD de escalas salvas

### Adicionado

* Adicionado CRUD de escalas salvas pela API.
* Adicionado endpoint para listar escalas salvas:

```http
GET /api/v1/escalas
```

* Adicionado endpoint para criar uma nova escala salva:

```http
POST /api/v1/escalas
```

* Adicionado endpoint para buscar uma escala salva pelo nome:

```http
GET /api/v1/escalas/{nome}
```

* Adicionado endpoint para editar uma escala salva pelo nome:

```http
PUT /api/v1/escalas/{nome}
```

* Adicionado endpoint para excluir uma escala salva pelo nome:

```http
DELETE /api/v1/escalas/{nome}
```

* Adicionados testes automatizados para criação, listagem, busca, edição e exclusão de escalas pela API.
* Adicionados testes para cenários de erro, incluindo:

  * escala inexistente;
  * nome duplicado;
  * configuração duplicada;
  * tipo de escala inválido;
  * campos obrigatórios ausentes.
* Adicionado reaproveitamento do `EscalaService` dentro da API.
* Adicionado reaproveitamento do repository padrão do projeto para persistência das escalas salvas.

### Alterado

* Atualizada a versão da API para `0.12.0`.
* Atualizado o endpoint `/health` para retornar a versão `0.12.0`.
* Atualizada a documentação da API com os endpoints de escalas salvas.
* Atualizado o README para refletir o novo CRUD da API.
* Atualizado o arquivo `docs/api_requests.http` com exemplos de requisições dos novos endpoints.
* Mantida a compatibilidade com a interface de linha de comando.
* Mantido o JSON como persistência padrão do projeto.

### Melhorado

* Melhorada a integração entre a camada de API e a camada de serviço do projeto.
* Melhorada a organização da API para futuras integrações com frontend.
* Melhorada a capacidade do projeto de ser consumido por aplicações externas.
* Melhorada a cobertura de testes da API.
* Melhorada a documentação técnica do backend.

### Testado

* Testado endpoint de listagem de escalas salvas.
* Testado endpoint de criação de escalas.
* Testado endpoint de busca de escala por nome.
* Testado endpoint de edição de escala.
* Testado endpoint de exclusão de escala.
* Testadas validações de duplicidade.
* Testadas validações de campos obrigatórios.
* Testados cenários de erro com status HTTP adequados.
* Testes automatizados executados com `pytest`.
* Testes manuais realizados com Thunder Client.

### Observações

* Esta versão não implementa login, usuários ou autenticação.
* Esta versão não conecta a demo web diretamente à API.
* Esta versão não realiza deploy da API.
* O foco da `v0.12.0` é consolidar o CRUD de escalas salvas via HTTP.

### Próximos passos planejados

* Integrar a demo web com a API.
* Preparar ambiente para consumo da API pelo frontend.
* Avaliar configuração de CORS.
* Evoluir a API para uso com frontend real.
* Criar estrutura de usuários em versão futura.
* Implementar login em versão futura.


## [0.11.0] - API inicial

### Adicionado

* Adicionada estrutura inicial da API com FastAPI.
* Adicionado endpoint de verificação da API:

```http
GET /health
```

* Adicionado endpoint para listar modelos de escala disponíveis:

```http
GET /api/v1/modelos
```

* Adicionado endpoint para consultar o status de uma escala em uma data específica:

```http
POST /api/v1/simulacao/status
```

* Adicionado endpoint para consultar uma sequência de próximos dias da escala:

```http
POST /api/v1/simulacao/proximos-dias
```

* Adicionados testes automatizados para os endpoints da API.
* Adicionado arquivo `docs/API.md` com documentação dos endpoints.
* Adicionado arquivo `docs/api_requests.http` com exemplos de requisições manuais para testes.
* Adicionado suporte para testes manuais com ferramentas como Thunder Client, Postman, Insomnia ou REST Client.
* Adicionadas dependências da API no `requirements.txt`:

  * `fastapi`
  * `uvicorn`
  * `httpx`

### Alterado

* Atualizada a estrutura do projeto para incluir a pasta `api/`.
* Separada a camada de rotas da API em arquivos próprios.
* Atualizada a documentação para apresentar a API como uma nova forma de consumir as funcionalidades do simulador.
* Mantida a compatibilidade com a interface de linha de comando existente.
* Mantido o JSON como persistência padrão do projeto.

### Melhorado

* Melhorada a organização do projeto para permitir futuras integrações com frontend.
* Melhorada a exposição das regras de negócio por meio de endpoints HTTP.
* Melhorada a documentação técnica da aplicação.
* Melhorada a validação manual da API com exemplos prontos de requisição.
* Melhorada a preparação do projeto para próximas versões com API mais completa.

### Corrigido

* Corrigida a ausência de uma camada HTTP para consumo externo das funcionalidades do simulador.
* Corrigida a falta de exemplos documentados para testar a API manualmente.
* Corrigida a documentação da API para incluir os endpoints atuais da versão `v0.11.0`.

### Testado

* Testado endpoint `/health`.
* Testado endpoint `/api/v1/modelos`.
* Testado endpoint `/api/v1/simulacao/status`.
* Testado endpoint `/api/v1/simulacao/proximos-dias`.
* Testadas respostas de sucesso.
* Testados cenários de erro, incluindo:

  * modelo inexistente;
  * data inválida;
  * escala `12x36` sem horário obrigatório;
  * quantidade de dias fora do limite permitido.
* Testes automatizados executados com `pytest`.
* Testes manuais realizados com Thunder Client.

### Observações

* Esta versão não implementa login, usuários ou autenticação.
* Esta versão não conecta a demo web diretamente à API.
* Esta versão não altera a lógica principal do simulador no terminal.
* O objetivo da `v0.11.0` é criar a primeira camada de API do projeto, mantendo a aplicação estável e preparando a base para futuras evoluções.

### Próximos passos planejados

* Evoluir a API para trabalhar com escalas salvas.
* Integrar frontend com a API.
* Criar estrutura para usuários.
* Implementar login em versão futura.
* Associar escalas a colaboradores.
* Preparar deploy da API.


## [0.10.0] - Demo web profissional

### Adicionado

* Adicionada página inicial dedicada para apresentação do projeto.
* Adicionada página separada para o simulador interativo.
* Adicionada página separada para documentação técnica.
* Adicionada página sobre o projeto.
* Adicionada página de termos de uso.
* Adicionados novos textos destacando a evolução do projeto com PostgreSQL, arquitetura em camadas e testes automatizados.
* Adicionada estrutura de navegação entre páginas da demo.
* Adicionada comunicação mais clara para portfólio e divulgação profissional.

### Alterado

* Reorganizada a demo web, que antes concentrava simulador, documentação, sobre e termos em uma única página.
* Atualizada a landing page para uma apresentação mais objetiva e profissional.
* Atualizado o conteúdo visual para refletir a fase atual do projeto.
* Atualizado o JavaScript para funcionar corretamente em múltiplas páginas, evitando erros quando elementos específicos do simulador não existem em determinada página.
* Atualizado o CSS para manter a identidade visual do projeto em uma estrutura multipágina.
* Melhorada a separação entre conteúdo de produto, documentação técnica e termos de uso.
* Melhorada a experiência de navegação da demo web.

### Corrigido

* Corrigida a concentração excessiva de conteúdo em uma única página.
* Corrigida a comunicação visual que ainda misturava informações de versões anteriores.
* Corrigido o risco de quebra do script em páginas sem elementos do simulador.
* Corrigida a apresentação da demo para ficar mais coerente com a evolução técnica da `v0.9.0`.

### Melhorado

* Melhorada a clareza da proposta do projeto.
* Melhorada a organização da documentação visual.
* Melhorada a apresentação da demo para recrutadores, devs e avaliadores técnicos.
* Melhorada a leitura do projeto como portfólio.
* Melhorada a conexão entre produto, problema real e evolução técnica.

### Observações

* Esta versão não teve como foco adicionar novas regras de cálculo ao simulador.
* O foco principal foi apresentação, organização visual e documentação da demo.
* A base funcional com PostgreSQL foi implementada na `v0.9.0`.
* A `v0.10.0` prepara melhor o projeto para divulgação pública e futuras evoluções.

### Próximos passos planejados

* Criar API inicial.
* Implementar login.
* Criar cadastro de usuários.
* Associar escalas a colaboradores.
* Evoluir a demo para uma aplicação web mais completa.


## [0.9.0] - PostgreSQL funcional

### Adicionado

- Adicionado suporte real a PostgreSQL como opção de persistência do projeto.
- Criado o módulo `config/database_config.py` para centralizar as configurações do banco usando variáveis de ambiente.
- Criado o módulo `database/postgres_connection.py` para abrir conexões com PostgreSQL.
- Criado o módulo `database/inicializar_postgres.py` para executar o schema SQL diretamente pelo projeto.
- Criado o repository `PostgresEscalaRepository`.
- Adicionada dependência `psycopg2-binary` ao `requirements.txt`.
- Adicionada variável técnica `ESCALA_REPOSITORY` para alternar entre `json` e `postgres`.
- Adicionada exibição do armazenamento ativo na inicialização da aplicação.
- Adicionados testes automatizados para o repository PostgreSQL.
- Adicionados testes para validar a seleção do tipo de armazenamento.
- Adicionado suporte a PostgreSQL para escalas do tipo:
  - ciclo por dias;
  - ciclo por horas;
  - turno rotativo.

### Alterado

- Atualizado `armazenamento.py` para obter o tipo de repository por variável de ambiente.
- Atualizado `services/escala_service_factory.py` para criar `EscalaService` com JSON ou PostgreSQL.
- Atualizado `main.py` para exibir se a aplicação está usando JSON ou PostgreSQL.
- Atualizado `database/schema_postgresql.sql` para permitir execução segura com `IF NOT EXISTS`.
- Mantido JSON como armazenamento padrão para preservar compatibilidade com o fluxo antigo e com os testes existentes.

### Corrigido

- Evitado que a aplicação tente usar PostgreSQL por padrão quando o ambiente não estiver configurado.
- Corrigido o fluxo de criação do service para impedir que testes antigos que usam JSON tentem conectar ao banco.
- Protegido o projeto contra exposição de senha real no código, usando `POSTGRES_PASSWORD` via variável de ambiente.
- Garantida compatibilidade dos testes gerais mesmo com PostgreSQL instalado ou ausente.

### Testado

- Testado cadastro de escala por dias no PostgreSQL.
- Testado cadastro de escala por horas no PostgreSQL.
- Testado cadastro de turno rotativo no PostgreSQL.
- Testada listagem de escalas salvas no PostgreSQL.
- Testada busca de escala por nome no PostgreSQL.
- Testada exclusão de escala no PostgreSQL.
- Testada aplicação real usando `ESCALA_REPOSITORY=postgres`.
- Testado retorno ao fluxo padrão usando `ESCALA_REPOSITORY=json`.
- Testes automatizados executados com sucesso.

### Observações técnicas

- O usuário final não escolhe entre JSON e PostgreSQL pela interface.
- A escolha entre JSON e PostgreSQL é uma configuração técnica do ambiente.
- O JSON permanece como padrão seguro para execução simples.
- O PostgreSQL passa a ser o caminho de evolução para versões futuras com login, usuários e perfis.
- A senha do banco não deve ser commitada no GitHub.
- Para usar PostgreSQL, configure:

```powershell
$env:POSTGRES_USER="postgres"
$env:POSTGRES_PASSWORD="SUA_SENHA_AQUI"
$env:POSTGRES_DB="simulador_escala"
$env:POSTGRES_HOST="127.0.0.1"
$env:POSTGRES_PORT="5432"
$env:ESCALA_REPOSITORY="postgres"
```

### Impacto da versão

A v0.9.0 transforma o projeto de uma aplicação com persistência local em JSON para uma aplicação preparada para persistência relacional real.

Essa versão aproxima o projeto de uma estrutura mais profissional e abre caminho para:

- autenticação;
- cadastro de usuários;
- associação de escalas a colaboradores;
- painel administrativo;
- API;
- aplicação web conectada ao backend;
- evolução para a v1.0.0.


## [0.8.0] - Refatoração arquitetural com POO e preparação para banco de dados

### Adicionado

* Criada pasta `models/` para centralizar os modelos orientados a objetos do projeto.
* Adicionada classe `EscalaCicloDias` para representar escalas baseadas em dias, como `6x3`, `5x2` e `4x2`.
* Adicionada classe `EscalaCicloHoras` para representar escalas baseadas em horas, como `12x36`, `18x36` e `24x72`.
* Adicionada classe `EscalaTurnoRotativo` para representar escalas com sequência de turnos, incluindo turnos como `Manhã`, `Tarde`, `Noite` e `Folga`.
* Adicionado suporte a conversão de objetos para dicionários com métodos `to_dict()`.
* Adicionado suporte a criação de objetos a partir de dicionários com métodos `from_dict()`.
* Criado arquivo `models/escala_factory.py` para converter automaticamente dicionários em objetos de escala.
* Adicionadas funções para converter listas de escalas entre objetos e dicionários.
* Criada pasta `repositories/` para iniciar a separação da camada de persistência.
* Adicionado `JsonEscalaRepository` para listar, salvar, adicionar, buscar e excluir escalas usando arquivo JSON.
* Criada pasta `database/` para centralizar arquivos relacionados à futura integração com banco de dados.
* Adicionado arquivo `database/schema_postgresql.sql` com proposta inicial de schema para PostgreSQL.
* Adicionado arquivo `database/README.md` documentando a estrutura planejada para banco de dados.
- Adicionada integração gradual do `armazenamento.py` com a camada `EscalaService`.
- Adicionados testes de integração para validar o fluxo entre `armazenamento.py`, `EscalaService`, `JsonEscalaRepository` e JSON.

### Melhorado

* Iniciada a separação entre regras de negócio, modelos de dados e persistência.
* O projeto passou a ter uma base mais preparada para evolução futura com banco de dados.
* A estrutura interna ficou mais próxima de uma arquitetura profissional, usando camadas como `models`, `repositories` e `database`.
* A persistência em JSON passou a ter uma camada própria de repository, facilitando uma futura troca para PostgreSQL.
* A nova estrutura mantém compatibilidade com o formato atual de dados em JSON.
- O gerenciamento de escalas passou a usar a nova camada de service para adicionar, editar e remover registros.
- O `armazenamento.py` manteve compatibilidade com o fluxo antigo, mas passou a utilizar a arquitetura nova internamente.
- A migração foi feita preservando os retornos esperados pelo menu principal, como `sucesso`, `nome_duplicado`, `configuracao_duplicada`, `indice_invalido`, `sequencia_vazia` e `turno_invalido`.

### Testes

* Adicionados testes para a classe `EscalaCicloDias`.
* Adicionados testes para a classe `EscalaCicloHoras`.
* Adicionados testes para a classe `EscalaTurnoRotativo`.
* Adicionados testes para a factory de criação de escalas.
* Adicionados testes para conversão entre dicionários e objetos.
* Adicionados testes para o `JsonEscalaRepository`.
* Mantidos os testes anteriores de cálculo, armazenamento, validações, modelos predefinidos e turnos rotativos.
- Adicionados testes cobrindo adição de escala por dias usando service.
- Adicionados testes cobrindo adição de escala por horas usando service.
- Adicionados testes cobrindo adição de turno rotativo usando service.
- Adicionados testes cobrindo edição e remoção de escalas usando service.
- Adicionados testes garantindo que a montagem de sequência por blocos continua funcionando após a migração.

### Banco de dados

* Criado schema inicial para futura integração com PostgreSQL.
* Adicionada tabela principal `escalas`.
* Adicionada tabela `escalas_ciclo_dias`.
* Adicionada tabela `escalas_ciclo_horas`.
* Adicionada tabela `escalas_turnos`.
* Adicionadas constraints para validar tipos de escala, valores positivos e turnos válidos.
* Adicionados índices iniciais para consultas por tipo de escala e por sequência de turnos.

### Observação

A versão `v0.8.0` ainda está em desenvolvimento.

Nesta fase, a aplicação principal continua funcionando com JSON, mas a base arquitetural foi preparada para uma futura integração com PostgreSQL.

A integração real com banco de dados ficará para uma versão posterior.


## [0.7.0] - Modelos predefinidos de escala

### Adicionado

- Adicionado arquivo `modelos_escala.py` para centralizar modelos prontos de escala.
- Adicionados modelos predefinidos:
  - Escala 6x3;
  - Escala 5x2;
  - Escala 4x2;
  - Escala 12x36;
  - Turno rotativo simples;
  - Minha escala real 24 dias.
- Adicionada função para listar todos os modelos disponíveis.
- Adicionada escala real de 24 dias baseada em ciclo rotativo:
  - `Tarde x3`;
  - `Noite x3`;
  - `Folga x3`;
  - `Tarde x3`;
  - `Noite x3`;
  - `Folga x2`;
  - `Manhã x6`;
  - `Folga x1`.
- Adicionada integração dos modelos predefinidos ao menu principal.
- Adicionada opção para aplicar um modelo predefinido como escala atual.
- Adicionada opção para salvar um modelo predefinido nas escalas salvas.

### Melhorado

- O usuário não precisa mais criar manualmente escalas comuns como `6x3`, `5x2`, `4x2` e `12x36`.
- A criação de escalas rotativas complexas ficou mais prática usando modelos prontos.
- A escala real de 24 dias pode ser aplicada rapidamente sem digitar toda a sequência manualmente.
- O fluxo de alteração de escala ficou mais objetivo, separando modelos predefinidos de escalas personalizadas.
- O projeto passa a ter uma base mais útil para uso real, não apenas para simulação genérica.

### Corrigido

- Corrigido desalinhamento anterior entre a documentação e a funcionalidade de montagem por blocos.
- Corrigido nome da escala administrativa, se aplicável.

### Testes

- Adicionados testes para os modelos predefinidos.
- Adicionados testes para validar a escala real de 24 dias.
- Testado se a escala real possui exatamente 24 dias.
- Testado se a escala real mantém a ordem correta dos turnos.
- Testado se a escala real possui:
  - 6 dias de Tarde;
  - 6 dias de Noite;
  - 6 dias de Manhã;
  - 6 dias de Folga.
- Mantidos os testes existentes de cálculo, armazenamento, validação e turno rotativo.

### Observação

Esta versão marca uma mudança importante no projeto: além de permitir criar escalas personalizadas, o sistema agora oferece modelos prontos para uso. Isso torna a aplicação mais prática para o usuário final e prepara a base para futuras melhorias, como refatoração com orientação a objetos, banco de dados e interface mais completa.

## [0.6.2] - Correção da montagem por blocos

### Adicionado

* Adicionada função pura para montar sequência de turnos por blocos.
* Adicionados testes automatizados para validar a montagem de sequência por blocos.
* Integrada a montagem por blocos ao menu principal da aplicação.
* Adicionada opção para o usuário escolher entre:

  * digitar a sequência manualmente;
  * montar a sequência por blocos.

### Corrigido

* Corrigido desalinhamento entre documentação e implementação da `v0.6.1`.
* A funcionalidade de montagem por blocos, já mencionada no README e no CHANGELOG, passou a estar disponível de fato no fluxo principal da CLI.
* Corrigido o fluxo de criação de turnos rotativos para permitir montar ciclos maiores com mais segurança e menos digitação manual.

### Melhorado

* O cadastro de turnos rotativos ficou mais guiado e prático.
* O usuário agora pode criar sequências como `Tarde x3`, `Noite x3` e `Folga x3` sem digitar cada turno individualmente.
* A base do projeto ficou mais preparada para modelos complexos de escala, como ciclos rotativos de 24 dias.

### Testes

* Adicionados testes para montagem de sequência por blocos.
* Validada montagem correta de sequências com turnos normalizados.
* Validado bloqueio de turnos inválidos dentro dos blocos.
* Validado bloqueio de quantidades inválidas, como zero ou valores negativos.

### Observação

Esta versão foi criada como uma correção complementar da `v0.6.1`. O foco foi garantir que a montagem por blocos estivesse realmente integrada ao sistema antes da evolução para modelos predefinidos na `v0.7.0`.


## [0.6.1] - Refinamento do turno rotativo

### Adicionado

* Adicionada normalização automática dos nomes dos turnos.
* Adicionada validação para bloquear turnos inválidos em escalas rotativas.
* Adicionada montagem de sequência de turno rotativo por blocos.
* Adicionada prévia da sequência antes de aplicar ou salvar uma escala rotativa.
* Adicionada exibição do total de dias do ciclo da sequência rotativa.

### Melhorado

* Entrada de turnos agora aceita variações como `manha`, `MANHA`, `manhã`, `tarde`, `noite` e `folga`, convertendo automaticamente para nomes padronizados.
* Fluxo de criação de turno rotativo ficou mais guiado e menos dependente de digitação manual longa.
* Mensagens de erro ficaram mais claras quando a sequência está vazia ou contém turnos inválidos.
* O usuário agora pode montar ciclos maiores com menos risco de erro, usando blocos como `Tarde x3`, `Noite x3` e `Folga x3`.

### Corrigido

* Evitado salvamento de escalas rotativas com nomes de turnos fora do padrão permitido.
* Reduzido o risco de inconsistência no arquivo JSON causada por turnos digitados com maiúsculas, espaços extras ou ausência de acento.

### Testes

* Adicionados testes para normalização de turnos.
* Adicionados testes para validação de turnos inválidos.
* Mantidos os testes de cálculo, geração, cadastro e edição de escalas rotativas.

### Observação

Esta versão não altera a regra principal de cálculo do turno rotativo. O foco da `v0.6.1` é refinar a experiência de cadastro, melhorar a segurança da entrada de dados e preparar a base para ciclos rotativos mais complexos nas próximas versões.


## [0.6.0] - Suporte inicial a turno rotativo

### Adicionado
- Suporte funcional ao tipo de escala `turno_rotativo`.
- Cálculo de status por sequência de turnos.
- Geração de próximos dias para escalas com turnos rotativos.
- Cadastro de escalas de turno rotativo no CLI.
- Edição de escalas de turno rotativo no CLI.
- Aplicação de escalas rotativas salvas como escala atual.
- Validação para impedir sequência de turnos vazia.
- Testes automatizados para cálculo, geração, cadastro e edição de turno rotativo.

### Alterado
- Menu principal agora permite usar escalas por dias, por horas e por turno rotativo.
- Fluxo de cadastro e edição foi expandido para suportar sequência de turnos.
- Exibição da escala atual agora mostra a sequência do turno rotativo.

### Mantido
- Compatibilidade com escalas por dias.
- Compatibilidade com escalas por horas.
- Suporte à escala 12x36.
- Persistência em JSON.
- Testes automatizados com `pytest`.

### Observação
Esta versão entrega a primeira implementação funcional do turno rotativo. Melhorias de interface, refatoração e recursos avançados podem ser evoluídos em versões futuras.

## [0.5.0] - Escalas por horas e suporte inicial ao 12x36

### Adicionado
- Suporte ao tipo de escala `ciclo_horas`.
- Cálculo real de status para escalas por horas.
- Suporte inicial à escala 12x36.
- Geração de próximos períodos para escalas por horas.
- Cadastro, listagem, aplicação, edição e exclusão de escalas por horas no CLI.
- Leitura de data e hora no formato `dd/mm/aaaa hh:mm`.
- Novos testes para cálculo, períodos e armazenamento de escalas por horas.

### Alterado
- Menu do CLI adaptado para trabalhar com escalas por dias e por horas.
- Exibição de escalas salvas agora mostra o tipo da escala.
- Fluxo principal do CLI preparado para múltiplos tipos de escala.

### Mantido
- Compatibilidade com escalas antigas por dias.
- Migração automática de escalas antigas sem campo `tipo`.

## [v0.4.0] - Preparação para múltiplos tipos de escala

### Adicionado
- Adicionado campo `tipo` nas escalas salvas.
- Criado suporte inicial para tipos de escala:
  - `ciclo_dias`
  - `ciclo_horas`
  - `turno_rotativo`
- Criado módulo `tipos_escala.py`.
- Adicionada validação de tipos de escala suportados.
- Adicionados nomes amigáveis para os tipos de escala.
- Criado motor inicial de cálculo por tipo de escala.
- Criadas funções para cálculo e geração de próximos dias usando uma escala completa.

### Alterado
- A `main.py` passou a trabalhar com `escala_atual` como dicionário.
- A exibição de escalas salvas passou a mostrar o tipo da escala.
- O carregamento de escalas antigas agora normaliza automaticamente o campo `tipo`.
- O sistema agora migra escalas antigas sem `tipo` no arquivo JSON.

### Testes
- Reorganizados testes por responsabilidade.
- Criado arquivo de testes para tipos de escala.
- Adicionados testes para migração de escalas antigas.
- Adicionados testes para validação de tipos.
- Adicionados testes para o motor de cálculo por tipo.

### Observação
Esta versão prepara a base para futuras escalas avançadas, como `12x36`, ciclos por hora e turnos rotativos.

## [v0.3.0] - CRUD completo de escalas salvas

### Adicionado
- Opção para editar escalas salvas.
- Opção para excluir escalas salvas.
- Confirmação antes de editar uma escala.
- Confirmação antes de excluir uma escala.
- Função `editar_escala()` no módulo de armazenamento.
- Função `remover_escala()` no módulo de armazenamento.
- Função `confirmar_acao()` para centralizar confirmações do usuário.

### Melhorado
- Menu principal atualizado com novas opções.
- Fluxo de edição mais claro, exibindo os dados atuais antes da alteração.
- Separação de responsabilidades entre menu, validações e armazenamento.

### Testes
- Testes para remoção de escalas.
- Testes para edição de escalas.
- Validação de índice inválido.
- Validação de nome duplicado.
- Validação de configuração duplicada.

## [v0.2.0] - Escalas favoritas com persistência em JSON

### Adicionado

- Pasta `data/` para armazenar dados do projeto.
- Arquivo `data/escalas.json` para salvar escalas favoritas.
- Módulo `armazenamento.py` para carregar e salvar escalas em JSON.
- Função para listar escalas salvas.
- Opção no menu para visualizar escalas cadastradas.
- Opção para aplicar uma escala salva como escala atual.
- Opção para cadastrar novas escalas pelo terminal.
- Validação para impedir cadastro de escalas com nome duplicado.
- Validação para impedir cadastro de escalas com mesma configuração de dias trabalhados e dias de folga.
- Testes automatizados para leitura, salvamento e cadastro de escalas.

### Melhorado

- O projeto deixou de depender apenas de valores fixos no código.
- A escala atual agora pode ser alterada usando configurações previamente salvas.
- A estrutura do projeto ficou mais próxima de um sistema real com persistência de dados.

### Testado

- Carregamento de escalas salvas.
- Salvamento de escalas em JSON.
- Cadastro de nova escala.
- Bloqueio de nome duplicado.
- Bloqueio de configuração duplicada.
