import os
from uuid import uuid4

import httpx
import pytest

import app.db.session as db_session
from app.db.seed import seed_initial_data
from app.main import app


@pytest.mark.asyncio
async def test_chatproprio_mvp_end_to_end(tmp_path) -> None:
    # Usa banco SQLite isolado para o teste não poluir chatproprio.db
    test_db_path = tmp_path / "test_chatproprio.db"
    db_session.engine = db_session.create_async_engine(
        f"sqlite+aiosqlite:///{test_db_path.as_posix()}",
        echo=False,
        future=True,
    )
    db_session.AsyncSessionLocal = db_session.async_sessionmaker(
        bind=db_session.engine,
        class_=db_session.AsyncSession,
        expire_on_commit=False,
        autoflush=False,
    )

    await db_session.init_db()
    async with db_session.AsyncSessionLocal() as session:
        seeded = await seed_initial_data(session)
        assert seeded["users"] == 4
        assert seeded["conversations"] == 4

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        # 1. Healthcheck
        health = await client.get("/health")
        assert health.status_code == 200
        assert health.json()["service"] == "ChatProprio"

        # 2. Login inválido -> 401
        bad_login = await client.post(
            "/api/v1/auth/login",
            json={"email": "ana@chatproprio.com", "password": "wrong"},
        )
        assert bad_login.status_code == 401

        # 3. Login como ADMIN e como dois vendedores (Ana e Carlos)
        admin_login = await client.post(
            "/api/v1/auth/login",
            json={"email": "gestor@chatproprio.com", "password": "123456"},
        )
        assert admin_login.status_code == 200
        admin_token = admin_login.json()["access_token"]
        admin_headers = {"Authorization": f"Bearer {admin_token}"}

        ana_login = await client.post(
            "/api/v1/auth/login",
            json={"email": "ana@chatproprio.com", "password": "123456"},
        )
        assert ana_login.status_code == 200
        ana_user = ana_login.json()["user"]
        ana_headers = {"Authorization": f"Bearer {ana_login.json()['access_token']}"}

        carlos_login = await client.post(
            "/api/v1/auth/login",
            json={"email": "carlos@chatproprio.com", "password": "123456"},
        )
        assert carlos_login.status_code == 200
        carlos_user = carlos_login.json()["user"]
        carlos_headers = {"Authorization": f"Bearer {carlos_login.json()['access_token']}"}

        # 4. RBAC: vendedor não pode criar usuário nem editar bot
        forbid_user = await client.post(
            "/api/v1/users",
            headers=ana_headers,
            json={
                "name": "Teste",
                "email": "teste@chatproprio.com",
                "password": "123456",
                "role": "AGENT",
            },
        )
        assert forbid_user.status_code == 403

        # ADMIN cria novo funcionário com sucesso
        new_emp = await client.post(
            "/api/v1/users",
            headers=admin_headers,
            json={
                "name": "Pedro Henrique",
                "email": "pedro@chatproprio.com",
                "password": "123456",
                "role": "AGENT",
                "department": "Vendas Online",
            },
        )
        assert new_emp.status_code == 201
        assert new_emp.json()["email"] == "pedro@chatproprio.com"

        # 5. Toggle Online/Pausa
        toggle = await client.patch(
            "/api/v1/auth/me/online",
            headers=ana_headers,
            json={"is_online": False},
        )
        assert toggle.status_code == 200
        assert toggle.json()["is_online"] is False

        await client.patch(
            "/api/v1/auth/me/online",
            headers=ana_headers,
            json={"is_online": True},
        )

        # 6. Verificação de Webhooks WhatsApp e Instagram
        wa_verify = await client.get(
            "/api/v1/webhooks/whatsapp/verify",
            params={
                "hub.mode": "subscribe",
                "hub.verify_token": "chatproprio-whatsapp-verify-token",
                "hub.challenge": "12345",
            },
        )
        assert wa_verify.status_code == 200
        assert wa_verify.text == "12345"

        ig_verify = await client.get(
            "/api/v1/webhooks/instagram/verify",
            params={
                "hub.mode": "subscribe",
                "hub.verify_token": "chatproprio-instagram-verify-token",
                "hub.challenge": "67890",
            },
        )
        assert ig_verify.status_code == 200
        assert ig_verify.text == "67890"

        # 7. Fluxo completo de triagem via Instagram (Novo lead -> Bot menu -> Escolha -> Fila)
        ig_handle = f"@lead_ig_{uuid4().hex[:6]}"
        ig_step1 = await client.post(
            "/api/v1/webhooks/instagram/inbound",
            json={
                "sender_id": ig_handle,
                "customer_name": "Beatriz Lima",
                "instagram_handle": ig_handle,
                "text": "Oi! Vi o produto no Reels",
            },
        )
        assert ig_step1.status_code == 200
        ig_data1 = ig_step1.json()
        assert ig_data1["conversation"]["channel"] == "INSTAGRAM"
        assert ig_data1["conversation"]["status"] == "BOT_TRIAGE"
        assert ig_data1["bot_reply"]["message_type"] == "MENU_OPTIONS"
        assert "quick_replies" in ig_data1["outbound_preview"]["payload"]["message"]

        ig_step2 = await client.post(
            "/api/v1/webhooks/instagram/inbound",
            json={
                "sender_id": ig_handle,
                "customer_name": "Beatriz Lima",
                "instagram_handle": ig_handle,
                "text": "Quero comprar / Orçamento",
                "quick_reply_payload": "OPT:vendas",
            },
        )
        assert ig_step2.status_code == 200
        ig_conv = ig_step2.json()["conversation"]
        ig_conv_id = ig_conv["id"]
        assert ig_conv["status"] == "WAITING_AGENT"
        assert ig_conv["subject"] == "Quero comprar / Orçamento"

        # 8. Fluxo via Simulador WhatsApp
        wa_phone = f"55119{uuid4().int % 100000000:08d}"
        sim_step1 = await client.post(
            "/api/v1/simulator/inbound",
            json={
                "channel": "WHATSAPP",
                "customer_name": "Marcos Souza",
                "phone": wa_phone,
                "text": "Olá, bom dia!",
            },
        )
        assert sim_step1.status_code == 200
        assert sim_step1.json()["bot_reply"]["message_type"] == "MENU_OPTIONS"

        sim_step2 = await client.post(
            "/api/v1/simulator/inbound",
            json={
                "channel": "WHATSAPP",
                "customer_name": "Marcos Souza",
                "phone": wa_phone,
                "text": "1",
            },
        )
        assert sim_step2.status_code == 200
        assert sim_step2.json()["conversation"]["status"] == "WAITING_AGENT"

        # 9. Guarda atômica de Claim: Ana assume -> 200; Carlos tenta assumir o mesmo -> 409 Conflict!
        claim_ana = await client.post(f"/api/v1/conversations/{ig_conv_id}/claim", headers=ana_headers)
        assert claim_ana.status_code == 200
        assert claim_ana.json()["status"] == "IN_PROGRESS"
        assert claim_ana.json()["assigned_user_id"] == ana_user["id"]

        claim_carlos = await client.post(f"/api/v1/conversations/{ig_conv_id}/claim", headers=carlos_headers)
        assert claim_carlos.status_code == 409

        # 10. Vendedora envia resposta pública + nota interna
        reply_res = await client.post(
            f"/api/v1/conversations/{ig_conv_id}/messages",
            headers=ana_headers,
            json={"content": "Olá Beatriz! Já vou te passar os valores.", "is_internal": False},
        )
        assert reply_res.status_code == 201
        assert reply_res.json()["payload"]["delivery"]["sent"] is True
        assert reply_res.json()["payload"]["delivery"]["channel"] == "INSTAGRAM"

        note_res = await client.post(
            f"/api/v1/conversations/{ig_conv_id}/messages",
            headers=ana_headers,
            json={"content": "Cliente interessada no kit completo.", "is_internal": True},
        )
        assert note_res.status_code == 201
        assert note_res.json()["is_internal"] is True
        assert note_res.json()["message_type"] == "INTERNAL_NOTE"

        # 11. Edição da ficha do cliente (Contact)
        contact_id = ig_conv["contact"]["id"]
        patch_contact = await client.patch(
            f"/api/v1/contacts/{contact_id}",
            headers=ana_headers,
            json={
                "phone": "5511999887766",
                "tags": ["Instagram", "Lead Quente", "VIP"],
                "notes": "Pediu orçamento para envio expresso.",
            },
        )
        assert patch_contact.status_code == 200
        assert "VIP" in patch_contact.json()["tags"]

        # 12. Transferir para Carlos e depois encerrar como VENDA_FECHADA
        transfer_res = await client.post(
            f"/api/v1/conversations/{ig_conv_id}/transfer",
            headers=ana_headers,
            json={"target_user_id": carlos_user["id"], "note": "Cliente pediu condições atacado."},
        )
        assert transfer_res.status_code == 200
        assert transfer_res.json()["assigned_user_id"] == carlos_user["id"]

        close_res = await client.post(
            f"/api/v1/conversations/{ig_conv_id}/close",
            headers=carlos_headers,
            json={"outcome": "VENDA_FECHADA", "closing_notes": "Venda concluída com sucesso!"},
        )
        assert close_res.status_code == 200
        assert close_res.json()["status"] == "CLOSED"
        assert close_res.json()["closed_outcome"] == "VENDA_FECHADA"

        # 13. Config do Bot editável pelo ADMIN
        bot_cfg = await client.get("/api/v1/bot/config", headers=admin_headers)
        assert bot_cfg.status_code == 200
        updated_cfg = await client.put(
            "/api/v1/bot/config",
            headers=admin_headers,
            json={
                "company_name": "ChatProprio",
                "is_active": True,
                "welcome_message": "Olá! Bem-vindo ao atendimento ChatProprio. Como posso ajudar?",
                "menu_options": [
                    {"id": "vendas", "label": "Comprar agora", "description": "Falar com vendas"},
                    {"id": "suporte", "label": "Suporte", "description": "Ajuda com pedido"},
                ],
                "handoff_message": "Certo! Um vendedor já vai assumir.",
                "offline_message": "Voltamos em breve!",
            },
        )
        assert updated_cfg.status_code == 200
        assert len(updated_cfg.json()["menu_options"]) == 2

        # 14. Analytics Summary
        analytics = await client.get("/api/v1/analytics/summary", headers=admin_headers)
        assert analytics.status_code == 200
        summary = analytics.json()
        assert summary["kpis"]["sales_closed_count"] >= 2
        assert summary["channels"]["whatsapp"] >= 3
        assert summary["channels"]["instagram"] >= 3

    await db_session.close_db()
    if test_db_path.exists():
        os.remove(test_db_path)
