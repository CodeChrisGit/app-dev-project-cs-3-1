# Deployment (Railway + Vercel)

This project deploys as three services: the Next.js frontend on Vercel, and the Laravel API, MySQL database, and Flask price estimator on Railway.

## 1. Push the project to GitHub

Commit and push the project to a GitHub repository that you can connect to both Railway and Vercel. Do not commit `.env` files, passwords, database URLs, or generated application keys.

## 2. Create the Railway database and services

1. Create a Railway project from the GitHub repository and add a MySQL database.
2. Add a service from the same repository for the Laravel API. Set its **Root Directory** to `/backend`; Railway will build `backend/Dockerfile`.
3. Add a persistent volume to the API service mounted at `/var/www/html/storage/app/public`. This preserves uploaded property photos and videos across deploys. The Docker image creates the public storage link.
4. Add another service from the same repository for the ML estimator. Set its **Root Directory** to `/ml-service`; Railway will build `ml-service/Dockerfile`.
5. Generate a public domain for the API service. The ML estimator only needs Railway's private network; do not expose it publicly unless you have a separate reason to.

Set the ML service's `PORT` to `8080`. In the API service, set the following variables (use Railway's variable-reference picker to connect the MySQL values):

```env
APP_ENV=production
APP_DEBUG=false
APP_KEY=base64:<generated-key>
APP_URL=https://<your-api-domain>
LOG_LEVEL=info

DB_CONNECTION=mysql
DB_HOST=<MySQL private host>
DB_PORT=<MySQL private port>
DB_DATABASE=<MySQL database>
DB_USERNAME=<MySQL username>
DB_PASSWORD=<MySQL password>

ML_SERVICE_URL=http://<ml-service-name>.railway.internal:8080
CORS_ALLOWED_ORIGINS=https://<your-vercel-domain>
ADMIN_EMAIL=<your-admin-email>
ADMIN_PASSWORD=<a-long-unique-password>
SESSION_DRIVER=file
CACHE_STORE=file
QUEUE_CONNECTION=sync
```

Generate `APP_KEY` locally from the `backend` directory with `php artisan key:generate --show`, then copy its output into Railway as `APP_KEY`. Do not share or commit it. Use Railway's private MySQL host and credentials, not a public database URL.

Set the API service's **Pre-deploy Command** to:

```sh
php artisan migrate --force
```

Deploy both Railway services. Check `https://<your-api-domain>/up` returns a successful response and `https://<your-api-domain>/api/properties` responds with JSON.

### Create the first admin and lookup data (once)

After the first successful API deployment, run this once from the API service's Railway shell:

```sh
php artisan db:seed --class=ProductionSeeder --force
```

The seeder uses `ADMIN_EMAIL` and `ADMIN_PASSWORD` to create the administrator and adds the initial property types and locations. It intentionally does not insert the development demo listings. **Do not add this seeder to the recurring pre-deploy command:** it updates the admin password whenever it runs.

After the one-time seed, remove `ADMIN_PASSWORD` from the Railway service variables if you do not need it again. Keep your admin password in a password manager.

## 3. Deploy the frontend on Vercel

1. Import the same GitHub repository into Vercel.
2. Set the **Root Directory** to `frontend` and keep the detected Next.js build settings.
3. Add this environment variable for Production (and Preview if needed):

   ```env
   NEXT_PUBLIC_API_URL=https://<your-api-domain>/api
   ```

4. Deploy. `NEXT_PUBLIC_API_URL` is embedded during the frontend build, so redeploy after changing it.
5. Add the final Vercel production URL to Railway's `CORS_ALLOWED_ORIGINS` (include multiple comma-separated origins if required), then redeploy the API.

## 4. Verify the deployment

- Open the Vercel site and confirm listings load.
- Open `/admin/login` and sign in with the admin credentials created by the production seeder.
- Create a listing and upload photos/video; confirm the media remains available after an API redeploy.
- Submit an estimate and confirm the ML service is reachable through Railway's private network.

If requests fail in the browser, check the browser console, the API's Railway logs, and that `CORS_ALLOWED_ORIGINS` exactly matches the Vercel origin (scheme and hostname, no path). If estimates fail, verify the private ML hostname and port in `ML_SERVICE_URL`.

## Important production notes

- Do not use the development `DatabaseSeeder`; it creates a predictable `password` account and fake listings.
- Railway service filesystems are ephemeral by default. Keep the API volume attached at the path above or move uploads to object storage before relying on uploaded media.
- The Flask estimator contains a serialized scikit-learn model. The `ml-service/requirements.txt` versions must remain compatible with the version used to train that model; check the Railway ML service logs for model-loading warnings or errors.
- Uploaded file size limits are configured to 50 MB per file and 100 MB per request in the API image.
