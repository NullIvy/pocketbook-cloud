#!/bin/bash
set -e
R=pocketbook-cloud; U="$(gh api user --jq .login)"
[ -d .git ] || git init -q -b main
git add -A && git commit -qm "Pocketbook Cloud update" || echo "→ Nothing new to commit"
if gh repo view "$U/$R" >/dev/null 2>&1; then git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$U/$R.git"; git pull -q --rebase origin main 2>/dev/null || true; git push -u origin main
else gh repo create "$U/$R" --public --source=. --remote=origin --push --description "Pocketbook Cloud front end (landing + app)"; fi
gh api -X POST "repos/$U/$R/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null 2>&1 || true
echo "✓ Live in 1–3 minutes: https://pocketbook.nullivy.workers.dev/"
