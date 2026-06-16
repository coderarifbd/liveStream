$server = "91.199.133.193"
$user = "root"
$pass = "BjbuOiUayR5qwp6GfV"

# Install Posh-SSH if not available
if (-not (Get-Module -ListAvailable -Name Posh-SSH)) {
    Write-Host "Installing Posh-SSH..." -ForegroundColor Yellow
    Install-Module -Name Posh-SSH -Force -Scope CurrentUser
}

Import-Module Posh-SSH

$secPass = ConvertTo-SecureString $pass -AsPlainText -Force
$cred = New-Object System.Management.Automation.PSCredential($user, $secPass)

Write-Host "Connecting to $server..." -ForegroundColor Cyan
$session = New-SSHSession -ComputerName $server -Credential $cred -AcceptKey

$result = Invoke-SSHCommand -SessionId $session.SessionId -Command @"
# Find project
PROJECT_DIR=""
for dir in /root/livesports /root/LiveSports /var/www/livesports /var/www/LiveSports /home/livesports; do
  if [ -d "\$dir" ]; then
    PROJECT_DIR="\$dir"
    break
  fi
done

if [ -z "\$PROJECT_DIR" ]; then
  PROJECT_DIR=\$(find /root /var/www -name "next.config.mjs" 2>/dev/null | head -1 | xargs dirname 2>/dev/null)
fi

echo "PROJECT: \$PROJECT_DIR"
ls -la \$PROJECT_DIR 2>/dev/null | head -20
pm2 list 2>/dev/null
"@

Write-Host $result.Output
Remove-SSHSession -SessionId $session.SessionId
