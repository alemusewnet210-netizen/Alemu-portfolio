# Personal Website

## Run locally with Neon PostgreSQL

1. Use a fresh, strong Neon database password. Rotate credentials immediately
   if they have ever been exposed.
2. In PowerShell, copy the example and open the local-only environment file:

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

3. Replace `DATABASE_URL` with the newly rotated Neon connection string. Keep
   `sslmode=require` enabled. Set a strong `ADMIN_PASSWORD` and generate a
   session secret with the command in the admin section below. Never put these
   values in React code, chat, or commit `.env`.
4. Install dependencies with `npm install` if needed.
5. Start the API and React development server with `npm run dev:all`. The API
   listens on port `5001` by default, and Vite proxies `/api` requests to it.
   The command stops both processes if either one fails. For a frontend-only
   preview without a database, run `npm run dev` instead.
   Run only one development stack at a time. If either port is already in use,
   `dev:all` reports the conflict instead of starting Vite on a fallback port;
   stop the existing stack with Ctrl+C before starting it again.

The API uses the `portfolio_projects`, `portfolio_skills`, and
`portfolio_certificates` tables alongside `education`, `contact_messages`,
`portfolio_stats`, and `portfolio_media`. It creates these tables and required
columns at startup, seeds initial project and skill data, initializes education
and the persistent like counter, and stores uploaded image bytes in Neon.
A project data migration fills features and output summaries for the seven
featured projects and removes old unverified GitHub/GitHub Pages links. The
public API is available at `/api/projects`,
`/api/skills`, `/api/education`, `/api/certificates`, `/api/media`,
`/api/media/:id`,
`/api/likes`, and
`/api/contact`; the existing `/api/portfolio/*` routes remain available for
compatibility. React calls the API through Vite's `/api` development proxy.
The frontend's built-in portfolio content is used for a frontend-only preview;
the Neon-backed API is enabled when `DATABASE_URL` or `VITE_API_BASE` is
configured before Vite starts/builds.

## Contact form email delivery

The contact form sends messages through Gmail SMTP to
`alemusewnet210@gmail.com` and also stores them in Neon. To enable delivery:

1. If prompted to choose an email setup option and you have not configured
   `SMTP_PASS`, choose **Not configured — show me how** and submit. This project
   does not need your Gmail password in chat.
2. In your Google Account, open **Security** and enable **2-Step Verification**
   if it is not already enabled.
3. In **Security**, open **App passwords** and create an app password. Google
   may not offer this option for some account types or security configurations.
4. Open your ignored local `.env` file. Set `SMTP_USER` to the Gmail account
   that created the app password, `SMTP_PASS` to that app password, and
   `CONTACT_EMAIL` to the inbox that should receive contact messages. The
   default SMTP host and port are `smtp.gmail.com` and `465`.
5. Save `.env` and restart the API (`npm run dev:all` if using the combined
   development command). Submit a test through the contact form and check the
   recipient inbox and spam folder.

Use the Google App Password, not your regular Gmail password. Keep it only in
the server-side `.env`; never put it in React/Vite variables, chat, or source
control. `.env.example` intentionally leaves `SMTP_PASS` blank. The visitor's
email is used only as the reply-to address; `CONTACT_EMAIL` selects the inbox.
Until `SMTP_PASS` is set, the API reports that email delivery is unavailable
and directs visitors to the published email address.

## Admin content management

Open `/admin` or `/#admin` to manage projects, skills, education, certificates,
and images.
Public projects, skills, certificates, education, and gallery images are loaded
from the Neon-backed API. New certificates are public by default; use the Admin
panel to make individual certificates private. Mark standalone media public to
show it in the gallery. Images attached to public projects or certificates are
available to those public pages even when the media record itself is private.
Set a strong `ADMIN_PASSWORD` and a random `ADMIN_SESSION_SECRET` of at least
32 characters in the untracked `.env` file. To generate a session secret locally, run:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The admin session is held in an HTTP-only cookie and expires after eight hours.
Admin write requests must come from the configured `FRONTEND_ORIGIN` or the
Vercel production/deployment origin; failed sign-ins are rate-limited.
For a custom frontend domain or separately hosted API, set `FRONTEND_ORIGIN` to
the frontend's exact HTTPS origin. Production cookies use `SameSite=None;
Secure` so separately hosted frontend and API origins can work over HTTPS.
In development, the API also accepts HTTP origins on `localhost`, `127.0.0.1`,
and `::1` at any port so Vite's automatic fallback ports work.
Project titles, categories, summaries, and technologies can be managed with
optional feature and architecture details, HTTPS repository/demo URLs, and
images. Public project cards use the existing two-column layout and display an
uploaded image when present. Repository links are shown only after verification.
Image uploads use the protected admin endpoints `/api/admin/media` (also
available as an authenticated `POST /api/media` for integration) and accept
JPEG/PNG/WebP up to 3 MB. Files are stored in the
`portfolio_media` table as PostgreSQL `BYTEA`, never on disk. The media manager
supports public/private media visibility and removes image references when
an image is deleted. The selected profile photo and images attached to public
projects or certificates can be fetched by visitors. Public standalone images
appear in the portfolio gallery.
Choose an uploaded image in the media manager to use it as the public profile
photo; otherwise, the About page uses `public/profile1.png`.

Certificate management is available only in the Admin dashboard. Certificates
are no longer displayed on the public portfolio.

Keep database credentials and admin passwords out of chat and source code. Add
the database URL to `.env` as `DATABASE_URL`; without it, the API exits and the
Vite `/api` proxy returns a gateway error.

## GitHub projects

Set `GITHUB_USERNAME` in the server's environment to the GitHub account to use
for profile links and repository verification. Public, non-fork,
non-archived repositories refresh every five minutes and are used to validate
project code links; they are not automatically added as portfolio cards.
Private repositories are not read. No GitHub token is required.

## CV download

The Home hero's Download CV button generates an ATS-readable PDF in the browser
and downloads it as `Alemu_Sewnet_CV.pdf`.

## GitHub publishing checklist

Before publishing, check that:

- `npm run lint` and `npm run build` both pass.
- `git status --short`, `git diff --check`, and `git diff` show only changes
  you intend to publish.
- `.env` is not tracked or staged. Check with
  `git check-ignore -v .env` and `git ls-files .env`. The `.env.example` file
  may be committed only while it contains placeholders and no real credentials.
- Staged files contain no passwords, tokens, private keys, personal data, or
  local-only files. Review staged paths and content before committing.
- `projects.db` is a local legacy database and is not used by the current
  server. It is excluded from Git; keep the local copy out of future commits.
- The README setup steps and deployment requirements match the environment
  where the site will run.

## Add and push to GitHub

Run these commands in PowerShell from the repository folder. Stage only the
files you intend to publish; use `git add -A` only after reviewing all changes.

```powershell
git status --short
git add <file-or-folder>
git diff --cached --check
git diff --cached --name-only
git diff --cached
git commit -m "Prepare portfolio for GitHub"
git push -u origin <branch-name>
```

Replace `<file-or-folder>` and `<branch-name>` with the files and branch you
intend to publish. If GitHub asks you to authenticate, choose **Sign in with
your browser** and approve the request. After the push completes, refresh the
GitHub repository page and confirm the expected files are present and `.env`
is absent.

For deployment, set `DATABASE_URL`, `ADMIN_PASSWORD`, and
`ADMIN_SESSION_SECRET` as server-side environment variables. Vercel production
and deployment origins are allowed automatically; set `FRONTEND_ORIGIN` to the
exact frontend origin when using a custom domain. If frontend and API are on
different origins, set `VITE_API_BASE` to the API origin when building the
frontend.
