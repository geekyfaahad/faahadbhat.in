'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import Link from 'next/link';
import JSZip from 'jszip';
import { ToolDownloadButton, ToolPasswordDialog } from './ToolAccess';
import { uploadToolZips } from './uploadToolZips';
import { isToolPassword, TOOL_PASSWORD_INVALID_MESSAGE } from '../../lib/toolPassword';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ZipUploadProgress({ upload }) {
  return (
    <div role="status" className="space-y-2 text-sm">
      <p>{upload.saving ? 'Encrypting and saving ZIPs…' : `Uploading ${upload.count} ZIP${upload.count === 1 ? '' : 's'} · ${upload.percent}%`}</p>
      <progress
        aria-label="ZIP upload progress"
        max={100}
        value={upload.saving ? undefined : upload.percent}
        className="block h-2 w-full accent-[#f27b53]"
      />
    </div>
  );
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
  const [authLoading, setAuthLoading] = useState(true);
  const [signedInAs, setSignedInAs] = useState(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [tools, setTools] = useState([]);
  const [toolsReady, setToolsReady] = useState(false);
  const [toolsAccessError, setToolsAccessError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [zipProgress, setZipProgress] = useState(null);
  const [passwordAction, setPasswordAction] = useState(null);
  const [notification, setNotification] = useState(null);

  const [zipItems, setZipItems] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    category: 'Utility',
    version: '1.0.0',
    tags: '',
    password: '',
    published: true,
  });

  const notify = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const loadTools = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/tools?all=1', {
        cache: 'no-store',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setTools([]);
        setToolsReady(false);
        setToolsAccessError({
          message: data?.error || 'Failed to load tools. Use Refresh to try again.',
        });
        if (res.status === 401) setSignedInAs(null);
        return;
      }
      setTools(data.tools || []);
      setToolsReady(true);
      setToolsAccessError(null);
    } catch (error) {
      console.error('Error loading tools:', error);
      setTools([]);
      setToolsReady(false);
      setToolsAccessError({ message: 'Could not reach the Tools Manager. Use Refresh to try again.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/tools-admin/session', { cache: 'no-store', signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((session) => {
        if (session?.username && !controller.signal.aborted) {
          setSignedInAs(session.username);
          loadTools();
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setAuthLoading(false);
      });
    return () => controller.abort();
  }, [loadTools]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch('/api/tools-admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.username) throw new Error(result?.error || 'Sign-in failed.');
      setSignedInAs(result.username);
      setPassword('');
      await loadTools();
    } catch (error) {
      notify(error.message || 'Sign-in failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/tools-admin/session', { method: 'DELETE' });
      if (!response.ok) throw new Error('Sign-out failed. Try again.');
      setSignedInAs(null);
      setTools([]);
      setToolsReady(false);
      setPasswordAction(null);
      setToolsAccessError(null);
      setZipItems([]);
      setFormData((previous) => ({ ...previous, password: '' }));
    } catch (error) {
      notify(error.message || 'Sign-out failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const inspectZipFiles = async (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const parsed = [];
    for (const file of incoming) {
      if (!file.name.toLowerCase().endsWith('.zip')) {
        notify(`Skipped "${file.name}" — only .zip files are supported.`, 'error');
        continue;
      }

      try {
        const zip = await JSZip.loadAsync(file);
        const paths = Object.entries(zip.files)
          .filter(([, entry]) => !entry.dir)
          .map(([p]) => p)
          .filter((p) => !p.startsWith('__MACOSX/') && !p.split('/').some((s) => s.startsWith('.')));

        const hasIndex = paths.some((p) => {
          const lower = p.toLowerCase();
          return (
            lower === 'index.html' ||
            lower === 'index.htm' ||
            lower.endsWith('/index.html') ||
            lower.endsWith('/index.htm')
          );
        });

        parsed.push({
          key: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
          file,
          fileCount: paths.length,
          hasIndex,
        });
      } catch (error) {
        console.error('Zip read error:', error);
        notify(`Could not read "${file.name}". Ensure it is a valid .zip archive.`, 'error');
      }
    }

    if (parsed.length === 0) return;

    setZipItems((prev) => [...prev, ...parsed]);
    const firstBase = parsed[0].file.name.replace(/\.zip$/i, '');
    setFormData((prev) => ({
      ...prev,
      name: prev.name || firstBase.replace(/[-_]+/g, ' '),
      slug: slugTouched ? prev.slug : toSlug(prev.name || firstBase),
    }));
  };

  const removeQueuedZip = (key) => {
    setZipItems((prev) => prev.filter((item) => item.key !== key));
  };

  const attachUploadedZips = async (body, files) => {
    const count = files.length;
    setZipProgress({ count, percent: 0 });
    const ids = await uploadToolZips(files, (percent) => setZipProgress({ count, percent }));
    ids.forEach((id) => body.append('uploadId', id));
    setZipProgress({ count, saving: true });
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (uploading || !toolsReady) return;
    if (zipItems.length === 0) {
      notify('Please select at least one .zip tool file first.', 'error');
      return;
    }

    const cleanSlug = toSlug(formData.slug || formData.name);
    if (!cleanSlug) {
      notify('Please provide a valid URL slug.', 'error');
      return;
    }
    if (!isToolPassword(formData.password)) {
      notify(TOOL_PASSWORD_INVALID_MESSAGE, 'error');
      return;
    }

    try {
      setUploading(true);
      const body = new FormData();
      await attachUploadedZips(body, zipItems.map((item) => item.file));
      body.append('name', formData.name.trim() || cleanSlug);
      body.append('slug', cleanSlug);
      body.append('description', formData.description.trim());
      body.append('category', formData.category.trim() || 'Utility');
      body.append('version', formData.version.trim() || '1.0.0');
      body.append('tags', formData.tags);
      body.append('password', formData.password);
      body.append('published', String(formData.published));

      const res = await fetch('/api/tools', {
        method: 'POST',
        body,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setZipItems([]);
      setSlugTouched(false);
      setFormData({
        name: '',
        slug: '',
        description: '',
        category: 'Utility',
        version: '1.0.0',
        tags: '',
        password: '',
        published: true,
      });
      await loadTools();
      notify(
        `Uploaded "${data.tool.name}" (${zipItems.length} ZIP${zipItems.length > 1 ? 's' : ''}) to server storage.`
      );
    } catch (error) {
      notify(error.message || 'Failed to upload tool.', 'error');
    } finally {
      setUploading(false);
      setZipProgress(null);
    }
  };

  const requestAddZips = (tool, fileList) => {
    const files = Array.from(fileList || []).filter((f) =>
      f.name.toLowerCase().endsWith('.zip')
    );
    if (files.length === 0) {
      notify('Please select valid .zip file(s).', 'error');
      return;
    }
    setPasswordAction({ tool, files });
  };

  const applyToolPassword = async (toolPassword) => {
    const { tool, files } = passwordAction;
    const url = `/api/tools/${encodeURIComponent(tool.slug)}`;
    let response;
    if (files) {
      const body = new FormData();
      try {
        await attachUploadedZips(body, files);
        body.append('password', toolPassword);
        response = await fetch(url, {
          method: 'POST',
          body,
        });
      } finally {
        setZipProgress(null);
      }
    } else {
      response = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: toolPassword }),
      });
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not save ZIP protection.');
    await loadTools();
    notify(files
      ? `Added ${files.length} ZIP file(s) to "${tool.name}".`
      : `Encrypted existing ZIPs for "${tool.name}".`);
  };

  const handleRemoveSingleArchive = async (tool, archive) => {
    if (!window.confirm(`Remove "${archive.fileName}" from "${tool.name}"?`)) return;
    try {
      const res = await fetch(
        `/api/tools/${encodeURIComponent(tool.slug)}?archive=${encodeURIComponent(
          archive.safeFileName
        )}`,
        {
          method: 'DELETE',
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove archive');
      await loadTools();
      notify(`Removed "${archive.fileName}".`);
    } catch (error) {
      notify(error.message || 'Could not remove archive.', 'error');
    }
  };

  const togglePublish = async (tool) => {
    try {
      const res = await fetch(`/api/tools/${encodeURIComponent(tool.slug)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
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
    if (!window.confirm(`Delete "${tool.name}" and all its server .zip files?`)) return;
    try {
      const res = await fetch(`/api/tools/${encodeURIComponent(tool.slug)}`, {
        method: 'DELETE',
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

  if (!signedInAs) {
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
                <label htmlFor="tools-admin-username" className="block text-sm font-medium mb-2">Username</label>
                <input
                  id="tools-admin-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-white/40"
                  required
                />
              </div>
              <div>
                <label htmlFor="tools-admin-password" className="block text-sm font-medium mb-2">Password</label>
                <input
                  id="tools-admin-password"
                  type="password"
                  autoComplete="current-password"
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

  const totalQueuedSize = zipItems.reduce((sum, i) => sum + i.file.size, 0);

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
                <p className="text-sm text-gray-400">Signed in as {signedInAs}</p>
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
                disabled={loading || uploading}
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
          {toolsAccessError && (
            <div role="alert" className="rounded-lg border border-red-500/40 bg-red-950/40 p-4">
              <p>{toolsAccessError.message}</p>
            </div>
          )}
          <div className="p-4 bg-blue-900/20 border border-blue-500/30 rounded-lg">
            <h2 className="text-base font-semibold text-blue-300">
              Password-protected ZIPs
            </h2>
            <p className="text-sm text-gray-300 mt-1">
              Each tool has one password for its individual downloads, bundle, and web preview.
              Choose a unique, randomly generated password to share with authorized recipients.
            </p>
          </div>

          {/* Upload Form */}
          <section className="bg-white/5 border border-white/10 rounded-xl p-6">
            <h2 className="text-xl font-bold mb-6">Upload New Tool (.zip files)</h2>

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
                  if (e.dataTransfer.files?.length) {
                    inspectZipFiles(e.dataTransfer.files);
                  }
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
                  multiple
                  accept=".zip,application/zip"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      inspectZipFiles(e.target.files);
                      e.target.value = '';
                    }
                  }}
                  className="hidden"
                />
                <label htmlFor="tool-zip-input" className="cursor-pointer block">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-white">
                      {zipItems.length > 0
                        ? `Click or drop here to add more .zip files (${zipItems.length} selected · ${formatBytes(totalQueuedSize)})`
                        : 'Drop one or multiple .zip files here, or click to select'}
                    </p>
                    <p className="text-xs text-gray-400">
                      You can select multiple .zip packages together (e.g. theme.zip + plugin.zip)
                    </p>
                  </div>
                </label>
              </div>

              {zipItems.length > 0 && (
                <div className="bg-black/25 border border-white/10 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs text-gray-400 px-1">
                    <span>Queued ZIP Archives ({zipItems.length})</span>
                    <button
                      type="button"
                      onClick={() => setZipItems([])}
                      className="text-red-400 hover:text-red-300"
                    >
                      Clear all
                    </button>
                  </div>
                  {zipItems.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-3 bg-white/5 border border-white/10 rounded-md px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-white truncate">{item.file.name}</p>
                        <p className="text-gray-400">
                          {formatBytes(item.file.size)} · {item.fileCount} file(s) ·{' '}
                          {item.hasIndex ? 'Web App (index.html)' : 'Downloadable ZIP'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeQueuedZip(item.key)}
                        aria-label={`Remove ${item.file.name}`}
                        className="text-gray-400 hover:text-red-400 px-2 py-1 text-sm"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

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
                    placeholder="e.g. Dream Wonder Holidays Theme"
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
                    placeholder="dream-wonder-holidays-theme"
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
                    placeholder="Utility, WordPress, Theme, AI..."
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
                    placeholder="wordpress, theme, plugin, travel"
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
                  placeholder="Describe what this tool or bundle does and how to use it..."
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-white/40"
                />
              </div>

              <label className="block max-w-sm space-y-2 text-sm font-medium">
                <span>Tool password</span>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                  autoComplete="new-password"
                  required
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-white/40"
                />
              </label>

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
                  disabled={!toolsReady || uploading || zipItems.length === 0}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800/60 disabled:cursor-not-allowed px-6 py-2.5 rounded-lg font-medium transition-colors"
                >
                  {uploading
                    ? 'Uploading to server...'
                    : `Upload ${zipItems.length || ''} ZIP${zipItems.length === 1 ? '' : 's'}`.trim()}
                </button>
              </div>
            </form>
          </section>

          {/* Existing Tools List */}
          <section>
            <h2 className="text-xl font-bold mb-4">Uploaded Tools ({tools.length})</h2>
            {loading && tools.length === 0 ? (
              <div className="text-center py-8 text-gray-400">Loading tools...</div>
            ) : !toolsReady ? null : tools.length === 0 ? (
              <div className="text-center py-10 bg-white/5 border border-white/10 rounded-xl text-gray-400">
                No tools uploaded yet. Upload your first .zip package(s) above.
              </div>
            ) : (
              <div className="space-y-4">
                {tools.map((tool) => {
                  const archives = tool.archives;
                  return (
                    <div
                      key={tool.slug}
                      className="bg-white/5 border border-white/10 rounded-lg p-5 space-y-4"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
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
                              {archives.length} ZIP{archives.length === 1 ? '' : 's'}
                              {tool.hasWebApp ? ' · Web App' : ''}
                            </span>
                          </div>
                          {tool.description && (
                            <p className="text-sm text-gray-300 mb-2">{tool.description}</p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400">
                            <span>/tools/{tool.slug}</span>
                            <span>{tool.category}</span>
                            <span>{formatBytes(tool.zipSize)} total</span>
                            <span>{formatDate(tool.createdAt)}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {tool.passwordProtected ? (
                            <label className="cursor-pointer bg-purple-600 hover:bg-purple-700 px-3 py-1.5 rounded text-sm transition-colors">
                              + Add ZIP(s)
                              <input
                                type="file"
                                multiple
                                disabled={uploading}
                                accept=".zip,application/zip"
                                onChange={(e) => {
                                  if (e.target.files?.length) {
                                    requestAddZips(tool, e.target.files);
                                    e.target.value = '';
                                  }
                                }}
                                className="hidden"
                              />
                            </label>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPasswordAction({ tool })}
                              className="bg-purple-600 hover:bg-purple-700 px-3 py-1.5 rounded text-sm transition-colors"
                            >
                              Set ZIP Password
                            </button>
                          )}
                          {tool.published && (
                            <Link
                              href={`/tools/${tool.slug}`}
                              className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded text-sm transition-colors"
                            >
                              Open
                            </Link>
                          )}
                          {tool.passwordProtected && (
                            <ToolDownloadButton
                              slug={tool.slug}
                              className="bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded text-sm transition-colors"
                            >
                              {archives.length > 1 ? 'Download All' : 'Download ZIP'}
                            </ToolDownloadButton>
                          )}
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

                      {/* Attached ZIP archives list */}
                      <div className="border-t border-white/10 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {archives.map((arc) => (
                          <div
                            key={arc.safeFileName}
                            className="flex items-center justify-between gap-2 bg-black/25 border border-white/10 rounded-md px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-mono text-gray-200 truncate">{arc.fileName}</p>
                              <p className="text-gray-400">
                                {formatBytes(arc.size)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {tool.passwordProtected && (
                                <ToolDownloadButton
                                  slug={tool.slug}
                                  file={arc.safeFileName}
                                  className="text-emerald-400 hover:text-emerald-300"
                                >
                                  Download
                                </ToolDownloadButton>
                              )}
                              {tool.passwordProtected && archives.length > 1 && (
                                <button
                                  onClick={() => handleRemoveSingleArchive(tool, arc)}
                                  aria-label={`Remove ${arc.fileName}`}
                                  className="text-gray-400 hover:text-red-400 px-1 text-sm"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
        {zipProgress && !passwordAction && (
          <aside className="fixed bottom-4 right-4 z-50 w-72 rounded-xl border border-white/15 bg-[#15212e] p-4 shadow-xl">
            <ZipUploadProgress upload={zipProgress} />
          </aside>
        )}
        {passwordAction && (
          <ToolPasswordDialog
            title={passwordAction.files ? 'Add encrypted ZIPs' : 'Set ZIP password'}
            description={passwordAction.files
              ? `Enter the existing password for "${passwordAction.tool.name}".`
              : `Choose a unique password to encrypt and unlock "${passwordAction.tool.name}".`}
            newPassword={!passwordAction.files}
            status={zipProgress && <ZipUploadProgress upload={zipProgress} />}
            submitLabel={passwordAction.files ? 'Add ZIPs' : 'Encrypt ZIPs'}
            onSubmit={applyToolPassword}
            onClose={() => setPasswordAction(null)}
          />
        )}
      </div>
    </>
  );
};
