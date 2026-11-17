param(
    [string]$JavaHome,
    [string]$MySqlBin = 'C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe',
    [string]$DbUser = 'an_cu_app'
)

# Local runner owned by T8. Does not modify T6/T7 or system environment.
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
if (-not $JavaHome) { $JavaHome = $env:JAVA_HOME }
if (-not $JavaHome) { $JavaHome = [Environment]::GetEnvironmentVariable('JAVA_HOME', 'Machine') }
$java = Join-Path $JavaHome 'bin\java.exe'
$jar = Join-Path $projectRoot 'backend\target\backend-0.0.1-SNAPSHOT.jar'
if (-not (Test-Path $java)) { throw 'JDK 25 is missing. Set JAVA_HOME or -JavaHome.' }
if (-not (Test-Path $MySqlBin)) { throw 'MySQL client is missing. Pass -MySqlBin.' }
if (-not (Test-Path $jar)) { throw 'Build backend first: backend\mvnw.cmd -B verify' }

function Test-Port([int]$Port) {
    $client = [Net.Sockets.TcpClient]::new()
    try { return $client.ConnectAsync('127.0.0.1', $Port).Wait(500) -and $client.Connected }
    catch { return $false }
    finally { $client.Dispose() }
}
if (-not (Test-Port 3306)) { throw 'MySQL is not listening on 127.0.0.1:3306.' }
if ((Test-Port 8080) -or (Test-Port 5173)) {
    throw 'Port 8080 or 5173 is already used. Do not kill an unknown process; stop your previous project instance first.'
}

# Explicit desktop dialog: password never enters command history, arguments or files.
Add-Type -AssemblyName System.Windows.Forms
$dialog = New-Object Windows.Forms.Form
$dialog.Text = 'An Cu - Local MySQL credentials'
$dialog.Size = New-Object Drawing.Size(470, 240)
$dialog.StartPosition = 'CenterScreen'
$dialog.TopMost = $true
$dialog.FormBorderStyle = 'FixedDialog'
$dialog.MaximizeBox = $false
$label = New-Object Windows.Forms.Label
$label.Text = 'Existing MySQL admin for setup; backend can read and manage apartments.'
$label.SetBounds(18, 15, 430, 35)
$userLabel = New-Object Windows.Forms.Label
$userLabel.Text = 'MySQL user'
$userLabel.SetBounds(18, 58, 110, 22)
$userInput = New-Object Windows.Forms.TextBox
$userInput.Text = $DbUser
$userInput.SetBounds(135, 55, 285, 25)
$passLabel = New-Object Windows.Forms.Label
$passLabel.Text = 'MySQL password'
$passLabel.SetBounds(18, 100, 115, 22)
$passInput = New-Object Windows.Forms.TextBox
$passInput.UseSystemPasswordChar = $true
$passInput.SetBounds(135, 95, 285, 25)
$ok = New-Object Windows.Forms.Button
$ok.Text = 'Connect'
$ok.SetBounds(220, 145, 95, 30)
$ok.DialogResult = [Windows.Forms.DialogResult]::OK
$cancel = New-Object Windows.Forms.Button
$cancel.Text = 'Cancel'
$cancel.SetBounds(325, 145, 95, 30)
$cancel.DialogResult = [Windows.Forms.DialogResult]::Cancel
$dialog.Controls.AddRange(@($label, $userLabel, $userInput, $passLabel, $passInput, $ok, $cancel))
$dialog.AcceptButton = $ok
$dialog.CancelButton = $cancel
if ($dialog.ShowDialog() -ne [Windows.Forms.DialogResult]::OK) { $dialog.Dispose(); throw 'Credential entry cancelled. No database changes.' }
$credential = [PSCredential]::new($userInput.Text.Trim(), (ConvertTo-SecureString $passInput.Text -AsPlainText -Force))
$passInput.Clear()
$dialog.Dispose()

function Invoke-LocalSql([string]$Sql) {
    $info = New-Object Diagnostics.ProcessStartInfo
    $info.FileName = $MySqlBin
    $info.Arguments = '--no-defaults --host=127.0.0.1 --port=3306 --protocol=TCP --connect-timeout=5 --default-character-set=utf8mb4 --batch --skip-column-names'
    $info.UseShellExecute = $false
    $info.CreateNoWindow = $true
    $info.RedirectStandardInput = $true
    $info.RedirectStandardOutput = $true
    $info.RedirectStandardError = $true
    $info.StandardOutputEncoding = [Text.Encoding]::UTF8
    # Login options use environment rather than arguments; scoped to this child.
    $info.EnvironmentVariables['MYSQL_PWD'] = $credential.GetNetworkCredential().Password
    if ($credential.UserName -notmatch '^[a-zA-Z0-9_.-]+$') { throw 'Unsupported MySQL username characters.' }
    $info.Arguments += ' --user=' + $credential.UserName
    $process = [Diagnostics.Process]::Start($info)
    $outputTask = $process.StandardOutput.ReadToEndAsync()
    $errorTask = $process.StandardError.ReadToEndAsync()
    $writer = New-Object IO.StreamWriter($process.StandardInput.BaseStream, (New-Object Text.UTF8Encoding($false)))
    $writer.WriteLine($Sql)
    $writer.Close()
    $process.WaitForExit()
    $output = $outputTask.Result
    $errorText = $errorTask.Result
    if ($process.ExitCode -ne 0) {
        $process.Dispose()
        $errorCode = if ($errorText -match 'ERROR (\d+)') { $Matches[1] } else { 'unknown' }
        $reason = switch ($errorCode) {
            '1045' { 'Access denied: check the EXISTING MySQL username and its password (not the application demo account).' }
            '1044' { 'The account does not have permission to access/create this database.' }
            '1142' { 'The account lacks permission for the requested SQL operation.' }
            '2003' { 'Cannot connect to the local MySQL server.' }
            default { 'Check credentials, permissions or schema. Raw errors are suppressed.' }
        }
        throw "MySQL ERROR $errorCode. $reason"
    }
    $process.Dispose()
    return $output.Trim()
}

Write-Output 'DATABASE: checking MySQL login (credentials are never printed).'
$null = Invoke-LocalSql 'SELECT 1;'
$databaseExists = Invoke-LocalSql "SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name='an_cu_sprint1';"
$schemaSql = Get-Content -LiteralPath (Join-Path $projectRoot 'database\01_schema.sql') -Raw -Encoding UTF8
$seedSql = Get-Content -LiteralPath (Join-Path $projectRoot 'database\02_seed_demo.sql') -Raw -Encoding UTF8

if ($databaseExists -eq '0') {
    $null = Invoke-LocalSql $schemaSql
    $null = Invoke-LocalSql $seedSql
    Write-Output 'DATABASE: official schema and demo seed initialized.'
} else {
    # Validate existing schema before making any additive changes.
    $expected = @{
        apartments = @('id','code','area_m2')
        residents = @('id','apartment_id','full_name')
        roles = @('code','label')
        app_users = @('id','username','password_hash','role_code')
    }
    $missingTables = @()
    foreach ($table in $expected.Keys) {
        $columns = Invoke-LocalSql "SELECT column_name FROM information_schema.columns WHERE table_schema='an_cu_sprint1' AND table_name='$table' ORDER BY ordinal_position;"
        if ($columns) {
            foreach ($column in $expected[$table]) {
                if ($column -notin ($columns -split '\r?\n')) { throw "Existing $table schema differs. No ALTER or overwrite will be attempted." }
            }
        } else {
            $missingTables += $table
        }
    }
    # Official CREATE IF NOT EXISTS only fills missing tables; no ALTER.
    if ($missingTables.Count) { $null = Invoke-LocalSql $schemaSql }
    $inserts = [regex]::Matches($seedSql, '(?s)INSERT INTO (\w+) \(([^)]+)\) VALUES(.*?);')
    $missing = @()
    foreach ($insert in $inserts) {
        $table = $insert.Groups[1].Value
        $columns = $insert.Groups[2].Value
        $key = ($columns -split ',')[0].Trim()
        foreach ($row in [regex]::Matches($insert.Groups[3].Value, '\(([^)]+)\)')) {
            $tuple = $row.Groups[1].Value
            $values = $tuple -split ','
            $keyValue = $values[0].Trim()
            $exists = Invoke-LocalSql "SELECT COUNT(*) FROM an_cu_sprint1.$table WHERE $key=$keyValue;"
            if ($exists -ne '0') { continue }
            if ($table -in @('apartments','app_users')) {
                $uniqueColumn = if ($table -eq 'apartments') { 'code' } else { 'username' }
                $uniqueValue = $values[1].Trim()
                if ((Invoke-LocalSql "SELECT COUNT(*) FROM an_cu_sprint1.$table WHERE $uniqueColumn=$uniqueValue;") -ne '0') {
                    throw "Seed identifier conflicts in $table. No row will be overwritten."
                }
            }
            $missing += "INSERT INTO $table ($columns) VALUES ($tuple);"
        }
    }
    if ($missing.Count) {
        $null = Invoke-LocalSql ("USE an_cu_sprint1; START TRANSACTION; " + ($missing -join ' ') + ' COMMIT;')
    }
    Write-Output "DATABASE: existing rows preserved; $($missing.Count) missing official demo rows added."
}
Write-Output ('DATABASE: ' + (Invoke-LocalSql "SELECT CONCAT('apartments=',(SELECT COUNT(*) FROM an_cu_sprint1.apartments),', residents=',(SELECT COUNT(*) FROM an_cu_sprint1.residents),', users=',(SELECT COUNT(*) FROM an_cu_sprint1.app_users));"))

# Least-privilege application identity. Root credentials are never persisted.
$secretDirectory = Join-Path $env:LOCALAPPDATA 'AnCuLocal'
$secretPath = Join-Path $secretDirectory 'mysql-app.credential.xml'
$applicationUser = 'an_cu_t8_app'
if (Test-Path -LiteralPath $secretPath) {
    $applicationCredential = Import-Clixml -LiteralPath $secretPath
    if ($applicationCredential -isnot [PSCredential] -or $applicationCredential.UserName -ne $applicationUser) {
        throw 'Local application credential file is not valid. No account was changed.'
    }
} else {
    $accountExists = Invoke-LocalSql "SELECT COUNT(*) FROM mysql.user WHERE User='$applicationUser' AND Host='localhost';"
    if ($accountExists -ne '0') { throw 'Application DB account already exists but its local credential is missing. Do not reset its password automatically.' }
    $bytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    $generatedPassword = [Convert]::ToBase64String($bytes) + 'aA1!'
    $applicationCredential = [PSCredential]::new($applicationUser, (ConvertTo-SecureString $generatedPassword -AsPlainText -Force))
    $null = Invoke-LocalSql "CREATE USER '$applicationUser'@'localhost' IDENTIFIED BY '$generatedPassword';"
    $null = New-Item -ItemType Directory -Path $secretDirectory -Force
    $applicationCredential | Export-Clixml -LiteralPath $secretPath -NoClobber
    $generatedPassword = $null
}
$null = Invoke-LocalSql "GRANT SELECT ON an_cu_sprint1.* TO '$applicationUser'@'localhost'; GRANT INSERT, UPDATE, DELETE ON an_cu_sprint1.apartments TO '$applicationUser'@'localhost';"
$credential = $applicationCredential
$null = Invoke-LocalSql 'SELECT COUNT(*) FROM an_cu_sprint1.apartments;'
Write-Output 'DATABASE: application identity verified; credentials encrypted with Windows DPAPI outside Git.'

$runtime = Join-Path ([IO.Path]::GetTempPath()) ('AnCuLocal-' + [Guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Path $runtime
$saved = @{}
foreach ($key in 'DB_URL','DB_USER','DB_PASSWORD','VITE_APARTMENT_DATA_SOURCE','SERVER_PORT','SERVER_ADDRESS') { $saved[$key] = [Environment]::GetEnvironmentVariable($key) }
try {
    $env:DB_URL = 'jdbc:mysql://localhost:3306/an_cu_sprint1'
    $env:DB_USER = $credential.UserName
    $env:DB_PASSWORD = $credential.GetNetworkCredential().Password
    $env:SERVER_PORT = '8080'
    $env:SERVER_ADDRESS = '127.0.0.1'
    $backend = Start-Process -FilePath $java -ArgumentList @('-jar', ('"' + $jar + '"'), '--spring.jpa.hibernate.ddl-auto=none') -WorkingDirectory (Join-Path $projectRoot 'backend') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $runtime 'backend.out.log') -RedirectStandardError (Join-Path $runtime 'backend.err.log') -PassThru
    $env:DB_PASSWORD = $null
    for ($attempt = 0; $attempt -lt 120 -and -not (Test-Port 8080); $attempt++) {
        if ($backend.HasExited) { throw "Backend exited. Inspect local logs at $runtime" }
        Start-Sleep -Milliseconds 500
    }
    if (-not (Test-Port 8080)) { throw "Backend timeout. Inspect local logs at $runtime" }
    $env:DB_URL = $null
    $env:DB_USER = $null
    $env:VITE_APARTMENT_DATA_SOURCE = 'api'
    $frontend = Start-Process -FilePath 'cmd.exe' -ArgumentList @('/d','/c','npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort') -WorkingDirectory (Join-Path $projectRoot 'frontend') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $runtime 'frontend.out.log') -RedirectStandardError (Join-Path $runtime 'frontend.err.log') -PassThru
    for ($attempt = 0; $attempt -lt 40 -and -not (Test-Port 5173); $attempt++) { Start-Sleep -Milliseconds 250 }
    if (-not (Test-Port 5173)) { throw "Frontend timeout. Inspect local logs at $runtime" }
    @{ BackendPid=$backend.Id; FrontendPid=$frontend.Id; RuntimeDirectory=$runtime } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $runtime 'processes.json')
    Write-Output "RUNNING: http://localhost:5173 -> http://127.0.0.1:8080 -> MySQL:3306"
    Write-Output "LOCAL LOGS (not in Git): $runtime"
    & node (Join-Path $PSScriptRoot 'verify-local.mjs') --report (Join-Path $runtime 'verification.json')
    if ($LASTEXITCODE -ne 0) { throw 'HTTP verification has failures. Services remain running for diagnosis.' }
} finally {
    foreach ($key in $saved.Keys) { [Environment]::SetEnvironmentVariable($key, $saved[$key], 'Process') }
    $credential = $null
}
