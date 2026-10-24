# Dados da futura versão com contas — planejamento, não coleta ativa

24/10/2026. **Nenhuma linha desta matriz descreve coleta já ativada na PWA pública.** Hoje, escalas, referências e consulta guardada ficam no navegador; a API local não tem autenticação nem isolamento de usuários. A [política atual](demo/privacidade.html) descreve a versão existente. Antes de lançar contas, é necessária revisão jurídica e de segurança, inclusive bases legais, contratos com fornecedores, direitos dos titulares e prazos de retenção.

| Dado previsto | Finalidade e necessidade | Local proposto | Acesso proposto | Retenção proposta | Exportação e exclusão | Fornecedores potenciais |
| --- | --- | --- | --- | --- | --- | --- |
| Identificador de conta e e-mail verificado | Entrada, recuperação e aviso essencial; e-mail necessário somente se escolhido como identificador | Autenticação e banco na região escolhida | Titular e serviços de autenticação; suporte somente com justificativa registrada | Durante a conta; rotina definida após revisão legal | Exportar perfil; excluir conta e sessões com confirmação | Provedor de autenticação, e-mail transacional |
| Escala pessoal, configuração e referência de início | Sincronização optativa entre dispositivos | PostgreSQL com proprietário explícito | Titular; equipe somente após publicação deliberada | Durante a conta ou até exclusão; backup com prazo definido | Exportar em formato portável e excluir, incluindo vínculos | Provedor de banco e backup |
| Vínculo de equipe, papel e escala publicada | Permitir a líder publicar planejamento e integrante consultar apenas o autorizado | PostgreSQL, sempre associado a `team_id` | Líder para publicação; integrante só da própria equipe | Durante vínculo, com histórico mínimo auditável a definir | Exportar vínculos; remover acesso e histórico segundo regra documentada | Hospedagem de API e banco |
| Histórico de publicação e alterações | Auditoria de quem alterou uma escala compartilhada | Tabela de eventos no banco | Líder autorizado e operação restrita | Prazo curto a definir antes do piloto | Exportação e exclusão conforme política final | Banco e backup |
| Mensagem operacional de equipe | Comunicar trocas e avisos realmente necessários | Banco, se o recurso for aprovado | Remetente e destinatários da equipe | Prazo curto configurável, a definir | Exportar e apagar conforme papel e regra final | Banco, eventual serviço de entrega |
| Token de push por dispositivo (opcional) | Entregar aviso escolhido pelo usuário | Banco separado por dispositivo | Serviço de entrega; usuário controla autorização no navegador | Até revogação, expiração ou exclusão da conta | Revogar token sem excluir a escala | Navegador/push e eventual provedor |
| Logs de segurança e operação | Investigar falhas e abuso sem guardar conteúdo de escalas | Hospedagem de API, com acesso restrito | Operação autorizada | Prazo mínimo a definir e documentar | Política própria de acesso e expurgo | Hospedagem e monitoramento |

## Transição de dados locais para uma conta

1. A pessoa vê um inventário local: número de escalas, referências e possível consulta guardada. Nenhum envio acontece ao instalar a PWA ou apenas ao entrar numa conta.
2. A interface mostra prévia do destino, possíveis duplicatas e a diferença entre escala pessoal e escala publicada em equipe. A escolha de importar é explícita e separada da criação de conta.
3. A API autenticada valida dados, limites e propriedade; a importação é transacional e idempotente. Erros não apagam o backup local. O navegador recebe recibo com IDs e resultado, e só então pode oferecer limpeza local opcional.
4. Comparador e relatório continuam funcionando sem conta. A pessoa pode recusar sincronização e manter os dados no dispositivo.

## Limites de acesso previstos

- Toda consulta, alteração e assinatura de eventos deve verificar identidade, equipe e papel no servidor. IDs fornecidos pelo navegador não são prova de autorização. Testar isolamento entre equipes e contra acesso horizontal antes de qualquer API pública.
- Líder prepara e publica uma versão da escala; integrantes veem apenas versões publicadas e suas próprias informações. Histórico registra autor e momento da publicação. Alteração rascunho não muda silenciosamente o calendário já publicado.
- Convite, saída de equipe, remoção de integrante e exclusão de conta exigem fluxo de revogação de acesso, retenção mínima e comunicação clara. A exclusão do banco principal e das cópias de segurança precisa de prazo documentado e teste de restauração.
- Mensagens operacionais e push são etapas posteriores; exigem preferências, controle de destinatários, moderação/abuso e revogação. Nada disso está ativo nesta entrega.

## Origem e domínio

Um futuro domínio próprio pode manter o site estático no GitHub Pages com HTTPS e a API autenticada em subdomínio, por exemplo `api.exemplo.br`. Configurar CORS não substitui autenticação. Só publicar após domínio, nome e desenho de segurança aprovados.

`dinox75.github.io` e um domínio novo são **origens diferentes**. `localStorage`, service worker e instalação da PWA não migram automaticamente. Antes de mudar a URL, oferecer backup v2 ou importação voluntária para conta, testar restauração e avisar pessoas com a PWA instalada. Preservar o endereço atual durante o período de transição. Não há compra ou configuração de domínio nesta etapa.
