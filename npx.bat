@echo off
setlocal enabledelayedexpansion

echo.
echo  =========================================================
echo   KNUMATIC Workflow Studio - Local Launcher
echo  =========================================================
echo.

rem ── Node.js check ────────────────────────────────────────────────────────
echo  Checking for Node.js...
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo  [ERROR] Node.js not found.
    echo.
    echo  Node.js 18 or higher is required to run KNUMATIC Workflow Studio.
    echo  Download it at: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

for /f "tokens=*" %%v in ('node --version 2^>nul') do set NODE_VER=%%v
echo  [OK] Node.js %NODE_VER% detected.

rem ── npm check ────────────────────────────────────────────────────────────
where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo  [ERROR] npm not found. Please reinstall Node.js from https://nodejs.org/
    pause
    exit /b 1
)
echo  [OK] npm detected.
echo.

rem ── Detect project type ───────────────────────────────────────────────────
if exist "package.json" (
    rem Local project clone — start the Vite dev server
    echo  [OK] KNUMATIC Workflow Studio project detected.
    echo.
    echo  Connections:
    echo    Daemon       -^>  http://localhost:9032
    echo    KuhulAgents  -^>  Auto-detected
    echo    MCP Bridge   -^>  https://mcp.kuhul.dev/mcp
    echo.
    echo  Studio will open at:  http://localhost:5173/WorkflowCanvas
    echo.

    rem Install deps if node_modules is missing
    if not exist "node_modules" (
        echo  [INFO] First run - installing dependencies...
        npm install
        if %ERRORLEVEL% NEQ 0 (
            echo  [ERROR] npm install failed.
            pause
            exit /b 1
        )
    )

    npm run dev
) else (
    rem No local project — fetch from npm registry
    echo  [INFO] No local project found. Fetching from registry...
    echo.
    echo  Connections:
    echo    Daemon       -^>  http://localhost:9032
    echo    KuhulAgents  -^>  Auto-detected
    echo    MCP Bridge   -^>  https://mcp.kuhul.dev/mcp
    echo.
    echo  Studio will open at:  http://localhost:7620
    echo.

    npx knumatic-workflow-studio@latest ^
        --daemon http://localhost:9032 ^
        --mcp https://mcp.kuhul.dev/mcp ^
        --port 7620

    if %ERRORLEVEL% NEQ 0 (
        echo.
        echo  [INFO] If the package is not yet published, clone the studio directly:
        echo.
        echo    git clone https://github.com/cannaseedus-bot/knumatic-studio
        echo    cd knumatic-studio
        echo    npm install
        echo    npm start
        echo.
    )
)

pause
