"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  isToolPassword,
  TOOL_PASSWORD_LENGTH_MESSAGE,
  TOOL_PASSWORD_MAX_LENGTH,
  TOOL_PASSWORD_MIN_LENGTH,
} from "../../lib/toolPassword";

export function ToolPasswordDialog({
  title,
  description,
  submitLabel,
  newPassword = false,
  onSubmit,
  onClose,
}: {
  title: string;
  description?: string;
  submitLabel: string;
  newPassword?: boolean;
  onSubmit: (password: string) => Promise<void>;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    element?.showModal();
    input.current?.focus();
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
      setError(TOOL_PASSWORD_LENGTH_MESSAGE);
      return;
    }
    setError("");
    setBusy(true);
    try {
      await onSubmit(password);
      onClose();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Please try again.");
      input.current?.select();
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
      className="m-auto w-[calc(100%_-_2rem)] max-w-sm rounded-xl border border-white/15 bg-[#15212e] p-0 font-satoshi text-white shadow-2xl backdrop:bg-black/70"
    >
      <form onSubmit={submit} className="space-y-4 p-6">
        <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
        {description && <p id={descriptionId} className="text-sm text-gray-300">{description}</p>}
        <label className="block space-y-1.5 text-sm">
          <span>Tool password</span>
          <input
            ref={input}
            type="password"
            autoComplete={newPassword ? "new-password" : "current-password"}
            minLength={newPassword ? TOOL_PASSWORD_MIN_LENGTH : undefined}
            maxLength={TOOL_PASSWORD_MAX_LENGTH}
            readOnly={busy}
            required
            className="w-full rounded-lg border border-white/20 bg-black/20 px-3 py-2 text-white focus-visible:outline focus-visible:outline-[#f27b53]"
          />
        </label>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-lg px-3 py-2 text-sm hover:bg-white/10">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="rounded-lg bg-[#f27b53] px-3 py-2 text-sm font-bold text-[#15212e] disabled:opacity-60">
            {busy ? "Please wait…" : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}

async function submitPassword(url: string, password: string, getToken?: () => Promise<string>) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (getToken) headers.set("Authorization", `Bearer ${await getToken()}`);
  const response = await fetch(url, {
    method: "POST",
    headers,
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
  getToken,
}: {
  slug: string;
  file?: string;
  className: string;
  children: ReactNode;
  getToken?: () => Promise<string>;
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
            const response = await submitPassword(`/api/tools/${encodeURIComponent(slug)}/download${query}`, password, getToken);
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
          className="rounded-lg bg-white/10 px-4 py-2 transition-colors hover:bg-white/20"
        >
          {preview ? "Unlock preview again" : "Unlock web preview"}
        </button>
        {preview > 0 && (
          <a href={appUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-white/10 px-4 py-2 hover:bg-white/20">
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
            sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-popups"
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
