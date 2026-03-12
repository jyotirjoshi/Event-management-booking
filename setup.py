#!/usr/bin/env python3
"""
Setup script for Event Management System
"""
import os
import sys

def create_directories():
    """Create necessary directories"""
    directories = [
        'static',
        'static/qrcodes',
        'templates'
    ]

    for directory in directories:
        if not os.path.exists(directory):
            os.makedirs(directory, exist_ok=True)
            print(f"✅ Created directory: {directory}")
        else:
            print(f"✓ Directory exists: {directory}")

def check_credentials():
    """Check if credentials.json exists"""
    if not os.path.exists('credentials.json'):
        print("\n⚠️  WARNING: credentials.json not found!")
        print("Please download your Google Service Account credentials and save as credentials.json")
        return False
    else:
        print("✅ Found credentials.json")
        return True

def check_env_file():
    """Check if .env.python exists"""
    if not os.path.exists('.env.python'):
        print("\n⚠️  WARNING: .env.python not found!")
        print("Please copy .env.python.example to .env.python and fill in your details")
        return False
    else:
        print("✅ Found .env.python")
        return True

def main():
    print("=" * 60)
    print("Event Management System - Setup")
    print("=" * 60)
    print()

    print("📁 Creating directories...")
    create_directories()
    print()

    print("🔍 Checking configuration files...")
    has_credentials = check_credentials()
    has_env = check_env_file()
    print()

    if not has_credentials or not has_env:
        print("❌ Setup incomplete. Please fix the warnings above.")
        print()
        print("Next steps:")
        if not has_credentials:
            print("1. Download Google Service Account credentials")
            print("   - Go to Google Cloud Console")
            print("   - Create service account and download JSON")
            print("   - Save as credentials.json")
        if not has_env:
            print("2. Configure environment variables")
            print("   - Copy .env.python.example to .env.python")
            print("   - Fill in your Gmail and event details")
        sys.exit(1)
    else:
        print("✅ Setup complete!")
        print()
        print("🚀 To start the application:")
        print("   python app.py")
        print()
        print("📝 Then open: http://localhost:8000")

if __name__ == '__main__':
    main()
