#!/bin/bash
# Deploy Pocketbook Cloud (app + landing + API) ke Cloudflare Workers
cd "$(dirname "$0")"
npx -y wrangler@latest deploy
