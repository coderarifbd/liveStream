import subprocess
import sys

server = "root@91.199.133.193"
password = "BjbuOiUayR5qwp6GfV"

def ssh_run(command, timeout=60):
    """Run SSH command using sshpass-style via Python subprocess with pexpect-like approach"""
    import subprocess
    
    # Use ssh with StrictHostKeyChecking disabled and write password via stdin approach
    # We'll create a temp SSH key instead - first check what's on server
    proc = subprocess.run(
        ["ssh", "-o", "StrictHostKeyChecking=no", "-o", "ConnectTimeout=10", 
         "-o", "BatchMode=yes", server, command],
        capture_output=True, text=True, timeout=timeout
    )
    return proc.stdout, proc.stderr, proc.returncode

# Test connection (will fail without key but shows if server is reachable)
out, err, code = ssh_run("echo connected && find /root /var/www -name 'next.config.mjs' 2>/dev/null | head -5")
print("STDOUT:", out)
print("STDERR:", err)
print("CODE:", code)
