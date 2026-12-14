const rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Sneeuw buiten ----------
(() => {
  const canvas = document.getElementById("sneeuw");
  const ctx = canvas.getContext("2d");
  let vlokken = [];

  function maat() {
    canvas.width = innerWidth * devicePixelRatio;
    canvas.height = innerHeight * devicePixelRatio;
    const aantal = Math.min(160, Math.round(innerWidth / 8));
    vlokken = Array.from({ length: aantal }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: (Math.random() * 2 + 0.5) * devicePixelRatio,
      v: (Math.random() * 0.6 + 0.25) * devicePixelRatio,
      d: Math.random() * Math.PI * 2,
    }));
  }

  function teken() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(240, 246, 252, 0.8)";
    for (const f of vlokken) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      if (rustig) continue;
      f.d += 0.01;
      f.y += f.v;
      f.x += Math.sin(f.d) * 0.35 * devicePixelRatio;
      if (f.y > canvas.height) { f.y = -5; f.x = Math.random() * canvas.width; }
    }
    if (!rustig) requestAnimationFrame(teken);
  }

  addEventListener("resize", () => { maat(); if (rustig) teken(); });
  maat();
  teken();
})();

// ---------- Geluid: belletjes en het piepen van de wasem, zelf gemaakt met Web Audio ----------
const geluidKnop = document.getElementById("geluid");
let geluidAan = true;
let audio;

let ruisBuffer = null;

// Alles klaarzetten vóór het eerste geluid: de audiocontext en het geruis voor het vegen.
// Browsers houden het geluid tegen tot de eerste tik of klik; dan hoeft er niets meer opgebouwd te worden.
function maakAudio() {
  if (audio) return audio;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audio = new AC({ latencyHint: "interactive" });
  ruisBuffer = maakRuis(audio);
  return audio;
}

function maakRuis(ac) {
  const lengte = ac.sampleRate * 2;
  const buffer = ac.createBuffer(1, lengte, ac.sampleRate);
  const kanaal = buffer.getChannelData(0);
  let bruin = 0;
  for (let i = 0; i < lengte; i++) {
    const wit = Math.random() * 2 - 1;
    bruin = (bruin + 0.04 * wit) / 1.04;   // zachter, "doekachtig" geruis
    kanaal[i] = bruin * 3 + wit * 0.25;
  }
  return buffer;
}

function geefAudio() {
  const ac = maakAudio();
  if (ac && ac.state !== "running") ac.resume();
  return ac;
}

// Bij de allereerste aanraking (al bij het indrukken, vóór de klik) het geluid ontgrendelen.
// Een stil fragmentje afspelen is nodig op iPhone en iPad.
function ontgrendelAudio() {
  const ac = geefAudio();
  if (!ac) return;
  const stil = ac.createBufferSource();
  stil.buffer = ac.createBuffer(1, 1, ac.sampleRate);
  stil.connect(ac.destination);
  stil.start();
  if (ac.state === "running") {
    for (const type of ["pointerdown", "touchstart", "keydown"]) removeEventListener(type, ontgrendelAudio, true);
  }
}
for (const type of ["pointerdown", "touchstart", "keydown"]) addEventListener(type, ontgrendelAudio, { capture: true, passive: true });
// Vooraf klaarzetten zodra de pagina rustig is, zodat de eerste tik meteen klinkt.
(window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => maakAudio());

geluidKnop.addEventListener("click", () => {
  geluidAan = !geluidAan;
  geluidKnop.setAttribute("aria-pressed", geluidAan);
  geluidKnop.textContent = geluidAan ? "Geluid aan" : "Geluid uit";
  if (!geluidAan) veegStil();
});

function bel(freq, volume = 0.18) {
  if (!geluidAan) return;
  const ac = geefAudio();
  if (!ac) return;
  const nu = ac.currentTime + 0.005;
  // grondtoon + hogere boventonen geven een belletjesklank
  for (const [mult, vol, duur] of [[1, volume, 1.6], [2.76, volume * 0.35, 0.7], [5.4, volume * 0.12, 0.35]]) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * mult;
    gain.gain.setValueAtTime(0, nu);
    gain.gain.linearRampToValueAtTime(vol, nu + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, nu + duur);
    osc.connect(gain).connect(ac.destination);
    osc.start(nu);
    osc.stop(nu + duur);
  }
}

// Veeggeluid: zachte ruis door een filter. Hoe sneller je veegt, hoe luider en helderder.
let veegGeluid = null;
let veegStilTimer;

function startVeegGeluid() {
  if (!geluidAan || veegGeluid) return;
  const ac = geefAudio();
  if (!ac) return;
  const bron = ac.createBufferSource();
  bron.buffer = ruisBuffer;
  bron.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1200;
  filter.Q.value = 0.9;
  const gain = ac.createGain();
  gain.gain.value = 0;
  bron.connect(filter).connect(gain).connect(ac.destination);
  bron.start();
  veegGeluid = { bron, filter, gain };
}

function veegKlank(afstand) {
  if (!geluidAan) return;
  startVeegGeluid();
  if (!veegGeluid) return;
  const t = audio.currentTime;
  const snelheid = Math.min(afstand, 60);
  veegGeluid.gain.gain.setTargetAtTime(0.05 + snelheid * 0.006, t, 0.03);
  veegGeluid.filter.frequency.setTargetAtTime(900 + snelheid * 45, t, 0.05);
  clearTimeout(veegStilTimer);
  veegStilTimer = setTimeout(veegStil, 90);
}

function veegStil() {
  if (veegGeluid) veegGeluid.gain.gain.setTargetAtTime(0, audio.currentTime, 0.06);
}

function stopVeegGeluid() {
  if (!veegGeluid) return;
  const { bron, gain } = veegGeluid;
  gain.gain.setTargetAtTime(0, audio.currentTime, 0.1);
  bron.stop(audio.currentTime + 0.6);
  veegGeluid = null;
}

// ---------- Het aangedampte raam ----------
const raam = document.getElementById("raam");
const binnen = document.getElementById("binnen");
const ijs = document.getElementById("ijs");
const hint = document.getElementById("raam-hint");
const ictx = ijs.getContext("2d");
let open = false;

function tekenWasem() {
  const r = ijs.getBoundingClientRect();
  ijs.width = Math.round(r.width * devicePixelRatio);
  ijs.height = Math.round(r.height * devicePixelRatio);
  const w = ijs.width, h = ijs.height;

  ictx.globalCompositeOperation = "source-over";
  const g = ictx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "rgba(206, 222, 236, 0.985)");
  g.addColorStop(1, "rgba(228, 238, 247, 0.995)");
  ictx.fillStyle = g;
  ictx.fillRect(0, 0, w, h);

  // korreltjes en druppels in de wasem
  for (let i = 0; i < (w * h) / 900; i++) {
    ictx.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`;
    ictx.beginPath();
    ictx.arc(Math.random() * w, Math.random() * h, Math.random() * 1.6 * devicePixelRatio, 0, Math.PI * 2);
    ictx.fill();
  }

  // iemand schreef al iets met de vinger op het raam
  ictx.globalCompositeOperation = "destination-out";
  ictx.fillStyle = "rgba(0,0,0,0.45)";
  ictx.textAlign = "center";
  ictx.textBaseline = "middle";
  const grootte = Math.min(w / 9, h / 6);
  ictx.font = `${grootte}px Caprasimo, Georgia, serif`;
  ictx.save();
  ictx.translate(w * 0.5, h * 0.42);
  ictx.rotate(-0.06);
  ictx.fillText("Veeg mij", 0, -grootte * 0.55);
  ictx.fillText("schoon!", 0, grootte * 0.55);
  ictx.restore();
}

function veeg(x0, y0, x1, y1) {
  const s = devicePixelRatio;
  ictx.globalCompositeOperation = "destination-out";
  ictx.lineCap = "round";
  ictx.lineJoin = "round";
  ictx.strokeStyle = "rgba(0,0,0,1)";
  ictx.lineWidth = Math.max(46, ijs.width / s / 14) * s;
  ictx.filter = "blur(6px)";
  ictx.beginPath();
  ictx.moveTo(x0 * s, y0 * s);
  ictx.lineTo(x1 * s, y1 * s);
  ictx.stroke();
  ictx.filter = "none";
}

let laatsteMeting = 0;
function hoeveelSchoon() {
  const { data } = ictx.getImageData(0, 0, ijs.width, ijs.height);
  let schoon = 0, totaal = 0;
  for (let i = 3; i < data.length; i += 4 * 37) {
    totaal++;
    if (data[i] < 90) schoon++;
  }
  return schoon / totaal;
}

function openRaam() {
  if (open) return;
  open = true;
  stopVeegGeluid();
  raam.classList.add("open");
  binnen.inert = false;
  hint.hidden = true;
  // een vrolijk loopje als welkom
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => setTimeout(() => bel(f, 0.12), i * 120));
  setTimeout(() => { ijs.hidden = true; }, rustig ? 0 : 1300);
  nodigUitOmTeTikken();
}

let vorige = null;
ijs.addEventListener("pointerdown", (e) => {
  ijs.setPointerCapture(e.pointerId);
  const r = ijs.getBoundingClientRect();
  vorige = { x: e.clientX - r.left, y: e.clientY - r.top };
  veeg(vorige.x, vorige.y, vorige.x + 0.1, vorige.y);
  veegKlank(8); // klikken telt als gebruikersactie: vanaf nu mag de browser geluid maken
});
ijs.addEventListener("pointermove", (e) => {
  // met een muis veeg je ook zonder te klikken, met een vinger alleen tijdens het slepen
  if (!vorige && e.pointerType !== "mouse") return;
  const r = ijs.getBoundingClientRect();
  const p = { x: e.clientX - r.left, y: e.clientY - r.top };
  if (vorige) {
    veeg(vorige.x, vorige.y, p.x, p.y);
    // zonder eerdere klik of tik houdt de browser het geluid tegen; dan blijft het stil
    if (audio) veegKlank(Math.hypot(p.x - vorige.x, p.y - vorige.y));
  }
  vorige = p;
  const nu = performance.now();
  if (nu - laatsteMeting > 250) {
    laatsteMeting = nu;
    if (hoeveelSchoon() > 0.42) openRaam();
  }
});
const stopVegen = (e) => {
  veegStil();
  if (e.pointerType !== "mouse" || e.type === "pointerleave") vorige = null;
};
ijs.addEventListener("pointerup", stopVegen);
ijs.addEventListener("pointercancel", stopVegen);
ijs.addEventListener("pointerleave", stopVegen);

document.getElementById("raam-open").addEventListener("click", () => {
  openRaam();
  binnen.querySelector(".bal")?.focus();
});

(document.fonts?.load("40px Caprasimo") ?? Promise.resolve()).catch(() => {}).finally(tekenWasem);
let resizeTimer;
addEventListener("resize", () => {
  if (open) return;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(tekenWasem, 150);
});

// ---------- Lichtjes langs de snoeren ----------
(() => {
  const groep = document.getElementById("lichtjes");
  for (const snoer of document.querySelectorAll(".snoer")) {
    const lengte = snoer.getTotalLength();
    for (let d = 6; d < lengte - 3; d += 12) {
      const p = snoer.getPointAtLength(d);
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", p.x.toFixed(1));
      c.setAttribute("cy", (p.y + 1.5).toFixed(1));
      c.setAttribute("r", "2.4");
      groep.append(c);
    }
  }
})();

// ---------- Noten ----------
// Tien noten van do tot hoge mi. Een bal speelt er één; het knopje ernaast kiest welke.
const NOTEN = [
  ["C5", "do", 523.25], ["D5", "re", 587.33], ["E5", "mi", 659.25], ["F5", "fa", 698.46], ["G5", "sol", 783.99],
  ["A5", "la", 880.0], ["B5", "si", 987.77], ["C6", "hoge do", 1046.5], ["D6", "hoge re", 1174.66], ["E6", "hoge mi", 1318.51],
].map(([id, naam, freq]) => ({ id, naam, freq }));
const noot = (id) => NOTEN.find((n) => n.id === id);
const kortNaam = (n) => n.naam.replace("hoge ", "") + (n.naam.startsWith("hoge") ? "²" : "");

// ---------- Wensen en muziek uit de boom ----------
const boom = document.getElementById("boom");
const label = document.getElementById("label");
const wens = document.getElementById("wens");
const teller = document.getElementById("teller");
const ster = document.getElementById("ster");
const ballen = [...document.querySelectorAll(".bal")];
const geplukt = new Set();
let uitnodiging;

function zwaai(bal) {
  bal.classList.remove("zwaai", "glim");
  void bal.offsetWidth; // animatie herstarten
  bal.classList.add("zwaai");
}

function glim(bal) {
  bal.classList.remove("glim");
  void bal.offsetWidth;
  bal.classList.add("glim");
}

// Tot er op een bal getikt is: de ballen glinsteren één voor één, en daarna om de paar seconden nog eens.
function nodigUitOmTeTikken() {
  boom.classList.add("wacht");
  if (rustig) return;
  ballen.forEach((bal, i) => setTimeout(() => { if (!geplukt.size) glim(bal); }, 1000 + i * 180));
  let volgende = 0;
  uitnodiging = setInterval(() => {
    if (geplukt.size) return clearInterval(uitnodiging);
    glim(ballen[volgende++ % ballen.length]);
  }, 2600);
}

function zetNoot(bal, id) {
  const n = noot(id);
  bal.dataset.noot = id;
  bal.setAttribute("aria-label", `Kerstbal ${bal.dataset.nr} van ${ballen.length}, speelt ${n.naam}`);
  const knop = bal.nootKnop;
  knop.textContent = kortNaam(n);
  knop.setAttribute("aria-label", `Noot van kerstbal ${bal.dataset.nr}: ${n.naam}. Tik voor een hogere noot.`);
}

ballen.forEach((bal, i) => {
  bal.dataset.nr = i + 1;
  bal.style.setProperty("--i", i);
  bal.addEventListener("animationend", (e) => {
    if (e.animationName === "glim") bal.classList.remove("glim");
  });

  // knopje naast de bal om de noot te kiezen (zichtbaar in de muziekmodus)
  const knop = document.createElement("button");
  knop.type = "button";
  knop.className = "noot-knop";
  knop.style.cssText = bal.style.cssText;
  knop.tabIndex = -1;
  bal.after(knop);
  bal.nootKnop = knop;
  zetNoot(bal, bal.dataset.noot);

  knop.addEventListener("click", () => {
    const volgende = NOTEN[(NOTEN.findIndex((n) => n.id === bal.dataset.noot) + 1) % NOTEN.length];
    zetNoot(bal, volgende.id);
    bel(volgende.freq, 0.14);
    zwaai(bal);
  });

  bal.addEventListener("click", () => {
    clearInterval(uitnodiging);
    boom.classList.remove("wacht");
    bel(noot(bal.dataset.noot).freq);
    zwaai(bal);
    if (muziekModus) return neemNootOp(bal.dataset.noot);
    toonWens(bal);
  });
});

function toonWens(bal) {
  bal.classList.add("geplukt");
  geplukt.add(bal);
  wens.classList.remove("leeg");
  wens.textContent = bal.dataset.wens;
  teller.textContent = `${geplukt.size} van ${ballen.length} wensen gevonden`;
  label.classList.remove("nieuw");
  void label.offsetWidth;
  label.classList.add("nieuw");

  if (geplukt.size === ballen.length && !ster.classList.contains("aan")) {
    ster.classList.add("aan");
    setTimeout(() => {
      wens.textContent = "Alle zeven wensen zijn voor jou. Kijk, de ster brandt!";
      [1568, 2093, 2637, 3136].forEach((f, i) => setTimeout(() => bel(f, 0.1), i * 90));
    }, 1400);
  }
}

// ---------- Muziekmodus: een liedje opnemen ----------
const MAX_NOTEN = 80;
const MAX_DUUR = 30000; // ms
const muziekKnop = document.getElementById("muziek-knop");
const muziekblad = document.getElementById("muziekblad");
const muziekStatus = document.getElementById("muziek-status");
const opnemenKnop = document.getElementById("opnemen");
const afspelenKnop = document.getElementById("afspelen");
const wissenKnop = document.getElementById("wissen");
let muziekModus = false;
let neemtOp = false;
let opname = [];      // [{ n: "E5", t: 0 }, ...]
let opnameStart = 0;
let opnameTimer;

function zetMuziekModus(aan) {
  muziekModus = aan;
  boom.classList.toggle("muziek", aan);
  raam.classList.toggle("muziek", aan);
  boom.classList.remove("wacht");
  clearInterval(uitnodiging);
  muziekblad.hidden = !aan;
  label.hidden = aan;
  muziekKnop.setAttribute("aria-pressed", aan);
  muziekKnop.textContent = aan ? "Terug naar de wensen" : "Maak een liedje";
  ballen.forEach((b) => { b.nootKnop.tabIndex = aan ? 0 : -1; });
  if (!aan && neemtOp) stopOpname();
  // op een telefoon: de opnameknoppen en de boom samen in beeld brengen
  if (aan && matchMedia("(max-width: 760px)").matches) {
    muziekblad.scrollIntoView({ block: "start", behavior: rustig ? "auto" : "smooth" });
  }
}
muziekKnop.addEventListener("click", () => zetMuziekModus(!muziekModus));

const liedjeTekst = () => opname.map(({ n, t }) => `${n}:${t}`).join(",");
const notenWoord = (aantal) => `${aantal} ${aantal === 1 ? "noot" : "noten"}`;

function neemNootOp(id) {
  if (!neemtOp) return;
  if (!opname.length) {
    opnameStart = performance.now();
    opnameTimer = setTimeout(stopOpname, MAX_DUUR);
  }
  opname.push({ n: id, t: Math.round(performance.now() - opnameStart) });
  muziekStatus.textContent = `Opnemen: ${notenWoord(opname.length)}. Druk op Stop als je klaar bent.`;
  if (opname.length >= MAX_NOTEN) stopOpname();
}

function startOpname() {
  stopAfspelen();
  neemtOp = true;
  opname = [];
  opnemenKnop.textContent = "Stop";
  opnemenKnop.classList.add("bezig");
  afspelenKnop.disabled = wissenKnop.disabled = true;
  muziekStatus.textContent = "Opnemen. Tik je liedje op de ballen.";
  werkLiedjeBij();
}

function stopOpname() {
  clearTimeout(opnameTimer);
  neemtOp = false;
  opnemenKnop.textContent = opname.length ? "Opnieuw opnemen" : "Opnemen";
  opnemenKnop.classList.remove("bezig");
  afspelenKnop.disabled = wissenKnop.disabled = !opname.length;
  muziekStatus.textContent = opname.length
    ? `Je liedje heeft ${notenWoord(opname.length)}. Het gaat mee met je kaartje.`
    : "Nog geen noten opgenomen. Druk op Opnemen en tik op de ballen.";
  werkLiedjeBij();
}

opnemenKnop.addEventListener("click", () => (neemtOp ? stopOpname() : startOpname()));
afspelenKnop.addEventListener("click", () => speel(liedjeTekst()));
wissenKnop.addEventListener("click", () => {
  stopAfspelen();
  opname = [];
  stopOpname();
});

// ---------- Afspelen (eigen liedje en jukebox) ----------
let afspeelTimers = [];
let afspeelKlaar = null;

function stopAfspelen() {
  afspeelTimers.forEach(clearTimeout);
  afspeelTimers = [];
  afspeelKlaar?.();
  afspeelKlaar = null;
}

function speel(tekst, klaar) {
  stopAfspelen();
  const noten = tekst.split(",").map((s) => { const [n, t] = s.split(":"); return { n, t: Number(t) }; });
  afspeelKlaar = klaar;
  for (const { n, t } of noten) {
    afspeelTimers.push(setTimeout(() => {
      const nt = noot(n);
      if (nt) bel(nt.freq);
      ballen.filter((b) => b.dataset.noot === n).forEach(zwaai);
    }, t));
  }
  afspeelTimers.push(setTimeout(stopAfspelen, noten.at(-1).t + 900));
}

// ---------- Het liedje op de postkaart ----------
const liedjeLeeg = document.getElementById("liedje-leeg");
const liedjeVol = document.getElementById("liedje-vol");
const liedjeInfo = document.getElementById("liedje-info");
const delenLabel = document.getElementById("delen-label");
const delenVinkje = document.getElementById("liedje-delen");

function werkLiedjeBij() {
  const heeft = !neemtOp && opname.length > 0;
  liedjeLeeg.hidden = heeft;
  liedjeVol.hidden = !heeft;
  delenLabel.hidden = !heeft;
  if (heeft) liedjeInfo.textContent = `${notenWoord(opname.length)}, ${Math.max(1, Math.round(opname.at(-1).t / 1000))} sec.`;
}

document.getElementById("liedje-luister").addEventListener("click", () => speel(liedjeTekst()));
document.getElementById("liedje-weg").addEventListener("click", () => {
  opname = [];
  stopOpname();
});
document.getElementById("naar-boom").addEventListener("click", () => {
  openRaam();
  zetMuziekModus(true);
  document.querySelector(".scene").scrollIntoView({ behavior: rustig ? "auto" : "smooth" });
  opnemenKnop.focus({ preventScroll: true });
});

// ---------- Jukebox ----------
const jukeboxLijst = document.getElementById("jukebox-lijst");
const jukeboxLeeg = document.getElementById("jukebox-leeg");

async function laadJukebox() {
  try {
    const res = await fetch("/api/berichten");
    if (!res.ok) throw new Error();
    const { liedjes } = await res.json();
    jukeboxLijst.replaceChildren(...liedjes.map(maakJukeboxRij));
    jukeboxLeeg.hidden = liedjes.length > 0;
    jukeboxLeeg.textContent = "Nog geen liedjes in de jukebox. Speel jij het eerste?";
  } catch {
    jukeboxLeeg.hidden = false;
    jukeboxLeeg.textContent = "De jukebox laadt nu niet. Probeer het later opnieuw.";
  }
}

function maakJukeboxRij({ naam, liedje }) {
  const li = document.createElement("li");
  const knop = document.createElement("button");
  knop.type = "button";
  knop.className = "plaat";
  const titel = document.createElement("span");
  titel.className = "plaat-naam";
  titel.textContent = naam;  // textContent: namen van bezoekers nooit als HTML tonen
  const info = document.createElement("span");
  info.className = "plaat-info";
  info.textContent = notenWoord(liedje.split(",").length);
  knop.append(titel, info);
  knop.setAttribute("aria-label", `${naam}: liedje afspelen`);
  knop.addEventListener("click", () => {
    const speeltAl = knop.classList.contains("speelt");
    stopAfspelen();
    if (speeltAl) return;
    knop.classList.add("speelt");
    speel(liedje, () => knop.classList.remove("speelt"));
  });
  li.append(knop);
  return li;
}

laadJukebox();

// ---------- Kaartje terug versturen ----------
const form = document.getElementById("formulier");
const status = document.getElementById("status");
const fieldset = form.querySelector("fieldset");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  status.textContent = "";

  const data = {
    naam: form.elements.naam.value,
    bericht: form.elements.bericht.value,
    herinnering: form.elements.herinnering.value,
  };
  const leeg = ["naam", "herinnering"].filter((k) => !data[k].trim());
  for (const k of ["naam", "herinnering"]) form.elements[k].setAttribute("aria-invalid", leeg.includes(k));
  if (leeg.length) {
    status.textContent = leeg.length === 2
      ? "Vul je naam en je favoriete herinnering in."
      : leeg[0] === "naam" ? "Vul je naam in." : "Vul je favoriete herinnering in.";
    form.elements[leeg[0]].focus();
    return;
  }
  if (neemtOp) stopOpname();
  if (opname.length) {
    data.liedje = liedjeTekst();
    data.liedjeDelen = delenVinkje.checked;
  }

  const verstuur = form.querySelector(".verstuur");
  verstuur.disabled = true;
  verstuur.textContent = "Kaartje wordt verstuurd…";
  try {
    const res = await fetch("/api/berichten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || "Het kaartje is niet verstuurd.");

    document.getElementById("stempel-datum").textContent =
      new Date().toLocaleDateString("nl-BE", { day: "2-digit", month: "2-digit", year: "numeric" });
    document.getElementById("bedankt-tekst").textContent = data.liedjeDelen
      ? `Dankjewel, ${data.naam.trim()}! Je kaartje is aangekomen en je liedje staat in de jukebox.`
      : `Dankjewel, ${data.naam.trim()}! Je kaartje is goed aangekomen.`;
    form.classList.add("verstuurd");
    fieldset.disabled = true;
    document.getElementById("bedankt").hidden = false;
    setTimeout(() => bel(196, 0.25), rustig ? 0 : 300); // de doffe tik van de stempel
    if (data.liedjeDelen) laadJukebox();
  } catch (err) {
    status.textContent = `${err.message} Controleer je verbinding en probeer opnieuw.`;
    verstuur.disabled = false;
    verstuur.textContent = "Kaartje versturen";
  }
});
