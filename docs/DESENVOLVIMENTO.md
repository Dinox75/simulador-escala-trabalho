# Desenvolvimento do Escalou

A branch `main` é a fonte oficial. O GitHub Pages publica `docs/`; mantenha os caminhos do app, escopo e identificador da PWA ao reorganizar o repositório.

## Abrir localmente

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Abra `http://127.0.0.1:8080/demo/simulador.html?browserOnly` para reproduzir o modo público. O site publicado não usa a API local. Para usar terminal ou API:

```sh
python -m venv .venv
# Linux/macOS: source .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python main.py
```

Inicie a API opcional em outro terminal com `uvicorn api.app:app --host 127.0.0.1 --port 8000`, então acesse o simulador sem `?browserOnly`. A API não possui autenticação para uso compartilhado: não a exponha na rede ou na internet. Veja [endpoints](API.md) e [schema SQL](../database/).

## Testes e manutenção

```sh
python -m pytest -q
node --test tests/js/*.test.mjs tests/browser/runtime-mode.test.cjs
```

Os testes de navegador ficam em [tests/browser](../tests/browser/). Para `pwa-smoke.py`, indique um executável do Chrome em `SIMULADOR_BROWSER`, se necessário. Use perfis e dados fictícios. O teste amplo em Linux/Chromium pode parar na etapa de toque do calendário de 7 dias; os testes focados não substituem esse roteiro.

Antes de integrar um PR, verifique formas de uso com toque e teclado, consultas em modo navegador, atualização offline, e preservação das chaves de dados. Se alterar arquivos do pacote offline, inclua novos recursos em `docs/demo/sw.js` e revise `CACHE_NAME`.

## Leitura adicional

- [Inventário de dados e evolução](DADOS-E-EVOLUCAO.md)
- [Desempenho e PWA](DESEMPENHO-PWA.md)
- [Infraestrutura do piloto](INFRAESTRUTURA-PILOTO.md)
- [Privacidade para futura versão com contas](PRIVACIDADE-CONTAS-PREVISTA.md)
- [Widget Android](../android-widget/README.md)
