# Wildash AWS EC2 - Concise Deployment Guide

This guide provides the essential commands for deploying and maintaining the Wildash application on an AWS EC2 instance.

---

### **Part 1: Initial Server Setup (One-Time Actions)**

#### **On Your Local Machine:**
1.  **Create and Download AWS Key Pair**
    * During EC2 instance creation (Ubuntu 22.04 LTS), create a key pair (e.g., `WildashKey.pem`) and download it.

2.  **Configure AWS Security Group**
    * Allow inbound traffic for `SSH` (port 22), `HTTP` (port 80), and `HTTPS` (port 443).

3.  **Fix Key Pair Permissions (for Windows)**
    * Right-click `WildashKey.pem` > Properties > Security > Advanced > Disable inheritance, remove all users except your own.

4.  **Connect to Server**
    * Replace `key_path` and `server_ip` with your own.
    ```powershell
    ssh -i "key_path.pem" ubuntu@server_ip
    ```

### **Part 2: Initial Github Permission (One-Time Actions)**

#### **On the EC2 Server:**
1.  **Generate Server's SSH Key**
    * Press Enter three times to accept defaults.
    ```bash
    ssh-keygen -t rsa -b 4096
    ```

2.  **Display Public Key**
    * Copy the entire output.
    ```bash
    cat ~/.ssh/id_rsa.pub
    ```

#### **On GitHub:**
1.  **Add Deploy Key**
    * Go to your private repository > Settings > Deploy keys > Add deploy key.
    * Paste the public key and do not grant write access.

---

### **Part 3: Initial Deployment**

1.  **Upload `deploy.sh` to Server**
    * Run this from your **local machine**.
    ```powershell
    scp -i "key_path.pem" ./deploy.sh ubuntu@server_ip:~/
    ```

2.  **Run Deployment Script**
    * Run these commands on the **EC2 server**.
    ```bash
    # Fix Windows line endings
    dos2unix deploy.sh
    # Make executable and run
    chmod +x deploy.sh && ./deploy.sh
    ```
    * Follow the prompts to enter the server IP and admin credentials.

---

### **Part 4: Application Updates**

1.  **Upload `update.sh` to Server (One-Time Action)**
    * Run this from your **local machine**.
    ```powershell
    scp -i "key_path.pem" ./update.sh ubuntu@server_ip:~/
    ```
    * Log into the server and run `dos2unix update.sh && chmod +x update.sh`.

2.  **Run Update Script (For Future Updates)**
    * Log into the **EC2 server** and run this command.
    ```bash
    ./update.sh
    ```