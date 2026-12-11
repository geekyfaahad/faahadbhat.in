'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import Link from 'next/link';
import JSZip from 'jszip';
import {
  loginAdmin,
  logoutAdmin,
  onAuthStateChange,
  getCurrentUser,
} from '../firebase/authService.js';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function toSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export const ToolsAdmin = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [tools, setTools] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notification, setNotification] = useState(null);

  const [zipFile, setZipFile] = useState(null);
  const [zipInspection, setZipInspection] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    category: 'Utility',
    version: '1.0.0',
    tags: '',
    published: true,
  });

  const notify = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const getToken = async (userOverride) => {
    const user = userOverride || getCurrentUser();
    if (!user) throw new Error('Not signed in');
    return user.getIdToken();
  };

  const loadTools = useCallback(async (userOverride) => {
    try {
      setLoading(true);
      const token = await getToken(userOverride);
      const res = await fetch('/api/tools?all=1', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load tools');
      setTools(data.tools || []);
    } catch (error) {
      console.error('Error loading tools:', error);
      notify(error.message || 'Failed to load tools.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChange((user) => {
      if (user) {
        setIsAuthenticated(true);
        setCurrentUser(user);
        loadTools(user);
      } else {
        setIsAuthenticated(false);
        setCurrentUser(null);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, [loadTools]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await loginAdmin(email, password);
      if (result.success) {
        setEmail('');
        setPassword('');
        notify('Signed in successfully.');
      } else {
        notify(result.error || 'Invalid credentials.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await logoutAdmin();
    } finally {
      setLoading(false);
    }
  };

  const inspectZipFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.zip')) {
      notify('Please select a valid .zip file.', 'error');
      return;
    }

    try {
      const zip = await JSZip.loadAsync(file);
      const paths = Object.entries(zip.files)
        .filter(([, entry]) => !entry.dir)
        .map(([p]) => p)
        .filter((p) => !p.startsWith('__MACOSX/') && !p.split('/').some((s) => s.startsWith('.')));

      const hasIndex = paths.some((p) => {
        const lower = p.toLowerCase();
        return lower === 'index.html' || lower === 'index.htm' || lower.endsWith('/index.html') || lower.endsWith('/index.htm');
      });

      const baseName = file.name.replace(/\.zip$/i, '');
      setZipFile(file);
      setZipInspection({ fileCount: paths.length, hasIndex });
      setFormData((prev) => ({
        ...prev,
        name: prev.name || baseName.replace(/[-_]+/g, ' '),
        slug: slugTouched ? prev.slug : toSlug(prev.name || baseName),
      }));
    } catch (error) {
      console.error('Zip read error:', error);
      notify('Could not inspect .zip archive. Ensure it is a valid zip file.', 'error');
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!zipFile) {
      notify('Please select a .zip tool file first.', 'error');
      return;
    }

    const cleanSlug = toSlug(formData.slug || formData.name);
    if (!cleanSlug) {
      notify('Please provide a valid URL slug.', 'error');
      return;
    }

    try {
      setUploading(true);
      const token = await getToken();
      const body = new FormData();
      body.append('file', zipFile);
      body.append('name', formData.name.trim() || cleanSlug);
      body.append('slug', cleanSlug);
      body.append('description', formData.description.trim());
      body.append('category', formData.category.trim() || 'Utility');
      body.append('version', formData.version.trim() || '1.0.0');
      body.append('tags', formData.tags);
      body.append('published', String(formData.published));

      const res = await fetch('/api/tools', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setZipFile(null);
      setZipInspection(null);
      setSlugTouched(false);
      setFormData({
        name: '',
        slug: '',
        description: '',
        category: 'Utility',
        version: '1.0.0',
        tags: '',
        published: true,
      });
      await loadTools();
      notify(`Uploaded "${data.tool.name}" directly to server storage.`);
    } catch (error) {
      notify(error.message || 'Failed to upload tool.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const togglePublish = async (tool) => {
    try {
      const token = await getToken();
      const res = await fetch(`/api/tools/${encodeURIComponent(tool.slug)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ published: !tool.published }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status');
      await loadTools();
      notify(`"${tool.name}" is now ${data.tool.published ? 'Published' : 'Draft'}.`);
    } catch (error) {
      notify(error.message || 'Status update failed.', 'error');
    }
  };

  const handleDelete = async (tool) => {
    if (!window.confirm(`Delete "${tool.name}" and its server .zip files?`)) return;
    try {
      const token = await getToken();
      const res = await fetch(`/api/tools/${encodeURIComponent(tool.slug)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      await loadTools();
      notify(`Deleted "${tool.name}" from server storage.`);
    } catch (error) {
      notify(error.message || 'Failed to delete tool.', 'error');
    }
  };

  if (authLoading) {
    return (
      <>
        <Helmet>
          <title>Tools Admin - Faahad Bhat</title>
        </Helmet>
        <div className="min-h-screen bg-[#0e141b] text-white flex items-center justify-center p-5">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-4"></div>
            <p className="text-gray-400">Checking authentication...</p>
          </div>
        </div>
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <Helmet>
          <title>Tools Admin - Faahad Bhat</title>
        </Helmet>
        <div className="min-h-screen bg-[#0e141b] text-white flex items-center justify-center p-5">
          <div className="max-w-md w-full">
            <div className="text-center mb-8">
              <Link href="/blog/admin" className="text-gray-400 hover:text-white transition-colors">
                ← Back to Blog Admin
              </Link>
              <h1 className="text-2xl font-bold mt-4">Tools Admin</h1>
              <p className="text-gray-400 mt-2">Sign in with your admin credentials</p>
            </div>

            {notification && (
              <div
                className={`mb-4 px-4 py-3 rounded-lg text-sm ${
                  notification.type === 'error'
                    ? 'bg-red-600/20 border border-red-500/40 text-red-200'
                    : 'bg-green-600/20 border border-green-500/40 text-green-200'
                }`}
              >
                {notification.message}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-white/40"
                  placeholder="admin@example.com"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-white/40"
                  placeholder="Enter your password"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white px-4 py-2 rounded-lg transition-colors"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>Tools Admin - Faahad Bhat</title>
      </Helmet>
      <div className="min-h-screen bg-[#0e141b] text-white">
        {notification && (
          <div
            className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg z-50 max-w-md text-white ${
              notification.type === 'error' ? 'bg-red-600' : 'bg-green-600'
            }`}
          >
            <div className="flex items-center justify-between gap-4">
              <span>{notification.message}</span>
              <button
                onClick={() => setNotification(null)}
                className="text-white hover:text-gray-200"
              >
                ×
              </button>
            </div>
          </div>
        )}

        <header className="border-b border-white/10">
          <div className="max-w-6xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6">
              <Link
                href="/blog/admin"
                className="text-lg font-semibold hover:text-gray-300 transition-colors"
              >
                ← Blog Admin
              </Link>
              <div>
                <h1 className="text-2xl font-bold">Tools Manager</h1>
                {currentUser && (
                  <p className="text-sm text-gray-400">Signed in as {currentUser.email}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/tools"
                className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg text-sm transition-colors"
              >
                View Public Tools
              </Link>
              <button
                onClick={() => loadTools()}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 px-4 py-2 rounded-lg text-sm transition-colors"
              >
                {loading ? 'Loading...' : 'Refresh'}
              </button>
              <button
                onClick={handleLogout}
                disabled={loading}
                className="bg-red-600 hover:bg-red-700 disabled:bg-red-800 px-4 py-2 rounded-lg text-sm transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-6 py-8 space-y-10">
          {/* Server Storage Info Banner */}
          <div className="p-4 bg-blue-900/20 border border-blue-500/30 rounded-lg">
            <h2 className="text-base font-semibold text-blue-300">
              Server-Local ZIP Storage (data/tools/)
            </h2>
            <p className="text-sm text-gray-300 mt-1">
              Uploaded .zip packages are saved directly on this website&apos;s server disk (not
              Firebase). Archives with an <code className="text-blue-200">index.html</code> are
              automatically extracted and served live at{' '}
              <code className="text-blue-200">/tools/&lt;slug&gt;</code>, and every tool also
              provides a direct ZIP download.
            </p>
          </div>

          {/* Upload Form */}
          <section className="bg-white/5 border border-white/10 rounded-xl p-6">
            <h2 className="text-xl font-bold mb-6">Upload New Tool (.zip)</h2>

            <form onSubmit={handleUpload} className="space-y-5">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) inspectZipFile(dropped);
                }}
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
                  isDragging
                    ? 'border-[#f27b53] bg-[#f27b53]/10'
                    : 'border-white/20 hover:border-white/40 bg-white/[0.02]'
                }`}
              >
                <input
                  id="tool-zip-input"
                  type="file"
                  accept=".zip,application/zip"
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    if (selected) inspectZipFile(selected);
                  }}
                  className="hidden"
                />
                <label htmlFor="tool-zip-input" className="cursor-pointer block">
                  {zipFile ? (
                    <div className="space-y-1">
                      <p className="text-base font-semibold text-white">{zipFile.name}</p>
                      <p className="text-xs text-gray-400">
                        {formatBytes(zipFile.size)}
                        {zipInspection &&
                          ` · ${zipInspection.fileCount} file(s) · ${
                            zipInspection.hasIndex
                              ? 'Web App (index.html detected) + ZIP Download'
                              : 'Downloadable ZIP Package'
                          }`}
                      </p>
                      <p className="text-xs text-[#f27b53] pt-1">Click to choose a different .zip</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-white">
                        Drop your tool .zip archive here, or click to browse
                      </p>
                      <p className="text-xs text-gray-400">
                        Supports standalone HTML/CSS/JS web tools or downloadable scripts/packages
                      </p>
                    </div>
                  )}
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Tool Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setFormData((prev) => ({
                        ...prev,
                        name: nextName,
                        slug: slugTouched ? prev.slug : toSlug(nextName),
                      }));
                    }}
                    placeholder="e.g. JSON Formatter Pro"
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-white/40"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">URL Slug</label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setFormData((prev) => ({ ...prev, slug: toSlug(e.target.value) }));
                    }}
                    placeholder="json-formatter-pro"
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-white/40"
                    required
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Live URL: /tools/{formData.slug || 'your-tool'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Category</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                    placeholder="Utility, Developer Tool, AI..."
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Version</label>
                  <input
                    type="text"
                    value={formData.version}
                    onChange={(e) => setFormData((prev) => ({ ...prev, version: e.target.value }))}
                    placeholder="1.0.0"
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={formData.tags}
                    onChange={(e) => setFormData((prev) => ({ ...prev, tags: e.target.value }))}
                    placeholder="python, cli, json, automation"
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-white/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, description: e.target.value }))
                  }
                  rows={3}
                  placeholder="Describe what this tool does and how to use it..."
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-white/40"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.published}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, published: e.target.checked }))
                    }
                    className="rounded"
                  />
                  <span>Publish immediately on /tools</span>
                </label>

                <button
                  type="submit"
                  disabled={uploading || !zipFile}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800/60 disabled:cursor-not-allowed px-6 py-2.5 rounded-lg font-medium transition-colors"
                >
                  {uploading ? 'Uploading to server...' : 'Upload Tool ZIP'}
                </button>
              </div>
            </form>
          </section>

          {/* Existing Tools List */}
          <section>
            <h2 className="text-xl font-bold mb-4">Uploaded Tools ({tools.length})</h2>
            {loading && tools.length === 0 ? (
              <div className="text-center py-8 text-gray-400">Loading tools...</div>
            ) : tools.length === 0 ? (
              <div className="text-center py-10 bg-white/5 border border-white/10 rounded-xl text-gray-400">
                No tools uploaded yet. Upload your first .zip package above.
              </div>
            ) : (
              <div className="space-y-4">
                {tools.map((tool) => (
                  <div
                    key={tool.slug}
                    className="bg-white/5 border border-white/10 rounded-lg p-5 flex flex-col md:flex-row md:items-start justify-between gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h3 className="text-lg font-semibold">{tool.name}</h3>
                        <span className="text-xs px-2 py-0.5 rounded bg-white/10 text-gray-300">
                          v{tool.version}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-xs ${
                            tool.published
                              ? 'bg-green-600 text-white'
                              : 'bg-yellow-600 text-white'
                          }`}
                        >
                          {tool.published ? 'Published' : 'Draft'}
                        </span>
                        <span className="px-2 py-0.5 rounded text-xs bg-blue-600/30 text-blue-200 border border-blue-500/30">
                          {tool.hasWebApp ? 'Web App + ZIP' : 'ZIP Package'}
                        </span>
                      </div>
                      {tool.description && (
                        <p className="text-sm text-gray-300 mb-2">{tool.description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400">
                        <span>/tools/{tool.slug}</span>
                        <span>{tool.category}</span>
                        <span>{formatBytes(tool.zipSize)}</span>
                        <span>{tool.files?.length || 0} file(s)</span>
                        <span>{formatDate(tool.createdAt)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {tool.published && (
                        <Link
                          href={`/tools/${tool.slug}`}
                          className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded text-sm transition-colors"
                        >
                          Open
                        </Link>
                      )}
                      <a
                        href={`/api/tools/${encodeURIComponent(tool.slug)}/download`}
                        download
                        className="bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded text-sm transition-colors"
                      >
                        Download ZIP
                      </a>
                      <button
                        onClick={() => togglePublish(tool)}
                        className="bg-yellow-600 hover:bg-yellow-700 px-3 py-1.5 rounded text-sm transition-colors"
                      >
                        {tool.published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        onClick={() => handleDelete(tool)}
                        className="bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded text-sm transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </>
  );
};
