# faahadbhat.com

## Run the portfolio

Use a single persistent Node.js server (Node 22 LTS or newer). Run `npm ci` and then
`npm run dev` for development. Development uses `.next-dev`. For production run
`npm run build` and `npm start` behind HTTPS. Forward the original Host header and
allow POST, PUT, PATCH, HEAD, OPTIONS and DELETE through the reverse proxy. Set the proxy
body limit to accommodate 32 MiB static archives plus multipart overhead. Serve the
application through Next.js and keep the repository root private.

## Owner login and storage

Open `/login`. Copy `.env.example` to `.env` beside `package.json` if the server has no
credentials yet. Set `TOOLS_ADMIN_USERNAME`, `TOOLS_ADMIN_PASSWORD` and
`TOOLS_ADMIN_SESSION_SECRET`. Choose a strong unique password and a random secret
of at least 32 bytes. Restart the server after changing the values. The owner login
uses an HTTP-only cookie and expires after eight hours. Sign-out and restarts
invalidate active sessions. There is no public registration.

- **Portfolio** edits the homepage, biography and projects. The first two projects appear on the homepage.
- **Writing** manages drafts, article previews, publishing and JSON export.
- **Inbox** contains private messages from the contact form. Reply opens your email client.
- **Pages** publishes static ZIP sites in sandboxed frames. Include index.html and use relative asset URLs.
- **Tools** manages the separate encrypted ZIP collection.

Keep `data/portfolio/`, the private tool storage and backup folders below, and `.env` private, persistent and outside any publicly
served directory. Back them up securely before replacing the application directory.
The portfolio JSON holds readable contact details, messages and drafts. Protect this
filesystem and backups with access controls and disk encryption. Use one Node process.
Session state, rate limits and write locks are local to that process.

The first write initializes `data/portfolio/index.json` from the portfolio defaults and
the 11 published articles in `src/data/publishedPosts.json`. These articles are a snapshot.
Subsequent changes in Firebase do not sync. Review the migrated content before retiring
the old service and restrict access to the old database separately.

## Encrypted ZIP tools

### Persistent storage and automatic backups

On Hostinger, when the Node app runs under `domains/<domain>/hbuilds/` or
`domains/<domain>/nodejs`, tool data is stored in `domains/<domain>/faahad-storage/tools`.
Other hosts default to `~/.faahadbhat/tools` in the Node account's home directory.
Set `TOOLS_STORAGE_DIR` to an absolute private, writable directory on a durable
volume to override this. On ephemeral hosts a persistent mount is required.
The directory contains the manifest, encrypted ZIPs, staging files and preview key.

First access copies an existing deployment's `data/tools` if no persistent manifest
or snapshots exist. Old files stay untouched. If changing deployment folders, copy
the previous version's tools directory to persistent storage before switching releases.
Do not commit or serve either folder.

The server snapshots the manifest and referenced archives at initialization and
on each change. Ten versions are kept in a sibling `tool-backups` directory.
Override `TOOLS_BACKUP_DIR` with a separate private absolute path for a different volume.
Backups omit incomplete uploads and the preview key. Legacy unencrypted packages
must be protected before relying on backup encryption. Tools Manager shows backup status.
Same-disk snapshots protect against redeploys and editing mistakes, not disk loss.
Maintain an independent offsite copy and securely save the per-tool passwords.

To restore, stop the Node process, preserve the old tools folder under another name,
and copy a complete snapshot into the tools folder, including tools.json and all
archive folders. Restart the app. If the tools folder is absent, startup automatically
imports the newest complete snapshot. An empty manifest after intentional deletion
is respected. Existing tool passwords are required to decrypt restored files.

Keep the generated `.cookie-secret` in the private tools folder stable, or configure a private random
`TOOLS_COOKIE_SECRET` on the server before starting the first upload. The server derives a
separate staging key for each upload.

In **Admin → Tools**, choose a unique password for each tool. To encrypt an older tool,
use **Set ZIP Password**. Downloads and web previews stay locked until a password is set.
Downloads use AES-256 ZIP encryption. Use the tool password with an AES-capable extractor,
then extract the inner ZIP. **Download All** includes all original packages.

Uppy and Tus support resumable uploads up to 250 MiB per ZIP. If the connection drops,
select the same ZIPs and submit again to resume. Finished uploads are encrypted and saved
when the tool form is submitted. Abandoned uploads expire after 24 hours and are cleared
on a subsequent upload by the same admin.

Previews run in sandboxed frames. Package scripts, styles and images locally and use
relative paths. Private tool previews issue temporary asset links lasting at most
15 minutes. Redact paths containing `/app/_preview/` in request logs, avoid caching
them and keep logs private. Older browsers without Fetch Metadata may block preview assets.

## Checks

Run `npm test`, `npm run lint`, `npm run type-check` and `npm run build` before deploying.
Automated tests use temporary storage and generated credentials.

With the local site running, use `npm run test:robots` to check the robots meta tag
and HTTP header on every URL in the sitemap, including newly published articles.
The check also covers search and admin pages. Set `PORT` if the site uses a port
other than 3000.

## Blog search and redirects

The Writing editor supports custom slugs, titles, descriptions, keyword planning,
an HTTPS image URL and image descriptions. Without an image the social card is
generated from the article title. Editorial checks and search previews are estimates.
Article IDs remain stable for editing. Public ID URLs and earlier slugs redirect
permanently to the current slug. Keep the alias history when migrating storage.
Deleting an article also removes its redirect history.

Before upgrading an existing server, back up data/portfolio. The reader recognizes
the original 11 articles by ID and original update timestamp, applies the edited
snapshot and retains publication status. Later server edits are preserved. Check
customized posts separately. The first successful write persists the migration.

Set SITE_URL to the public HTTPS origin. After deployment, check legacy URLs against
the live host and submit /sitemap.xml in Google Search Console. Compare clicks,
impressions, indexed URLs and errors against the previous period using both the
old and new URL for each post. Keep redirects active for incoming links.
