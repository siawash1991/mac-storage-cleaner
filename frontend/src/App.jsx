import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  HardDrive,
  Trash2,
  FileSearch,
  Copy,
  Smartphone,
  History,
  Moon,
  Sun,
  Globe,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  X,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { translations } from './translations';

const API_BASE = '/api';

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [language, setLanguage] = useState('en');
  const [activeTab, setActiveTab] = useState('disk');
  const [loading, setLoading] = useState(false);

  // Disk Scanner State
  const [diskInfo, setDiskInfo] = useState(null);
  const [largestFolders, setLargestFolders] = useState([]);

  // Cache Cleaner State
  const [caches, setCaches] = useState([]);
  const [selectedCaches, setSelectedCaches] = useState(new Set());

  // Large Files State
  const [largeFiles, setLargeFiles] = useState([]);
  const [minFileSize, setMinFileSize] = useState(100);
  const [selectedFiles, setSelectedFiles] = useState(new Set());

  // Duplicates State
  const [duplicates, setDuplicates] = useState([]);
  const [selectedDuplicates, setSelectedDuplicates] = useState({});

  // iOS Backups State
  const [iosBackups, setIosBackups] = useState([]);
  const [selectedBackups, setSelectedBackups] = useState(new Set());

  // Deletion Log State
  const [deletionLog, setDeletionLog] = useState([]);

  // Confirmation Modal
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  const t = translations[language];

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    if (language === 'fa') {
      document.documentElement.classList.add('rtl');
      document.documentElement.setAttribute('dir', 'rtl');
    } else {
      document.documentElement.classList.remove('rtl');
      document.documentElement.setAttribute('dir', 'ltr');
    }
  }, [language]);

  // API Calls
  const scanDisk = async () => {
    setLoading(true);
    try {
      const [diskRes, foldersRes] = await Promise.all([
        axios.get(`${API_BASE}/disk-info`),
        axios.get(`${API_BASE}/largest-folders`),
      ]);
      setDiskInfo(diskRes.data);
      setLargestFolders(foldersRes.data);
    } catch (error) {
      console.error('Error scanning disk:', error);
    }
    setLoading(false);
  };

  const scanCaches = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/caches`);
      setCaches(res.data);
      setSelectedCaches(new Set());
    } catch (error) {
      console.error('Error scanning caches:', error);
    }
    setLoading(false);
  };

  const findLargeFiles = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/large-files`, {
        params: { min_size_mb: minFileSize },
      });
      setLargeFiles(res.data);
      setSelectedFiles(new Set());
    } catch (error) {
      console.error('Error finding large files:', error);
    }
    setLoading(false);
  };

  const findDuplicates = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/duplicates`);
      setDuplicates(res.data);
      setSelectedDuplicates({});
    } catch (error) {
      console.error('Error finding duplicates:', error);
    }
    setLoading(false);
  };

  const scanIosBackups = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/ios-backups`);
      setIosBackups(res.data);
      setSelectedBackups(new Set());
    } catch (error) {
      console.error('Error scanning iOS backups:', error);
    }
    setLoading(false);
  };

  const loadDeletionLog = async () => {
    try {
      const res = await axios.get(`${API_BASE}/deletion-log`);
      setDeletionLog(res.data);
    } catch (error) {
      console.error('Error loading deletion log:', error);
    }
  };

  const deleteFiles = async (paths) => {
    try {
      const res = await axios.post(`${API_BASE}/delete`, { paths });
      if (res.data.success) {
        alert(`${t.success}: ${formatBytes(res.data.total_freed)} freed`);
        // Refresh current view
        if (activeTab === 'caches') scanCaches();
        else if (activeTab === 'large') findLargeFiles();
        else if (activeTab === 'duplicates') findDuplicates();
        else if (activeTab === 'ios') scanIosBackups();
      } else {
        alert(`${t.error}: ${res.data.errors.join(', ')}`);
      }
    } catch (error) {
      alert(`${t.error}: ${error.message}`);
    }
  };

  const handleDelete = (paths) => {
    setConfirmAction(() => () => {
      deleteFiles(paths);
      setShowConfirmModal(false);
    });
    setShowConfirmModal(true);
  };

  useEffect(() => {
    if (activeTab === 'disk' && !diskInfo) scanDisk();
    if (activeTab === 'log' && deletionLog.length === 0) loadDeletionLog();
  }, [activeTab]);

  const tabs = [
    { id: 'disk', label: t.diskScanner, icon: HardDrive },
    { id: 'caches', label: t.cachesCleaner, icon: Trash2 },
    { id: 'large', label: t.largeFiles, icon: FileSearch },
    { id: 'duplicates', label: t.duplicates, icon: Copy },
    { id: 'ios', label: t.iosBackups, icon: Smartphone },
    { id: 'log', label: t.deletionLog, icon: History },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <HardDrive className="w-8 h-8 text-primary-600 dark:text-primary-400" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {t.appTitle}
              </h1>
            </div>

            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              {/* Language Toggle */}
              <button
                onClick={() => setLanguage(language === 'en' ? 'fa' : 'en')}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                title={t.language}
              >
                <Globe className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              </button>

              {/* Dark Mode Toggle */}
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                title={t.darkMode}
              >
                {darkMode ? (
                  <Sun className="w-5 h-5 text-yellow-500" />
                ) : (
                  <Moon className="w-5 h-5 text-gray-700" />
                )}
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-6 flex space-x-1 rtl:space-x-reverse overflow-x-auto scrollbar-thin">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-primary-600 text-white'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Disk Scanner Tab */}
        {activeTab === 'disk' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {t.diskScanner}
              </h2>
              <button
                onClick={scanDisk}
                disabled={loading}
                className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                <span>{loading ? t.scanning : t.scan}</span>
              </button>
            </div>

            {diskInfo && (
              <>
                {/* Disk Info Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow">
                    <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                      {t.totalSpace}
                    </div>
                    <div className="text-2xl font-bold text-gray-900 dark:text-white">
                      {formatBytes(diskInfo.total)}
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow">
                    <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                      {t.usedSpace}
                    </div>
                    <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                      {formatBytes(diskInfo.used)}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {diskInfo.percent}%
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow">
                    <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                      {t.freeSpace}
                    </div>
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {formatBytes(diskInfo.free)}
                    </div>
                  </div>
                </div>

                {/* Largest Folders Chart */}
                <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    {t.largestFolders}
                  </h3>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={largestFolders.slice(0, 10)} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" tickFormatter={(value) => formatBytes(value)} />
                      <YAxis type="category" dataKey="name" width={150} />
                      <Tooltip
                        formatter={(value) => formatBytes(value)}
                        contentStyle={{
                          backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                        }}
                      />
                      <Bar dataKey="size" fill="#0ea5e9" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </div>
        )}

        {/* Cache Cleaner Tab */}
        {activeTab === 'caches' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {t.cachesCleaner}
              </h2>
              <div className="flex space-x-2 rtl:space-x-reverse">
                {caches.length > 0 && selectedCaches.size > 0 && (
                  <button
                    onClick={() =>
                      handleDelete(Array.from(selectedCaches))
                    }
                    className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{t.cleanSelected} ({selectedCaches.size})</span>
                  </button>
                )}
                <button
                  onClick={scanCaches}
                  disabled={loading}
                  className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  <span>{loading ? t.scanning : t.scanCaches}</span>
                </button>
              </div>
            </div>

            {caches.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        <input
                          type="checkbox"
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedCaches(new Set(caches.map((c) => c.path)));
                            } else {
                              setSelectedCaches(new Set());
                            }
                          }}
                          checked={selectedCaches.size === caches.length}
                        />
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Path
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Size
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {caches.map((cache) => (
                      <tr key={cache.path} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={selectedCaches.has(cache.path)}
                            onChange={(e) => {
                              const newSet = new Set(selectedCaches);
                              if (e.target.checked) {
                                newSet.add(cache.path);
                              } else {
                                newSet.delete(cache.path);
                              }
                              setSelectedCaches(newSet);
                            }}
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {cache.category}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                          {cache.path}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {cache.size_formatted}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {cache.safe_to_delete && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100">
                              <CheckCircle className="w-3 h-3 mr-1 rtl:ml-1 rtl:mr-0" />
                              {t.safeToDelete}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Large Files Tab */}
        {activeTab === 'large' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {t.largeFiles}
              </h2>
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <input
                  type="number"
                  value={minFileSize}
                  onChange={(e) => setMinFileSize(parseInt(e.target.value) || 100)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white w-24"
                  placeholder={t.minSize}
                />
                <span className="text-sm text-gray-600 dark:text-gray-400">MB</span>
                {largeFiles.length > 0 && selectedFiles.size > 0 && (
                  <button
                    onClick={() => handleDelete(Array.from(selectedFiles))}
                    className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{t.delete} ({selectedFiles.size})</span>
                  </button>
                )}
                <button
                  onClick={findLargeFiles}
                  disabled={loading}
                  className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
                >
                  <FileSearch className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  <span>{loading ? t.loading : t.findLargeFiles}</span>
                </button>
              </div>
            </div>

            {largeFiles.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        <input
                          type="checkbox"
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedFiles(new Set(largeFiles.map((f) => f.path)));
                            } else {
                              setSelectedFiles(new Set());
                            }
                          }}
                          checked={selectedFiles.size === largeFiles.length}
                        />
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        {t.fileName}
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        {t.fileSize}
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        {t.lastModified}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {largeFiles.map((file) => (
                      <tr key={file.path} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={selectedFiles.has(file.path)}
                            onChange={(e) => {
                              const newSet = new Set(selectedFiles);
                              if (e.target.checked) {
                                newSet.add(file.path);
                              } else {
                                newSet.delete(file.path);
                              }
                              setSelectedFiles(newSet);
                            }}
                          />
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                          <div className="font-medium">{file.name}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-md">
                            {file.path}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {file.size_formatted}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {new Date(file.modified).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Duplicates Tab */}
        {activeTab === 'duplicates' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {t.duplicates}
              </h2>
              <button
                onClick={findDuplicates}
                disabled={loading}
                className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
              >
                <Copy className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                <span>{loading ? t.loading : t.findDuplicates}</span>
              </button>
            </div>

            {duplicates.length > 0 && (
              <div className="space-y-4">
                {duplicates.map((group, idx) => (
                  <div
                    key={group.hash}
                    className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {group.count} {t.files} - {t.totalWasted}: {group.total_size_formatted}
                      </div>
                    </div>
                    <div className="space-y-2">
                      {group.files.map((file, fileIdx) => (
                        <div
                          key={file.path}
                          className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded"
                        >
                          <div className="flex-1">
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {file.name}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                              {file.path}
                            </div>
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400 mx-4">
                            {file.size_formatted}
                          </div>
                          {fileIdx > 0 && (
                            <button
                              onClick={() => handleDelete([file.path])}
                              className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* iOS Backups Tab */}
        {activeTab === 'ios' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {t.iosBackups}
              </h2>
              <div className="flex space-x-2 rtl:space-x-reverse">
                {iosBackups.length > 0 && selectedBackups.size > 0 && (
                  <button
                    onClick={() => handleDelete(Array.from(selectedBackups))}
                    className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{t.delete} ({selectedBackups.size})</span>
                  </button>
                )}
                <button
                  onClick={scanIosBackups}
                  disabled={loading}
                  className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
                >
                  <Smartphone className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  <span>{loading ? t.loading : t.scanBackups}</span>
                </button>
              </div>
            </div>

            {iosBackups.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        <input
                          type="checkbox"
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedBackups(new Set(iosBackups.map((b) => b.path)));
                            } else {
                              setSelectedBackups(new Set());
                            }
                          }}
                          checked={selectedBackups.size === iosBackups.length}
                        />
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        {t.deviceName}
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        {t.backupSize}
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        {t.backupDate}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {iosBackups.map((backup) => (
                      <tr key={backup.path} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={selectedBackups.has(backup.path)}
                            onChange={(e) => {
                              const newSet = new Set(selectedBackups);
                              if (e.target.checked) {
                                newSet.add(backup.path);
                              } else {
                                newSet.delete(backup.path);
                              }
                              setSelectedBackups(newSet);
                            }}
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {backup.device_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {backup.size_formatted}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {new Date(backup.last_backup).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Deletion Log Tab */}
        {activeTab === 'log' && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              {t.deletionLog}
            </h2>

            {deletionLog.length > 0 ? (
              <div className="space-y-4">
                {deletionLog.reverse().map((entry, idx) => (
                  <div
                    key={idx}
                    className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {new Date(entry.timestamp).toLocaleString()}
                      </div>
                      <div className="text-sm font-semibold text-red-600 dark:text-red-400">
                        {entry.total_size_formatted} freed
                      </div>
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      {entry.paths.length} {entry.paths.length === 1 ? 'item' : 'items'} deleted
                    </div>
                    <details className="mt-2">
                      <summary className="text-xs text-primary-600 dark:text-primary-400 cursor-pointer">
                        View details
                      </summary>
                      <ul className="mt-2 space-y-1 text-xs text-gray-600 dark:text-gray-400">
                        {entry.paths.map((path, pathIdx) => (
                          <li key={pathIdx} className="truncate">
                            {path}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                No deletion history yet
              </div>
            )}
          </div>
        )}
      </main>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
                <AlertTriangle className="w-5 h-5 text-yellow-600 mr-2 rtl:ml-2 rtl:mr-0" />
                {t.confirmDelete}
              </h3>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              {t.confirmDeleteMessage}
            </p>
            <div className="flex justify-end space-x-3 rtl:space-x-reverse">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                {t.cancel}
              </button>
              <button
                onClick={confirmAction}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                {t.delete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
