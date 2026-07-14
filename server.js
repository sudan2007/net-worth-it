/**
 * Net Worth It — server.js
 * ---------------------------------------------------------
 * Is your CTC actually "net worth it" once your city's rent
 * and food-delivery habit take their cut?
 *
 * A small Express API that converts a raw Indian tech CTC
 * into real, local numbers: in-hand salary, city-adjusted
 * rent + food-delivery burn, monthly savings runway, and a
 * "Metro Trap Score" that tells you how much of your salary
 * your city is quietly eating.
 *
 * NOTE: The tax/PF math below is a simplified illustrative
 * model (new tax regime, FY24-25 style slabs) — it's built
 * to be directionally honest for a portfolio tool, not to
 * replace a CA or Form 16.
 * ---------------------------------------------------------
 */

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ---------------------------------------------------------
// Reference data
// ---------------------------------------------------------

// Cost-of-living multipliers, indexed against a Tier-2 / remote
// baseline of 1.0. Rent moves fastest between cities, food next,
// daily essentials (electricity, wifi, transport, mobile) least.
const CITY_INDEX = {
  bengaluru: { label: "Bengaluru", rent: 2.3, food: 1.6, essentials: 1.4 },
  mumbai: { label: "Mumbai", rent: 3.0, food: 1.7, essentials: 1.5 },
  gurgaon: { label: "Gurgaon / Delhi-NCR", rent: 2.1, food: 1.5, essentials: 1.4 },
  noida: { label: "Noida", rent: 1.8, food: 1.4, essentials: 1.3 },
  pune: { label: "Pune", rent: 1.7, food: 1.4, essentials: 1.25 },
  hyderabad: { label: "Hyderabad", rent: 1.6, food: 1.3, essentials: 1.2 },
  chennai: { label: "Chennai", rent: 1.5, food: 1.3, essentials: 1.2 },
  tier2: { label: "Tier-2 city / Remote", rent: 1.0, food: 1.0, essentials: 1.0 },
};

// Baseline (tier-2) monthly spends in ₹ that the city index scales up.
const BASE_RENT = {
  pg: 6500, // PG / single room
  shared: 9000, // shared 2BHK, per head
  flat1bhk: 14000, // solo 1BHK
  flat2bhk: 20000, // 2BHK with family/partner
};

const BASE_FOOD = {
  light: 4500, // mostly home-cooked, rare Swiggy/Zomato
  moderate: 7000, // mixed — cooks some, orders some
  heavy: 11000, // order-in most days
};

const BASE_ESSENTIALS = 5000; // electricity, wifi, mobile, local transport, misc

// ---------------------------------------------------------
// Salary math
// ---------------------------------------------------------

/** Simplified new-regime style slabs (annual, ₹), plus 4% cess and an
 * 87A-style rebate that zeroes out tax for taxable income <= 7,00,000. */
function estimateIncomeTax(taxableIncome) {
  if (taxableIncome <= 700000) return 0;

  const slabs = [
    { upto: 300000, rate: 0 },
    { upto: 700000, rate: 0.05 },
    { upto: 1000000, rate: 0.1 },
    { upto: 1200000, rate: 0.15 },
    { upto: 1500000, rate: 0.2 },
    { upto: Infinity, rate: 0.3 },
  ];

  let tax = 0;
  let lastCap = 0;
  for (const slab of slabs) {
    if (taxableIncome > lastCap) {
      const taxableInSlab = Math.min(taxableIncome, slab.upto) - lastCap;
      tax += taxableInSlab * slab.rate;
      lastCap = slab.upto;
    }
  }
  return tax * 1.04; // 4% health & education cess
}

/** Turns an annual CTC into an estimated net (in-hand) monthly figure,
 * modelling the usual employer PF / gratuity / benefits carve-outs
 * that never reach the employee's account. */
function computeTakeHome(ctcAnnual) {
  const basic = ctcAnnual * 0.4;
  const employerPF = basic * 0.12;
  const gratuity = basic * 0.0481;
  const otherBenefits = 21000; // group insurance, misc perks bucket

  const grossSalary = ctcAnnual - employerPF - gratuity - otherBenefits;
  const standardDeduction = 75000;
  const taxableIncome = Math.max(0, grossSalary - standardDeduction);

  const tax = estimateIncomeTax(taxableIncome);
  const employeePF = basic * 0.12;

  const netAnnual = grossSalary - tax - employeePF;

  return {
    netAnnual: Math.round(netAnnual),
    netMonthly: Math.round(netAnnual / 12),
    tax: Math.round(tax),
    employerPF: Math.round(employerPF),
    employeePF: Math.round(employeePF),
    gratuity: Math.round(gratuity),
  };
}

function verdictFor(metroTrapScore) {
  if (metroTrapScore < 35) {
    return { tag: "Real Saver", emoji: "💰", note: "Rent + food take a healthy bite, not the whole plate." };
  }
  if (metroTrapScore < 55) {
    return { tag: "Balanced, Watch the Weekends", emoji: "⚖️", note: "You're fine on paper — mind the Friday-night orders." };
  }
  if (metroTrapScore < 75) {
    return { tag: "Metro Trap Alert", emoji: "🚨", note: "More than half your take-home is gone before you even save." };
  }
  return { tag: "Full Metro Trap", emoji: "⚠️", note: "Rent + food are eating almost your entire salary. High CTC, near-zero runway." };
}

// ---------------------------------------------------------
// API
// ---------------------------------------------------------

app.post("/api/calculate", (req, res) => {
  try {
    const { ctc, city, housing, foodHabit } = req.body;

    const ctcAnnual = Number(ctc);
    if (!ctcAnnual || ctcAnnual <= 0) {
      return res.status(400).json({ error: "Enter a valid annual CTC in ₹." });
    }
    if (!CITY_INDEX[city]) {
      return res.status(400).json({ error: "Unknown city." });
    }
    if (!BASE_RENT[housing]) {
      return res.status(400).json({ error: "Unknown housing type." });
    }
    if (!BASE_FOOD[foodHabit]) {
      return res.status(400).json({ error: "Unknown food habit." });
    }

    const cityData = CITY_INDEX[city];
    const takeHome = computeTakeHome(ctcAnnual);

    const rent = Math.round(BASE_RENT[housing] * cityData.rent);
    const food = Math.round(BASE_FOOD[foodHabit] * cityData.food);
    const essentials = Math.round(BASE_ESSENTIALS * cityData.essentials);

    const totalExpenses = rent + food + essentials;
    const monthlySavings = takeHome.netMonthly - totalExpenses;
    const yearlySavings = monthlySavings * 12;

    // % of take-home eaten by rent + food alone (the "silent" burn)
    const metroTrapScore = Math.max(
      0,
      Math.min(100, Math.round(((rent + food) / takeHome.netMonthly) * 100))
    );

    // How many extra months of expenses your yearly savings could cover
    const freedomMonths = totalExpenses > 0 ? +(yearlySavings / totalExpenses).toFixed(1) : 0;

    // Purchasing-power-adjusted CTC: what your CTC would need to be in a
    // Tier-2 town to buy the same lifestyle.
    const combinedCityIndex = cityData.rent * 0.5 + cityData.food * 0.3 + cityData.essentials * 0.2;
    const realCTC = Math.round(ctcAnnual / combinedCityIndex);

    const verdict = verdictFor(metroTrapScore);

    res.json({
      input: { ctc: ctcAnnual, city, housing, foodHabit },
      city: { key: city, label: cityData.label, rentIndex: cityData.rent, foodIndex: cityData.food },
      takeHome,
      breakdown: { rent, food, essentials, totalExpenses },
      savings: { monthlySavings, yearlySavings, freedomMonths },
      metroTrapScore,
      realCTC,
      combinedCityIndex: +combinedCityIndex.toFixed(2),
      verdict,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something broke while calculating. Try again." });
  }
});

// Expose reference data so the frontend dropdowns always match the backend
app.get("/api/meta", (req, res) => {
  res.json({
    cities: Object.entries(CITY_INDEX).map(([key, v]) => ({ key, ...v })),
    housing: Object.keys(BASE_RENT),
    foodHabits: Object.keys(BASE_FOOD),
  });
});

app.listen(PORT, () => {
  console.log(`📖 Net Worth It running at http://localhost:${PORT}`);
});
