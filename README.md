# Net Worth It 📖

> Is your CTC actually worth it — once your city's rent and food-delivery
> habit take their cut?

A full-stack web app styled like an Indian bank savings passbook — deposit
slip in, ledger + rubber-stamp verdict out. Built to make the "CTC is
temporary, purchasing power is permanent" thesis feel tangible, not preachy.

**Stack:** Node.js + Express (backend/API) · vanilla HTML/CSS/JS (frontend, no framework, no build step)

## Run it

```bash
npm install
npm start
```

Then open **http://localhost:3000**.

(`npm run dev` uses `node --watch` for auto-reload while you edit.)

## How it works

- `server.js` — Express API. `POST /api/calculate` takes `{ ctc, city, housing, foodHabit }`
  and returns take-home salary, city-adjusted rent/food/essentials, a Metro
  Trap Score (rubber-stamped on the passbook), and a "Real CTC" — what your
  salary is worth once adjusted to Tier-2 purchasing power.
  `GET /api/meta` feeds the frontend's dropdowns so they never drift out of
  sync with the backend's data.
- `public/` — the passbook UI: a deposit-slip input form, a ledger table with
  a running balance (salary credited → rent, food, essentials debited →
  closing balance = real savings), and an SVG rubber-stamp that presses down
  with your Metro Trap Score once you calculate.

The tax/PF math is a simplified, illustrative model (new-regime-style slabs,
standard deduction, employer PF/gratuity carve-outs) — built to be
*directionally honest* for a portfolio project, not a replacement for a CA.

## Extending it

- Add more cities, or let people type a custom rent instead of using the index
- Persist statements (SQLite/Postgres) and let people flip through past "pages"
  of their passbook like a real one
- Swap the simplified tax model for an actual old vs. new regime comparison
- Deploy it (Render/Railway/Vercel) and link the live demo from your resume

## For your LinkedIn post

Lead with the CTC-vs-purchasing-power line, then screenshot the ledger +
stamp for a realistic offer (₹24L in Bengaluru is a good one — it stress-tests
the Metro Trap Score nicely). Close with what building the ledger/stamp UI or
the payroll math taught you.
