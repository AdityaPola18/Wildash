#!/bin/bash
# Wildash AWS EC2 Final One-Click Deployment Script

error_exit() { echo "Error: $1" >&2; exit 1; }

# --- Collect User Information ---
echo "Welcome to the Wildash Final Deployment Script!"
read -p "Please enter your EC2 server's public IP address: " SERVER_IP
if [ -z "$SERVER_IP" ]; then error_exit "IP address cannot be empty."; fi
read -p "Enter the desired username for the Django admin account: " DJANGO_SUPERUSER_NAME
read -p "Enter the desired email for the Django admin account: " DJANGO_SUPERUSER_EMAIL
read -sp "Enter the desired password for the Django admin account: " DJANGO_SUPERUSER_PASSWORD
echo

# --- Define Paths ---
PROJECT_DIR="/home/ubuntu/wildash_webapp"
VIRTUAL_ENV_DIR="$PROJECT_DIR/backend/venv"

# --- Step 1: Install System Dependencies ---
echo "--> [1/7] Installing system dependencies..."
sudo apt-get update || error_exit "System update failed."
sudo apt-get install -y python3-pip python3-dev python3-venv nginx curl git dos2unix || error_exit "Failed to install base dependencies."
curl -sL https://deb.nodesource.com/setup_16.x | sudo -E bash - && sudo apt-get install -y nodejs || error_exit "Failed to install Node.js."

# --- Step 2: Clone Git Repository ---
echo "--> [2/7] Cloning project from GitHub..."
ssh-keyscan github.com >> ~/.ssh/known_hosts
git clone "git@github.com:QingrongY/WilDash_webapp.git" "$PROJECT_DIR" || error_exit "Failed to clone repository. Ensure the Deploy Key is set up correctly in GitHub."
cd "$PROJECT_DIR" || error_exit "Failed to enter project directory."

# --- Step 3: Configure Backend ---
echo "--> [3/7] Configuring Django backend..."
cd "$PROJECT_DIR/backend" || error_exit "Failed to enter backend directory."
python3 -m venv venv && source venv/bin/activate || error_exit "Failed to create or activate virtual environment."
pip install --upgrade pip && pip install -r requirements.txt && pip install gunicorn || error_exit "Failed to install Python dependencies."

# --- Step 4: Configure settings.py ---
echo "--> [4/7] Automatically configuring settings.py..."
sed -i "s/^SECRET_KEY = .*/SECRET_KEY = '$(openssl rand -base64 48)'/" core/settings.py
sed -i "s/^DEBUG = .*/DEBUG = False/" core/settings.py
sed -i "/^ALLOWED_HOSTS = .*/c\ALLOWED_HOSTS = ['$SERVER_IP', 'localhost', '127.0.0.1']" core/settings.py
sed -i "/^STATIC_URL = .*/a STATIC_ROOT = BASE_DIR / 'static'\nSTATICFILES_DIRS = [BASE_DIR / '../frontend/build']" core/settings.py

# --- Step 5: Set Up Database and Static Files ---
echo "--> [5/7] Initializing database and collecting static files..."
python manage.py makemigrations && python manage.py migrate || error_exit "Database migration failed."
export DJANGO_SUPERUSER_USERNAME=$DJANGO_SUPERUSER_NAME DJANGO_SUPERUSER_EMAIL=$DJANGO_SUPERUSER_EMAIL DJANGO_SUPERUSER_PASSWORD=$DJANGO_SUPERUSER_PASSWORD
python manage.py createsuperuser --noinput || true
python manage.py collectstatic --noinput || error_exit "collectstatic command failed."
deactivate

# --- Step 6: Build Frontend (with memory fix) ---
echo "--> [6/7] Building frontend (memory fix enabled)..."
sudo fallocate -l 4G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
cd "$PROJECT_DIR/frontend" || error_exit "Failed to enter frontend directory."
npm install || error_exit "npm install failed."
export NODE_OPTIONS=--max-old-space-size=4096
npm run build || error_exit "npm run build failed."
unset NODE_OPTIONS
sudo swapoff /swapfile && sudo rm /swapfile

# --- Step 7: Configure and Start Services ---
echo "--> [7/7] Configuring and starting Gunicorn and Nginx..."
sudo bash -c 'cat > /etc/systemd/system/gunicorn.service' << EOF
[Unit]
Description=gunicorn daemon for wildash
After=network.target
[Service]
User=ubuntu
Group=ubuntu
WorkingDirectory=$PROJECT_DIR/backend
ExecStart=$VIRTUAL_ENV_DIR/bin/gunicorn --workers 1 --bind unix:$PROJECT_DIR/backend/gunicorn.sock core.wsgi:application
[Install]
WantedBy=multi-user.target
EOF
sudo bash -c 'cat > /etc/nginx/sites-available/wildash' << EOF
server {
    listen 80;
    server_name $SERVER_IP;
    location = /favicon.ico { access_log off; log_not_found off; }
    location /static/ { root $PROJECT_DIR/backend; }
    location /api {
        proxy_set_header Host \$http_host;
        proxy_pass http://unix:$PROJECT_DIR/backend/gunicorn.sock;
    }
    location / {
        root $PROJECT_DIR/frontend/build;
        try_files \$uri /index.html;
    }
}
EOF
if [ -L /etc/nginx/sites-enabled/default ]; then sudo rm /etc/nginx/sites-enabled/default; fi
sudo ln -sf /etc/nginx/sites-available/wildash /etc/nginx/sites-enabled/
sudo systemctl daemon-reload
sudo systemctl restart gunicorn && sudo systemctl enable gunicorn
sudo systemctl restart nginx
chmod o+x /home/ubuntu

echo ""
echo "✅ Deployment Successful! Access your application at: http://$SERVER_IP"