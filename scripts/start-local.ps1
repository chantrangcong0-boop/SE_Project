param(
    [string]$JavaHome,
    [string]$MySqlBin = 'C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe',
    [string]$DbUser = 'an_cu_app',
    [switch]$Ht3DemoData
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
if (-not $env:AN_CU_BQL_PASSWORD -or -not $env:AN_CU_ACCOUNTANT_PASSWORD) {
    throw 'Set AN_CU_BQL_PASSWORD and AN_CU_ACCOUNTANT_PASSWORD for the local demo.'
}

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
$label.Text = 'Existing MySQL admin for setup of the isolated An Cư demo database.'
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
$database = 'an_cu_local_demo'
function Read-DemoSql([string]$File) {
    $sql = Get-Content -LiteralPath (Join-Path $projectRoot "database\$File") -Raw -Encoding UTF8
    return "USE $database; $sql"
}
$schema = Get-Content -LiteralPath (Join-Path $projectRoot 'database\01_schema.sql') -Raw -Encoding UTF8
$null = Invoke-LocalSql ($schema.Replace('an_cu_sprint1', $database))
$activeColumn = Invoke-LocalSql "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='$database' AND table_name='app_users' AND column_name='active';"
if ($activeColumn -eq '0') {
    $null = Invoke-LocalSql (Read-DemoSql '07_account_active.sql')
}
$null = Invoke-LocalSql (Read-DemoSql '05_sprint2_receivables.sql')
$null = Invoke-LocalSql (Read-DemoSql '08_sprint3_payments.sql')
$null = Invoke-LocalSql (Read-DemoSql '10_ht3_completion.sql')
$null = Invoke-LocalSql (Read-DemoSql '12_ht3_bluemoon_tables.sql')
$null = Invoke-LocalSql (Read-DemoSql '13_ht3_bluemoon_alter.sql')
$null = Invoke-LocalSql (Read-DemoSql '15_v2_resident_event_detail.sql')
$null = Invoke-LocalSql (Read-DemoSql '16_v2_vehicle_plate_key.sql')
$null = Invoke-LocalSql (Read-DemoSql '17_v2_row_version.sql')
if ((Invoke-LocalSql "SELECT (SELECT COUNT(*) FROM $database.apartments) + (SELECT COUNT(*) FROM $database.roles);") -eq '0') {
    $seed = Get-Content -LiteralPath (Join-Path $projectRoot 'database\02_seed_demo.sql') -Raw -Encoding UTF8
    $null = Invoke-LocalSql ($seed.Replace('an_cu_sprint1', $database))
}
if ((Invoke-LocalSql "SELECT COUNT(*) FROM $database.app_users;") -eq '0') {
    $accounts = & $java '-Dloader.main=com.example.backend.auth.DemoAccountSql' -cp $jar 'org.springframework.boot.loader.launch.PropertiesLauncher'
    if ($LASTEXITCODE -ne 0) { throw 'Unable to provision demo accounts. Verify both password environment variables.' }
    $null = Invoke-LocalSql ("USE $database; " + ($accounts -join [Environment]::NewLine))
}
if ((Invoke-LocalSql "SELECT (SELECT COUNT(*) FROM $database.fee_types) + (SELECT COUNT(*) FROM $database.billing_periods);") -eq '0') {
    $null = Invoke-LocalSql (Read-DemoSql '06_seed_sprint2_demo.sql')
}
if ($Ht3DemoData) {
    $null = Invoke-LocalSql (Read-DemoSql '09_seed_sprint3_demo.sql')
    $null = Invoke-LocalSql (Read-DemoSql '11_seed_ht3_20_apartments.sql')
    $null = Invoke-LocalSql (Read-DemoSql '14_seed_ht3_bluemoon_demo.sql')
}
Write-Output "DATABASE: initialized $database with billing, authentication and HT3 payment schema."

# Least-privilege application identity. Root credentials are never persisted.
$secretDirectory = Join-Path $env:LOCALAPPDATA 'AnCuLocal'
$secretPath = Join-Path $secretDirectory 'mysql-demo-app.credential.xml'
$applicationUser = 'an_cu_local_demo_app'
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
$grant = "'$applicationUser'@'localhost'"
$null = Invoke-LocalSql @"
GRANT SELECT ON $database.* TO $grant;
GRANT INSERT, UPDATE, DELETE ON $database.apartments TO $grant;
GRANT INSERT, UPDATE ON $database.residents TO $grant;
GRANT INSERT, UPDATE ON $database.fee_types TO $grant;
GRANT INSERT, UPDATE ON $database.fee_rates TO $grant;
GRANT INSERT, UPDATE ON $database.billing_periods TO $grant;
GRANT INSERT, UPDATE, DELETE ON $database.billing_period_fees TO $grant;
GRANT INSERT, DELETE ON $database.billing_targets TO $grant;
GRANT INSERT ON $database.receivables TO $grant;
GRANT INSERT, UPDATE ON $database.app_users TO $grant;
GRANT INSERT ON $database.receivable_payments TO $grant;
GRANT INSERT ON $database.payment_voids TO $grant;
GRANT INSERT, UPDATE ON $database.resident_registrations TO $grant;
GRANT INSERT ON $database.resident_events TO $grant;
GRANT INSERT, UPDATE ON $database.vehicles TO $grant;
GRANT INSERT, UPDATE ON $database.donation_campaigns TO $grant;
GRANT INSERT ON $database.donations TO $grant;
GRANT INSERT, UPDATE, DELETE ON $database.utility_readings TO $grant;
"@
$credential = $applicationCredential
$null = Invoke-LocalSql "SELECT COUNT(*) FROM $database.apartments;"
Write-Output 'DATABASE: application identity verified; credentials encrypted with Windows DPAPI outside Git.'

$runtime = Join-Path ([IO.Path]::GetTempPath()) ('AnCuLocal-' + [Guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Path $runtime
$saved = @{}
foreach ($key in 'DB_URL','DB_USER','DB_PASSWORD','VITE_APARTMENT_DATA_SOURCE','SERVER_PORT','SERVER_ADDRESS','DEBUG','TRACE') { $saved[$key] = [Environment]::GetEnvironmentVariable($key) }
try {
    $env:DB_URL = "jdbc:mysql://localhost:3306/$database"
    $env:DB_USER = $credential.UserName
    $env:DB_PASSWORD = $credential.GetNetworkCredential().Password
    $env:SERVER_PORT = '8080'
    $env:SERVER_ADDRESS = '127.0.0.1'
    $env:DEBUG = $null
    $env:TRACE = $null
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
    $verifyArgs = @('--report', (Join-Path $runtime 'verification.json'))
    if ($Ht3DemoData) { $verifyArgs += '--ht3-demo-data' }
    & node (Join-Path $PSScriptRoot 'verify-local.mjs') @verifyArgs
    if ($LASTEXITCODE -ne 0) { throw 'HTTP verification has failures. Services remain running for diagnosis.' }
} finally {
    foreach ($key in $saved.Keys) { [Environment]::SetEnvironmentVariable($key, $saved[$key], 'Process') }
    $credential = $null
}
