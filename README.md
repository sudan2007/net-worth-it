# Net Worth It

Is your CTC actually worth it — once your city's rent and food-delivery habit
take their cut?

**Net Worth It** is a full-stack web app that converts a raw Indian tech CTC
into real, local numbers. It's styled like a bank savings passbook: fill in a
deposit slip with your offer details, and get back a ledger showing exactly
where your salary goes, plus a stamped "Metro Trap Score" that tells you how
much of your take-home your city is quietly eating.

## Features

- **In-hand salary estimator** — converts annual CTC to monthly take-home
  using a simplified Indian tax/PF model (new-regime-style slabs, standard
  deduction, employer PF & gratuity carve-outs)
- **City-adjusted cost of living** — rent, food-delivery, and essentials
  scaled per city (Bengaluru, Mumbai, Gurgaon/NCR, Noida, Pune, Hyderabad,
  Chennai, or a Tier-2/remote baseline)
- **Metro Trap Score** — the % of your take-home eaten by rent + food,
  visualized as a color-coded rubber stamp
- **Real CTC** — your salary re-expressed in Tier-2 purchasing power, so you
  can compare offers across cities on equal footing
- **Passbook ledger UI** — a running balance (salary credited → rent, food,
  essentials debited → closing balance) instead of a generic dashboard

## Tech stack

- **Backend:** Node.js + Express (`server.js`) — exposes `POST /api/calculate`
  and `GET /api/meta`
- **Frontend:** vanilla HTML/CSS/JS (`public/`) — no framework, no build step

## Getting started

```bash
npm install
npm start
```

Then open **http://localhost:3000**.

Use `npm run dev` instead of `npm start` for auto-reload while developing.

## Project structure

```
net-worth-it/
├── package.json
├── server.js          # Express API + salary/tax/cost-of-living logic
└── public/
    ├── index.html      # Passbook UI markup
    ├── style.css        # Styling
    └── script.js         # Frontend logic (fetches API, renders ledger)
```

## Disclaimer

The tax/PF math is a simplified, illustrative model — built to be
directionally honest for a portfolio project, not a replacement for a CA or
your actual Form 16.


