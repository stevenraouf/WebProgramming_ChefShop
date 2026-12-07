param([string]$Php = 'php')
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$settingsPath = Join-Path $root '.chefshop-local.psd1'
if (Test-Path -LiteralPath $settingsPath) {
    $settings = Import-PowerShellDataFile -LiteralPath $settingsPath
    if (!$PSBoundParameters.ContainsKey('Php') -and $settings.Php) { $Php = $settings.Php }
    if ($settings.Mailpit -and !(Get-NetTCPConnection -State Listen -LocalPort $settings.SmtpPort -ErrorAction SilentlyContinue)) {
        Start-Process -WindowStyle Hidden -FilePath $settings.Mailpit -ArgumentList $settings.MailpitArguments
    }
    if ($settings.MySql -and !(Get-NetTCPConnection -State Listen -LocalPort $settings.DatabasePort -ErrorAction SilentlyContinue)) {
        Start-Process -WindowStyle Hidden -FilePath $settings.MySql -ArgumentList $settings.MySqlArguments
        for ($attempt = 0; $attempt -lt 30; $attempt++) {
            if (Get-NetTCPConnection -State Listen -LocalPort $settings.DatabasePort -ErrorAction SilentlyContinue) { break }
            Start-Sleep -Milliseconds 400
        }
    }
}
$phpExe = (Get-Command $Php -ErrorAction Stop).Source
$nodeExe = (Get-Command node -ErrorAction Stop).Source
if (!(Test-Path "$root/backend/.env") -or !(Test-Path "$root/backend/vendor/autoload.php") -or !(Test-Path "$root/chefshop/node_modules/@angular/cli/bin/ng.js")) {
    throw 'Complete the first-time setup in README.md, then run this launcher again.'
}
foreach ($port in 4200,8000) {
    if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
        throw "Port $port is already in use. If ChefShop is running, open http://localhost:4200/ in your browser."
    }
}
Push-Location "$root/backend"
try {
    & $phpExe artisan migrate:status
    if ($LASTEXITCODE -ne 0) { throw 'Check your MySQL connection and run php artisan migrate --seed.' }
    # Use the same public document root and front controller as the Laravel development server.
    $api = Start-Process -WindowStyle Hidden -PassThru -FilePath $phpExe -WorkingDirectory "$root/backend/public" -ArgumentList '-S','127.0.0.1:8000','../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php'
    Set-Location "$root/chefshop"
    Write-Host 'Open http://localhost:4200/#/ after Angular finishes building. Press Ctrl+C here to stop.'
    & $nodeExe node_modules/@angular/cli/bin/ng.js serve
} finally {
    if ($api -and !$api.HasExited) { $api.Kill() }
    Pop-Location
}
