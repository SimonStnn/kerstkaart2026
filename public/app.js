// ---------- Sneeuw ----------
(() => {
  const canvas = document.getElementById("sneeuw");
  const ctx = canvas.getContext("2d");
  const rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let vlokken = [];

  function maat() {
    canvas.width = innerWidth * devicePixelRatio;
    canvas.height = innerHeight * devicePixelRatio;
    const aantal = Math.min(140, Math.round(innerWidth / 9));
    vlokken = Array.from({ length: aantal }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: (Math.random() * 1.8 + 0.4) * devicePixelRatio,
      v: (Math.random() * 0.5 + 0.2) * devicePixelRatio,
      d: Math.random() * Math.PI * 2,
    }));
  }

  function teken() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(255, 250, 235, 0.75)";
    for (const f of vlokken) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      if (rustig) continue;
      f.d += 0.01;
      f.y += f.v;
      f.x += Math.sin(f.d) * 0.3 * devicePixelRatio;
      if (f.y > canvas.height) { f.y = -5; f.x = Math.random() * canvas.width; }
    }
    if (!rustig) requestAnimationFrame(teken);
  }

  addEventListener("resize", maat);
  maat();
  teken();
})();

// ---------- Kaart openen ----------
const intro = document.getElementById("intro");
const kaart = document.getElementById("kaart");
const knop = document.getElementById("open-knop");

knop.addEventListener("click", () => {
  knop.classList.add("open");
  intro.classList.add("weg");
  setTimeout(() => {
    intro.hidden = true;
    kaart.hidden = false;
    scrollTo(0, 0);
    kaart.querySelector("h2").focus?.();
  }, 800);
});

// ---------- Bericht versturen ----------
const form = document.getElementById("formulier");
const status = document.getElementById("status");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  status.textContent = "";

  const data = Object.fromEntries(new FormData(form));
  if (!data.naam.trim() || !data.herinnering.trim()) {
    status.textContent = "Vul je naam en je favoriete herinnering in.";
    return;
  }

  const verstuur = form.querySelector(".verstuur");
  verstuur.disabled = true;
  try {
    const res = await fetch("/api/berichten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || "Er ging iets mis.");
    form.hidden = true;
    document.getElementById("bedankt").hidden = false;
  } catch (err) {
    status.textContent = err.message + " Probeer het later opnieuw.";
    verstuur.disabled = false;
  }
});
