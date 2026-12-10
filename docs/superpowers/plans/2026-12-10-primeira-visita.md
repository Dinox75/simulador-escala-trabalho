# Primeira visita Implementation Plan

> **For agentic workers:** Use the execution-plan workflow. Keep each change testable before proceeding.

**Goal:** visitante novo consegue entender o exemplo e consultar uma escala própria sem instruções externas.
**Architecture:** capa estática e exemplo progressivo usando o núcleo de calendário existente. O simulador mantém o formulário original como fonte dos dados e ganha uma consulta posterior no painel de resultado.
**Tech Stack:** HTML, CSS, JavaScript sem dependências novas.
**Spec:** docs/superpowers/specs/2026-12-10-primeira-visita-design.md

- Atualizar hierarquia e exemplo em docs/index.html. Testar os estados de cada ciclo e o modo sem script.
- Implementar seleção de dias em docs/assets/exemplo-escala.js e acabamento em docs/assets/exemplo-escala.css. Testar toque, teclado, dimensões e preferência por menos movimento.
- Simplificar configuração guiada em docs/demo/{simulador.html,script.js,experience.css}. Testar entrada via capa, resultado, consulta de outra data, edição e retorno a uma escala salva.
- Atualizar cache da PWA e teste de atualização. Rodar testes de regressão e abrir PR sem merge.
