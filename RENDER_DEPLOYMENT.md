# Deploy Pinoy HomeDream Finder to Render

This guide deploys the Next.js frontend, Laravel API, and Flask price estimator from the repository's [Render Blueprint](./render.yaml).

## What the free setup includes

- Three Render web services, each configured with the `free` plan.
- An external MySQL or MariaDB database. Render's free database offering may not provide MySQL, so the database is a separate provider and may have its own costs or limits.
- No persistent storage for uploaded property photos and videos on free web services. Those files can be lost when a service restarts or redeploys. Use an object-storage provider if uploads need to persist.
- Free services may sleep while idle, causing slow first requests. Check Render's current free-plan quotas and availability; plans and limits can change.

## 1. Prepare the repository

Push the project to the GitHub repository you want Render to deploy. Keep `.env`, `.env.local`, database passwords, and other secrets out of Git. The Docker build contexts exclude local environment files.

## 2. Create an external MySQL database

Create a MySQL or MariaDB database with a provider that permits connections from Render. Record the connection details:

- Hostname (`DB_HOST`) - use the provider's hostname, not `localhost` or `127.0.0.1`.
- Port (`DB_PORT`) - usually `3306`; use the provider's value if different.
- Database name (`DB_DATABASE`).
- Username (`DB_USERNAME`).
- Password (`DB_PASSWORD`).

Create the database itself at the provider before deploying. Check that its plan permits external connections and allows Render's outbound connections. Keep the database in a region close to the Render services when possible.

## 3. Generate the Laravel application key

From the repository root, run this in PowerShell:

```powershell
cd backend
php artisan key:generate --show
```

Copy the complete output (including `base64:`) for the `APP_KEY` prompt in the next step. Do not commit or share it.

## 4. Create the Render Blueprint

1. Sign in to Render and choose **New** > **Blueprint**.
2. Connect the GitHub repository and select the branch containing `render.yaml`.
3. Review the services. The Blueprint defines `homedream-frontend`, `homedream-api`, and `homedream-estimator`, in the Singapore region and on the free plan.
4. When prompted, enter the following values for the API service:

   | Variable | Value |
   |---|---|
   | `APP_KEY` | The generated Laravel key from step 3 |
   | `DB_HOST` | Your database provider's hostname |
   | `DB_DATABASE` | The database name you created |
   | `DB_USERNAME` | The database username from the provider |
   | `DB_PASSWORD` | The database password from the provider |

   The Blueprint sets `DB_CONNECTION=mysql` and `DB_PORT=3306`. If your database uses another port, update `DB_PORT` in the API service's environment settings and keep the Blueprint in sync.

5. Apply the Blueprint and wait for all three services to finish their first deployment. The API container runs database migrations at startup; its database must be reachable and credentials correct for it to become healthy.

Other values are configured by the Blueprint: `APP_ENV=production`, `APP_DEBUG=false`, `PORT=10000`, database-backed session/cache/queue settings, and service links for `APP_URL` and `ML_SERVICE_URL`. The frontend API URL is linked to the API service; the frontend code adds `/api` when the linked URL does not already contain it. CORS initially allows all origins so the Blueprint can deploy before the frontend URL is known. After the first deployment, replace `CORS_ALLOWED_ORIGINS` in `render.yaml` with the frontend's exact origin (for example, `https://homedream-frontend.onrender.com`), commit the change, and apply the Blueprint update.

### Deploy only the backend as a separate Web Service

Use this path if you are not deploying from the Blueprint. If you already created `homedream-api` through the Blueprint, skip this subsection.

1. In Render, choose **New** > **Web Service**, connect this repository, and select the branch to deploy.
2. Set **Root Directory** to `backend` and select **Docker** as the runtime. The Dockerfile is at the root of that directory, so Render can use it by default and may not show a Dockerfile path field. If the field is shown, enter `./Dockerfile`. If you leave the root directory as the repository root instead, enter `backend/Dockerfile` as the Dockerfile path. Choose the **Free** plan and use the same region as the database and other services where possible.
3. Set the health check path to `/up`.
4. Add these environment variables as separate key/value entries. Do not upload `.env` or use local database credentials:

   | Key | Value |
   |---|---|
   | `PORT` | `10000` |
   | `APP_ENV` | `production` |
   | `APP_DEBUG` | `false` |
   | `APP_KEY` | Generated Laravel key from step 3 above |
   | `APP_URL` | The backend's public Render URL, e.g. `https://homedream-api.onrender.com` |
   | `LOG_LEVEL` | `info` |
   | `DB_CONNECTION` | `mysql` |
   | `DB_HOST` | External database hostname |
   | `DB_PORT` | `3306`, unless your database provider specifies another port |
   | `DB_DATABASE` | Database name created in step 2 |
   | `DB_USERNAME` | Database provider's username |
   | `DB_PASSWORD` | Database provider's password |
   | `SESSION_DRIVER` | `database` |
   | `CACHE_STORE` | `database` |
   | `QUEUE_CONNECTION` | `database` |
   | `FILESYSTEM_DISK` | `public` |
   | `ML_SERVICE_URL` | Estimator's public URL, without `/predict`, e.g. `https://homedream-estimator.onrender.com` |
   | `CORS_ALLOWED_ORIGINS` | Frontend's public origin, e.g. `https://homedream-frontend.onrender.com`, with no trailing slash |

   If the frontend or estimator is not deployed yet, deploy it first or update these URL values after those services have public URLs. Keep `APP_DEBUG=false` and do not use `*` for the final CORS origin.

5. Click **Create Web Service** and monitor the deploy logs. The container runs `php artisan migrate --force` before starting Apache. A successful deployment requires the external MySQL database to be reachable and the credentials to be correct.
6. After deploy, confirm `https://<backend-service>.onrender.com/up` responds successfully, then test `https://<backend-service>.onrender.com/api/properties`.

## 5. Check the deployment

Open each service's **Settings** page in Render and copy its public URL. Check:

- Frontend: open the frontend URL in a browser.
- API health: visit `https://<api-service>.onrender.com/up`; Laravel should return a successful response.
- API data endpoint: visit `https://<api-service>.onrender.com/api/properties`.
- Estimator health: visit `https://<estimator-service>.onrender.com/health`.

The estimator can take longer to answer after sleeping. Test a price estimate from the frontend after all services are live.

If a service fails, check its Render deploy/runtime logs. For database connection errors, recheck `DB_HOST`, `DB_PORT`, database credentials, and provider access rules. For frontend API errors, verify the frontend was rebuilt after the Blueprint environment variables were applied.

## 6. Admin account and uploaded media

The API container runs migrations but does not seed an administrator. Do **not** run `php artisan db:seed` on production as-is: the current seeder creates demo listings and an administrator with a publicly known development password. Create the production administrator once through a trusted SQL client connected to the hosted database:

The admin form also needs property types. Insert the types you plan to use in the database client's SQL editor (this example matches the development types):

```sql
INSERT INTO property_types (type_name, created_at, updated_at)
VALUES
    ('House and Lot', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('Townhouse', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('Condominium', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('Lot Only', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
```

1. Generate a bcrypt hash locally using PHP. Enter the password when prompted; it is read from the terminal rather than included in the command:

   ```powershell
   php -r 'fwrite(STDOUT, "Admin password: "); echo password_hash(trim(fgets(STDIN)), PASSWORD_BCRYPT), PHP_EOL;'
   ```

2. In your database client's SQL editor, insert an admin row. Replace the sample name, email, and hash with your values:

   ```sql
   INSERT INTO users (name, email, password, is_admin, created_at, updated_at)
   VALUES ('Site Admin', 'admin@example.com', '$2y$replace_with_generated_hash', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
   ```

Use an email you control and a strong unique password. Never put the plaintext password in SQL or commit it to the repository.

Uploaded photos and videos are stored on the API container's local filesystem. On a free service, they are not durable and can disappear after a restart or deploy. For production listings, configure external object storage before accepting uploads.

## Redeploying changes

Push changes to the connected branch to trigger deployments. `NEXT_PUBLIC_API_URL` is used during the frontend image build, so changing that setting requires a frontend rebuild/redeploy. Keep any environment-variable changes in the Blueprint where practical so later Blueprint syncs do not overwrite dashboard-only changes.
