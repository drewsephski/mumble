# Mumble Cloud

The server behind the desktop app's sign-in. It holds one OpenRouter key and
lets signed-in people dictate with it. The key never reaches the app.

1. The app opens this server's sign-in page in the browser (OAuth with PKCE).
2. The app gets an access token that lasts an hour, and renews it by itself.
3. The app sends audio and transcripts here with that token. The server checks
   the token and the limits, then calls OpenRouter with its own key.

It stores accounts, sessions and what each request cost. It does not store or
log audio or transcripts.

## Run it locally

You need Node 24 or later and Postgres.

```bash
createdb mumble_cloud
cp apps/cloud/.env.example apps/cloud/.env   # then fill it in
pnpm install
pnpm --filter @amical/cloud dev
```

The server creates its tables when it starts. To connect the app, set
`MUMBLE_CLOUD_URL=http://localhost:8787` in `apps/desktop/.env` and leave
`OPENROUTER_API_KEY` there empty.

## People

Nobody can sign up without an invite. Run these in `apps/cloud`, or in the
container once it is deployed:

| Command                              | What it does                                  |
| ------------------------------------ | --------------------------------------------- |
| `pnpm manage invite <email>`         | Makes a sign-up link, valid for 14 days       |
| `pnpm manage users`                  | Lists users and what they spent this month    |
| `pnpm manage reset-password <email>` | Makes a password reset link, valid for 1 hour |
| `pnpm manage remove <email>`         | Deletes a user and signs them out             |

The server sends no email. You send the links yourself.

## Limits

Three settings in `.env.example` cap what people can spend: per user and month,
for everyone together per month, and requests per minute. The server books the
highest price a request can have before it sends it, then records the real one,
so requests that arrive together cannot pass a limit. Removing a user keeps what
they spent in the total.

Also make an OpenRouter key only for this server and give it its own credit
limit there. It still holds if this server has a bug.

## Deploy

Any host that runs a container and has Postgres works. Build from the
repository root:

```bash
docker build -f apps/cloud/Dockerfile -t mumble-cloud .
```

Set the variables from `.env.example` on the host. Keep `OPENROUTER_API_KEY`
and `BETTER_AUTH_SECRET` in its secret store, and check these:

- `PUBLIC_URL` is the public https address. Changing it later signs everyone out.
- `CLIENT_IP_HEADER` matches the host's proxy, or stays empty without one.
- The health check path is `/health`.

Then set the repository variable `MUMBLE_CLOUD_URL` to the same address and
build the app. Release builds include it.

## Tests

```bash
pnpm --filter @amical/cloud test
```
