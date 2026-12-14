<p align="center"><img src="./assets/readme/escalou-orbita.svg" width="100%" alt="Escalou: sua escala de trabalho de relance. Web offline, Android e widget."></p>
<h1 align="center">Escalou</h1>
<p align="center"><strong>Hoje eu trabalho, folgo ou entro em qual turno?</strong><br>Organize sua escala, confira os próximos dias e descubra a próxima folga sem refazer a conta.</p>
<p align="center">
  <a href="https://dinox75.github.io/simulador-escala-trabalho/"><img alt="Visitar o site oficial do Escalou" src="https://img.shields.io/badge/VISITAR_ESCALOU-SITE_OFICIAL-9F7AEA?style=for-the-badge&amp;labelColor=1C1A35"></a>
  <a href="https://dinox75.github.io/simulador-escala-trabalho/#baixar"><img alt="Conhecer a beta fechada Android" src="https://img.shields.io/badge/ANDROID-BETA_FECHADA-75CFA9?style=for-the-badge&amp;labelColor=1C1A35"></a>
  <a href="./CHANGELOG.md"><img alt="Consultar evolução e versões" src="https://img.shields.io/badge/VER_A-EVOLU%C3%87%C3%83O-FFCB92?style=for-the-badge&amp;labelColor=1C1A35"></a>
</p>
<p align="center"><img alt="Configure o ciclo, confira o turno e descubra a folga" src="https://readme-typing-svg.demolab.com?font=Fira+Code&amp;weight=600&amp;size=17&amp;duration=2600&amp;pause=1200&amp;color=9874D5&amp;center=true&amp;vCenter=true&amp;width=650&amp;lines=Configure+o+ciclo;Confira+o+turno;Descubra+a+pr%C3%B3xima+folga"></p>
<p align="center"><a href="#comece-por-aqui">Começar</a> · <a href="#o-que-está-disponível">Versões</a> · <a href="#evolução-do-projeto">Evolução</a> · <a href="#como-é-construído">Arquitetura</a> · <a href="#pirâmide-de-qualidade">Testes</a> · <a href="#desenvolvimento-local">Executar</a> · <a href="./docs-dev/GUIA-TECNICO.md">Guia completo</a></p>

---

## Comece por aqui

1. Abra o [calendário no navegador](https://dinox75.github.io/simulador-escala-trabalho/demo/simulador.html#configurar). Não precisa instalar Python nem criar conta.
2. Escolha **5×2**, **12×36** ou **turno rotativo**. Informe uma data que você conhece. Para o rotativo, confirme também a posição do dia na sequência.
3. Confira dois dias conhecidos e salve a escala. Depois, consulte as vistas de **3 dias**, **Semana (segunda a domingo)** e **Mês**.

| Tipo | Exemplo | Como o calendário interpreta |
| --- | --- | --- |
| **Ciclo por dias** | 5×2, 6×3, 4×2 | Repete dias de trabalho e folga a partir da referência. |
| **Ciclo por horas** | 12×36, das 18h às 6h | Mostra os períodos de cada dia, inclusive na virada da meia-noite. |
| **Turno rotativo** | Manhã → Tarde → Noite → Folga | Repete as posições. Duas manhãs seguidas são duas posições diferentes. |

O calendário pessoal também tem ajustes e observações por dia, comparação de escalas e relatórios. Um ajuste pontual não reescreve o ciclo. Datas antes da referência são projeções; a escala oficial continua sendo a comunicada pela empresa.

## O que está disponível

| Versão | O que você encontra | Acesso |
| --- | --- | --- |
| **Escalou Individual · Web/PWA** | Calendário pessoal, escalas salvas, comparação e relatório. Pode funcionar offline após o carregamento inicial. | [Site oficial](https://dinox75.github.io/simulador-escala-trabalho/) |
| **Escalou Individual · Android** | App com calendário offline e widget nativo na tela inicial. | [Beta fechada](https://dinox75.github.io/simulador-escala-trabalho/#baixar), fora da Play Store. O download exige aprovação e confirmação por e-mail. |
| **Escalou Empresas** | Piloto separado para publicar escalas por turma e vincular colaboradores. | Em validação privada; não disponível no calendário público. |
| **Simulador técnico · CLI/API** | Regras em Python, terminal, FastAPI e persistência JSON ou PostgreSQL. | [Execução local](#desenvolvimento-local), separada do serviço de acesso à beta. |

### Dados, backup e Android

A agenda pessoal é local. A inscrição, o e-mail, a confirmação e o download da beta são um fluxo separado. Entrar na beta não sincroniza os turnos.

- **Site/PWA:** backup v3 com escala em uso, referências, ajustes e anotações. A importação aceita v1/v2/v3. Para a beta pública Android antiga, exporte o v2 (somente escalas salvas e referências).
- **Beta Android liberada:** calendário e widget com a versão distribuída no site.
- **Em validação privada (0.6.1 a 0.6.3):** backup v3 da escala em uso, referência, ajustes e anotações; calendário móvel revisto; cenas por turno e transições de menu no APK. Essas versões privadas **não** substituem a distribuída pelo site.
- **Antes de trocar de aparelho, limpar dados ou desinstalar:** exporte um backup. Os formatos antigos não levam todos os dados do calendário.

[Privacidade](docs/demo/privacidade.html) · [Termos](docs/demo/termos.html) · [Inventário de dados](docs/DADOS-E-EVOLUCAO.md) · [Créditos das fotos](docs/demo/credits/fotos.html)

## Evolução do projeto

```mermaid
timeline
    title Do terminal ao calendário no bolso
    Motor inicial : v0.1 · primeira simulação 6×3 : v0.3 · escalas em JSON
    Novos ciclos : v0.5 · plantões por horas : v0.7 · turnos rotativos
    Engenharia : v0.8–v0.9 · POO, serviços, repositórios e PostgreSQL : v0.10–v0.13 · demo, FastAPI e CRUD
    Web offline : v0.14 · calendário público sem backend : PWA, calendário salvo e ajustes locais
    Android fechado : Beta 0.6.0 · calendário e widget : 0.6.1–0.6.3 · portabilidade e design em validação privada
```

A numeração do motor/web e a do APK são independentes. O [changelog](CHANGELOG.md) registra a evolução; o [guia técnico](docs-dev/GUIA-TECNICO.md) reúne os diagramas de POO, as versões anteriores, o schema PostgreSQL e os exemplos completos.

## Como é construído

```mermaid
flowchart LR
    subgraph Produto["Escalou Individual"]
      Web["Web / PWA"] --> Calendario["Calendário JavaScript local"]
      APK["Android / Capacitor"] --> Calendario
      Calendario --> Dados["Escalas e preferências locais"]
      Calendario --> Backup["Exportação e importação"]
      APK --> Widget["Widget nativo Android"]
    end
    subgraph Ferramentas["Desenvolvimento local"]
      CLI["CLI Python"] --> Service["Serviços"]
      API["FastAPI local"] --> Service
      Service --> Models["Modelos e regras"]
      Service --> Repo["Interface de repositório"]
      Repo --> JSON["JSON"]
      Repo --> PG["PostgreSQL opcional"]
    end
    Beta["Inscrição e confirmação de acesso à beta"] --> Download["Download privado"]
    Download --> APK
```

O calendário da web e do APK calcula em JavaScript. A CLI e a API local usam o motor Python. A versão pública não depende da API local, que não foi projetada para multiusuário nem para hospedagem pública.

| Caminho | Responsabilidade |
| --- | --- |
| [docs/demo/](docs/demo/) | PWA, calendário, backup e interface. |
| [android-widget/](android-widget/) | Empacotamento Android, widget e integração. |
| [api/](api/), [models/](models/), [services/](services/) | Endpoints, tipos de escala e regras do motor local. |
| [repositories/](repositories/), [database/](database/) | Contratos de armazenamento e implementação JSON/PostgreSQL. |
| [tests/](tests/) | Testes do motor, API, armazenamento e interface. |

## Pirâmide de qualidade

<p align="center"><img src="./assets/readme/piramide-de-qualidade.svg" width="740" alt="Pirâmide: cálculos e regras na base; integração e dados no meio; jornadas reais no topo."></p>

- **Base:** ciclos de dias e horas, turnos repetidos, avanço de mês e virada da meia-noite.
- **Meio:** integração FastAPI, repositórios, validação de backups e ponte entre calendário e widget.
- **Topo:** restaurar o backup em outro perfil e reabrir sem internet, operar em tela estreita e verificar o APK no aparelho. Os testes de software não substituem a última etapa.

[Execuções no GitHub Actions](https://github.com/Dinox75/simulador-escala-trabalho/actions) · [Testes do Android](android-widget/) · [Testes do motor e do PostgreSQL](docs-dev/GUIA-TECNICO.md#-testes-automatizados)

## Desenvolvimento local

<details open>
<summary><strong>Web/PWA, sem banco</strong></summary>

```bash
python -m http.server 8080 --directory docs
```

Abra `http://localhost:8080/demo/simulador.html?browserOnly` para usar o calendário sem API.

</details>

<details>
<summary><strong>Python, CLI, FastAPI e testes</strong></summary>

```bash
python -m venv .venv
# Ative o ambiente virtual do seu sistema antes de instalar.
python -m pip install -r requirements.txt
python main.py
```

Para a API local:

```bash
python -m uvicorn api.app:app --host 127.0.0.1 --port 8000
```

Para os testes:

```bash
python -m pip install pytest
python -m pytest
node --test tests/js/*.test.* android-widget/test/*.test.mjs
```

Os testes de integração com PostgreSQL precisam de um banco dedicado. Veja a [documentação da API](docs/API.md), o [schema](docs-dev/GUIA-TECNICO.md#-schema-postgresql) e as [instruções completas de instalação](docs-dev/GUIA-TECNICO.md#-como-executar-o-projeto).

</details>

<details>
<summary><strong>Android e widget</strong></summary>

O [guia de Android](android-widget/README.md) descreve SDK, Gradle, testes e instalação. As [atualizações pela Play](android-widget/ATUALIZACOES-PLAY.md) descrevem a integração prevista, não uma publicação concluída.

</details>

## Próximas etapas

| Frente | Próximo marco |
| --- | --- |
| **Android** | Confirmar em aparelhos reais o backup, o widget, as transições e a compatibilidade com WebViews antigas. |
| **Beta** | Revisar retenção e exclusão dos dados de inscrição antes de ampliar o acesso. |
| **Empresas** | Validar isolamento por organização e turma, publicação por vigência e restauração antes de receber dados reais. |

## Autor e licença

Desenvolvido por **[Vinicius Lima](https://github.com/Dinox75)** · [LinkedIn](https://www.linkedin.com/in/vinicius-limajr/)

[Licença proprietária de uso não comercial](LICENSE).
