#!/bin/bash

echo "========================================"
echo "EVENT MANAGEMENT SYSTEM"
echo "========================================"
echo ""

echo "Checking Python installation..."
python3 --version
if [ $? -ne 0 ]; then
    echo "ERROR: Python 3 is not installed"
    exit 1
fi

echo ""
echo "Starting Event Management System..."
echo "Server will be available at: http://localhost:8000"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

python3 app.py
