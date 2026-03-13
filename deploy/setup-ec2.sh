#!/bin/bash
# ===========================================
# Congress Analysis - AWS EC2 Setup Script
# ===========================================
# 1. Launch Amazon Linux 2023 t3.micro (free tier)
# 2. SSH into the instance
# 3. Run this script:
#    curl -sSL https://raw.githubusercontent.com/YOUR_REPO/main/deploy/setup-ec2.sh | bash
#
# Or manually copy and paste below:

set -e

echo "=== Congress Analysis EC2 Setup ==="

# 1. Install Docker
sudo yum update -y
sudo yum install -y docker git
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker ec2-user

# 2. Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# 3. Clone repo (or upload files)
echo ""
echo "=== Setup complete ==="
echo ""
echo "Next steps:"
echo "  1. Upload your project files to ~/congress-analysis/"
echo "     scp -r ./congress-analysis ec2-user@YOUR_IP:~/"
echo ""
echo "  2. Build and start:"
echo "     cd ~/congress-analysis"
echo "     docker-compose up -d --build"
echo ""
echo "  3. Check logs:"
echo "     docker-compose logs -f"
echo ""
echo "  4. Open port 3001 in EC2 Security Group (or use 80 with nginx)"
echo ""
echo "  5. Access: http://YOUR_EC2_PUBLIC_IP:3001"
