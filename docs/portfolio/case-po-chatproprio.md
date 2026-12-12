# Case de Produto (Product Owner): ChatProprio — Substituindo uma Plataforma Paga por Mensagem por um MVP Proprietário de Atendimento

> **Papel:** Product Owner & Product Builder  
> **Segmento:** Varejo de Eletrodomésticos (rede multi-lojas)  
> **Produto:** ChatProprio — Central de Atendimento & Chatbot de Triagem Omnichannel (WhatsApp e Instagram)  
> **Status:** MVP funcional construído e pronto para validação executiva

---

## 1. Sumário Executivo

Em uma rede varejista de eletrodomésticos com operação multi-lojas e atendimento digital contínuo (~30 clientes/dia), o canal online era operado por uma plataforma de chatbot terceirizada cobrada de forma recorrente e **por mensagem enviada**. Apesar do custo crescente, a operação utilizava apenas uma pequena fração dos recursos contratados: recepcionar clientes vindos do **Instagram** e do **WhatsApp**, fazer uma triagem simples e encaminhar a conversa para um vendedor humano conduzir a venda.

Como Product Owner, identifiquei o desalinhamento entre **modelo de cobrança** e **valor efetivamente capturado**, conduzi o recorte estratégico do problema e liderei a concepção e entrega do **ChatProprio**: um MVP proprietário enxuto, focado exclusivamente na dor comercial, com triagem configurável, fila compartilhada com perfis individuais e um simulador integrado de WhatsApp e Instagram criado especificamente para destravar a validação executiva sem dependências externas.

---

## 2. Contexto & Diagnóstico de Negócio

### Cenário Operacional
- **Operação física:** rede varejista multi-lojas especializada em eletrodomésticos.
- **Equipe comercial:** vendedores distribuídos entre as unidades que precisam acessar conversas com identificação individual.
- **Demanda digital:** média de **~30 atendimentos/dia** (~750 a 900 leads/mês) originados principalmente por anúncios/Direct no **Instagram** e contato direto no **WhatsApp**.

### O Problema Central
A ferramenta contratada é uma plataforma robusta de automação, mas na prática era usada apenas como "porta de entrada" para vendedores humanos iniciarem vendas online. Esse cenário gerava três problemas claros:

1. **Custo desproporcional ao uso real:** a cobrança vinculada ao volume de mensagens enviadas penaliza exatamente conversas consultivas de eletrodomésticos (onde cliente e vendedor trocam várias mensagens para tirar dúvidas de voltagem, dimensões, entrega e parcelamento).
2. **Subutilização de recursos pagos:** pagar por suítes complexas de automação que não fazem parte da rotina da equipe.
3. **Baixa autonomia e visibilidade sob medida:** dependência externa para ajustes simples de fluxo e necessidade de uma experiência mais direta para a equipe comercial.

### Declaração do Problema (*How Might We*)
> *"Como podemos oferecer aos vendedores uma central simples, confiável e proprietária para atender leads do Instagram e WhatsApp — eliminando o custo por mensagem de plataformas terceiras — e provar esse valor rapidamente para a liderança antes de investir em integrações complexas?"*

---

## 3. Personas & Dores Mapeadas

| Persona | Objetivo Principal | Principal Dor Atual | O que o ChatProprio Entrega |
|---|---|---|---|
| **Vendedor** | Pegar leads disponíveis rápido, ver quem é o cliente e fechar a venda sem atrito. | Perder tempo identificando de onde o cliente veio ou duplicar atendimento com colega. | Fila compartilhada com badge de canal (WA/IG), dados do cliente sempre visíveis, botão único **"Assumir"** (sem duplicidade), respostas rápidas e notas internas. |
| **Gestor Comercial** | Acompanhar o volume diário, manter o roteiro do bot atualizado e gerenciar acessos. | Falta de autonomia rápida para editar textos do bot e criar/desativar perfis de vendedores. | Editor visual de mensagens/opções do chatbot, gestão de perfis da equipe e painel gerencial com origem dos leads e vendas fechadas. |
| **Diretoria / Liderança** | Reduzir custo operacional variável sem perder ritmo de vendas online. | Pagar alto por mensagem enviada em ferramenta subutilizada e receio de trocar por algo instável. | MVP funcional demonstrável ao vivo, identidade visual alinhada à marca (vermelho e branco) e arquitetura já pronta para plugar WhatsApp e Instagram oficiais. |

---

## 4. Estratégia de Produto: Disciplina de Corte de Escopo (MVP)

Uma das decisões mais importantes de Product Ownership neste projeto foi **o que NÃO construir no MVP**.

Em uma versão exploratória anterior, o projeto acumulava funcionalidades pesadas de e-commerce completo (vitrine web, catálogo com busca vetorial, checkout PIX, simulador de carnê e importação CSV de ERP). Ao confrontar o escopo com a rotina real do time comercial, ficou claro que essas funcionalidades **não resolviam a dor imediata** e ainda aumentavam o risco de manutenção e a complexidade do pitch.

### Matriz de Despriorização (Cortado vs. Mantido no MVP)

| Funcionalidade | Decisão no MVP | Racional de Produto (PO) |
|---|---|---|
| Triagem automática + Fila compartilhada (WhatsApp & Instagram) | **Mantido (Core)** | 100% alinhado ao fluxo real que gera vendas hoje. |
| Perfis individuais (`Gestor` / `Vendedor`) + status Online/Pausa | **Mantido (Core)** | Essencial para a equipe comercial operar com rastreabilidade. |
| Proteção atômica ao assumir conversa | **Mantido (Core)** | Evita o erro operacional clássico de dois vendedores responderem o mesmo cliente. |
| Editor de mensagens/opções do bot + Painel gerencial | **Mantido (Diferencial)** | Prova autonomia e governança para a liderança. |
| Simulador embutido de WhatsApp e Instagram | **Adicionado (Estratégia de Validação)** | Permite demonstrar o fluxo completo ao vivo na reunião sem travar semanas em aprovação da Meta antes do "sim". |
| Catálogo vetorial, Checkout PIX, Vitrine web e Carnê | **Cortado (Out of Scope)** | A equipe fecha vendas consultivamente no chat e no sistema interno da loja; manter isso inflava custo e tempo sem agregar valor na decisão de compra. |
| LLM / IA Generativa obrigatória na triagem | **Cortado (Out of Scope)** | Fluxo determinístico tem custo zero por mensagem, latência instantânea e zero risco de alucinação sobre preços/estoque. |

---

## 5. Decisões Críticas de PO & Trade-offs

1. **Validação antes de burocracia externa (Simulador vs. Integração Meta ao vivo no Dia 1):**
   - *Trade-off:* conectar contas oficiais da Meta (WhatsApp Cloud API + Instagram Graph API) antes da aprovação executiva exigiria credenciais oficiais, revisão de app e servidor público.
   - *Decisão:* construir os webhooks reais e adaptadores de saída no backend (prontos para ativação via variáveis de ambiente), mas expor um **Simulador de Cliente (WhatsApp/Instagram)** dentro da interface para validar o produto ao vivo primeiro.
2. **Arquitetura pronta para escalar, mas zero-fricção na demonstração:**
   - *Decisão:* backend FastAPI compatível com PostgreSQL em produção, mas rodando em SQLite local com 1 clique (`iniciar_chatproprio.bat`) para que a demonstração funcione até sem internet na sala de reunião.
3. **Aderência cultural e visual (Identidade Vermelho e Branco):**
   - *Decisão:* customizar toda a interface na identidade visual vermelho e branco com estética limpa de SaaS corporativo, reduzindo a distância psicológica entre "protótipo" e "produto oficial".

---

## 6. Fluxo Funcional do MVP

```mermaid
flowchart LR
    A["Cliente envia mensagem<br/>(Instagram DM ou WhatsApp)"] --> B["Chatbot ChatProprio<br/>(Boas-vindas + Opções)"]
    B --> C["Identificação do motivo<br/>e criação da Ficha do Cliente"]
    C --> D["Fila Compartilhada<br/>(Notificação em tempo real)"]
    D --> E["Vendedor disponível clica<br/>em 'Assumir Atendimento'"]
    E --> F["Atendimento humano<br/>(Respostas, Notas, Tags, Transferência)"]
    F --> G["Finalização com Desfecho<br/>(Venda Fechada / Orçamento / etc.)"]
    G --> H["Painel Gerencial<br/>(KPIs por canal e vendedor)"]
```

---

## 7. Backlog do MVP (Épicos & User Stories Priorizadas)

### Épico 1 — Acesso, Perfis & Governança (`Must Have`)
- **US-01:** Como **vendedor**, quero fazer login com meu próprio e-mail e senha e alternar meu status entre *Online* e *Em pausa*, para controlar quando estou disponível para atender.
- **US-02:** Como **gestor**, quero cadastrar novos colaboradores e ativar/desativar perfis, para manter a operação controlada sem depender de suporte externo.

### Épico 2 — Triagem Automática & Fila Omnichannel (`Must Have`)
- **US-03:** Como **cliente (WhatsApp ou Instagram)**, quero receber uma recepção imediata com opções claras do que preciso, para ser direcionado rapidamente a um vendedor.
- **US-04:** Como **vendedor**, quero visualizar a fila compartilhada com badge do canal (WhatsApp/Instagram), nome do cliente e assunto escolhido, para priorizar e assumir novos atendimentos sem conflito com colegas.
  - *Critério de aceite crítico:* se dois vendedores clicarem em "Assumir" simultaneamente, apenas o primeiro recebe a conversa e o segundo recebe aviso de conflito (`HTTP 409`).

### Épico 3 — Atendimento Comercial & CRM Leve (`Must Have`)
- **US-05:** Como **vendedor**, quero visualizar e editar os dados do cliente (nome, telefone, `@instagram`, etiquetas e anotações) ao lado do chat, para manter histórico para toda a equipe.
- **US-06:** Como **vendedor**, quero usar respostas rápidas, registrar notas internas invisíveis ao cliente, transferir para um colega e finalizar registrando o desfecho comercial (*Venda Fechada*, *Orçamento Enviado*, etc.).

### Épico 4 — Autonomia de Bot, Visibilidade & Validação (`Should Have`)
- **US-07:** Como **gestor**, quero editar a mensagem de boas-vindas, as opções do menu e os recados do bot direto na tela, para adaptar o atendimento a campanhas comerciais em minutos.
- **US-08:** Como **gestor/liderança**, quero acompanhar em um painel gerencial quantos clientes estão na fila, origem por canal (WhatsApp vs. Instagram) e vendas fechadas por vendedor.
- **US-09:** Como **PO apresentando o MVP**, quero simular clientes chegando pelo Instagram e WhatsApp dentro da própria plataforma, para demonstrar todo o fluxo em tempo real na reunião de aprovação.

---

## 8. Métricas de Sucesso (Framework de Validação)

- **North Star Metric:** *Número de atendimentos digitais convertidos em vendas fechadas por mês a menor custo operacional por atendimento.*
- **Métricas de Negócio (Viabilidade):**
  - Redução do custo mensal com plataforma de mensageria (% de economia frente ao modelo cobrado por mensagem).
  - Payback estimado da implantação interna.
- **Métricas de Operação (Eficiência):**
  - Tempo médio de primeira resposta humana (tempo entre entrada na fila e clique em *Assumir*).
  - Taxa de atendimentos abandonados na fila.
  - Distribuição de volume por canal (Instagram vs. WhatsApp).
- **Métricas de Adoção (Piloto):**
  - % de vendedores ativos utilizando perfis próprios semanalmente.
  - % de conversas encerradas com desfecho corretamente tabulado.

---

## 9. Roadmap Pós-Aprovação (Visão de Evolução)

- **Fase 1 — MVP & Piloto Controlado (Atual):** aprovação executiva via demo ao vivo → piloto inicial conectando WhatsApp e Instagram reais para validar estabilidade e métricas reais.
- **Fase 2 — Escala Multi-lojas:** segmentação de filas e permissões por unidade, transferência assistida entre lojas e ranking gerencial de conversão por filial.
- **Fase 3 — Inteligência Comercial:** integração com ERP/estoque para consulta rápida pelo vendedor (sem obrigar o cliente a usar checkout no chat), lembretes de follow-up para orçamentos em aberto e pesquisa de satisfação pós-atendimento.

---

## 10. Principais Aprendizados como Product Owner

1. **Cortar escopo é gerar valor:** remover módulos complexos que pareciam "impressionantes" tecnicamente deixou o produto mais rápido, mais fácil de defender para os decisores e 100% aderente à rotina real do time comercial.
2. **Desbloquear a decisão de negócio vem antes da perfeição técnica:** o simulador embutido eliminou uma barreira externa (aprovação da Meta) que atrasaria o pitch em semanas.
3. **O modelo de cobrança do concorrente muitas vezes é a melhor oportunidade de produto:** entender que o atrito real era a cobrança por mensagem em um fluxo consultivo de ~30 atendimentos/dia tornou o *business case* evidente.
