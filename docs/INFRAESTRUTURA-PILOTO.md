# Piloto futuro com contas: arquitetura e custos

Pesquisa em páginas oficiais em **24/10/2026**. Os preços são referências observadas, não orçamento contratado; confirme localização, impostos, câmbio, renovação e condições no checkout antes de qualquer decisão. Nenhum serviço foi contratado nesta etapa.

## Ponto de partida e fronteira de segurança

Hoje o site e a PWA são estáticos no GitHub Pages. Escalas pessoais, referência fixa e consulta guardada ficam no navegador. A API FastAPI roda apenas localmente, com JSON por padrão e repository PostgreSQL opcional, **sem autenticação nem isolamento entre pessoas**. Ela não deve ser publicada como API de escrita. O service worker não guarda respostas da API.

Uma versão compartilhada precisa de identidade e sessão, autorização no servidor para cada escala e equipe, migração consentida dos dados locais, banco com chaves de proprietário/equipe, versionamento de escala publicada e trilha de alterações. Avisos em tempo real viriam depois, com canal autenticado e controle de destinatários; push viria por último, com permissão por dispositivo e revogação de token. Chat não está no piloto mínimo.

```text
PWA/site estático (GitHub Pages) ── HTTPS ── API autenticada
       └── dados locais até opção de importar      ├── PostgreSQL (usuários, equipes, escalas)
                                                   ├── fila/outbox de avisos
                                                   └── e-mail transacional / push opt-in futuro
```

O PostgreSQL existente serve como base de persistência, mas seu esquema atual não resolve contas, permissões, concorrência, migrações de esquema, sessões nem auditoria. Esses requisitos precisam de desenho e testes antes de aceitar usuários reais.

## Duas rotas para avaliar

| Rota | Região e recursos observados | Preço publicado e condição | Operação necessária |
| --- | --- | --- | --- |
| Gerenciada: Supabase Pro + API no Cloud Run | Supabase permite escolher região específica AWS **São Paulo `sa-east-1`**. Pro inclui um projeto, 8 GB de disco, 100 mil usuários ativos/mês, 250 GB de saída, backup diário retido por 7 dias e crédito de US$ 10 para uma instância Micro. Cloud Run oferece **São Paulo `southamerica-east1`**, região de preço Tier 2; CPU/memória/requisições/saída variam com uso. | [Supabase](https://supabase.com/pricing) **a partir de US$ 25/mês**, sem conversão fixa em reais; uso excedente e complementos à parte. [Cloud Run](https://cloud.google.com/run/pricing) tem cobrança por uso e cota gratuita, não mensalidade garantida de R$ 0. | API, autenticação/autorizações, limites de gastos, testes de restauração e políticas de acesso ao banco. Confirmar onde backups, logs, e-mail e demais suboperadores residem. |
| Administrada por nós: King Cloud Medium | **4 GB RAM, 2 vCPU, 80 GB**; [King Cloud](https://site.king.host/king-cloud) anuncia infraestrutura no Brasil, mas a página não fixa a cidade desta VM. Confirmar região no pedido. | **R$ 80/mês** publicado ou R$ 0,1191/h; IP público R$ 5/mês; snapshot R$ 0,30/GB/mês; NAT Gateway R$ 30/mês se a topologia exigir. Disco adicional R$ 0,30/GB/mês. | Sistema, firewall, atualizações, PostgreSQL, credenciais, HTTPS, monitoramento, backup fora da VM e resposta a incidentes. |
| Alternativa de VPS própria: Locaweb 4 GB Linux | **4 GB RAM, 2 vCPU, 70 GB SSD**. O [material da Locaweb](https://www.locaweb.com.br/servidor-vps/) indica data centers no Brasil; confirmar cidade e modalidade da instância antes da compra. | **R$ 32,90/mês equivalente apenas no contrato de 24 meses** (R$ 789,60 pelo período se esse valor se mantiver); renovação publicada R$ 63,92/mês; preço de tabela exibido R$ 79,90. O valor avulso efetivamente contratável não está estabelecido nessa página. | Mesmas obrigações da VPS; compromisso longo antes de medir carga e demanda. |

Fontes complementares: [regiões específicas Supabase](https://supabase.com/docs/guides/platform/regions), [regiões e cobrança Cloud Run](https://cloud.google.com/run/pricing), [localização dos data centers KingHost](https://king.host/blog/tutoriais/como-escolher-meu-data-center/) e [servidores brasileiros da Locaweb](https://www.locaweb.com.br/blog/temas/codigo-aberto/vantagens-servidores-virtuais/). A página da Locaweb mostra o preço equivalente de 24 meses e a renovação, mas não prova o custo de uma contratação mensal avulsa. A opção gerenciada tem preço em dólar e pode sofrer câmbio, impostos e cobrança de cartão.

## Simulação de piloto pequeno

**Premissas de planejamento, não medição de capacidade:** 100 pessoas, 10 equipes, até 1.000 consultas autenticadas por dia (~30 mil/mês), 3 mil mensagens operacionais por mês, até 300 e-mails transacionais/mês, sem SMS e sem push; um ambiente de produção. Manter GitHub Pages para o site. Armazenar mensagens por prazo curto a definir; medir tráfego, CPU, memória e tamanho do banco antes de ampliar. Não há teste de carga que confirme essas premissas.

### Base de hospedagem com preço publicado

| Item mensal | VPS King Cloud 4 GB | Gerenciado Supabase + Cloud Run | Condição |
| --- | ---: | ---: | --- |
| Servidor ou plano de banco/autenticação | R$ 80 | a partir de US$ 25 | Supabase Pro inclui os limites acima; a API no Cloud Run é cobrada **à parte por uso**. |
| IP público na VPS | R$ 5 | depende do desenho | NAT King Cloud adiciona R$ 30/mês se a topologia exigir. |
| **Hospedagem base com preço publicado** | **R$ 85/mês** | **a partir de US$ 25/mês + Cloud Run variável** | Ainda não inclui backup externo, operação, envio de mensagens, impostos ou excedentes. |
| Domínio `.br`, hipótese futura | R$ 3,33/mês equivalente | R$ 3,33/mês equivalente | [Registro.br](https://registro.br/dominio): R$ 40/ano. Não foi comprado. |
| Snapshot de 20 GB, exemplo | R$ 6/mês | backup diário de 7 dias incluído no Pro | King Cloud cobra R$ 0,30/GB/mês. Snapshot **não** equivale a backup externo testado. |
| **Soma ilustrativa dos itens acima** | **R$ 94,33/mês equivalente** | **US$ 25/mês + R$ 3,33 + Cloud Run variável** | **Não é custo total, cotação fechada ou teto de gasto.** |

### Itens necessários ou opcionais ainda sem cotação para este projeto

| Item | Situação e motivo de não entrar na soma |
| --- | --- |
| Backup externo e restauração | Armazenamento fora da VM, tráfego, retenção, cópia criptografada e ensaio de restauração dependem do desenho. Obter preço e testar antes de operar dados reais. |
| DNS e HTTPS | [Cloudflare DNS](https://developers.cloudflare.com/dns/faq/) oferece plano gratuito e [Let's Encrypt](https://letsencrypt.org/ca/) emite certificados gratuitos, mas verificar limites, provedor escolhido e tempo de configuração/renovação. |
| E-mail transacional | A hipótese de 300 mensagens/mês cabe nos limites publicados do [Resend Free](https://resend.com/pricing) (3.000/mês, 100/dia), **se o serviço e o domínio forem aprovados**. Plano pago, região de dados, entrega e operação não foram cotados; não reservar R$ 0 como custo garantido. |
| SMS | Não faz parte do piloto mínimo. Se ativado, exige orçamento por destino, rota e volume; a [tabela da AWS](https://aws.amazon.com/end-user-messaging/pricing/) varia por país e operadora. |
| Monitoramento e manutenção humana | Alertas, retenção de logs, plantão, atualizações de segurança, resposta a incidentes e administração do banco não têm preço contratado nem estimativa de horas nesta simulação. |
| Tráfego, impostos, câmbio e excedentes | Cloud Run, Supabase e fornecedores podem cobrar uso adicional. Confirmar no checkout e impor limites de gastos quando houver implantação. |

Para comparar em reais **sem fingir que é cotação cambial**, use uma hipótese contábil de **R$ 5,50/US$**: a parte Supabase Pro equivaleria a R$ 137,50; com domínio, **R$ 140,83 antes de Cloud Run, impostos e demais itens**. A contratação em dólar pode custar mais ou menos. Supabase Free custa US$ 0, mas pausa após uma semana sem atividade e oferece 500 MB de banco/500 MB RAM; não é base confiável para um piloto com contas disponível continuamente. [Fonte](https://supabase.com/pricing).

### Tetos de R$ 100 e R$ 180/mês

| Teto hipotético | King Cloud 4 GB | Supabase Pro + API | Conclusão |
| --- | --- | --- | --- |
| R$ 100 | Margem **teórica de R$ 5,67** após a soma ilustrativa; itens sem cotação podem ultrapassá-la. | A parte fixa já supera o teto sob o câmbio hipotético. | Não é orçamento suficiente demonstrado para serviço contínuo. |
| R$ 180 | Margem **teórica de R$ 85,67** após a soma ilustrativa; ainda é preciso cotar backup externo, alertas, operação e eventual NAT (R$ 30). | Margem **teórica de R$ 39,17** após parte fixa sob o câmbio hipotético, antes de Cloud Run/impostos/saída. | Nenhuma rota inclui o tempo de administração; obter orçamento e limite de gasto antes de contratar. |

Um plano King Cloud Small de 2 GB custa [R$ 40/mês](https://site.king.host/king-cloud) (1 vCPU/60 GB), e Locaweb 2 GB tem [preço equivalente de 24 meses de R$ 21,90/mês](https://www.locaweb.com.br/servidor-vps/). Com API, PostgreSQL, autenticação, proxy, sistema e jobs no mesmo host, 2 GB deixam pouca margem a picos, conexões e manutenção. **4 GB é apenas um ponto de partida para teste de carga**, não garantia de número de usuários. Banco e API no mesmo VPS também concentram falha; recuperação e cópia externa são indispensáveis.

## Recomendação e gatilhos de mudança

Para experimentar autenticação e isolamento com dados fictícios, começar com ambiente gerenciado **isolado e com limite de gastos**, região São Paulo escolhida explicitamente, sem conectar a API pública atual. Isso reduz manutenção de banco no primeiro protótipo, mas exige validar orçamento em reais, região efetiva de todos os serviços, exportação e restauração. Se o teto rígido for R$ 100/mês ou houver exigência de controle completo, testar uma VPS brasileira com 4 GB em ambiente sem dados pessoais, mantendo backup externo e orçamento de operação humana. A oferta Locaweb de 24 meses só faz sentido após piloto que justifique o compromisso.

Trocar de plano se medições indicarem memória/CPU saturadas, latência ruim, gastos variáveis acima do teto por dois ciclos, necessidade de retenção/recuperação maior, requisitos contratuais de residência de dados ou indisponibilidade incompatível com o uso. Antes de lançar contas reais, executar teste de carga, restauração, autorização entre equipes, proteção contra abuso e revisão jurídica/privacidade.

Um domínio próprio futuro poderia servir o site estático pelo GitHub Pages/HTTPS e uma API autenticada em `api.<domínio>`. A mudança de `dinox75.github.io` para outro domínio cria **outra origem**: `localStorage`, service worker e instalação não migram sozinhos. Planejar exportação/importação consentida e avisar participantes antes de qualquer troca de URL; não comprar ou configurar domínio nesta etapa.
