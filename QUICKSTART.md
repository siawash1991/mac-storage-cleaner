# Quick Start Guide

Get Mac Storage Cleaner running in 3 simple steps!

## Prerequisites

Make sure you have:
- ✅ macOS 10.13 or later
- ✅ Python 3.8+ (`python3 --version`)
- ✅ Node.js 16+ (`node --version`)
- ✅ pip (`pip3 --version`)

## Installation

### Option 1: Automatic (Recommended)

```bash
# Make the startup script executable
chmod +x start.sh

# Install Python dependencies
cd backend
pip3 install -r requirements.txt
cd ..

# Run the app
./start.sh
```

The app will automatically:
- Start the backend server on port 8000
- Install frontend dependencies (if needed)
- Start the frontend on port 3000
- Open http://localhost:3000 in your browser

### Option 2: Manual

**Terminal 1 - Backend:**
```bash
cd backend
pip3 install -r requirements.txt
python3 main.py
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:3000

## First Time Usage

1. **Scan Your Disk**
   - Click "Disk Scanner" tab
   - Click "Scan" button
   - View total/used/free space and largest folders

2. **Find Caches to Clean**
   - Click "Caches Cleaner" tab
   - Click "Scan Caches"
   - Select items with checkboxes
   - Click "Clean Selected"
   - Confirm deletion

3. **Find Large Files**
   - Click "Large Files" tab
   - Set minimum size (default: 100 MB)
   - Click "Find Large Files"
   - Review and delete unwanted files

4. **Find Duplicates**
   - Click "Duplicate Files" tab
   - Click "Find Duplicates"
   - Keep one copy, delete others

5. **Check iOS Backups**
   - Click "iOS Backups" tab
   - Click "Scan Backups"
   - Delete old backups you don't need

## Tips

💡 **Start with Cache Cleaner** - It's the safest and can free up GBs

💡 **Use Dark Mode** - Click the moon/sun icon for eye comfort

💡 **Switch Language** - Click the globe icon for Persian/English

💡 **Check Deletion Log** - View history of what you've deleted

## Safety

✅ All deletions require confirmation
✅ "Safe to delete" labels on known cache folders
✅ Complete deletion history logged
✅ Only works in your home directory

## Troubleshooting

**Backend won't start:**
```bash
# Try a different port
cd backend
# Edit main.py, change port 8000 to 8001
python3 main.py
```

**Frontend can't connect:**
```bash
# Make sure backend is running first
curl http://localhost:8000/
# Should return: {"message":"Mac Storage Cleaner API"}
```

**Port already in use:**
```bash
# Find and kill the process
lsof -ti:8000 | xargs kill -9  # Backend
lsof -ti:3000 | xargs kill -9  # Frontend
```

## Need Help?

- 📖 Read the full [README.md](README.md)
- 🐛 Report issues on GitHub
- 📚 Check API docs at http://localhost:8000/docs

---

Happy cleaning! 🧹✨
