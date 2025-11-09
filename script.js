const latestUrl = "https://samysosa1100-som.github.io/nifty-crystal-ball-data/nifty-latest.json";
const histUrl   = "https://samysosa1100-som.github.io/nifty-crystal-ball-data/nifty-history.json";

const isNum = (v) => v !== null && v !== undefined && !Number.isNaN(Number(v));
const N     = (v) => (isNum(v) ? Number(v) : null);
const fmt   = (v, d = 2) => (isNum(v) ? Number(v).toFixed(d) : "--");

// Convert an error value to a displayable percent with auto-scaling.
// If |v| <= 1, assume it's a FRACTION (e.g., 0.0019 => 0.19%); else treat as PERCENT already.
function toDisplayPct(v, digits = 2) {
  if (!isNum(v)) return "--";
  const val = Math.abs(v) <= 1 ? v * 100 : v;
  return Number(val).toFixed(digits) + "%";
}

// Color rule for error percentage threshold 0.2%
function errColor(v) {
  if (!isNum(v)) return "#555";
  const val = Math.abs(v) <= 1 ? v * 100 : v; // same scaling as display
  return Math.abs(val) <= 0.2 ? "green" : "red";
}

// --- Latest forecast block ---
async function loadData() {
  try {
    const res = await fetch(latestUrl + "?t=" + Date.now());
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    console.log("Fetched JSON (latest):", data);
    updateUI(data);
  } catch (err) {
    console.error("Fetch error (latest):", err);
    document.getElementById("card").innerHTML =
      "<p style='color:red'>⚠️ Unable to load data.</p>";
  }
}

function updateUI(data) {
  const elForecast = document.getElementById("forecast");
  const elActual   = document.getElementById("actual");
  const elAbsErr   = document.getElementById("absErr");
  const elErrPct   = document.getElementById("errPct");
  const elArrow    = document.getElementById("arrow");
  const elAsOf     = document.getElementById("asOf");

  const fcast = N(data?.forecast_close);
  const actual = N(data?.actual_close);
  const prev   = N(data?.prev_actual_close);
  const absErr = N(data?.absolute_error);
  const errPct = N(data?.error_pct);

  elForecast.textContent = fmt(fcast);
  elActual.textContent   = fmt(actual);
  elAbsErr.textContent   = fmt(absErr);
  elAsOf.textContent     = data?.date ? `As of ${data.date}` : "As of --";

  // Error % with auto-scaling + color
  elErrPct.textContent = toDisplayPct(errPct, 2);
  elErrPct.style.color = errColor(errPct);

  // Arrow logic (up / down / flat) based on actual vs prev
  elArrow.textContent = "↔";
  elArrow.style.color = "orange";
  if (isNum(actual) && isNum(prev)) {
    if (actual > prev) {
      elArrow.textContent = "↑";
      elArrow.style.color = "green";
    } else if (actual < prev) {
      elArrow.textContent = "↓";
      elArrow.style.color = "red";
    } else {
      elArrow.textContent = "↔";
      elArrow.style.color = "orange";
    }
  }
}

// --- Past forecasts: ONLY Oct'25 average ---
async function loadHistory() {
  try {
    const res = await fetch(histUrl + "?t=" + Date.now());
    if (!res.ok) throw new Error("HTTP " + res.status);
    const hist = await res.json();
    console.log("Fetched History:", hist);
    renderOct25(hist);
  } catch (err) {
    console.error("History fetch error:", err);
    document.getElementById("history-card").innerHTML =
      "<p style='color:red'>⚠️ Unable to load history.</p>";
  }
}

function renderOct25(hist) {
  const container = document.getElementById("history-card");
  container.innerHTML = ""; // clear

  const months = Array.isArray(hist?.months) ? hist.months : [];
  // find exact "Oct'25"
  const oct = months.find((m) => (m?.month || "").trim() === "Oct'25");

  if (!oct) {
    container.innerHTML = "<p><strong>Oct'25:</strong> --</p>";
    return;
  }

  const valNum = N(oct.avg_error_pct);
  const valTxt = toDisplayPct(valNum, 2);
  const color  = errColor(valNum);

  const line = document.createElement("p");
  line.innerHTML = `<strong>Oct'25:</strong> <span style="color:${color}">${valTxt}</span>`;
  container.appendChild(line);

  // Optional: timestamp
  if (hist?.generated_at_ist) {
    const small = document.createElement("p");
    small.style.fontSize = "12px";
    small.style.color = "#777";
    small.textContent = `Last updated: ${hist.generated_at_ist}`;
    container.appendChild(small);
  }
}

// --- Wire up ---
document.getElementById("refresh").addEventListener("click", () => {
  loadData();
  loadHistory();
});
window.onload = () => {
  loadData();
  loadHistory();
};