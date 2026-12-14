# Atualizações Android pelo Google Play

A edição distribuída pelo Google Play consulta a loja ao abrir ou voltar ao
Escalou. Se a Play oferecer uma atualização compatível, o app exibe um aviso
com **Atualizar pela Google Play** e **Agora não**. O aviso explica que o app
poderá reabrir e dá tempo de salvar uma escala em edição. Depois do aceite no
Escalou, a loja controla confirmação, download, instalação e retomada de uma
atualização iniciada. Recusar não bloqueia o calendário.

O aviso é **dentro do app**, não é uma notificação que o Escalou dispara com
o app fechado. Atualizações automáticas e notificações da loja dependem da
Google Play e das configurações do aparelho. O Escalou não baixa APK próprio,
não tem permissão para instalar outros APKs e não pede para desligar o
Play Protect. A versão debug (`.beta`) permanece offline e sem esse fluxo;
instalar a beta por arquivo não ativa a atualização pelo Google Play.

## Validação e transição em teste privado

1. Defina o identificador estável da edição da loja antes do primeiro envio;
   não use a identidade `.beta` ou a chave debug. Configure o [Play App Signing](https://developer.android.com/studio/publish/app-signing)
   e a chave de upload em local privado. O Gradle sem credenciais apenas
   gera um pacote não assinado; use a assinatura de upload autorizada para a
   Play Console. Nunca envie a chave no chat ou no repositório.
2. Instale a versão base pela [distribuição interna do Google Play](https://developer.android.com/guide/playcore/in-app-updates/test)
   com a conta de teste habilitada. Suba a compilação seguinte com
   `versionCode` maior, mesmo identificador e assinatura de distribuição
   compatível. No Compartilhamento interno de apps, abra o link da versão
   mais nova, mas não a instale pela página: volte e abra o Escalou para testar.
3. Use dados fictícios e confirme: consulta sem atualização, aviso, **Agora
   não**, cancelamento na loja, atualização aceita, reabertura e preservação
   da escala e do widget **entre duas versões da edição Play**. Inclua falta
   de rede e app colocado em segundo plano durante a atualização.
4. A edição Play é outra instalação em relação ao APK debug atual. Não
   desinstale a beta para testar. Confira a exportação e o que o backup cobre
   (a consulta ativa pode precisar ser configurada novamente), e valide a
   importação na edição Play antes de remover qualquer versão antiga. O widget
   é adicionado para a instalação nova.

Compilação técnica: `gradle :app:compileReleaseJavaWithJavac`. Para
preparar o AAB, depois da revisão de privacidade, ficha e assinatura:
`:app:bundleRelease` com a configuração de assinatura de upload aprovada.
A compilação não substitui o teste real do Google Play descrito acima.
