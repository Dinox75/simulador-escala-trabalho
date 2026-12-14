# Remediação e validação do Escalou

A branch `testa` é a candidata. A `main` e a `backup/estavel` não mudam até a validação da versão. Não ampliar a beta com base somente em testes de unidade.

## Entrega desta rodada

- Backup v3 de cadastros, referências, escala em uso, data conhecida e ajustes. Importação validada com prévia de substituição e reversão das gravações se o armazenamento falhar. V1/v2 continuam aceitos; não incluem escala em uso nem ajustes.
- Seletor nativo de destino do Android. Nenhuma permissão ampla de armazenamento, sincronização ou upload foi adicionada. O usuário pode escolher um destino externo; o rascunho, as preferências e a conta não são exportados.
- Widget recebe apenas datas de alterações de status. Alterações fora da janela de 3 ou 7 dias não escondem a previsão. Se houver uma mudança dentro da janela, o widget aponta para o app, em vez de deduzir horários a partir de um ajuste sem hora.
- Fotos carregadas sob demanda não impedem a instalação offline do núcleo do calendário. Aviso de dados da beta no site.
- Teste do backup em dois perfis Chromium e suíte JS na CI, incluindo `testa`.

## Antes de promover

1. Atualizar em cima da beta anterior com o mesmo assinante, sem desinstalar. Em um Android real, exportar pelo seletor, cancelar uma exportação, restaurar em uma instalação de teste vazia e conferir o resultado em modo avião. Verificar o widget com ajustes em ontem, hoje e depois da janela, inclusive na virada da meia-noite e com economia de bateria. Validar Android 8/9 com WebView suportado e uma versão Android atual. Em Safari/iPhone, testar salvamento e importação no seletor.
2. Confirmar a CI e publicar somente após passar as verificações de regressão. O backup é local: não prometer recuperação sem um arquivo exportado. Prever migração explícita antes de trocar o identificador do app na Play Store.
3. Na beta, exibir aviso também no formulário, acordar prazo de retenção e procedimento de exclusão, revisar envios e registros do OTP. Não relaxar a lista de e-mails aprovados nem o bucket privado. Documentar e revisar scripts de aprovação e expiração antes de ampliar a beta.
4. Antes de criar contas corporativas reais: manter FastAPI local; separar organizações e perfis por turma no servidor; implementar paginação, pool e gravações transacionais com concorrência controlada; validar isolamento, desligamento de colaboradores, restauração e capacidade contra uma base fictícia. O calendário pessoal continua independente.

## Rodar localmente

- `pytest -q`: testes Python; integrações externas dependem do ambiente.
- `node --test tests/js/*.test.* android-widget/test/*.test.mjs`: calendário, backup e ponte com Android.
- `python tests/browser/backup-v3-smoke.py`: requer Playwright e Chromium.
- No projeto Android, `gradle :app:testBetaUnitTest`. Para gerar APK de atualização privada, usar a mesma chave da beta anterior em um ambiente autorizado, sem colocar a chave no repositório.
