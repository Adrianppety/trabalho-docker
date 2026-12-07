$ErrorActionPreference = 'Stop'

$dockerBin = @(
    "$env:LOCALAPPDATA\Programs\DockerDesktop\resources\bin",
    "$env:ProgramFiles\Docker\Docker\resources\bin"
) | Where-Object { Test-Path -LiteralPath (Join-Path $_ 'docker.exe') } | Select-Object -First 1
if (-not (Get-Command docker -ErrorAction SilentlyContinue) -and $dockerBin) {
    $env:Path = "$dockerBin;$env:Path"
}
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'Docker CLI indisponivel. Verifique a instalacao do Docker Desktop.'
}

function Invoke-Compose {
    docker compose @args
    if ($LASTEXITCODE -ne 0) { throw "Falha no Docker Compose: $args" }
}

function Get-CounterResponse($Url) {
    $deadline = (Get-Date).AddSeconds(30)
    do {
        try {
            return (Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 3).Content
        } catch {
            if ((Get-Date) -ge $deadline) { throw }
            Start-Sleep -Seconds 1
        }
    } while ($true)
}

function Test-Counter($Example, $Port, $Pattern) {
    $file = Join-Path $PSScriptRoot "exemplos\$Example\compose.yaml"
    Write-Host ""
    Write-Host "Exemplo $Example"
    try {
        Invoke-Compose -f $file up --build --wait
        $url = "http://127.0.0.1:$Port/"
        $first = Get-CounterResponse $url
        $second = Get-CounterResponse $url
        $firstMatch = [regex]::Match($first, $Pattern)
        $secondMatch = [regex]::Match($second, $Pattern)
        if (-not $firstMatch.Success -or -not $secondMatch.Success) {
            throw "Formato inesperado na resposta de $Example."
        }
        if ([int]$secondMatch.Groups[1].Value -ne ([int]$firstMatch.Groups[1].Value + 1)) {
            throw "O contador de $Example nao aumentou em uma visita."
        }
        Write-Host "OK - $first"
        Write-Host "OK - $second"
    } finally {
        Invoke-Compose -f $file down
    }
}

docker info --format 'Docker Engine {{.ServerVersion}}'
if ($LASTEXITCODE -ne 0) {
    throw 'Motor do Docker indisponivel. Confirme que o Docker Desktop esta com o motor Linux ativo.'
}

Test-Counter 'nginx-nodejs-redis' 8081 'Number of visits is: (\d+)'
Test-Counter 'flask-redis' 8000 'viewed (\d+) time'

Write-Host ""
Write-Host 'Projeto Lista de tarefas'
& (Join-Path $PSScriptRoot 'verificar.ps1')

Push-Location $PSScriptRoot
try {
    Write-Host ""
    docker compose ps
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao listar os containers do projeto.' }
} finally {
    Pop-Location
}

$port = if ($env:APP_PORT) { $env:APP_PORT } else { 8080 }
Write-Host ""
Write-Host 'Testes concluidos. Capture esta tela com Win + Shift + S.'
Write-Host "A lista de tarefas continua disponivel em http://localhost:$port/"
