'use client';

import React, { useState, useEffect, useCallback } from 'react';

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
  const [storage, setStorage] = useState(null);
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
        if (res.status === 401) window.location.reload();
        return;
      }
      setStorage(data.storage);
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

  useEffect(() => { loadTools(); }, [loadTools]);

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

  const applyToolPassword = async (toolPassword, currentPassword) => {
    const { tool, files, changing } = passwordAction;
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
        body: JSON.stringify(changing ? { currentPassword, newPassword: toolPassword } : { password: toolPassword }),
      });
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not save ZIP protection.');
    await loadTools();
    if (changing) return notify('ZIP password changed. Save your new password securely.');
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

  const totalQueuedSize = zipItems.reduce((sum, i) => sum + i.file.size, 0);

  return (
    <>
      <div className="tools-admin">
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
                className="text-white hover:text-stone-700"
              >
                ×
              </button>
            </div>
          </div>
        )}

        <div className="space-y-7">
          <div className="between">
            <Link className="text-link" href="/tools">Public tools</Link>
            <button type="button" className="text-link" onClick={loadTools} disabled={loading}>{loading ? "Refreshing…" : "Refresh"}</button>
          </div>
          {toolsAccessError && (
            <div role="alert" className="rounded-lg border border-red-500/40 bg-red-50 p-4">
              <p>{toolsAccessError.message}</p>
            </div>
          )}
          <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
            <h2 className="text-base font-semibold text-stone-900">
              Password-protected ZIPs
            </h2>
            <p className="text-sm text-stone-700 mt-1">
              Each tool has one password for its individual downloads, bundle, and web preview.
              Choose a unique, randomly generated password to share with authorized recipients.
            </p>
          </div>

          {storage && <p className="text-sm text-stone-700">
            Private storage · {storage.snapshots} of 10 backups retained
            {storage.lastBackup ? " · Latest backup " + new Date(storage.lastBackup).toLocaleString() : " · First backup on upload"}
          </p>}
          {/* Upload Form */}
          <section className="bg-white border border-stone-300 rounded-xl p-6">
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
                    : 'border-stone-300 hover:border-orange-600 bg-white/[0.02]'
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
                    <p className="text-sm font-medium">
                      {zipItems.length > 0
                        ? `Click or drop here to add more .zip files (${zipItems.length} selected · ${formatBytes(totalQueuedSize)})`
                        : 'Drop one or multiple .zip files here, or click to select'}
                    </p>
                    <p className="text-xs text-stone-600">
                      You can select multiple .zip packages together (e.g. theme.zip + plugin.zip)
                    </p>
                  </div>
                </label>
              </div>

              {zipItems.length > 0 && (
                <div className="bg-stone-50 border border-stone-300 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs text-stone-600 px-1">
                    <span>Queued ZIP Archives ({zipItems.length})</span>
                    <button
                      type="button"
                      onClick={() => setZipItems([])}
                      className="text-red-700 hover:text-red-800"
                    >
                      Clear all
                    </button>
                  </div>
                  {zipItems.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-3 bg-white border border-stone-300 rounded-md px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-stone-900 truncate">{item.file.name}</p>
                        <p className="text-stone-600">
                          {formatBytes(item.file.size)} · {item.fileCount} file(s) ·{' '}
                          {item.hasIndex ? 'Web App (index.html)' : 'Downloadable ZIP'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeQueuedZip(item.key)}
                        aria-label={`Remove ${item.file.name}`}
                        className="text-stone-600 hover:text-red-700 px-2 py-1 text-sm"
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
                    className="w-full px-4 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-orange-600"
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
                    className="w-full px-4 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-orange-600"
                    required
                  />
                  <p className="text-xs text-stone-600 mt-1">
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
                    className="w-full px-4 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-orange-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Version</label>
                  <input
                    type="text"
                    value={formData.version}
                    onChange={(e) => setFormData((prev) => ({ ...prev, version: e.target.value }))}
                    placeholder="1.0.0"
                    className="w-full px-4 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-orange-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={formData.tags}
                    onChange={(e) => setFormData((prev) => ({ ...prev, tags: e.target.value }))}
                    placeholder="wordpress, theme, plugin, travel"
                    className="w-full px-4 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-orange-600"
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
                  className="w-full px-4 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-orange-600"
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
                  className="w-full px-4 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-orange-600"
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
                  className="bg-stone-900 text-white hover:bg-stone-700 disabled:bg-blue-800/60 disabled:cursor-not-allowed px-6 py-2.5 rounded-lg font-medium transition-colors"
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
              <div className="text-center py-8 text-stone-600">Loading tools...</div>
            ) : !toolsReady ? null : tools.length === 0 ? (
              <div className="text-center py-10 bg-white border border-stone-300 rounded-xl text-stone-600">
                No tools uploaded yet. Upload your first .zip package(s) above.
              </div>
            ) : (
              <div className="space-y-4">
                {tools.map((tool) => {
                  const archives = tool.archives;
                  return (
                    <div
                      key={tool.slug}
                      className="bg-white border border-stone-300 rounded-lg p-5 space-y-4"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <h3 className="text-lg font-semibold">{tool.name}</h3>
                            <span className="text-xs px-2 py-0.5 rounded bg-white text-stone-700">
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
                            <span className="px-2 py-0.5 rounded text-xs bg-stone-900/30 text-stone-900 border border-orange-200">
                              {archives.length} ZIP{archives.length === 1 ? '' : 's'}
                              {tool.hasWebApp ? ' · Web App' : ''}
                            </span>
                          </div>
                          {tool.description && (
                            <p className="text-sm text-stone-700 mb-2">{tool.description}</p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600">
                            <span>/tools/{tool.slug}</span>
                            <span>{tool.category}</span>
                            <span>{formatBytes(tool.zipSize)} total</span>
                            <span>{formatDate(tool.createdAt)}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {tool.passwordProtected && (
                            <button
                              type="button"
                              disabled={uploading}
                              onClick={() => setPasswordAction({ tool, changing: true })}
                              className="bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded text-sm transition-colors"
                            >
                              Change Password
                            </button>
                          )}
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
                              className="bg-white hover:bg-white/20 px-3 py-1.5 rounded text-sm transition-colors"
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
                      <div className="border-t border-stone-300 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {archives.map((arc) => (
                          <div
                            key={arc.safeFileName}
                            className="flex items-center justify-between gap-2 bg-stone-50 border border-stone-300 rounded-md px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-mono text-stone-700 truncate">{arc.fileName}</p>
                              <p className="text-stone-600">
                                {formatBytes(arc.size)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {tool.passwordProtected && (
                                <ToolDownloadButton
                                  slug={tool.slug}
                                  file={arc.safeFileName}
                                  className="text-emerald-800 hover:text-emerald-700"
                                >
                                  Download
                                </ToolDownloadButton>
                              )}
                              {tool.passwordProtected && archives.length > 1 && (
                                <button
                                  onClick={() => handleRemoveSingleArchive(tool, arc)}
                                  aria-label={`Remove ${arc.fileName}`}
                                  className="text-stone-600 hover:text-red-700 px-1 text-sm"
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
        </div>
        {zipProgress && !passwordAction && (
          <aside className="fixed bottom-4 right-4 z-50 w-72 rounded-xl border border-white/15 bg-white p-4 shadow-xl">
            <ZipUploadProgress upload={zipProgress} />
          </aside>
        )}
        {passwordAction && (
          <ToolPasswordDialog
            changing={passwordAction.changing}
            title={passwordAction.changing ? 'Change ZIP password' : passwordAction.files ? 'Add encrypted ZIPs' : 'Set ZIP password'}
            description={passwordAction.changing
              ? `Choose a new password for “${passwordAction.tool.name}”. Existing downloads and earlier backups still use their original passwords.`
              : passwordAction.files
              ? `Enter the existing password for "${passwordAction.tool.name}".`
              : `Choose a unique password to encrypt and unlock "${passwordAction.tool.name}".`}
            newPassword={!passwordAction.files}
            status={zipProgress && <ZipUploadProgress upload={zipProgress} />}
            submitLabel={passwordAction.changing ? 'Save password' : passwordAction.files ? 'Add ZIPs' : 'Encrypt ZIPs'}
            onSubmit={applyToolPassword}
            onClose={() => setPasswordAction(null)}
          />
        )}
      </div>
    </>
  );
};
