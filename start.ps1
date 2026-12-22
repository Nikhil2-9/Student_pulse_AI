# StudentPulse AI - starts the API (port 8000) and the dashboard (port 3000) in two windows.
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

if (-not (Test-Path "$root\frontend\node_modules")) {
    Write-Host "Installing frontend packages (first run only)..."
    npm install --prefix "$root\frontend"
}
Write-Host "Checking backend packages..."
python -m pip install -q -r "$root\backend\requirements.txt"

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; python -m uvicorn app.main:app --reload --port 8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; npm run dev"

Start-Sleep -Seconds 8
Start-Process "http://localhost:3000"
Write-Host "Dashboard: http://localhost:3000   API docs: http://localhost:8000/docs"
