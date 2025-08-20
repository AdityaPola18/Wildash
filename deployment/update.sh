#!/bin/bash
# Automated Update Script for Wildash

echo "--- [1/6] Navigating to project directory... ---"
cd /home/ubuntu/wildash_webapp || { echo "Error: Project directory not found."; exit 1; }

echo "--- [2/6] Pulling latest code from GitHub... ---"
git pull origin main || { echo "Error: git pull failed. Check your git configuration."; exit 1; }

echo "--- [3/6] Updating backend dependencies and running migrations... ---"
source backend/venv/bin/activate
pip install -r backend/requirements.txt
python backend/manage.py migrate
deactivate

echo "--- [4/6] Updating frontend dependencies and rebuilding... ---"
cd frontend
npm install
sudo fallocate -l 4G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
export NODE_OPTIONS=--max-old-space-size=4096
npm run build || { echo "Error: npm run build failed."; exit 1; }
unset NODE_OPTIONS
sudo swapoff /swapfile && sudo rm /swapfile
cd ..

echo "--- [5/6] Re-collecting all static files... ---"
source backend/venv/bin/activate
python backend/manage.py collectstatic --noinput
deactivate

echo "--- [6/6] Restarting services to apply updates... ---"
sudo systemctl restart gunicorn
sudo systemctl restart nginx

echo ""
echo "✅ Update Successful! Your website is now running the latest version."