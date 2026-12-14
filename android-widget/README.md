# Escalou Android · beta local

O aplicativo empacota o calendário pessoal do Escalou com Capacitor e
reaproveita os dois widgets Android. O APK de desenvolvimento usa um
identificador com sufixo `.beta`, separado de uma futura instalação de loja.
A versão web não instala o widget e os dados do Chrome não são alterados.

## Compilar e testar

Requisitos: JDK 21, Android SDK 36, Gradle 8.11.1+ e Node/npm.
Dentro de `android-widget/`:

```sh
npm ci
npm test
gradle :app:assembleDebug :app:testDebugUnitTest
```

A beta 0.3 mantém o identificador da 0.2 e atualiza sobre ela quando usa a mesma assinatura de teste.
O SDK deve estar configurado no Android Studio ou em `ANDROID_HOME`.
O APK para teste fica em `app/build/outputs/apk/debug/app-debug.apk`.
O app não usa servidor, não solicita permissão de rede e não requer login.
A consulta guardada no calendário é validada e copiada para armazenamento
privado do widget. Observações não passam pelo canal nativo.

## Teste no Android

1. Instale o APK de teste e abra o Escalou. Guarde uma consulta fictícia 12×36,
   por exemplo com início às 18h.
2. Na tela inicial, toque e segure um espaço vazio e abra **Widgets**.
   **Escalou compacto** mostra hoje e os próximos 2 dias; **Escalou ampliado**,
   hoje e os próximos 6. O selo central muda conforme a situação agora.
   **Fim** marca um turno que começou antes e termina naquele dia, sem novo
   turno no mesmo dia. Tocar no widget abre o calendário.
3. Com modo avião, mude a consulta, confirme e volte à tela inicial. Confira
   se o widget mudou sem arquivo. Remova a consulta e confirme **Sem escala**.
4. Reabra o app e repita após reiniciar o aparelho. Confira a transição
   atravessando meia-noite, mudança de fuso e economia de bateria. O Android
   pode atrasar atualizações em segundo plano.
5. Com um ajuste manual de status no calendário, o widget mostra
   **Há ajustes manuais** e orienta abrir o app. A beta não mistura ajustes
   pessoais com o ciclo básico. Uma observação sozinha não pausa o widget.

Use dados fictícios. Esta é uma versão de teste, não uma versão da Play Store:
validar no aparelho, revisar o fluxo de importação/exportação no WebView,
política, Data safety e assinatura de produção antes de distribuir.
