"""
macOS Disk Space Analyzer and Cleaner - FastAPI Backend
"""
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
import os
import subprocess
import json
from datetime import datetime
import hashlib
from pathlib import Path
import asyncio
from collections import defaultdict

app = FastAPI(title="Mac Storage Cleaner API")

# CORS middleware for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Models
class DiskInfo(BaseModel):
    total: int
    used: int
    free: int
    percent: float
    mount_point: str

class FileInfo(BaseModel):
    path: str
    size: int
    modified: str
    is_dir: bool

class CacheInfo(BaseModel):
    category: str
    path: str
    size: int
    safe_to_delete: bool
    description: str

class DeleteRequest(BaseModel):
    paths: List[str]

class DeleteResponse(BaseModel):
    success: bool
    deleted_files: List[str]
    errors: List[str]
    total_freed: int

# Utility functions
def get_size(path: str) -> int:
    """Get size of file or directory in bytes"""
    total = 0
    try:
        if os.path.isfile(path):
            return os.path.getsize(path)
        for dirpath, dirnames, filenames in os.walk(path):
            for filename in filenames:
                filepath = os.path.join(dirpath, filename)
                try:
                    total += os.path.getsize(filepath)
                except (OSError, FileNotFoundError):
                    pass
    except (OSError, FileNotFoundError):
        pass
    return total

def format_size(size: int) -> str:
    """Format bytes to human readable size"""
    for unit in ['B', 'KB', 'MB', 'GB', 'TB']:
        if size < 1024.0:
            return f"{size:.2f} {unit}"
        size /= 1024.0
    return f"{size:.2f} PB"

def get_file_hash(filepath: str, chunk_size: int = 8192) -> str:
    """Calculate MD5 hash of file"""
    md5 = hashlib.md5()
    try:
        with open(filepath, 'rb') as f:
            while chunk := f.read(chunk_size):
                md5.update(chunk)
        return md5.hexdigest()
    except:
        return ""

def log_deletion(paths: List[str], total_size: int):
    """Log deleted files"""
    log_dir = os.path.expanduser("~/.mac_storage_cleaner")
    os.makedirs(log_dir, exist_ok=True)
    log_file = os.path.join(log_dir, "deletion_log.json")

    entry = {
        "timestamp": datetime.now().isoformat(),
        "paths": paths,
        "total_size": total_size,
        "total_size_formatted": format_size(total_size)
    }

    logs = []
    if os.path.exists(log_file):
        try:
            with open(log_file, 'r') as f:
                logs = json.load(f)
        except:
            logs = []

    logs.append(entry)

    with open(log_file, 'w') as f:
        json.dump(logs, f, indent=2)

# API Endpoints

@app.get("/")
async def root():
    return {"message": "Mac Storage Cleaner API", "version": "1.0.0"}

@app.get("/api/disk-info", response_model=DiskInfo)
async def get_disk_info():
    """Get disk space information"""
    try:
        # Get home directory
        home = os.path.expanduser("~")
        stat = os.statvfs(home)

        total = stat.f_blocks * stat.f_frsize
        free = stat.f_bavail * stat.f_frsize
        used = total - free
        percent = (used / total) * 100 if total > 0 else 0

        return DiskInfo(
            total=total,
            used=used,
            free=free,
            percent=round(percent, 2),
            mount_point=home
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/largest-folders")
async def get_largest_folders(limit: int = 20):
    """Get largest folders in home directory"""
    home = os.path.expanduser("~")
    folders = []

    try:
        # Get immediate subdirectories in home
        for item in os.listdir(home):
            path = os.path.join(home, item)
            if os.path.isdir(path) and not item.startswith('.'):
                try:
                    size = get_size(path)
                    if size > 0:
                        folders.append({
                            "path": path,
                            "name": item,
                            "size": size,
                            "size_formatted": format_size(size)
                        })
                except:
                    pass

        # Sort by size descending
        folders.sort(key=lambda x: x['size'], reverse=True)
        return folders[:limit]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/caches")
async def get_caches():
    """Scan for cleanable caches"""
    home = os.path.expanduser("~")
    caches = []

    cache_locations = [
        {
            "path": os.path.join(home, "Library", "Caches"),
            "category": "System Caches",
            "safe": True,
            "description": "Application cache files"
        },
        {
            "path": os.path.join(home, "Library", "Logs"),
            "category": "System Logs",
            "safe": True,
            "description": "Application log files"
        },
        {
            "path": os.path.join(home, ".Trash"),
            "category": "Trash",
            "safe": True,
            "description": "Files in Trash"
        },
        {
            "path": os.path.join(home, "Library", "Application Support", "Google", "Chrome", "Default", "Cache"),
            "category": "Browser Cache",
            "safe": True,
            "description": "Google Chrome cache"
        },
        {
            "path": os.path.join(home, "Library", "Caches", "com.apple.Safari"),
            "category": "Browser Cache",
            "safe": True,
            "description": "Safari cache"
        },
        {
            "path": os.path.join(home, "Library", "Caches", "Firefox"),
            "category": "Browser Cache",
            "safe": True,
            "description": "Firefox cache"
        },
        {
            "path": os.path.join(home, ".npm"),
            "category": "Developer Cache",
            "safe": True,
            "description": "NPM cache"
        },
        {
            "path": os.path.join(home, ".yarn", "cache"),
            "category": "Developer Cache",
            "safe": True,
            "description": "Yarn cache"
        },
        {
            "path": os.path.join(home, "Library", "Caches", "pip"),
            "category": "Developer Cache",
            "safe": True,
            "description": "Python pip cache"
        },
        {
            "path": os.path.join(home, "Library", "Developer", "Xcode", "DerivedData"),
            "category": "Developer Cache",
            "safe": True,
            "description": "Xcode derived data"
        },
    ]

    for location in cache_locations:
        path = location["path"]
        if os.path.exists(path):
            size = get_size(path)
            if size > 0:
                caches.append({
                    "category": location["category"],
                    "path": path,
                    "size": size,
                    "size_formatted": format_size(size),
                    "safe_to_delete": location["safe"],
                    "description": location["description"]
                })

    return sorted(caches, key=lambda x: x['size'], reverse=True)

@app.get("/api/large-files")
async def get_large_files(min_size_mb: int = 100, limit: int = 100):
    """Find large files"""
    home = os.path.expanduser("~")
    min_size = min_size_mb * 1024 * 1024  # Convert MB to bytes
    large_files = []

    # Common directories to search
    search_dirs = [
        os.path.join(home, "Downloads"),
        os.path.join(home, "Documents"),
        os.path.join(home, "Desktop"),
        os.path.join(home, "Movies"),
        os.path.join(home, "Music"),
    ]

    for search_dir in search_dirs:
        if not os.path.exists(search_dir):
            continue

        try:
            for root, dirs, files in os.walk(search_dir):
                # Skip hidden directories and Library
                dirs[:] = [d for d in dirs if not d.startswith('.') and d != 'Library']

                for filename in files:
                    if filename.startswith('.'):
                        continue

                    filepath = os.path.join(root, filename)
                    try:
                        size = os.path.getsize(filepath)
                        if size >= min_size:
                            stat = os.stat(filepath)
                            large_files.append({
                                "path": filepath,
                                "name": filename,
                                "size": size,
                                "size_formatted": format_size(size),
                                "modified": datetime.fromtimestamp(stat.st_mtime).isoformat(),
                                "is_dir": False
                            })
                    except (OSError, FileNotFoundError):
                        pass
        except (OSError, PermissionError):
            pass

    # Sort by size descending
    large_files.sort(key=lambda x: x['size'], reverse=True)
    return large_files[:limit]

@app.get("/api/duplicates")
async def find_duplicates():
    """Find duplicate files by hash"""
    home = os.path.expanduser("~")
    hash_map = defaultdict(list)
    duplicates = []

    # Search in common directories
    search_dirs = [
        os.path.join(home, "Downloads"),
        os.path.join(home, "Documents"),
        os.path.join(home, "Desktop"),
    ]

    for search_dir in search_dirs:
        if not os.path.exists(search_dir):
            continue

        try:
            for root, dirs, files in os.walk(search_dir):
                # Skip hidden directories
                dirs[:] = [d for d in dirs if not d.startswith('.')]

                for filename in files:
                    if filename.startswith('.'):
                        continue

                    filepath = os.path.join(root, filename)
                    try:
                        size = os.path.getsize(filepath)
                        # Only check files larger than 1MB to save time
                        if size > 1024 * 1024:
                            file_hash = get_file_hash(filepath)
                            if file_hash:
                                hash_map[file_hash].append({
                                    "path": filepath,
                                    "size": size,
                                    "size_formatted": format_size(size),
                                    "name": filename
                                })
                    except (OSError, FileNotFoundError):
                        pass
        except (OSError, PermissionError):
            pass

    # Find duplicates (hash with more than one file)
    for file_hash, files in hash_map.items():
        if len(files) > 1:
            duplicates.append({
                "hash": file_hash,
                "files": files,
                "count": len(files),
                "total_size": sum(f['size'] for f in files),
                "total_size_formatted": format_size(sum(f['size'] for f in files))
            })

    # Sort by total size
    duplicates.sort(key=lambda x: x['total_size'], reverse=True)
    return duplicates

@app.get("/api/ios-backups")
async def get_ios_backups():
    """Find iOS/iPadOS backups"""
    home = os.path.expanduser("~")
    backup_dir = os.path.join(home, "Library", "Application Support", "MobileSync", "Backup")
    backups = []

    if not os.path.exists(backup_dir):
        return backups

    try:
        for item in os.listdir(backup_dir):
            backup_path = os.path.join(backup_dir, item)
            if os.path.isdir(backup_path):
                size = get_size(backup_path)

                # Try to get info from Info.plist
                info_plist = os.path.join(backup_path, "Info.plist")
                device_name = "Unknown Device"
                last_backup = "Unknown"

                if os.path.exists(info_plist):
                    try:
                        stat = os.stat(backup_path)
                        last_backup = datetime.fromtimestamp(stat.st_mtime).isoformat()
                    except:
                        pass

                backups.append({
                    "path": backup_path,
                    "device_name": device_name,
                    "backup_id": item,
                    "size": size,
                    "size_formatted": format_size(size),
                    "last_backup": last_backup
                })
    except (OSError, PermissionError):
        pass

    backups.sort(key=lambda x: x['size'], reverse=True)
    return backups

@app.post("/api/delete", response_model=DeleteResponse)
async def delete_files(request: DeleteRequest):
    """Delete files with safety checks"""
    deleted = []
    errors = []
    total_freed = 0

    for path in request.paths:
        try:
            if not os.path.exists(path):
                errors.append(f"Path does not exist: {path}")
                continue

            # Safety check: don't delete critical system files
            home = os.path.expanduser("~")
            if not path.startswith(home):
                errors.append(f"Cannot delete files outside home directory: {path}")
                continue

            # Get size before deletion
            size = get_size(path)

            # Delete
            if os.path.isfile(path):
                os.remove(path)
            elif os.path.isdir(path):
                import shutil
                shutil.rmtree(path)

            deleted.append(path)
            total_freed += size

        except Exception as e:
            errors.append(f"Error deleting {path}: {str(e)}")

    # Log deletion
    if deleted:
        log_deletion(deleted, total_freed)

    return DeleteResponse(
        success=len(errors) == 0,
        deleted_files=deleted,
        errors=errors,
        total_freed=total_freed
    )

@app.get("/api/deletion-log")
async def get_deletion_log():
    """Get deletion history"""
    log_file = os.path.expanduser("~/.mac_storage_cleaner/deletion_log.json")

    if not os.path.exists(log_file):
        return []

    try:
        with open(log_file, 'r') as f:
            return json.load(f)
    except:
        return []

# WebSocket for real-time progress updates
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except:
                pass

manager = ConnectionManager()

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # Echo back for now
            await websocket.send_json({"message": "Connected"})
    except WebSocketDisconnect:
        manager.disconnect(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
