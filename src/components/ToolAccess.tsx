"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { isToolPassword, TOOL_PASSWORD_INVALID_MESSAGE } from "../../lib/toolPassword";

export function ToolPasswordDialog({
  title,
  description,
  submitLabel,
  newPassword = false,
  changing = false,
  status,
  onSubmit,
  onClose,
}: {
  title: string;
  description?: string;
  submitLabel: string;
  newPassword?: boolean;
  changing?: boolean;
  status?: ReactNode;
  onSubmit: (password: string, currentPassword?: string) => Promise<void>;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const current = useRef<HTMLInputElement>(null);
  const confirmation = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    element?.showModal();
    (current.current ?? input.current)?.focus();
    return () => {
      element?.close();
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !input.current) return;
    const password = input.current.value;
    if (newPassword && !isToolPassword(password)) {
      setError(TOOL_PASSWORD_INVALID_MESSAGE);
      return;
    }
    if (changing && confirmation.current?.value !== password) {
      setError("The new passwords don’t match.");
      confirmation.current?.select();
      return;
    }
    setError("");
    setBusy(true);
    try {
      await onSubmit(password, current.current?.value);
      onClose();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Please try again.");
      (current.current ?? input.current)?.select();
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[calc(100%_-_2rem)] max-w-sm rounded-xl border border-white/15 bg-[#faf9f5] p-0 font-satoshi text-[#191916] shadow-2xl backdrop:bg-black/70"
    >
      <form onSubmit={submit} className="space-y-4 p-6">
        <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
        {description && <p id={descriptionId} className="text-sm text-gray-600">{description}</p>}
        {changing && (
          <label className="block space-y-1.5 text-sm">
            <span>Current tool password</span>
            <input ref={current} type="password" autoComplete="current-password" readOnly={busy} required
              className="w-full rounded-lg border border-black/20 bg-white px-3 py-2 focus-visible:outline-[#f27b53]" />
          </label>
        )}
        <label className="block space-y-1.5 text-sm">
          <span>{changing ? "New password" : "Tool password"}</span>
          <input
            ref={input}
            type="password"
            autoComplete={newPassword ? "new-password" : "current-password"}
            readOnly={busy}
            required
            className="w-full rounded-lg border border-black/20 bg-white px-3 py-2 text-[#191916] focus-visible:outline focus-visible:outline-[#f27b53]"
          />
        </label>
        {changing && (
          <label className="block space-y-1.5 text-sm">
            <span>Confirm new password</span>
            <input ref={confirmation} type="password" autoComplete="new-password" readOnly={busy} required
              className="w-full rounded-lg border border-black/20 bg-white px-3 py-2 focus-visible:outline-[#f27b53]" />
          </label>
        )}
        {status}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-lg px-3 py-2 text-sm hover:bg-black/5">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="rounded-lg bg-black text-white px-3 py-2 text-sm font-bold  disabled:opacity-60">
            {busy ? "Please wait…" : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}

async function submitPassword(url: string, password: string) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
    cache: "no-store",
  });
  if (!response.ok) {
    const reply = await response.json().catch(() => null);
    throw new Error(reply?.error || "Unable to open this tool. Please try again.");
  }
  return response;
}

export function ToolDownloadButton({
  slug,
  file,
  className,
  children,
}: {
  slug: string;
  file?: string;
  className: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && (
        <ToolPasswordDialog
          title="Download encrypted ZIP"
          description="Enter the tool password. Use the same password in an AES ZIP extractor to open the downloaded file."
          submitLabel="Download"
          onClose={() => setOpen(false)}
          onSubmit={async (password) => {
            const query = file ? `?file=${encodeURIComponent(file)}` : "";
            const response = await submitPassword(`/api/tools/${encodeURIComponent(slug)}/download${query}`, password);
            const objectUrl = URL.createObjectURL(await response.blob());
            const anchor = document.createElement("a");
            const fileName = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1];
            anchor.href = objectUrl;
            anchor.download = fileName ? decodeURIComponent(fileName) : "tool.zip";
            document.body.append(anchor);
            anchor.click();
            anchor.remove();
            setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
          }}
        />
      )}
    </>
  );
}

export function ToolPreview({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(0);
  const appUrl = `/tools/${encodeURIComponent(slug)}/app`;

  return (
    <section className="mb-8 space-y-3 font-satoshi">
      <div className="flex flex-wrap gap-3 text-sm">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg bg-black/5 px-4 py-2 transition-colors hover:bg-white/20"
        >
          {preview ? "Unlock preview again" : "Unlock web preview"}
        </button>
        {preview > 0 && (
          <a href={appUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-black/5 px-4 py-2 hover:bg-white/20">
            Open Fullscreen &nearr;
          </a>
        )}
      </div>
      {preview > 0 && (
        <div className="overflow-hidden rounded-xl border border-white/15 bg-black/40 shadow-2xl">
          <iframe
            key={preview}
            src={appUrl}
            title={name}
            className="h-[70vh] min-h-[480px] w-full bg-white"
            sandbox="allow-scripts"
          />
        </div>
      )}
      {open && (
        <ToolPasswordDialog
          title="Unlock web preview"
          submitLabel="Unlock"
          onClose={() => setOpen(false)}
          onSubmit={async (password) => {
            await submitPassword(appUrl, password);
            setPreview((count) => count + 1);
          }}
        />
      )}
    </section>
  );
}
