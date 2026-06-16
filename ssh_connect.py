import paramiko
import os
import sys
import time

HOST = "91.199.133.193"
PORT = 22
USER = "root"
PASS = "BjbuOiUayR5qwp6GfV"

def ssh_cmd(client, command, timeout=120):
    stdin, stdout, stderr = client.exec_command(command, timeout=timeout)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    return out, err

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(HOST, port=PORT, username=USER, password=PASS, timeout=15)
print("[OK] Connected to server!")

# Step 1: Find project directory
print("\n[1] Finding project directory...")
out, err = ssh_cmd(client, "find /root /var/www /home -name 'next.config.mjs' 2>/dev/null | head -5")
print("Result:", out.strip() or "(not found)")

# Step 2: PM2 status
print("\n[2] PM2 status...")
out2, err2 = ssh_cmd(client, "pm2 list 2>/dev/null || echo 'PM2_NOT_FOUND'")
print(out2)

# Step 3: Show /root contents
print("\n[3] /root directory contents...")
out3, err3 = ssh_cmd(client, "ls -la /root/ 2>/dev/null")
print(out3)

# Step 4: Show /var/www contents
print("\n[4] /var/www contents...")
out4, err4 = ssh_cmd(client, "ls -la /var/www/ 2>/dev/null || echo 'no /var/www'")
print(out4)

# Step 5: Node/npm version
print("\n[5] Node/npm versions...")
out5, err5 = ssh_cmd(client, "node --version 2>/dev/null; npm --version 2>/dev/null; which node 2>/dev/null")
print(out5)

client.close()
print("\n[DONE] Server recon complete!")
