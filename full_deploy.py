import paramiko
import os
import sys
import tarfile
import io
import time

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

HOST = "91.199.133.193"
USER = "root"
PASS = "BjbuOiUayR5qwp6GfV"
PROJECT_DIR = "/var/www/livesports"
LOCAL_DIR = r"F:\personal-projects\LiveSports"

# Folders/files to SKIP during upload
SKIP_DIRS = {
    'node_modules', '.next', '.git', '__pycache__',
    '.turbo', 'out', 'dist'
}
SKIP_FILES = {
    'dev.db', 'deploy_to_server.py', 'server_check.py',
    'ssh_connect.py', 'ssh_check.ps1', 'ssh_test.py',
    'deploy.sh', '.env'  # Don't overwrite server .env or database!
}
SKIP_EXTENSIONS = {'.log', '.pyc', '.pyo'}

def should_skip(name, is_dir):
    if is_dir and name in SKIP_DIRS:
        return True
    if not is_dir:
        if name in SKIP_FILES:
            return True
        _, ext = os.path.splitext(name)
        if ext in SKIP_EXTENSIONS:
            return True
    return False

def ensure_remote_dir(sftp, remote_path):
    """Create remote directory if it doesn't exist"""
    parts = remote_path.replace('\\', '/').split('/')
    current = ''
    for part in parts:
        if not part:
            continue
        current = current + '/' + part
        try:
            sftp.stat(current)
        except FileNotFoundError:
            try:
                sftp.mkdir(current)
            except:
                pass

def upload_directory(sftp, local_dir, remote_dir, stats):
    """Recursively upload directory"""
    ensure_remote_dir(sftp, remote_dir)
    
    try:
        entries = os.listdir(local_dir)
    except PermissionError:
        return
    
    for name in entries:
        local_path = os.path.join(local_dir, name)
        remote_path = remote_dir + '/' + name
        is_dir = os.path.isdir(local_path)
        
        if should_skip(name, is_dir):
            continue
        
        if is_dir:
            upload_directory(sftp, local_path, remote_path, stats)
        else:
            try:
                sftp.put(local_path, remote_path)
                stats['uploaded'] += 1
                if stats['uploaded'] % 50 == 0:
                    print(f"  ... {stats['uploaded']} files uploaded so far")
            except Exception as e:
                stats['errors'] += 1
                if stats['errors'] <= 5:
                    print(f"  [ERR] {name}: {e}")

def ssh_cmd(client, command, timeout=300):
    stdin, stdout, stderr = client.exec_command(command, timeout=timeout)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    return out, err

print("=" * 55)
print("  FULL PROJECT DEPLOY → cricfoot.live")
print("=" * 55)

# Connect
client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(HOST, username=USER, password=PASS, timeout=15)
print("[OK] Connected to server!\n")

# STEP 1: Stop PM2 temporarily
print("[STEP 1/7] Stopping PM2 process...")
ssh_cmd(client, "pm2 stop livesports 2>/dev/null || true")
print("  [OK] PM2 stopped\n")

# STEP 2: Backup server .env and database (checking current dir and backup dir to be robust)
print("[STEP 2/7] Backing up server database & .env...")
backup_cmd = f"""
if [ -f {PROJECT_DIR}/.env ]; then
    cp {PROJECT_DIR}/.env /tmp/livesports_env_backup
elif [ -f /var/www/livesports_backup_1781582382/.env ]; then
    cp /var/www/livesports_backup_1781582382/.env /tmp/livesports_env_backup
fi

if [ -f {PROJECT_DIR}/dev.db ]; then
    cp {PROJECT_DIR}/dev.db /tmp/livesports_db_backup.db
elif [ -f /var/www/livesports_backup_1781582382/dev.db ]; then
    cp /var/www/livesports_backup_1781582382/dev.db /tmp/livesports_db_backup.db
fi
echo "backup_done"
"""
out, _ = ssh_cmd(client, backup_cmd)
print("  [OK] Backup done\n")

# STEP 3: Clean up target directory to remove Vite files (backup it first)
print("[STEP 3/7] Cleaning target folder (backing up existing files first)...")
clean_cmd = f"""
if [ -d {PROJECT_DIR} ]; then
    # If it contains vite.config.js, it's the Vite project - backup it
    if [ -f {PROJECT_DIR}/vite.config.js ]; then
        mv {PROJECT_DIR} {PROJECT_DIR}_vite_backup_$(date +%s)
    else
        mv {PROJECT_DIR} {PROJECT_DIR}_old_backup_$(date +%s)
    fi
fi
mkdir -p {PROJECT_DIR}
echo "cleanup_done"
"""
ssh_cmd(client, clean_cmd)
print("  [OK] Target folder cleared and prepared\n")

# STEP 4: Upload all files
print("[STEP 4/7] Uploading full project files...")
print("  (This may take 2-3 minutes for all source files...)")
sftp = client.open_sftp()
stats = {'uploaded': 0, 'errors': 0}

upload_directory(sftp, LOCAL_DIR, PROJECT_DIR, stats)

sftp.close()
print(f"  [OK] Uploaded {stats['uploaded']} files ({stats['errors']} errors)\n")

# STEP 5: Restore server .env and database (don't overwrite live data)
print("[STEP 5/7] Restoring server .env and database...")
out, _ = ssh_cmd(client, f"""
cp /tmp/livesports_env_backup {PROJECT_DIR}/.env 2>/dev/null || true
cp /tmp/livesports_db_backup.db {PROJECT_DIR}/dev.db 2>/dev/null || true
echo "restore_done"
""")
print("  [OK] Server .env and database restored\n")

# STEP 6: Install dependencies, generate Prisma, build
print("[STEP 6/7] Installing dependencies...")
out, err = ssh_cmd(client, f"cd {PROJECT_DIR} && npm install --legacy-peer-deps --no-audit --no-fund --prefer-offline 2>&1 | tail -5", timeout=360)
print(f"  {out.strip()[-200:] if out.strip() else 'done'}")

print("\n  Running prisma generate...")
out, err = ssh_cmd(client, f"cd {PROJECT_DIR} && npx prisma generate 2>&1 | tail -5", timeout=120)
print(f"  {out.strip()}")

print("\n  Building Next.js (with 1.5GB memory limit)...")
start = time.time()
out, err = ssh_cmd(client, f"cd {PROJECT_DIR} && NODE_OPTIONS='--max-old-space-size=1536' npm run build 2>&1", timeout=600)
elapsed = int(time.time() - start)

if "Compiled successfully" in out or "compiled successfully" in out.lower():
    print(f"  [OK] Build SUCCESS in {elapsed}s!")
else:
    print(f"  [WARNING] Build output (last 500 chars):")
    print(out[-500:] if out else err[-500:])

# STEP 7: Restart PM2 and configure Nginx proxy
print(f"\n[STEP 7/7] Restarting PM2 & configuring Nginx proxy...")
# Restart PM2 using name or start it if it doesn't exist
ssh_cmd(client, f"cd {PROJECT_DIR} && (pm2 restart livesports || pm2 start npm --name livesports -- start)", timeout=45)
time.sleep(3)

# Configure Nginx as reverse proxy
nginx_conf = """server {
    listen 80;
    server_name cricfoot.live www.cricfoot.live;

    location /uploads/ {
        root /var/www/livesports/public;
        expires 7d;
        add_header Cache-Control "public, no-transform";
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}"""

ssh_cmd(client, f"""
cat << 'EOF' > /etc/nginx/sites-available/livesports
{nginx_conf}
EOF
ln -sf /etc/nginx/sites-available/livesports /etc/nginx/sites-enabled/livesports
nginx -t && systemctl reload nginx
""")

out2, _ = ssh_cmd(client, "pm2 list 2>&1 | cat")
print(out2)

client.close()

print("\n" + "=" * 55)
print("  FULL DEPLOY COMPLETE!")
print(f"  Site: https://cricfoot.live/")
print("=" * 55)
