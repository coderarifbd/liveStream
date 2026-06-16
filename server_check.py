import paramiko
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

HOST = "91.199.133.193"
USER = "root"
PASS = "BjbuOiUayR5qwp6GfV"
PROJECT_DIR = "/var/www/livesports"

def ssh_cmd(client, command, timeout=60):
    stdin, stdout, stderr = client.exec_command(command, timeout=timeout)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    return out, err

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(HOST, username=USER, password=PASS, timeout=15)
print("[OK] Connected!\n")

# Check nginx config to see what port/how site is served
print("=== Nginx config ===")
out, _ = ssh_cmd(client, "cat /etc/nginx/sites-enabled/* 2>/dev/null || cat /etc/nginx/nginx.conf 2>/dev/null | head -60")
print(out)

print("=== PM2 ecosystem / startup ===")
out, _ = ssh_cmd(client, "cat /var/www/livesports/ecosystem.config.js 2>/dev/null || pm2 show livesports 2>/dev/null | head -30")
print(out)

print("=== What port is livesports running on ===")
out, _ = ssh_cmd(client, "pm2 show livesports 2>/dev/null | grep -i 'exec mode\\|status\\|port\\|script\\|args\\|env'")
print(out)

print("=== Actual server env vars ===")
out, _ = ssh_cmd(client, f"cat {PROJECT_DIR}/.env.production 2>/dev/null || cat {PROJECT_DIR}/.env.local 2>/dev/null || echo 'no extra env files'")
print(out)

print("=== Check if there's a second deployment folder ===")
out, _ = ssh_cmd(client, "find /var/www /root /home -name 'package.json' -not -path '*/node_modules/*' 2>/dev/null")
print(out)

client.close()
