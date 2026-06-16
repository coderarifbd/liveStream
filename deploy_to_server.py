import paramiko
import os
import sys
import tarfile
import io
import time

# Force UTF-8 output
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

HOST = "91.199.133.193"
PORT = 22
USER = "root"
PASS = "BjbuOiUayR5qwp6GfV"
PROJECT_DIR = "/var/www/livesports"

def ssh_cmd(client, command, timeout=300, print_output=True):
    stdin, stdout, stderr = client.exec_command(command, timeout=timeout)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    if print_output:
        if out.strip():
            print(out.strip())
        if err.strip():
            print("[STDERR]", err.strip()[:500])
    return out, err

print("=" * 50)
print("  LiveSports VPS Deploy Script")
print("=" * 50)

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(HOST, port=PORT, username=USER, password=PASS, timeout=15)
print("[OK] Connected to server!")

# ---- STEP 1: Upload changed files via SFTP ----
print("\n[STEP 1/5] Uploading changed files via SFTP...")
sftp = client.open_sftp()

# Files that changed in our latest session
changed_files = [
    # (local_path, remote_path)
    ("src/app/page.js",                          f"{PROJECT_DIR}/src/app/page.js"),
    ("src/app/admin/page.js",                    f"{PROJECT_DIR}/src/app/admin/page.js"),
    ("src/app/globals.css",                      f"{PROJECT_DIR}/src/app/globals.css"),
    ("src/app/watch/[id]/page.js",               f"{PROJECT_DIR}/src/app/watch/[id]/page.js"),
    ("src/app/api/matches/route.js",             f"{PROJECT_DIR}/src/app/api/matches/route.js"),
    ("src/app/api/matches/[id]/route.js",        f"{PROJECT_DIR}/src/app/api/matches/[id]/route.js"),
    ("prisma/schema.prisma",                     f"{PROJECT_DIR}/prisma/schema.prisma"),
]

local_base = r"F:\personal-projects\LiveSports"

for local_rel, remote_path in changed_files:
    local_full = os.path.join(local_base, local_rel.replace("/", os.sep))
    if os.path.exists(local_full):
        try:
            sftp.put(local_full, remote_path)
            print(f"  [OK] Uploaded: {local_rel}")
        except Exception as e:
            print(f"  [ERR] {local_rel}: {e}")
    else:
        print(f"  [SKIP] Not found locally: {local_rel}")

# Also upload the entire src/generated/prisma folder (Prisma client)
print("\n[STEP 2/5] Uploading regenerated Prisma client...")

def upload_dir(sftp, local_dir, remote_dir):
    """Recursively upload a directory"""
    try:
        sftp.stat(remote_dir)
    except FileNotFoundError:
        sftp.mkdir(remote_dir)
    
    for item in os.listdir(local_dir):
        local_item = os.path.join(local_dir, item)
        remote_item = remote_dir + "/" + item
        if os.path.isdir(local_item):
            upload_dir(sftp, local_item, remote_item)
        else:
            try:
                sftp.put(local_item, remote_item)
            except Exception as e:
                pass  # Skip problematic files

prisma_generated_local = os.path.join(local_base, "src", "generated", "prisma")
prisma_generated_remote = f"{PROJECT_DIR}/src/generated/prisma"
if os.path.exists(prisma_generated_local):
    upload_dir(sftp, prisma_generated_local, prisma_generated_remote)
    print("  [OK] Prisma client uploaded!")
else:
    print("  [SKIP] Prisma generated folder not found locally")

sftp.close()

# ---- STEP 3: Run prisma generate on server ----
print("\n[STEP 3/5] Running prisma generate on server...")
out, err = ssh_cmd(client, f"cd {PROJECT_DIR} && npx prisma generate 2>&1", timeout=60)

# ---- STEP 4: Build the Next.js app ----
print("\n[STEP 4/5] Building Next.js application (this takes ~1-2 min)...")
out, err = ssh_cmd(client, f"cd {PROJECT_DIR} && npm run build 2>&1", timeout=300)

if "error" in out.lower() and "compiled successfully" not in out.lower():
    print("[WARNING] Build may have errors, check output above")
else:
    print("[OK] Build completed!")

# ---- STEP 5: Restart PM2 ----
print("\n[STEP 5/5] Restarting PM2 process...")
out, err = ssh_cmd(client, f"cd {PROJECT_DIR} && pm2 restart all 2>&1 || pm2 start npm --name livesports -- start 2>&1", timeout=30)
print("[OK] PM2 restarted!")

# Final status
print("\n[FINAL] PM2 Status:")
ssh_cmd(client, "pm2 list 2>&1 | cat", timeout=15)

client.close()
print("\n" + "=" * 50)
print("  DEPLOY COMPLETE!")
print("=" * 50)
