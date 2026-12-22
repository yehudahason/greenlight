# Let's Go Further Final Project

![Lets Go Further](./Let'sGoFurther.png)

### Set up db

```
docker compose up -d --build
```

### Set up environment variables

If you don’t already have a local `.envrc`, copy the example file.

```sh
cp .envrc.example .envrc
```

Fill in your database password, SMTP username and password, and sender address in `.envrc`. Then load the settings into your shell.

```sh
source .envrc
```

### Run migration

```
make db/migrations/up
```

### Get into db and verify migaration

```
make db/psql
```

### Run api

```
make run/api
```

### Run the frontend

With the API running, start the React frontend from a second terminal. Use
Node.js 20.19+ on the 20.x line or Node.js 22.12+.

```sh
cd frontend
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The Vite server forwards
`/v1` requests to the API at `http://127.0.0.1:4000`. Set `API_PROXY_TARGET`
when starting Vite if your API runs elsewhere.

Register and activate an account using the token from your email. New accounts
can browse the catalog. Adding, editing, and deleting movies requires the API's
`movies:write` permission. Accounts with that permission see the admin controls
automatically when they sign in.

To let an activated user grant themselves that permission, set a strong
`ADMIN_PASSWORD` in the API's local `.envrc` and restart the API. The user
signs in, selects **Enable admin access**, and enters that password. Leave
`ADMIN_PASSWORD` empty to disable self-service grants.

Run `npm run build` in `frontend/` to create the production build. Serve
`frontend/dist` behind a reverse proxy that forwards `/v1` to the API, or set
`VITE_API_BASE_URL` at build time to the API origin and configure the API to trust
the frontend origin.
