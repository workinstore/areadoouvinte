# Source maintenance
- Keep the downloadable app in its original static HTML/CSS/JavaScript architecture because deployment remains Firebase and Cloudflare Workers.
- Put public project configuration in config.js; keep privileged secrets exclusively in Worker environment bindings to prevent browser exposure.
- Share monetary and eligibility logic in compra-core.js and Pix encoding in pix-core.js so frontend and Worker use the same rules.
- Calculate and verify checkout totals on the Worker with Firebase catalog records; never trust browser prices or claimed ownership.
- Keep private card fields in cards_disponiveis and whitelist public fields into catalogo_publico so guest browsing cannot expose downloads or archive passwords.
- Keep public UI terminology separate from legacy stored field names so existing records remain compatible.
- Define presentation colors as semantic theme variables in tema-ouvinte.css to maintain consistent light and dark contrast.
- Test financial and eligibility rule changes with node --test tests/*.test.mjs before packaging.

- Automatic Pix must use only the Worker-configured recipient, never fall back to product or browser keys, so mixed-key products always charge the dedicated recipient without mutating catalog records.
