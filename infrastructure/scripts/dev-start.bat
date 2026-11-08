@echo off
REM ============================================================
REM FlowMind AI — Development Startup Script (Windows)
REM ============================================================
REM Starts all services for local development.
REM Prerequisites: Docker, Node.js, Java 17, Python 3.11+
REM ============================================================

echo.
echo  ╔═══════════════════════════════════════════╗
echo  ║         FlowMind AI — Dev Startup         ║
echo  ╚═══════════════════════════════════════════╝
echo.

REM --- Start Database ---
echo [1/4] Starting PostgreSQL...
docker compose up -d postgres
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to start PostgreSQL. Is Docker running?
    exit /b 1
)

REM --- Wait for DB ---
echo [2/4] Waiting for database to be ready...
timeout /t 5 /nobreak >nul

REM --- Start Backend ---
echo [3/4] Starting Backend (Spring Boot)...
start "FlowMind Backend" cmd /c "cd backend && set JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-17.0.17.10-hotspot && mvnw.cmd spring-boot:run"

REM --- Start AI Service ---
echo [3/4] Starting AI Service (FastAPI)...
start "FlowMind AI Service" cmd /c "cd ai-service && venv\Scripts\python.exe run.py"

REM --- Start Frontend ---
echo [4/4] Starting Frontend (Vite)...
start "FlowMind Frontend" cmd /c "cd frontend && npm run dev"

echo.
echo All services starting:
echo   Frontend:    http://localhost:3000
echo   Backend:     http://localhost:8080/api
echo   AI Service:  http://localhost:8000/ai/docs
echo   PostgreSQL:  localhost:5432
echo.

