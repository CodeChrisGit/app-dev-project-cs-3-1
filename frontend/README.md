# Pinoy HomeDream Finder — Frontend

The frontend is a Next.js application for browsing and comparing properties, estimating property prices, and managing listings through an admin dashboard. It connects to the Laravel API and, for price estimates, the Flask machine-learning service.

## Requirements

- Node.js and npm
- PHP and Composer
- MySQL or MariaDB
- Python and pip (for the price estimator)

For detailed Laravel and Flask setup instructions, see the [backend README](../backend/README.md).

## Setup

From this directory, install the JavaScript dependencies:

```powershell
npm ci
```

Create `.env.local` from `.env.local.example` if it does not already exist. Set the API URL for your Laravel server:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

Before first use, configure the Laravel database and run its migrations and storage link from the `backend` directory:

```powershell
php artisan migrate --seed
php artisan storage:link
```

The migration adds property contact and video fields. The storage link is required for public property photos and videos.

## Run locally

Start each service in a separate PowerShell terminal from the repository root.

**Terminal 1 — Laravel API**

```powershell
cd backend
php artisan serve
```

**Terminal 2 — Flask price estimator**

```powershell
cd ml-service
.\.venv\Scripts\Activate.ps1
python app.py
```

If the Python environment has not been created yet, use the backend README's ML service setup steps first.

**Terminal 3 — Next.js website**

```powershell
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Pages

| Route | Purpose |
|---|---|
| `/` | Home page |
| `/listings` | Browse properties |
| `/listings/[id]` | Property details, photos, video, and contact information |
| `/compare` | Compare selected properties |
| `/estimator` | Estimate property prices |
| `/admin/login` | Admin sign-in |
| `/admin` | Admin dashboard and property management |

The seeded development admin account is `admin@dreamhome.test` with password `password`. Change the password before using the account outside local development.

## Admin and property features

- Dashboard summaries and charts show listing availability, property types, price ranges, and average price.
- Admins can select an existing location or enter a city and province while creating or editing a property. Matching locations are reused.
- Property phone numbers and email addresses are optional and appear on the public details page when provided.
- Each property can have one MP4, WebM, or MOV video up to 50 MB. Admins can cancel a selected video before saving, remove the current video, or replace it.
- Admins can add up to 8 photos per upload, up to 4 MB each. They can remove photos from the pending upload selection and mark existing photos for removal. If the main photo is removed, another existing photo is promoted when available.
- Public property pages show the description, available photos and video, and contact details.
- Photo hover effects and subtle page animations respect the visitor's reduced-motion preference.

For uploads, configure PHP with `upload_max_filesize=50M` and `post_max_size=100M`, then restart the Laravel server. Run `php artisan storage:link` once so uploaded media can be served.

## Available scripts

```powershell
npm run dev
npm run lint
npm run build
npm run start
```
