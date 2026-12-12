@echo off
title ChatProprio - Central de Atendimento Omnichannel
echo =====================================================================
echo   Iniciando ChatProprio (API FastAPI :8000 + Painel Next.js :3000)
echo =====================================================================
echo.
start "ChatProprio API (:8000)" /D "%~dp0apps\api" cmd /k .venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload
start "ChatProprio Web (:3000)" /D "%~dp0apps\web" cmd /k npm run dev
echo Aguardando os servidores iniciarem...
timeout /t 6 /nobreak >nul
start "" "http://localhost:3000"
echo.
echo ChatProprio iniciado!
echo   Painel Web: http://localhost:3000
echo   API / Docs: http://127.0.0.1:8000/docs
echo.
echo Perfis de demonstracao (senha padrao: 123456):
echo   Gestor:   gestor@chatproprio.com
echo   Vendedor: ana@chatproprio.com
echo   Vendedor: carlos@chatproprio.com
echo.
pause
