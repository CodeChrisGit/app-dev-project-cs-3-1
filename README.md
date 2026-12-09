# Pinoy HomeDream Finder

A property discovery and price-estimation web application for the Philippines. Visitors can browse and compare homes, view property photos and videos, see agent contact details, and estimate property prices. Administrators can manage listings and review property statistics in a dashboard.

## Project structure

| Folder | Description |
|---|---|
| [`frontend/`](frontend/README.md) | Next.js website and admin interface |
| [`backend/`](backend/README.md) | Laravel API, authentication, and database |
| [`ml-service/`](ml-service/README.md) | Flask property-price estimator |

## Requirements

- Node.js and npm
- PHP and Composer
- MySQL or MariaDB
- Python and pip

## First-time setup

Run each setup section from the project root, using a new terminal or returning to the root folder between sections.

### 1. Configure the Laravel backend

From the project root, install the PHP dependencies and create the local environment file if it does not exist:

```powershell
cd backend
composer install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Configure the database values in `backend/.env`, create the database, and set `ML_SERVICE_URL=http://127.0.0.1:5000`. Then run:

```powershell
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
```

The migrations create the database tables and add property contact and video fields. The storage link is needed to serve uploaded photos and videos. For complete backend setup details, see the [backend README](backend/README.md).

For an existing database, run `php artisan migrate` instead; run the seeders only when you need the development sample data.

### 2. Configure the price estimator

From the project root:

```powershell
cd ml-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

See the [ML service README](ml-service/README.md) for additional details.

### 3. Configure the frontend

From the project root:

```powershell
cd frontend
npm ci
```

If `frontend/.env.local` does not exist, create it from `frontend/.env.local.example`:

```powershell
if (!(Test-Path .env.local)) { Copy-Item .env.local.example .env.local }
```

The default local API setting in that file is:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

## Run locally

Start each service in a separate PowerShell terminal from the project root. Ensure MySQL or MariaDB is running.

**Terminal 1 — Laravel API**

```powershell
cd backend
php artisan serve
```

The API is available at `http://127.0.0.1:8000`.

**Terminal 2 — Flask price estimator**

```powershell
cd ml-service
.\.venv\Scripts\Activate.ps1
python app.py
```

The estimator is available at `http://127.0.0.1:5000`.

**Terminal 3 — Next.js website**

```powershell
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

- Browse properties, view details, and compare listings.
- Estimate property prices using the Flask machine-learning service.
- Admin dashboard with property totals, availability, property types, price ranges, and average price.
- Create and edit listings; select an existing location or enter a city and province.
- Add optional contact phone numbers and email addresses to listings.
- Upload up to 8 photos per upload (4 MB each) and one MP4, WebM, or MOV video per property (up to 50 MB).
- Cancel selected photo or video uploads before saving; remove saved photos individually or remove/replace a property's video.
- Public property pages display descriptions, photos, videos, and contact information.
- Responsive layouts, image hover effects, and motion settings that respect reduced-motion preferences.

For media uploads, configure PHP with `upload_max_filesize=50M` and `post_max_size=100M`. Restart the Laravel server after changing PHP settings.

## Admin sign-in

The seeded development account is:

- Email: `admin@dreamhome.test`
- Password: `password`

This account is for local development only. Change the password before using the application outside a development environment.

## Validation commands

```powershell
# Frontend
cd frontend
npm run lint
npm run build
```

```powershell
# Backend
cd backend
php artisan test
```

Enable the PHP PDO SQLite extension if the backend tests are configured to use SQLite.

## Deploy with Render Blueprint

For the full step-by-step setup, see the [Render deployment guide](RENDER_DEPLOYMENT.md).

The root [`render.yaml`](render.yaml) defines the Next.js frontend, Laravel API, and Flask estimator as free web services. In Render, create a new Blueprint from this repository and use the `singapore` region, or change the region for all three services to a supported region near your users and database.

Before creating the Blueprint, generate a Laravel key from `backend/`:

```powershell
php artisan key:generate --show
```

Provide that value for `APP_KEY` when Render prompts for Blueprint environment variables. Also provide the host, database name, username, and password for an externally hosted MySQL database in the `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD` prompts. `DB_HOST` must be the database provider's reachable hostname; do not use `localhost` or `127.0.0.1`, which refer to the API container on Render. A local XAMPP database is not reachable by Render. The Blueprint uses port `3306`; change `DB_PORT` if your provider requires another port. Ensure the database provider allows connections from Render.

All three Render services use the free plan. The estimator is publicly reachable so the API can call it over HTTPS. Free Render services can sleep when idle and have limited monthly usage, so expect cold starts. Free services do not provide persistent disks: uploaded property photos and videos are stored on ephemeral local storage and can be lost when a service restarts or deploys. Use an external object-storage service if uploads must persist. The external MySQL database is separate from Render and may also have a cost.

The API container runs Laravel migrations each time it starts and does not seed the development admin account. Create a production admin account with a unique password after deployment. `NEXT_PUBLIC_API_URL` and `ML_SERVICE_URL` are linked to the deployed services, and API CORS is enabled for the public frontend.