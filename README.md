<p align="center">
  <a href="https://dinox75.github.io/simulador-escala-trabalho/">
    <img src="assets/banner.png" alt="Escalou, simulador de escala de trabalho" width="100%">
  </a>
</p>

<h1 align="center">Escalou</h1>

<p align="center"><strong>Hoje é trabalho ou folga? Descubra sem refazer as contas da sua escala.</strong></p>

<p align="center">
  <a href="https://dinox75.github.io/simulador-escala-trabalho/"><strong>Abrir o Escalou</strong></a>
  · <a href="https://dinox75.github.io/simulador-escala-trabalho/demo/simulador.html#configurar">Montar minha escala</a>
  · <a href="https://dinox75.github.io/simulador-escala-trabalho/demo/ajuda.html">Ajuda</a>
</p>

## Para quem vai usar

1. Na capa, escolha **Testar com exemplo** para conhecer o calendário sem salvar nada.
2. Para montar a sua escala, informe o **início real do ciclo**. No 12×36, informe também o horário.
3. Veja o turno, a próxima mudança e o calendário de **3 dias, 7 dias ou mês**.

O app funciona no navegador, sem conta. As escalas pessoais ficam neste dispositivo e não sincronizam entre aparelhos. Depois de carregar o app online, as telas instaladas podem voltar a abrir sem conexão. Em **Mais**, você encontra ajuda, diagnóstico opcional e backup local das escalas e referências. O backup v2 **não inclui anotações nem ajustes manuais do calendário**.

O calendário é um simulador pessoal, não um registro oficial do empregador. Confira divergências com a escala publicada pela empresa.

## Para quem vai explorar o código

| Onde | O que tem |
| --- | --- |
| `docs/` | Site publicado no GitHub Pages; o app instalável fica em `docs/demo/`. |
| `api/`, `services/`, `repositories/` | API FastAPI de uso local, regras e persistência em JSON ou PostgreSQL. |
| `models/`, `config/`, `database/`, `data/` | Modelos, configuração e arquivos de exemplo/persistência. |
| `android-widget/` | Protótipo Android separado, sem APK publicado. |
| `tests/`, `tools/` | Testes e ferramentas de manutenção. |
| `main.py` e módulos Python da raiz | Entrada do terminal e módulos usados pelo projeto. |

- [Rodar e testar](docs/DESENVOLVIMENTO.md) · [Arquitetura e qualidade](docs/ARQUITETURA-E-QUALIDADE.md) · [API local](docs/API.md)
- [Dados e privacidade](docs/DADOS-E-EVOLUCAO.md) · [Termos de uso](https://dinox75.github.io/simulador-escala-trabalho/demo/termos.html) · [Privacidade](https://dinox75.github.io/simulador-escala-trabalho/demo/privacidade.html)
- [Histórico de versões](CHANGELOG.md) · [Visão de produto](docs/visao_produto.md) · [Licença](LICENSE)

**Mantido por [Vinicius Lima](https://github.com/Dinox75).** Código público para consulta, sob licença proprietária de uso não comercial. O app pessoal público não oferece contas ou equipes; o piloto empresarial é separado.
