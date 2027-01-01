# Sube variables de .env.local a Vercel sin imprimir los valores.
# Requisitos: vercel login, vercel link (en la raíz del proyecto)
# Uso: .\scripts\subir-env-vercel.ps1
# Opcional: .\scripts\subir-env-vercel.ps1 -Entorno production

param(
  [ValidateSet("production", "preview", "development")]
  [string]$Entorno = "production"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root ".env.local"

if (-not (Test-Path $envFile)) {
  Write-Error "No existe .env.local en $root"
}

$clavesPermitidas = @(
  "FIREBASE_PROJECT_ID",
  "FIREBASE_CLIENT_EMAIL",
  "FIREBASE_PRIVATE_KEY",
  "OPENAI_API_KEY",
  "STRIPE_SECRET_KEY",
  "STRIPE_PRICE_BASIC",
  "STRIPE_PRICE_PROFESSIONAL",
  "STRIPE_WEBHOOK_SECRET",
  "NEXT_PUBLIC_APP_URL",
  "HEALTHCHECK_SECRET"
)

Write-Host "Subiendo variables a Vercel ($Entorno) desde .env.local..."

Get-Content $envFile | ForEach-Object {
  $linea = $_.Trim()
  if ($linea -eq "" -or $linea.StartsWith("#")) { return }

  $idx = $linea.IndexOf("=")
  if ($idx -lt 1) { return }

  $nombre = $linea.Substring(0, $idx).Trim()
  $valor = $linea.Substring($idx + 1).Trim()

  if ($valor.StartsWith('"') -and $valor.EndsWith('"')) {
    $valor = $valor.Substring(1, $valor.Length - 2)
  }

  if ($clavesPermitidas -notcontains $nombre) {
    Write-Host "Omitida (no en lista): $nombre"
    return
  }

  if ([string]::IsNullOrWhiteSpace($valor)) {
    Write-Host "Omitida (vacía): $nombre"
    return
  }

  Write-Host "Añadiendo: $nombre"
  $valor | vercel env add $nombre $Entorno --force --yes --sensitive 2>$null
  if ($LASTEXITCODE -ne 0) {
    Write-Warning "Revisa manualmente en el panel: $nombre"
  }
}

Write-Host "Listo. Ejecuta: vercel env ls"
Write-Host "Redespliega el proyecto para aplicar cambios."