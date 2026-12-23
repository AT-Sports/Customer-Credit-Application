/**
 * Walks through Dropbox's OAuth flow once and prints a long-lived refresh token.
 *
 *   npm run dropbox:token
 *
 * Reads DROPBOX_APP_KEY / DROPBOX_APP_SECRET from .env.local (or asks for them),
 * opens the Dropbox consent page, exchanges the code you paste back, then checks
 * that the token can see DROPBOX_ROOT_PATH.
 */
import { existsSync, readFileSync } from "node:fs";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import { execFile } from "node:child_process";

const DEFAULT_ROOT = "/Credit Applications";

function loadEnvLocal(): Record<string, string> {
  if (!existsSync(".env.local")) return {};
  const vars: Record<string, string> = {};
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m) vars[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return vars;
}

async function main() {
  const fileEnv = loadEnvLocal();
  const rl = createInterface({ input, output });
  const ask = async (label: string, current?: string) =>
    current || (await rl.question(`${label}: `)).trim();

  console.log("\nAT Sports: Dropbox refresh token setup\n");
  const appKey = await ask("Dropbox App key", process.env.DROPBOX_APP_KEY || fileEnv.DROPBOX_APP_KEY);
  const appSecret = await ask("Dropbox App secret", process.env.DROPBOX_APP_SECRET || fileEnv.DROPBOX_APP_SECRET);
  const root = process.env.DROPBOX_ROOT_PATH || fileEnv.DROPBOX_ROOT_PATH || DEFAULT_ROOT;

  const authorizeUrl =
    "https://www.dropbox.com/oauth2/authorize?" +
    new URLSearchParams({ client_id: appKey, response_type: "code", token_access_type: "offline" });

  console.log("\n1. Open this page, sign in with the Dropbox account that can see the AT Sports Sales folder, and click Allow:\n");
  console.log(`   ${authorizeUrl}\n`);
  if (process.platform === "darwin") execFile("open", [authorizeUrl], () => {});

  const code = (await rl.question("2. Paste the access code Dropbox shows you: ")).trim();
  rl.close();

  const tokenRes = await fetch("https://api.dropboxapi.com/oauth2/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${appKey}:${appSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ code, grant_type: "authorization_code" }),
  });
  const token = (await tokenRes.json()) as { refresh_token?: string; access_token?: string; scope?: string; error_description?: string };
  if (!tokenRes.ok || !token.refresh_token || !token.access_token) {
    console.error(`\nDropbox rejected the code: ${token.error_description ?? tokenRes.status}`);
    process.exit(1);
  }

  // Sanity check: who is this, and can we see the root folder (via the team space if there is one)?
  const auth = { Authorization: `Bearer ${token.access_token}` };
  const account = (await fetch("https://api.dropboxapi.com/2/users/get_current_account", { method: "POST", headers: auth }).then((r) => r.json())) as {
    name?: { display_name?: string };
    email?: string;
    root_info?: { root_namespace_id: string; home_namespace_id: string };
  };
  const pathRoot: Record<string, string> =
    account.root_info && account.root_info.root_namespace_id !== account.root_info.home_namespace_id
      ? { "Dropbox-API-Path-Root": JSON.stringify({ ".tag": "root", root: account.root_info.root_namespace_id }) }
      : {};
  const meta = await fetch("https://api.dropboxapi.com/2/files/get_metadata", {
    method: "POST",
    headers: { ...auth, ...pathRoot, "Content-Type": "application/json" },
    body: JSON.stringify({ path: root }),
  });

  console.log(`\nConnected as ${account.name?.display_name ?? "?"} <${account.email ?? "?"}>`);
  console.log(`Granted scopes: ${token.scope ?? "(not reported)"}`);
  console.log(
    meta.ok
      ? `✓ Found ${root}`
      : `! Could not see ${root} (${meta.status}). The app will try to create it; check the path and that this account has access.`,
  );
  console.log("\n3. Add this to .env.local (and to Vercel → Settings → Environment Variables):\n");
  console.log(`DROPBOX_REFRESH_TOKEN=${token.refresh_token}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
