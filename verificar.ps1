$ErrorActionPreference = 'Stop'

function Invoke-Compose {
    docker compose @args
    if ($LASTEXITCODE -ne 0) { throw "Falha no Docker Compose: $args" }
}

function Test-Condition($Condition, $Message) {
    if (-not $Condition) { throw $Message }
    Write-Host "OK - $Message"
}

Push-Location $PSScriptRoot
try {
    $port = if ($env:APP_PORT) { $env:APP_PORT } else { 8080 }
    $base = "http://127.0.0.1:$port"
    $api = "$base/api/tarefas"

    Invoke-Compose up --build --wait
    $page = Invoke-WebRequest -UseBasicParsing $base
    Test-Condition ($page.StatusCode -eq 200 -and $page.Content -match 'Lista de tarefas') 'Pagina web'
    Test-Condition ((Invoke-RestMethod "$base/health").redis -eq 'ok') 'Conexao com o Redis'

    $task = Invoke-RestMethod $api -Method POST -ContentType 'application/json' -Body '{"titulo":"Teste automatizado"}'
    try {
        Test-Condition ($task.id -and -not $task.concluida) 'Cadastro de tarefa'
        $completed = Invoke-RestMethod "$api/$($task.id)" -Method PATCH -ContentType 'application/json' -Body '{"concluida":true}'
        Test-Condition ($completed.concluida -eq $true) 'Conclusao da tarefa'

        Invoke-Compose down
        Invoke-Compose up --wait
        $tasks = Invoke-RestMethod $api
        $saved = $tasks | Where-Object id -eq $task.id
        Test-Condition ($saved.concluida -eq $true) 'Persistencia depois de recriar os containers'
    } finally {
        Invoke-RestMethod "$api/$($task.id)" -Method DELETE
    }
    $tasks = Invoke-RestMethod $api
    $removed = $tasks | Where-Object id -eq $task.id
    Test-Condition ($null -eq $removed) 'Exclusao de tarefa'
} finally {
    Pop-Location
}
