# Welcome to your Lovable project

## Project info

**URL**: https://genart-palette-play.lovable.app/
## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/6dbb5bcc-4181-466a-b2b3-e156534596bb) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

## Backend (FastAPI)

This project includes a Python backend to power AI asset generation and asset datasets.

### Setup
- Requires Python 3.10+

```bash
cd backend
python -m venv .venv
# Windows PowerShell
. .venv/Scripts/Activate.ps1
pip install -r requirements.txt
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

### Endpoints
- POST `/api/imagegen` and `/api/generate-asset`: returns `{ imageUrl }` of a generated PNG
- GET `/api/datasets`: lists available dataset categories and files
- GET `/api/datasets/{name}/download`: downloads a zip of a dataset
- GET `/static/*`: serves generated assets and dataset files
- GET `/api/engines`: engine compatibility info
- GET `/api/github-url`: returns the GitHub repo URL

During development, the Vite dev server proxies `/api` and `/static` to `http://localhost:8000`.

## Deploy backend to Render

We include a Render Blueprint (`render.yaml`) to deploy the Python backend.

Steps:
1) Push this repo to GitHub (you already have).
2) In Render, click New -> Blueprint, point to your repo.
3) Confirm the service named `genart-backend`.
4) Deploy. Render will run:
   - build: `pip install -r backend/requirements.txt`
   - start: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
5) After it’s live, note the Render URL, e.g. `https://genart-backend.onrender.com`.
6) Set frontend env vars in Vite (for production build):
   - `VITE_API_BASE=https://genart-backend.onrender.com/api`
   - `VITE_STATIC_BASE=https://genart-backend.onrender.com/static`
7) Rebuild/redeploy the frontend so it calls the hosted backend.

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/6dbb5bcc-4181-466a-b2b3-e156534596bb) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/tips-tricks/custom-domain#step-by-step-guide)
