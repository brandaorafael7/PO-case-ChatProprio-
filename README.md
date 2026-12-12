# ChatProprio — Central de Atendimento & Chatbot Omnichannel (WhatsApp & Instagram)

Plataforma própria de atendimento comercial para equipes de vendas online: chatbot de triagem inicial recebendo leads do **WhatsApp** e **Instagram Direct**, fila compartilhada em tempo real e perfis individuais para cada funcionário.

---

## Principais Recursos do MVP

- **Perfis individuais de funcionários (`Gestor` e `Vendedor`):** login próprio com JWT, controle de status **Online / Pausa** e cadastro de novos vendedores pelo gestor.
- **Chatbot de triagem configurável:** recepciona o cliente no WhatsApp ou Instagram, identifica o motivo do contato e direciona automaticamente para a fila de atendimento. O gestor pode editar a mensagem de boas-vindas, opções do menu e recados diretamente pelo painel (**Bot & Canais**).
- **Central de Atendimento em 3 colunas:**
  - **Fila compartilhada / Meus / Todos / Finalizados** com filtro por canal (WhatsApp / Instagram) e busca instantânea.
  - **Chat em tempo real (WebSocket):** clique em **Assumir atendimento** (com proteção contra duplicidade), use **Respostas rápidas**, registre **Notas internas** visíveis apenas para a equipe, transfira para colegas ou finalize com tabulação de desfecho (*Venda Fechada*, *Orçamento Enviado*, etc.).
  - **Ficha do Cliente:** edite nome, telefone, `@instagram`, e-mail, etiquetas e anotações persistentes.
- **Simulador de Cliente (Modo Demo):** botão **Simular Cliente** no menu lateral esquerdo para demonstrar ao vivo na reunião leads chegando do Instagram e WhatsApp, clicando no menu do bot e conversando em tempo real com o vendedor — sem depender de aprovação prévia da Meta.
- **Webhooks prontos para produção:** endpoints `/api/v1/webhooks/whatsapp/inbound` e `/api/v1/webhooks/instagram/inbound` com adaptadores prontos para Meta Cloud API / Graph API e Evolution API via `.env`.

---

## Como Iniciar em 1 Clique (Windows)

Basta dar dois cliques em:

```text
iniciar_chatproprio.bat
```

O script sobe automaticamente:
- **ChatProprio Painel:** `http://localhost:3000`
- **ChatProprio API / Docs:** `http://localhost:8000/docs`

> Usa banco SQLite local (`apps/api/chatproprio.db`) por padrão — não exige Docker nem configuração externa para apresentar o MVP.

### Contas de Demonstração (Senha: `123456`)
- **Gestor (Admin):** `gestor@chatproprio.com`
- **Vendedora:** `ana@chatproprio.com`
- **Vendedor:** `carlos@chatproprio.com`
- **Vendedora (Em pausa):** `juliana@chatproprio.com`

---

## Execução Manual (Desenvolvimento)

### Backend (`apps/api`)
```powershell
cd apps\api
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
# Testes automatizados:
.\.venv\Scripts\pytest.exe -v
```

### Frontend (`apps/web`)
```powershell
cd apps\web
npm install
npm run dev
```
