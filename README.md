# Mac Storage Cleaner

A modern macOS disk space analyzer and cleaner with a beautiful web UI. Clean up your Mac, find large files, remove duplicates, and free up valuable disk space.

![Mac Storage Cleaner](https://img.shields.io/badge/platform-macOS-lightgrey)
![Python](https://img.shields.io/badge/python-3.8+-blue)
![React](https://img.shields.io/badge/react-18-blue)

## Features

### 🔍 Disk Scanner
- View total, used, and free disk space
- Visual bar chart of largest folders
- Sorted by size for easy identification

### 🗑️ Cache Cleaner
- Find and clean system caches (`~/Library/Caches`)
- Browser caches (Chrome, Safari, Firefox)
- Developer caches (npm, yarn, pip)
- Xcode derived data
- System logs
- Trash folder
- "Safe to delete" labels for known cache locations

### 📁 Large File Finder
- Find files larger than specified size (default: 100MB)
- Sort by size, name, or modification date
- One-click delete with confirmation
- Shows file path and metadata

### 🔄 Duplicate File Finder
- Find duplicate files using MD5 hash comparison
- Groups duplicates together
- Shows total wasted space
- Keep one, delete others functionality

### 📱 iOS Backup Scanner
- Find old iPhone/iPad backups
- Located in `~/Library/Application Support/MobileSync/Backup`
- Shows backup size and date
- Easy cleanup of old backups

### 📜 Deletion Log
- Complete history of all deletions
- Timestamp, paths, and size freed
- Stored in `~/.mac_storage_cleaner/deletion_log.json`

## Tech Stack

**Backend:**
- Python 3.8+
- FastAPI (REST API)
- WebSocket support for real-time updates
- Pydantic for data validation

**Frontend:**
- React 18
- Tailwind CSS for styling
- Recharts for data visualization
- Lucide React for icons
- Axios for API calls
- Vite for build tooling

## Installation

### Prerequisites
- macOS (10.13 or later)
- Python 3.8 or higher
- Node.js 16 or higher
- npm or yarn

### Backend Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd mac-storage-cleaner
```

2. Install Python dependencies:
```bash
cd backend
pip install -r requirements.txt
```

3. Start the backend server:
```bash
python main.py
```

The API will be available at `http://localhost:8000`

### Frontend Setup

1. Install Node dependencies:
```bash
cd frontend
npm install
```

2. Start the development server:
```bash
npm run dev
```

The app will be available at `http://localhost:3000`

## Usage

1. **Start both servers** (backend and frontend)
2. Open your browser to `http://localhost:3000`
3. Select a feature from the tabs:
   - **Disk Scanner**: Click "Scan" to analyze your disk
   - **Cache Cleaner**: Click "Scan Caches" to find cleanable items
   - **Large Files**: Set minimum size and click "Find Large Files"
   - **Duplicates**: Click "Find Duplicates" to scan for duplicate files
   - **iOS Backups**: Click "Scan Backups" to find old device backups
   - **Deletion Log**: View history of deleted files

4. **Select items** to delete using checkboxes
5. **Click Delete** button (with trash icon)
6. **Confirm deletion** in the modal dialog
7. **View freed space** in the success message

## Safety Features

✅ **Never auto-deletes** - All deletions require explicit user confirmation

✅ **Confirmation dialogs** - Shows exactly what will be deleted and total size

✅ **"Safe to delete" labels** - Marks known cache folders as safe

✅ **Home directory only** - Prevents deletion of system files outside home directory

✅ **Deletion logging** - Keeps complete history of all deletions

✅ **Error handling** - Gracefully handles permission errors and missing files

## Internationalization

The app supports both English and Persian (Farsi) with full RTL (Right-to-Left) support:

- Click the **Globe icon** in the header to switch languages
- Persian interface includes RTL layout
- All text is translated including UI elements and messages

## Dark Mode

Toggle between light and dark themes:

- Click the **Sun/Moon icon** in the header
- Preference is saved in browser
- Smooth transitions between themes

## API Documentation

Once the backend is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Main Endpoints

- `GET /api/disk-info` - Get disk space information
- `GET /api/largest-folders` - Get largest folders
- `GET /api/caches` - Scan for cleanable caches
- `GET /api/large-files?min_size_mb=100` - Find large files
- `GET /api/duplicates` - Find duplicate files
- `GET /api/ios-backups` - Find iOS backups
- `POST /api/delete` - Delete files (requires paths array)
- `GET /api/deletion-log` - Get deletion history

## Building for Production

### Frontend
```bash
cd frontend
npm run build
```

The production build will be in `frontend/dist`

### Backend
The backend can be run with:
```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

For production, consider using:
- Gunicorn with Uvicorn workers
- Nginx as reverse proxy
- Process manager like systemd or supervisord

## Project Structure

```
mac-storage-cleaner/
├── backend/
│   ├── main.py              # FastAPI application
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx         # Main React component
│   │   ├── main.jsx        # React entry point
│   │   ├── index.css       # Tailwind CSS
│   │   └── translations.js # i18n translations
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
└── README.md
```

## Troubleshooting

### Backend Issues

**Permission Errors:**
- Some system folders may require elevated permissions
- The app will skip files/folders it cannot access

**Port Already in Use:**
```bash
# Change port in backend/main.py
uvicorn.run(app, host="0.0.0.0", port=8001)
```

### Frontend Issues

**API Connection Failed:**
- Ensure backend is running on port 8000
- Check proxy settings in `vite.config.js`

**Build Errors:**
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

## Performance Tips

- **Large file scanning** can take time on big directories
- **Duplicate detection** only scans files > 1MB to save time
- Use **specific minimum sizes** for large file finder
- Scans skip hidden directories (starting with `.`)

## Privacy & Security

- **All data stays local** - No external servers or telemetry
- **No network requests** except to your local API
- **Deletion logs stored locally** in `~/.mac_storage_cleaner/`
- **Open source** - Review the code yourself

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - See LICENSE file for details

## Acknowledgments

- Built with [FastAPI](https://fastapi.tiangolo.com/)
- UI powered by [React](https://react.dev/) and [Tailwind CSS](https://tailwindcss.com/)
- Charts by [Recharts](https://recharts.org/)
- Icons by [Lucide](https://lucide.dev/)

## Support

For issues, questions, or suggestions:
- Open an issue on GitHub
- Check existing issues for solutions

---

**⚠️ Important:** Always review what you're deleting before confirming. While the app has safety features, deleted files cannot be recovered unless you have backups.

**Made with ❤️ for macOS users**
