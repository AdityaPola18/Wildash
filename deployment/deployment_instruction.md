# Wildash AWS EC2 - Concise Deployment Guide (Repository Scripts)

This guide provides the essential commands for deploying and maintaining the Wildash application on an AWS EC2 instance, using scripts stored within the project repository.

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

### **Part 2: Get Github Repository Permission (One-Time Actions)**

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

1.  **Clone the Repository**
    * Run these commands on the **EC2 server**.
    ```bash
    ssh-keyscan github.com >> ~/.ssh/known_hosts
    git clone git@github.com:QingrongY/WilDash_webapp.git
    ```

2.  **Run the Deployment Script**
    * The script is now inside the cloned folder.
    ```bash
    # Navigate into the deployment folder
    cd wildash_webapp/deployment

    # Fix Windows line endings (if necessary)
    dos2unix deploy.sh

    # Make executable and run
    chmod +x deploy.sh && ./deploy.sh
    ```
    * Follow the prompts to enter the server IP and admin credentials.

---

### **Part 4: Application Updates**

1.  **Run the Update Script (For Future Updates)**
    * Log into the **EC2 server**, navigate to the project's `deployment` folder, and run the script.
    ```bash
    # Navigate to the deployment folder from your home directory
    cd wildash_webapp/deployment

    # Run the update script
    ./update.sh
    ```