param(
    [switch]$PreparedDemo,
    [string]$JavaHome,
    [int]$Port = 8080
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$toolRoot = Join-Path $env:LOCALAPPDATA 'AnCuT6Tools'
$savedEnvironment = @{}
foreach ($key in @('JAVA_HOME', 'DB_URL', 'DB_USER', 'DB_PASSWORD', 'SERVER_PORT', 'SERVER_ADDRESS', 'DEBUG', 'TRACE')) {
    $savedEnvironment[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
}

try {
    if ($JavaHome) {
        $env:JAVA_HOME = $JavaHome
    } elseif (-not $env:JAVA_HOME) {
        $preparedJdk = Get-ChildItem -LiteralPath $toolRoot -Directory -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -like 'jdk-25*' } | Select-Object -First 1
        if ($preparedJdk) { $env:JAVA_HOME = $preparedJdk.FullName }
    }
    if (-not $env:JAVA_HOME -or -not (Test-Path -LiteralPath (Join-Path $env:JAVA_HOME 'bin/javac.exe'))) {
        throw 'Set JAVA_HOME to JDK 25, or pass -JavaHome <jdk-path>.'
    }

    if ($PreparedDemo) {
        # Local credentials generated for this checkout's isolated validation DB, outside Git.
        $statePath = Join-Path $toolRoot 'validation-private.json'
        if (-not (Test-Path -LiteralPath $statePath)) {
            throw 'Prepared demo is unavailable on this machine. Follow docs/van-hanh/chay-local.md to run scripts/start-local.ps1 or set up MySQL manually with all migrations and both demo accounts.'
        }
        $state = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
        $env:DB_URL = $state.DB_URL
        $env:DB_USER = $state.DB_USER
        $env:DB_PASSWORD = $state.DB_PASSWORD
        $connection = New-Object System.Net.Sockets.TcpClient
        try {
            $connection.Connect('127.0.0.1', 13316)
        } catch {
            $mysqlBase = Join-Path $toolRoot 'mysql-8.4.13-winx64'
            $dataDirectory = Join-Path $toolRoot 't6-validation-data'
            if (-not (Test-Path -LiteralPath (Join-Path $dataDirectory 'auto.cnf'))) {
                throw 'Prepared MySQL data directory is missing. No SQL was run.'
            }
            $mysqlArguments = @('--no-defaults', "--basedir=$mysqlBase", "--datadir=$dataDirectory",
                '--port=13316', '--bind-address=127.0.0.1', '--mysqlx=OFF', '--console')
            $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
            Start-Process -FilePath (Join-Path $mysqlBase 'bin/mysqld.exe') -ArgumentList $mysqlArguments `
                -WindowStyle Hidden -RedirectStandardOutput (Join-Path $toolRoot "mysql-$stamp.out.log") `
                -RedirectStandardError (Join-Path $toolRoot "mysql-$stamp.err.log") | Out-Null
            $ready = $false
            for ($attempt = 0; $attempt -lt 40; $attempt++) {
                $probe = New-Object System.Net.Sockets.TcpClient
                try { $probe.Connect('127.0.0.1', 13316); $ready = $true; break }
                catch { Start-Sleep -Milliseconds 250 }
                finally { $probe.Dispose() }
            }
            if (-not $ready) { throw 'Prepared MySQL did not start; inspect the local tool logs.' }
        } finally {
            $connection.Dispose()
        }
    } else {
        if (-not $env:DB_USER) { $env:DB_USER = Read-Host 'MySQL application user' }
        if (-not $env:DB_PASSWORD) {
            $securePassword = Read-Host 'MySQL application password' -AsSecureString
            $env:DB_PASSWORD = (New-Object System.Net.NetworkCredential('', $securePassword)).Password
        }
    }

    $env:SERVER_PORT = "$Port"
    $env:SERVER_ADDRESS = '127.0.0.1'
    $env:DEBUG = $null
    $env:TRACE = $null
    Write-Host "Starting T6 backend at http://localhost:$Port (credentials are not printed)."
    Push-Location (Join-Path $projectRoot 'backend')
    try {
        & .\mvnw.cmd spring-boot:run
        if ($LASTEXITCODE -ne 0) { throw "Backend exited with code $LASTEXITCODE." }
    } finally { Pop-Location }
} finally {
    foreach ($key in $savedEnvironment.Keys) {
        [Environment]::SetEnvironmentVariable($key, $savedEnvironment[$key], 'Process')
    }
}
