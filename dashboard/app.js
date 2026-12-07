const thresholdModes = {
  best: {
    f1: "0.502", precision: "54.4%", recall: "46.5%",
    precisionWidth: "54.4%", recallWidth: "46.5%",
    delta: "+13.1% vs 0.5", threshold: 0.25,
    gauge: "conic-gradient(var(--emerald) 0 58%, #26302b 58% 100%)",
    copy: "A precision/recall balance for broader fraud detection."
  },
  default: {
    f1: "0.443", precision: "75.8%", recall: "31.3%",
    precisionWidth: "75.8%", recallWidth: "31.3%",
    delta: "Conservative mode", threshold: 0.50,
    gauge: "conic-gradient(var(--emerald) 0 44%, #26302b 44% 100%)",
    copy: "High precision, but nearly 69% of fraud cases are missed."
  }
};

function applyThresholdMode(mode) {
  document.getElementById("gaugeF1").textContent = mode.f1;
  document.getElementById("gaugeDelta").textContent = mode.delta;
  document.getElementById("gaugeRing").style.background = mode.gauge;
  document.getElementById("precisionValue").textContent = mode.precision;
  document.getElementById("recallValue").textContent = mode.recall;
  document.getElementById("precisionBar").style.width = mode.precisionWidth;
  document.getElementById("recallBar").style.width = mode.recallWidth;
  document.getElementById("thresholdCopy").textContent = mode.copy;
  document.getElementById("thresholdSlider").value = mode.threshold;
  document.getElementById("thresholdSliderValue").textContent = mode.threshold.toFixed(2);
  moveThresholdMarker(mode.threshold);
}

function moveThresholdMarker(threshold) {
  const x = 30 + ((threshold - 0.10) / 0.80) * 590;
  document.getElementById("thresholdMarker").setAttribute("x1", x);
  document.getElementById("thresholdMarker").setAttribute("x2", x);
  const dot = document.getElementById("thresholdMarkerDot");
  dot.setAttribute("cx", x);
  dot.setAttribute("cy", threshold <= 0.25 ? 34 : threshold <= 0.50 ? 58 : 82);
}

document.querySelectorAll(".segment-btn").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".segment-btn").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    applyThresholdMode(thresholdModes[button.dataset.threshold]);
  });
});

document.getElementById("thresholdSlider").addEventListener("input", (event) => {
  const threshold = Number(event.target.value);
  document.getElementById("thresholdSliderValue").textContent = threshold.toFixed(2);
  moveThresholdMarker(threshold);

  let precision;
  let recall;
  let f1;

  if (threshold <= 0.25) {
    const ratio = threshold / 0.25;
    precision = 0.35 + 0.194 * ratio;
    recall = 0.72 - 0.255 * ratio;
  } else if (threshold <= 0.50) {
    const ratio = (threshold - 0.25) / 0.25;
    precision = 0.544 + 0.214 * ratio;
    recall = 0.465 - 0.152 * ratio;
  } else {
    const ratio = (threshold - 0.50) / 0.40;
    precision = 0.758 + 0.142 * ratio;
    recall = 0.313 - 0.173 * ratio;
  }

  f1 = (2 * precision * recall) / (precision + recall);
  document.getElementById("gaugeF1").textContent = f1.toFixed(3);
  document.getElementById("precisionValue").textContent = `${(precision * 100).toFixed(1)}%`;
  document.getElementById("recallValue").textContent = `${(recall * 100).toFixed(1)}%`;
  document.getElementById("precisionBar").style.width = `${precision * 100}%`;
  document.getElementById("recallBar").style.width = `${recall * 100}%`;
  document.getElementById("gaugeDelta").textContent = threshold <= 0.30 ? "Balanced operating point" : "Precision-focused point";
});

function applyView(view) {
  document.querySelectorAll(".nav-item").forEach((nav) => nav.classList.toggle("active", nav.dataset.view === view));

  const hero = document.querySelector(".hero-grid");
  const mainGrid = document.querySelector(".main-grid");
  const insights = document.querySelector(".insights-strip");
  const threshold = document.querySelector(".threshold-panel");
  const model = document.querySelector(".model-panel");
  const risk = document.querySelector(".risk-panel");
  const merchant = document.querySelector(".merchant-panel");
  const modelDetail = document.querySelector(".model-detail");

  hero.style.display = view === "overview" ? "grid" : "none";
  insights.style.display = view === "overview" ? "grid" : "none";
  modelDetail.style.display = view === "model" ? "block" : "none";
  mainGrid.style.display = "grid";
  threshold.style.display = view === "overview" ? "block" : "none";
  model.style.display = view === "overview" || view === "model" ? "block" : "none";
  risk.style.display = view === "overview" || view === "risk" ? "block" : "none";
  merchant.style.display = view === "overview" || view === "risk" ? "block" : "none";

  if (view === "model") {
    mainGrid.style.gridTemplateColumns = "1fr";
  } else if (view === "risk") {
    mainGrid.style.gridTemplateColumns = "1fr 1fr";
  } else {
    mainGrid.style.gridTemplateColumns = "";
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-item").forEach((item) => {
  item.addEventListener("click", () => applyView(item.dataset.view));
});
