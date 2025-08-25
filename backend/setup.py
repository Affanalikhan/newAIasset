#!/usr/bin/env python3
"""
Setup script for AI Graphical Asset Generator Backend
"""

import os
import sys
import subprocess
import shutil
from pathlib import Path

def check_python_version():
    """Check if Python version is 3.8 or higher"""
    if sys.version_info < (3, 8):
        print("❌ Python 3.8 or higher is required")
        print(f"Current version: {sys.version}")
        return False
    print(f"✅ Python version: {sys.version.split()[0]}")
    return True

def install_requirements():
    """Install Python requirements"""
    print("📦 Installing Python dependencies...")
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
        print("✅ Dependencies installed successfully")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ Failed to install dependencies: {e}")
        return False

def setup_environment():
    """Setup environment configuration"""
    env_example = Path(".env.example")
    env_file = Path(".env")
    
    if not env_file.exists() and env_example.exists():
        print("⚙️ Creating .env file from template...")
        shutil.copy(env_example, env_file)
        print("✅ .env file created")
        print("📝 Please edit .env file with your API keys:")
        print("   - OPENAI_API_KEY (for DALL-E generation)")
        print("   - STABILITY_AI_KEY (for Stability AI)")
        print("   - REPLICATE_API_TOKEN (for Replicate models)")
        print("   - GITHUB_TOKEN (for GitHub integration)")
    else:
        print("ℹ️ .env file already exists")

def create_directories():
    """Create necessary storage directories"""
    directories = [
        "storage/uploads",
        "storage/assets", 
        "storage/datasets",
        "storage/exports"
    ]
    
    print("📁 Creating storage directories...")
    for directory in directories:
        Path(directory).mkdir(parents=True, exist_ok=True)
    print("✅ Storage directories created")

def initialize_database():
    """Initialize the database"""
    print("🗄️ Initializing database...")
    try:
        from app.database import engine
        from app.models import Base
        
        # Create all tables
        Base.metadata.create_all(bind=engine)
        print("✅ Database initialized")
        return True
    except Exception as e:
        print(f"❌ Failed to initialize database: {e}")
        return False

def main():
    """Main setup function"""
    print("🚀 AI Graphical Asset Generator Backend Setup")
    print("=" * 50)
    
    # Check Python version
    if not check_python_version():
        sys.exit(1)
    
    # Install requirements
    if not install_requirements():
        sys.exit(1)
    
    # Setup environment
    setup_environment()
    
    # Create directories
    create_directories()
    
    # Initialize database
    if not initialize_database():
        print("⚠️ Database initialization failed, but setup will continue")
    
    print("\n🎉 Setup completed successfully!")
    print("\n📋 Next steps:")
    print("1. Edit .env file with your API keys")
    print("2. Run: python main.py")
    print("3. Visit: http://localhost:8000")
    print("4. API Documentation: http://localhost:8000/docs")
    
    print("\n🔗 Useful commands:")
    print("  Start server: python main.py")
    print("  Start with uvicorn: uvicorn main:app --reload")
    print("  Run with Docker: docker build -t genart-backend . && docker run -p 8000:8000 genart-backend")

if __name__ == "__main__":
    main()
