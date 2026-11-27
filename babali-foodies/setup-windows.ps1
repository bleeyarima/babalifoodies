$ErrorActionPreference = 'Stop'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw 'Node.js is not installed. Install Node.js 22 LTS (minimum supported by this project: Node.js 20.9), then reopen PowerShell.'
}
if (-not (Test-Path '.env.local')) {
  Copy-Item '.env.example' '.env.local'
  Write-Host 'Created .env.local from .env.example. Edit it with your Supabase settings before using database features.' -ForegroundColor Yellow
}
npm install
Write-Host 'Dependencies installed. Run npm run dev to start the local website.' -ForegroundColor Green
