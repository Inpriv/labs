# air.inpriv.xyz

Static site for `air`, served by a Cloudflare Worker with static assets.

```bash
cd tools/air/site
npx wrangler deploy
```

The Worker is named `air-site` and is bound to the `air.inpriv.xyz` custom
domain. `public/` is the document root; there is no build step.

Local preview:

```bash
cd tools/air/site/public
python3 -m http.server 8765
```
