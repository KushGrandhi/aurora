# Deploying a hosted aurora

One small server with Docker and a domain. aurora runs in hosted mode (bearer keys, view-only share links, inline data only) behind Caddy, which gets a TLS certificate by itself.

## 1. DNS

Point an A record for `aurora.<your-domain>` at the server's public IP. Ports 80 and 443 must be open (Caddy needs both to issue the certificate).

## 2. Configure

```bash
cp deploy/.env.example deploy/.env
```

Fill in `deploy/.env`:

- `DOMAIN`: your domain (Caddy serves `aurora.$DOMAIN`).
- `AURORA_SECRET`: at least 32 characters, e.g. `openssl rand -hex 32`. It signs every key.
- `AURORA_PUBLIC_URL`: `https://aurora.<your-domain>` (share links are built from it).
- `AURORA_INVITE`: the word a person needs to get a key.

## 3. Deploy

```bash
docker compose -f deploy/docker-compose.yml up -d --build
```

Views live in the `aurora-data` volume (`/data` in the container).

**Your own recipes (optional).** Set `AURORA_RECIPES_DIR` in `deploy/.env` to a folder mounted into the container (add it under `volumes:` in `docker-compose.yml`). A pack holds `<axis>/<name>/recipe.md` for each form, look or motion, with a look's `starter/` or a form's `skeleton/` files beside it. A pack recipe with the same `axis/name` as a built-in replaces it. The server reads the pack once, at start (restart it after a change), and logs `aurora: recipe <path> skipped: <reason>` for any recipe it can't use.

## Get a key

```bash
curl -X POST https://aurora.<your-domain>/api/keys -H 'Content-Type: application/json' -d '{"invite":"<invite>"}'
# {"key":"<key>","ws":"<workspace id>"}
```

Each key is its own workspace: nobody sees another's views. Keep the key private; it is only ever sent as `Authorization: Bearer <key>`.

## Connect a harness

```bash
claude mcp add --transport http aurora https://aurora.<your-domain>/mcp --header "Authorization: Bearer <key>"
```

Claude Code users can also fetch the skill files from the server, so they match it: `AURORA_KEY=… aurora skill --from https://aurora.<your-domain>`

### Claude.ai, ChatGPT and other apps that can't send a header

Their connector dialogs offer only OAuth or no authentication. Give them a **personal link** instead: a secret URL that acts as one workspace.

```bash
alias aurora-link='docker compose -f deploy/docker-compose.yml exec aurora node_modules/.bin/tsx packages/server/src/cli.ts link'
aurora-link new --name claude                       # a fresh workspace
aurora-link new --name chatgpt --workspace <id>     # one more link to the same workspace
aurora-link list
aurora-link revoke chatgpt
```

`link new` prints `https://aurora.<your-domain>/mcp/<secret>` once. Paste it as the connector's server URL and choose **No authentication**. Anyone holding the URL can use that workspace, so give each app or person its own link and revoke it if it leaks. The server stores only a hash of each secret (`<data>/links.json`); new and revoked links apply without a restart, and revoking leaves the workspace's pages in place. Run it as the container's own user (no `-u root`): `links.json` is readable only by its owner, and a root-owned file stops every link working. Notes per app: in ChatGPT, pick **No authentication** before creating the connector (the form starts on OAuth); in a Claude Team or Enterprise org, a connector an owner adds is shared by every member, so it should be a link to a shared workspace or each person adds their own. The bundled Caddyfile writes no access logs; if you add a `log` directive or another proxy, keep `/mcp/` paths out of it.

Tools: `aurora_guide` (how to make good views; agents are told to read it first), `render`, `patch`, `status`, `version`. Each result carries a `url` (`/v/<token>`), a view-only link to open or share. Data must be inline (`{"inline": [rows]}`); paths and `http(s)` datasets are refused.

## Check it

```bash
scripts/hosted-smoke.sh https://aurora.<your-domain> <invite>
```

It mints a key, lists the MCP tools, renders a view, opens its share link and checks that a request without a key gets 401. Exit 0 means all of it worked.

## Rotate the secret

Change `AURORA_SECRET` in `deploy/.env` and run `docker compose -f deploy/docker-compose.yml up -d`. Every existing key stops working (everyone is logged out); mint new ones. Share links are separate tokens and keep working until rotated per view (`POST /api/views/:id/share {"rotate": true}`).

## Back up

Everything is under `/data`. Archive the volume:

```bash
docker run --rm -v deploy_aurora-data:/data -v "$PWD":/backup alpine tar czf /backup/aurora-data.tgz -C /data .
```

(The volume is named `<compose project>_aurora-data`; check with `docker volume ls`.) Keep `AURORA_SECRET` with the backup: restored views are unreachable without keys signed by it.
