# Dados, privacidade e próximos passos

Estado examinado em 24/10/2026. Esta nota complementa a [Política de Privacidade](demo/privacidade.html), os [Termos de Uso](demo/termos.html), a [matriz prevista para contas](PRIVACIDADE-CONTAS-PREVISTA.md) e o [estudo de infraestrutura](INFRAESTRUTURA-PILOTO.md).

## Fluxos atuais

| Superfície | Entrada e persistência | Saída e exclusão |
| --- | --- | --- |
| Demo pública no GitHub Pages | Escalas locais em `localStorage` sob `simulador_escala_demo_v014_local`; chaves anteriores são lidas para preservar cadastros. Referências fixas confirmadas, consulta ativa, tema e preferência de calendário 3/7/mês usam chaves próprias. A consulta histórica escolhida não é substituída ao voltar ao app. | Simulador, comparador e relatório calculam no navegador. Excluir uma escala invalida a consulta ativa que dependa dela. Há controle para remover a consulta guardada sem apagar a escala. Nenhuma chamada à API local na origem pública. |
| PWA offline | Service worker guarda HTML, CSS, JS, ícones, manifesto e outros recursos estáticos. Não intercepta respostas da API. | Atualização substitui o cache de código, sem limpar `localStorage`. Limpar os dados do site pelo navegador pode apagar escalas e consulta. |
| Backup web | `backup-core.js` valida backups v1/v2/v3 até 512 KB e 200 escalas, com limites por tipo. v2 guarda escalas locais e referências confirmadas. v3 inclui também a escala em uso, ajustes e anotações por dia. Importação mostra prévia, trata consulta ativa incompatível e pede confirmação antes de substituir. | O arquivo baixado fica onde a pessoa o salvar. Backup **não inclui consulta ativa, preferência de calendário, tema nem catálogo da API local**. Arquivo inválido não substitui cadastros. |
| API local e terminal | FastAPI para uso local controlado; JSON é padrão e PostgreSQL é opcional por configuração. Não há autenticação nem isolamento por usuário. Referências pessoais continuam no navegador. | Dados separados dos do navegador. Não expor operações de escrita na internet. |
| Widget Android experimental | Importa manualmente backup v1 via seletor do sistema; valida a seleção e exige data/hora de início explícitas. A seleção ativa vai para arquivo privado em `noBackupFilesDir`. | Para transferir cadastros, exporte a opção **JSON v1 para widget**. O widget não lê automaticamente a PWA, não usa rede e não sincroniza. |
| Hospedagem e contato | GitHub Pages recebe solicitações e [registra IP para segurança](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). E-mail de contato é processado pelos provedores usados pelas partes. | O projeto não tem analytics próprio, anúncio, conta, push, chat ou coleta de localização. Consulte a [declaração do GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). |

Nomes de escalas podem conter dados pessoais se a própria pessoa os inserir. Oriente participantes a usar nomes fictícios. Backups e planilhas exportados podem sair do dispositivo por decisão de quem os compartilha. Uma captura publicada do app foi produzida com dados fictícios em perfil temporário.

## Evolução prevista, sem servidor nesta etapa

| Etapa | Dependências e risco principal |
| --- | --- |
| Testar PWA/widget | Aparelhos pessoais, mesmo caso de cálculo entre plataformas, fuso/relógio, bateria e restauração de backup. O widget nativo não é instalado pelo GitHub Pages. |
| Contas e sincronização | Identidade, autenticação e autorização por usuário/equipe, migração consentida, criptografia, retenção, exportação/exclusão, logs sem conteúdo de escala e resposta a incidentes. A API atual não pode receber escrita pública como está. |
| Avisos e push | Contas e dispositivos vinculados, publicação de escala com histórico, destinatários autorizados, opt-in, revogação, regras de retenção e tratamento de abuso. |
| Distribuição Android | Build assinado, testes em aparelhos reais, política no app, formulário de dados da loja coerente com o APK e revisão das permissões. |

Um eventual domínio próprio cria outra origem para `localStorage` e service worker: a instalação atual e as escalas **não migram automaticamente**. Antes de mudar a URL, oferecer backup/restauração ou importação consentida para conta, testar com usuários e manter a origem antiga durante a transição.

### Antes de uma possível publicação na Play Store

- Hospedar política de privacidade pública e fiel ao APK; vinculá-la no app e na loja.
- Revisar permissões, bibliotecas e qualquer fluxo externo antes de responder ao formulário de segurança dos dados; não reutilizar automaticamente a declaração desta PWA.
- Testar exclusão, backup, acessibilidade, atualização e diferenças entre versões do Android; completar assinatura e requisitos atuais da conta de desenvolvedor.

Fontes: [política do Google Play](https://support.google.com/googleplay/android-developer/answer/10144311), [segurança dos dados](https://support.google.com/googleplay/android-developer/answer/10787469) e [widgets Android](https://developer.android.com/develop/ui/views/appwidgets/advanced).
