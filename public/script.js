const citySelect = document.getElementById("city");
const housingSelect = document.getElementById("housing");
const foodSelect = document.getElementById("foodHabit");
const ctcInput = document.getElementById("ctc");
const calcBtn = document.getElementById("calcBtn");

const emptyState = document.getElementById("emptyState");
const resultsBody = document.getElementById("resultsBody");
const metaBranch = document.getElementById("metaBranch");

const ledgerRows = document.getElementById("ledgerRows");
const stampSvg = document.getElementById("stampSvg");
const stampScore = document.getElementById("stampScore");
const verdictTag = document.getElementById("verdictTag");
const verdictNote = document.getElementById("verdictNote");

const statNetMonthly = document.getElementById("statNetMonthly");
const statRealCTC = document.getElementById("statRealCTC");
const statSavings = document.getElementById("statSavings");
const statRunway = document.getElementById("statRunway");

// Indian-style comma formatting (e.g. 12,34,567)
function formatINR(amount) {
  const n = Math.round(amount);
  const isNegative = n < 0;
  const abs = Math.abs(n).toString();
  const lastThree = abs.slice(-3);
  const rest = abs.slice(0, -3);
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree : lastThree;
  return (isNegative ? "-₹" : "₹") + grouped;
}

async function loadMeta() {
  const res = await fetch("/api/meta");
  const meta = await res.json();
  citySelect.innerHTML = meta.cities
    .map((c) => `<option value="${c.key}">${c.label}</option>`)
    .join("");
  updateBranchLabel();
}

function updateBranchLabel() {
  const selected = citySelect.options[citySelect.selectedIndex];
  metaBranch.textContent = selected ? selected.textContent : "—";
}
citySelect.addEventListener("change", updateBranchLabel);

function buildLedgerRow({ label, debit, credit, balance, closing }) {
  const balanceClass = balance >= 0 ? "balance-positive" : "balance-negative";
  return `
    <tr${closing ? ' class="closing-row"' : ""}>
      <td>${label}</td>
      <td class="debit">${debit ? formatINR(debit) : "—"}</td>
      <td class="credit">${credit ? formatINR(credit) : "—"}</td>
      <td class="${balanceClass}">${formatINR(balance)}</td>
    </tr>`;
}

function renderResult(data) {
  emptyState.hidden = true;
  resultsBody.hidden = false;

  // Ledger
  const { rent, food, essentials } = data.breakdown;
  let running = data.takeHome.netMonthly;
  const rows = [
    buildLedgerRow({ label: "Salary credited", credit: data.takeHome.netMonthly, balance: running }),
  ];
  running -= rent;
  rows.push(buildLedgerRow({ label: "Rent — debited", debit: rent, balance: running }));
  running -= food;
  rows.push(buildLedgerRow({ label: "Food & delivery — debited", debit: food, balance: running }));
  running -= essentials;
  rows.push(buildLedgerRow({ label: "Essentials — debited", debit: essentials, balance: running }));
  rows.push(
    buildLedgerRow({
      label: "Closing balance (real savings)",
      balance: data.savings.monthlySavings,
      closing: true,
    })
  );
  ledgerRows.innerHTML = rows.join("");

  // Stamp
  stampSvg.classList.remove("stamped");
  void stampSvg.offsetWidth; // restart animation
  stampScore.textContent = `${data.metroTrapScore}%`;
  requestAnimationFrame(() => stampSvg.classList.add("stamped"));

  // Verdict
  verdictTag.textContent = `${data.verdict.emoji} ${data.verdict.tag}`;
  verdictNote.textContent = data.verdict.note;

  // Stats
  statNetMonthly.textContent = formatINR(data.takeHome.netMonthly);
  statRealCTC.textContent = formatINR(data.realCTC);
  statSavings.textContent = formatINR(data.savings.monthlySavings);
  statSavings.style.color = data.savings.monthlySavings >= 0 ? "var(--teal-credit)" : "var(--stamp-red)";
  statRunway.textContent = `${data.savings.freedomMonths} months`;
}

async function runCalculation() {
  const ctc = Number(ctcInput.value);
  if (!ctc || ctc <= 0) {
    ctcInput.focus();
    ctcInput.style.borderBottomColor = "var(--stamp-red)";
    return;
  }
  ctcInput.style.borderBottomColor = "";

  calcBtn.disabled = true;
  calcBtn.querySelector("span").textContent = "Updating…";

  try {
    const res = await fetch("/api/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ctc,
        city: citySelect.value,
        housing: housingSelect.value,
        foodHabit: foodSelect.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Calculation failed");
    renderResult(data);
  } catch (err) {
    alert(err.message);
  } finally {
    calcBtn.disabled = false;
    calcBtn.querySelector("span").textContent = "Update passbook";
  }
}

calcBtn.addEventListener("click", runCalculation);
ctcInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") runCalculation();
});

loadMeta();
