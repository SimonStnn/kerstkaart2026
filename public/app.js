const rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Sneeuw buiten ----------
(() => {
  const canvas = document.getElementById("sneeuw");
  const ctx = canvas.getContext("2d");
  let vlokken = [];

  // gewone schermresolutie volstaat voor vlokjes en scheelt op een telefoon tot negen keer zoveel pixels
  function maat() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    const aantal = Math.min(120, Math.round(innerWidth / 9));
    vlokken = Array.from({ length: aantal }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2 + 0.5,
      v: Math.random() * 1.2 + 0.5,
      d: Math.random() * Math.PI * 2,
    }));
  }

  let vorigBeeld = 0;
  function teken(nu = 0) {
    if (!rustig) requestAnimationFrame(teken);
    if (nu && nu - vorigBeeld < 30) return; // 30 beelden per seconde is genoeg voor sneeuw
    vorigBeeld = nu;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(240, 246, 252, 0.8)";
    ctx.beginPath();
    for (const f of vlokken) {
      ctx.moveTo(f.x + f.r, f.y);
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      if (rustig) continue;
      f.d += 0.02;
      f.y += f.v;
      f.x += Math.sin(f.d) * 0.7;
      if (f.y > canvas.height) { f.y = -5; f.x = Math.random() * canvas.width; }
    }
    ctx.fill();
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

geluidKnop.addEventListener("click", () => {
  geluidAan = !geluidAan;
  geluidKnop.setAttribute("aria-pressed", geluidAan);
  geluidKnop.textContent = geluidAan ? "Geluid aan" : "Geluid uit";
  if (!geluidAan) veegStil();
  werkAchtergrondBij();
});

// ---------- Achtergrondmuziek: We Wish You a Merry Christmas (traditioneel, publiek domein) ----------
// Een speeldoos in walsmaat met sleebelletjes; de tweede ronde komt er een klokkenspel bij.
// [noot, tellen] in C; de opmaat (G) staat aan het eind, zodat de lus naadloos herbegint.
const KERSTLIED = [
  ["C6", 1], ["C6", .5], ["D6", .5], ["C6", .5], ["B5", .5],
  ["A5", 1], ["A5", 1], ["A5", 1],
  ["D6", 1], ["D6", .5], ["E6", .5], ["D6", .5], ["C6", .5],
  ["B5", 1], ["G5", 1], ["G5", 1],
  ["E6", 1], ["E6", .5], ["F6", .5], ["E6", .5], ["D6", .5],
  ["C6", 1], ["A5", 1], ["G5", .5], ["G5", .5],
  ["A5", 1], ["D6", 1], ["B5", 1],
  ["C6", 2], ["G5", 1],
];
// per maat: bas op tel 1, twee akkoordtonen op tel 2 en 3
const KERSTAKKOORDEN = [
  ["C3", "E4", "G4"], ["F2", "A3", "C4"], ["D3", "F#3", "C4"], ["G2", "B3", "D4"],
  ["E3", "G#3", "D4"], ["A2", "C4", "E4"], ["G2", "B3", "F4"], ["C3", "E4", "G4"],
];
const MUZIEK_TEL = 60 / 108;   // seconden per tel
const MUZIEK_VOLUME = 0.055;
const HALFTOON = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function hz(n) {
  const kruis = n[1] === "#" ? 1 : 0;
  return 440 * 2 ** ((12 * (Number(n.slice(1 + kruis)) + 1) + HALFTOON[n[0]] + kruis - 69) / 12);
}

const MUZIEK_LUS = (() => {
  const lijst = [];
  for (const ronde of [0, 1]) {
    const begin = ronde * 24;
    let tel = begin;
    for (const [n, duur] of KERSTLIED) {
      lijst.push({ tel, n, soort: "speeldoos" });
      if (ronde === 1) lijst.push({ tel, n, soort: "klok" });
      tel += duur;
    }
    KERSTAKKOORDEN.forEach(([bas, a, b], maat) => {
      const t = begin + maat * 3;
      lijst.push({ tel: t, n: bas, soort: "bas" });
      for (const extra of [1, 2]) {
        lijst.push({ tel: t + extra, n: a, soort: "akkoord" });
        lijst.push({ tel: t + extra, n: b, soort: "akkoord" });
      }
    });
    // sleebelletjes op elke achtste, accent op tel 1; de eerste ronde iets zachter
    for (let achtste = 0; achtste < 48; achtste++) {
      const sterkte = (achtste % 6 === 0 ? 1 : achtste % 2 === 0 ? 0.6 : 0.35) * (ronde === 0 ? 0.6 : 1);
      lijst.push({ tel: begin + achtste / 2, soort: "bellen", sterkte });
    }
  }
  return { lijst: lijst.sort((x, y) => x.tel - y.tel), tellen: 48 };
})();

const achtergrondKnop = document.getElementById("achtergrond");
let muziekAan = localStorage.getItem("kerstkaart-muziek") !== "uit";
let liedjeSpeelt = false;
let achtergrond = null;

function zetAchtergrondKnop() {
  achtergrondKnop.setAttribute("aria-pressed", muziekAan);
  achtergrondKnop.textContent = muziekAan ? "Muziek aan" : "Muziek uit";
}
zetAchtergrondKnop();
achtergrondKnop.addEventListener("click", () => {
  muziekAan = !muziekAan;
  try { localStorage.setItem("kerstkaart-muziek", muziekAan ? "aan" : "uit"); } catch {}
  zetAchtergrondKnop();
  if (muziekAan) startAchtergrond();
  werkAchtergrondBij();
});

// stil terwijl iemand zelf op de boom speelt, opneemt of naar een liedje luistert
const achtergrondHoorbaar = () => geluidAan && muziekAan && !liedjeSpeelt && !muziekModus;
function werkAchtergrondBij() {
  if (!achtergrond) return;
  const hoorbaar = achtergrondHoorbaar();
  achtergrond.uit.gain.setTargetAtTime(hoorbaar ? MUZIEK_VOLUME : 0, audio.currentTime, hoorbaar ? 0.8 : 0.15);
}

function muziekToon(f, t, delen, type = "sine") {
  const ac = audio;
  for (const [mult, vol, duur] of delen) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = f * mult;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    osc.connect(g).connect(achtergrond.uit);
    osc.start(t);
    osc.stop(t + duur + 0.05);
  }
}

function sleebellen(t, sterkte) {
  // drie snelle ruisstootjes door een hoog filter: een tros belletjes
  for (let i = 0; i < 3; i++) {
    const bron = audio.createBufferSource();
    bron.buffer = achtergrond.ruis;
    bron.playbackRate.value = 0.9 + Math.random() * 0.3;
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 7000 + Math.random() * 3000;
    filter.Q.value = 3;
    const g = audio.createGain();
    const s = t + i * 0.018;
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(0.32 * sterkte, s + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.16);
    bron.connect(filter).connect(g).connect(achtergrond.uit);
    bron.start(s, Math.random() * 1.5, 0.2);
  }
}

function speelMuziekGebeurtenis(ev, t) {
  if (ev.soort === "bellen") return sleebellen(t, ev.sterkte);
  const f = hz(ev.n);
  if (ev.soort === "speeldoos") muziekToon(f, t, [[1, 0.42, 1.8], [2, 0.1, 0.5], [3.01, 0.04, 0.25]]);
  else if (ev.soort === "klok") muziekToon(f * 2, t, [[1, 0.16, 1.4], [2.76, 0.05, 0.4], [5.4, 0.02, 0.2]]);
  else if (ev.soort === "bas") muziekToon(f, t, [[1, 0.4, 1.6]], "triangle");
  else muziekToon(f, t, [[1, 0.13, 0.8]], "triangle");
}

function startAchtergrond() {
  if (achtergrond || !muziekAan) return;
  const ac = geefAudio();
  if (!ac) return;
  const uit = ac.createGain();
  uit.gain.value = 0;
  // zachte galm: een korte echo met terugkoppeling
  const echo = ac.createDelay(); echo.delayTime.value = 0.29;
  const terug = ac.createGain(); terug.gain.value = 0.3;
  const nat = ac.createGain(); nat.gain.value = 0.3;
  const echoFilter = ac.createBiquadFilter(); echoFilter.type = "lowpass"; echoFilter.frequency.value = 3500;
  uit.connect(ac.destination);
  uit.connect(echo).connect(echoFilter).connect(terug).connect(echo);
  echoFilter.connect(nat).connect(ac.destination);
  const ruis = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const k = ruis.getChannelData(0);
  for (let i = 0; i < k.length; i++) k[i] = Math.random() * 2 - 1;

  achtergrond = { uit, ruis, start: ac.currentTime + 0.4, index: 0, lus: 0 };
  // telkens een halve seconde vooruit plannen: zo blijft het ritme strak
  achtergrond.timer = setInterval(() => {
    const a = achtergrond;
    const tot = ac.currentTime + 0.5;
    while (true) {
      const ev = MUZIEK_LUS.lijst[a.index];
      const t = a.start + (a.lus * MUZIEK_LUS.tellen + ev.tel) * MUZIEK_TEL;
      if (t > tot) break;
      // als de muziek stil staat, lopen we enkel de tijd mee zonder klanken te maken
      if (t > ac.currentTime && (achtergrondHoorbaar() || a.uit.gain.value > 0.0005)) speelMuziekGebeurtenis(ev, t);
      if (++a.index >= MUZIEK_LUS.lijst.length) { a.index = 0; a.lus++; }
    }
  }, 120);
  werkAchtergrondBij();
}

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

// De wasem is van zichzelf wazig: één canvaspixel per schermpunt volstaat, ook op een scherp scherm.
// Wat al schoon is, houden we bij in een rooster. Zo hoeft de browser het canvas nooit uit te lezen.
const ROOSTER_B = 48, ROOSTER_H = 32;
const rooster = new Uint8Array(ROOSTER_B * ROOSTER_H);
let schoneVakjes = 0;
let spons = null;

function tekenWasem() {
  const r = ijs.getBoundingClientRect();
  ijs.width = Math.round(r.width);
  ijs.height = Math.round(r.height);
  const w = ijs.width, h = ijs.height;
  rooster.fill(0);
  schoneVakjes = 0;
  spons = maakSpons(Math.max(46, w / 14) / 2);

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
    ictx.arc(Math.random() * w, Math.random() * h, Math.random() * 1.6, 0, Math.PI * 2);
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

// Een zachte ronde veeg, één keer getekend en daarna telkens gestempeld.
function maakSpons(straal) {
  const c = document.createElement("canvas");
  const buiten = straal + 6;
  c.width = c.height = Math.ceil(buiten * 2);
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(buiten, buiten, straal - 6, buiten, buiten, buiten);
  g.addColorStop(0, "#000");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  return { beeld: c, straal, buiten };
}

function veeg(x0, y0, x1, y1) {
  ictx.globalCompositeOperation = "destination-out";
  const stappen = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (spons.straal / 3)));
  for (let i = 0; i <= stappen; i++) {
    const x = x0 + ((x1 - x0) * i) / stappen, y = y0 + ((y1 - y0) * i) / stappen;
    ictx.drawImage(spons.beeld, x - spons.buiten, y - spons.buiten);
    markeerSchoon(x, y);
  }
}

function markeerSchoon(x, y) {
  const vb = ijs.width / ROOSTER_B, vh = ijs.height / ROOSTER_H, s = spons.straal;
  const k1 = Math.min(ROOSTER_B - 1, Math.floor((x + s) / vb)), r1 = Math.min(ROOSTER_H - 1, Math.floor((y + s) / vh));
  for (let rij = Math.max(0, Math.floor((y - s) / vh)); rij <= r1; rij++) {
    for (let kol = Math.max(0, Math.floor((x - s) / vb)); kol <= k1; kol++) {
      const i = rij * ROOSTER_B + kol;
      if (rooster[i] || Math.hypot((kol + 0.5) * vb - x, (rij + 0.5) * vh - y) > s) continue;
      rooster[i] = 1;
      schoneVakjes++;
    }
  }
}
const hoeveelSchoon = () => schoneVakjes / rooster.length;

function openRaam() {
  if (open) return;
  open = true;
  stopVeegGeluid();
  // de wasem behoudt zijn maat terwijl hij vervaagt, ook als het raam daarna groeit
  const r = ijs.getBoundingClientRect();
  ijs.style.height = `${r.height}px`;
  ijs.style.bottom = "auto";
  raam.classList.add("open");
  binnen.inert = false;
  hint.hidden = true;
  // een vrolijk loopje als welkom
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => setTimeout(() => bel(f, 0.12), i * 120));
  groeiRaam();
  setTimeout(() => {
    ijs.hidden = true;
    ijs.width = ijs.height = 0; // geheugen vrijgeven
    raam.classList.add("helder"); // nu pas beginnen de lichtjes en het bladgoud te bewegen
  }, rustig ? 0 : 1300);
  nodigUitOmTeTikken();
}

// Op een laag of smal scherm groeit het raam mee met de inhoud, zodat de boom en de cadeautjes
// helemaal te zien zijn. De nieuwe hoogte geldt meteen; enkel het zichtbare stuk schuift open.
// Zo moet de browser de bladzijde niet bij elk beeld opnieuw indelen.
function groeiRaam() {
  const van = raam.offsetHeight;
  raam.classList.add("los");
  const verschil = raam.offsetHeight - van;
  if (rustig || verschil < 2 || !raam.animate) return;
  const tijd = { duration: 700, easing: "cubic-bezier(.3, .7, .3, 1)" };
  raam.animate([{ clipPath: `inset(-150px -150px ${verschil}px)` }, { clipPath: "inset(-150px -150px 0px)" }], tijd);
  document.querySelector(".vensterbank").animate([{ transform: `translateY(${-verschil}px)` }, { transform: "none" }], tijd);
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
  if (hoeveelSchoon() > 0.42) openRaam();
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

// ---------- Laden: lettertypes, geluid en wasem klaarzetten, dan pas het raam tonen ----------
const laden = document.getElementById("laden");
const ladenTekst = document.getElementById("laden-tekst");
const beginKnop = document.getElementById("begin");

// De link in Telegram (/#luister=12-code) laat enkel dat ene liedje horen, om het te kunnen goedkeuren.
const luisterLink = /^#luister=(\d+)-([0-9a-f]+)$/.exec(location.hash);
let luisterLiedje = null;

async function laadLuisterLiedje() {
  const [, id, code] = luisterLink;
  try {
    const res = await fetch(`/api/berichten?luister=${id}&code=${code}`);
    const body = await res.json();
    if (!res.ok) throw new Error(body.error);
    luisterLiedje = body.liedje;
    ladenTekst.textContent = `Liedje van ${body.naam}`;
    beginKnop.textContent = "Beluister";
    beginKnop.hidden = false;
    beginKnop.focus();
  } catch (err) {
    ladenTekst.textContent = err.message || "Het liedje laadt nu niet. Probeer het later opnieuw.";
  }
}

async function laadAlles() {
  const lettertypes = document.fonts
    ? Promise.all([
        document.fonts.load("40px Caprasimo"),
        document.fonts.load('400 16px "Atkinson Hyperlegible"'),
        document.fonts.load('700 16px "Atkinson Hyperlegible"'),
        document.fonts.load('italic 400 16px "Atkinson Hyperlegible"'),
      ]).then(() => document.fonts.ready)
    : Promise.resolve();
  // bij een trage verbinding niet eeuwig wachten: dan met de reservelettertypes verder
  await Promise.race([lettertypes.catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
  maakAudio();
  if (luisterLink) return laadLuisterLiedje();
  tekenWasem();
  ladenTekst.textContent = "Je kaartje is klaar.";
  beginKnop.hidden = false;
  document.getElementById("laden-klein").hidden = false;
  beginKnop.focus();
}

beginKnop.addEventListener("click", () => {
  // deze klik ontgrendelt het geluid; het veeggeruis loopt al (stil), zodat het eerste vegen meteen klinkt
  ontgrendelAudio();
  if (luisterLiedje) return speel(luisterLiedje);
  startVeegGeluid();
  startAchtergrond();
  document.body.classList.remove("laadt");
  setTimeout(() => { laden.hidden = true; }, 700);
  document.getElementById("raam-open").focus({ preventScroll: true });
});
laadAlles();

// Alleen opnieuw wasem tekenen als het raam echt van maat verandert
// (op een telefoon geeft scrollen ook een resize, en dan zou je vegen verloren gaan).
let resizeTimer;
addEventListener("resize", () => {
  if (open) return;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const r = ijs.getBoundingClientRect();
    if (Math.abs(r.width - ijs.width) > 2 || Math.abs(r.height - ijs.height) > 2) tekenWasem();
  }, 150);
});

// ---------- Lichtjes langs de snoeren ----------
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const groep = document.getElementById("lichtjes");
  // De gloed zit in drie aparte lagen boven op de boom. Knipperen is dan enkel een laag
  // doorzichtiger maken; de boom zelf hoeft niet opnieuw getekend te worden.
  const lagen = [0, 1, 2].map(() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 300 380");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("twinkel");
    return svg;
  });
  let nr = 0;
  for (const snoer of document.querySelectorAll(".snoer")) {
    const lengte = snoer.getTotalLength();
    for (let d = 6; d < lengte - 3; d += 12) {
      const p = snoer.getPointAtLength(d);
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", p.x.toFixed(1));
      c.setAttribute("cy", (p.y + 1.5).toFixed(1));
      c.setAttribute("r", "2.4");
      groep.append(c);
      const gloed = c.cloneNode();
      gloed.setAttribute("r", "7");
      gloed.setAttribute("fill", "url(#lampgloed)");
      const kern = c.cloneNode();
      kern.setAttribute("fill", nr % 4 === 1 ? "#ffcf73" : "#fff3d6");
      lagen[nr % 3].append(gloed, kern);
      nr++;
    }
  }
  groep.ownerSVGElement.after(...lagen);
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

let laatsteBalTik = -Infinity;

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
  // aan welke kant van de bal het knopje staat, zodat het nergens op een andere bal valt
  const KANT = ["r", "l", "r", "l", "o", "o", "o"];
  if (KANT[i] !== "r") knop.classList.add(`kant-${KANT[i]}`);
  bal.after(knop);
  bal.nootKnop = knop;
  zetNoot(bal, bal.dataset.noot);

  knop.addEventListener("click", () => {
    // vlak na een tik op een bal is dit bijna altijd een misser tijdens het spelen: dan niets veranderen
    if (performance.now() - laatsteBalTik < 600) return;
    const volgende = NOTEN[(NOTEN.findIndex((n) => n.id === bal.dataset.noot) + 1) % NOTEN.length];
    zetNoot(bal, volgende.id);
    bel(volgende.freq, 0.14);
    zwaai(bal);
  });

  bal.addEventListener("click", () => {
    laatsteBalTik = performance.now();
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
      wens.textContent = "Alle zeven wensen zijn voor jou. Kijk, de ster brandt! Tik nu ook op de ster en de cadeautjes.";
      [1568, 2093, 2637, 3136].forEach((f, i) => setTimeout(() => bel(f, 0.1), i * 90));
      boom.classList.add("alles");
      verrassingen.forEach((v) => { v.hidden = false; });
    }, 1400);
  }
}

function toonLabel(tekst) {
  wens.classList.remove("leeg");
  wens.textContent = tekst;
  label.classList.remove("nieuw");
  void label.offsetWidth;
  label.classList.add("nieuw");
}

// ---------- Verrassingen: de ster en de cadeautjes, na alle zeven wensen ----------
const verrassingen = [...document.querySelectorAll(".verrassing")];
const geopend = new Set();

function strooiGlitter(knop) {
  if (rustig) return;
  for (let i = 0; i < 14; i++) {
    const g = document.createElement("span");
    g.className = "glitter";
    const hoek = Math.random() * Math.PI * 2;
    const afstand = 30 + Math.random() * 50;
    g.style.setProperty("--x", knop.style.getPropertyValue("--x"));
    g.style.setProperty("--y", knop.style.getPropertyValue("--y"));
    g.style.setProperty("--dx", `${Math.cos(hoek) * afstand}px`);
    g.style.setProperty("--dy", `${Math.sin(hoek) * afstand - 20}px`);
    g.style.animationDelay = `${Math.random() * 120}ms`;
    boom.append(g);
    setTimeout(() => g.remove(), 1200);
  }
}

verrassingen.forEach((knop) => {
  knop.addEventListener("click", () => {
    const doel = document.getElementById(knop.dataset.doel);
    if (doel === ster) {
      ster.classList.remove("draai");
      void ster.getBBox();
      ster.classList.add("draai");
      [1568, 1976, 2349, 3136, 3951].forEach((f, i) => setTimeout(() => bel(f, 0.08), i * 70));
    } else {
      doel.classList.add("open");
      [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => bel(f, 0.1), i * 110));
    }
    knop.classList.add("geopend");
    geopend.add(knop);
    strooiGlitter(knop);
    toonLabel(knop.dataset.wens);
    teller.textContent = geopend.size === verrassingen.length
      ? "Je vond alle verrassingen. Vrolijk kerstfeest!"
      : `${geopend.size} van ${verrassingen.length} verrassingen gevonden`;
  });
});

// ---------- Muziekmodus: een liedje opnemen ----------
const MAX_NOTEN = 80;
const MAX_DUUR = 30000; // ms
const muziekKnop = document.getElementById("muziek-knop");
const muziekblad = document.getElementById("muziekblad");
const muziekStatus = document.getElementById("muziek-status");
const opnemenKnop = document.getElementById("opnemen");
const afspelenKnop = document.getElementById("afspelen");
const wissenKnop = document.getElementById("wissen");
const partituurEigenKnop = document.getElementById("partituur-eigen");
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
  werkAchtergrondBij();
  // op een telefoon: de opnameknoppen en de boom samen in beeld brengen
  if (aan && matchMedia("(max-width: 760px), (max-width: 1199.98px) and (min-height: 761px)").matches) {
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
  afspelenKnop.disabled = wissenKnop.disabled = partituurEigenKnop.disabled = true;
  muziekStatus.textContent = "Opnemen. Tik je liedje op de ballen.";
  werkLiedjeBij();
}

function stopOpname() {
  clearTimeout(opnameTimer);
  neemtOp = false;
  opnemenKnop.textContent = opname.length ? "Opnieuw opnemen" : "Opnemen";
  opnemenKnop.classList.remove("bezig");
  afspelenKnop.disabled = wissenKnop.disabled = partituurEigenKnop.disabled = !opname.length;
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
  liedjeSpeelt = false;
  werkAchtergrondBij();
  afspeelKlaar?.();
  afspeelKlaar = null;
}

function speel(tekst, klaar) {
  stopAfspelen();
  const noten = tekst.split(",").map((s) => { const [n, t] = s.split(":"); return { n, t: Number(t) }; });
  afspeelKlaar = klaar;
  liedjeSpeelt = true;
  werkAchtergrondBij();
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
    const { liedjes, botcontrole } = await res.json();
    if (botcontrole) startBotcontrole(botcontrole);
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
  const partituurKnop = document.createElement("button");
  partituurKnop.type = "button";
  partituurKnop.className = "partituur-knop";
  partituurKnop.textContent = "Geef partituur weer";
  partituurKnop.setAttribute("aria-label", `Geef de partituur weer van ${naam}`);
  partituurKnop.addEventListener("click", () => toonPartituur(liedje, naam));
  knop.addEventListener("click", () => {
    const speeltAl = knop.classList.contains("speelt");
    stopAfspelen();
    if (speeltAl) return;
    knop.classList.add("speelt");
    speel(liedje, () => knop.classList.remove("speelt"));
  });
  li.append(knop, partituurKnop);
  return li;
}

laadJukebox();

// ---------- Partituur: het liedje als noten op een notenbalk ----------
// Een liedje bewaart alleen noot en starttijd. De notenwaarden (achtste, kwart, halve ...) worden
// daaruit afgeleid: de meest voorkomende afstand tussen twee noten telt als een kwartnoot.
const partituurVenster = document.getElementById("partituur");
const partituurTitel = document.getElementById("partituur-titel");
const partituurUitleg = document.getElementById("partituur-uitleg");
const partituurNoten = document.getElementById("partituur-noten");
const partituurSpeelKnop = document.getElementById("partituur-speel");
const SVG_NS = "http://www.w3.org/2000/svg";
const TOONLADDER = "CDEFGAB";
const NOTENWAARDEN = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4]; // in kwartnoten
let partituur = null; // { tekst, noten, elementen, timers, speelt }

const stapVan = (n) => Number(n[1]) * 7 + TOONLADDER.indexOf(n[0]); // diatonische hoogte
function svgEl(naam, attrs, ouder) {
  const e = document.createElementNS(SVG_NS, naam);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  ouder?.append(e);
  return e;
}

function notenMetWaarde(tekst) {
  const noten = tekst.split(",").map((s) => { const [n, t] = s.split(":"); return { n, t: Number(t) }; });
  const tussen = noten.slice(1).map((x, i) => x.t - noten[i].t).filter((d) => d > 40).sort((a, b) => a - b);
  const kwart = Math.max(150, tussen.length ? tussen[Math.floor(tussen.length / 2)] : 500);
  return noten.map((x, i) => {
    const duur = i < noten.length - 1 ? noten[i + 1].t - x.t : kwart;
    const r = Math.max(duur, 1) / kwart;
    const waarde = NOTENWAARDEN.reduce((best, w) => (Math.abs(Math.log(w / r)) < Math.abs(Math.log(best / r)) ? w : best));
    return { ...x, waarde };
  });
}

function tekenNoot(svg, nt, y0) {
  const S = 10; // afstand tussen twee lijnen; F5 ligt op de bovenste lijn
  const stap = stapVan(nt.n);
  const y = y0 + (38 - stap) * S / 2;
  const g = svgEl("g", { class: "noot-groep" }, svg);
  const lijn = (k) => svgEl("line", { x1: nt.x - 9, x2: nt.x + 9, y1: y0 + (38 - k) * S / 2, y2: y0 + (38 - k) * S / 2, stroke: "currentColor", "stroke-width": 1.2 }, g);
  for (let k = 40; k <= stap; k += 2) lijn(k);  // hulplijntjes boven de balk
  for (let k = 28; k >= stap; k -= 2) lijn(k);  // en eronder
  const hol = nt.waarde >= 2;
  svgEl("ellipse", { cx: nt.x, cy: y, rx: 5.6, ry: 4.1, transform: `rotate(-20 ${nt.x} ${y})`,
    fill: hol ? "none" : "currentColor", stroke: "currentColor", "stroke-width": hol ? 1.7 : 1 }, g);
  if (nt.waarde < 4) {
    const omlaag = stap >= 34; // vanaf de middelste lijn (B4) gaat de stok naar beneden
    const sx = omlaag ? nt.x - 5.1 : nt.x + 5.1;
    const ey = omlaag ? y + 34 : y - 34;
    svgEl("line", { x1: sx, x2: sx, y1: y, y2: ey, stroke: "currentColor", "stroke-width": 1.4 }, g);
    const vlaggen = nt.waarde <= 0.25 ? 2 : nt.waarde <= 0.75 ? 1 : 0;
    const r = omlaag ? -1 : 1;
    for (let v = 0; v < vlaggen; v++) {
      const vy = ey + r * v * 7;
      svgEl("path", { d: `M${sx} ${vy} c 1 ${6 * r} 10 ${8 * r} 8 ${17 * r}`, fill: "none", stroke: "currentColor", "stroke-width": 1.8 }, g);
    }
  }
  if ([0.75, 1.5, 3].includes(nt.waarde)) {
    const opLijn = stap % 2 === 0;
    svgEl("circle", { cx: nt.x + 10, cy: opLijn ? y - 3.5 : y, r: 1.8, fill: "currentColor" }, g);
  }
  const naam = svgEl("text", { x: nt.x, y: y0 + 64, class: "notennaam" }, g);
  const bekend = noot(nt.n);
  naam.textContent = bekend ? kortNaam(bekend) : nt.n;
  return g;
}

function tekenPartituur(noten, breedte) {
  const B = Math.round(Math.max(300, Math.min(740, breedte)));
  const BOVEN = 46, REGEL = 120, START = 50;
  const regels = [[]];
  let x = START;
  for (const nt of noten) {
    const plaats = 22 + nt.waarde * 14;
    if (x + plaats > B - 12 && regels.at(-1).length) { regels.push([]); x = START; }
    regels.at(-1).push({ ...nt, x: x + 8 });
    x += plaats;
  }
  const svg = svgEl("svg", { viewBox: `0 0 ${B} ${regels.length * REGEL + 6}`, role: "img",
    "aria-label": `Partituur met ${notenWoord(noten.length)}` });
  const elementen = [];
  regels.forEach((regel, i) => {
    const y0 = i * REGEL + BOVEN;
    const balk = svgEl("g", { class: "notenbalk", color: "#22305a" }, svg);
    for (let l = 0; l < 5; l++) svgEl("line", { x1: 4, x2: B - 4, y1: y0 + l * 10, y2: y0 + l * 10, stroke: "currentColor", "stroke-width": 1 }, balk);
    svgEl("line", { x1: 4, x2: 4, y1: y0, y2: y0 + 40, stroke: "currentColor" }, balk);
    const laatste = i === regels.length - 1;
    if (laatste) svgEl("line", { x1: B - 9, x2: B - 9, y1: y0, y2: y0 + 40, stroke: "currentColor" }, balk);
    svgEl("line", { x1: B - 4, x2: B - 4, y1: y0, y2: y0 + 40, stroke: "currentColor", "stroke-width": laatste ? 3.5 : 1 }, balk);
    const sleutel = svgEl("text", { x: 8, y: y0 + 34, class: "solsleutel" }, balk);
    sleutel.textContent = "\u{1D11E}"; // solsleutel
    for (const nt of regel) elementen.push(tekenNoot(svg, nt, y0));
  });
  return { svg, elementen };
}

function stopPartituurSpel() {
  if (!partituur) return;
  partituur.timers.forEach(clearTimeout);
  partituur.timers = [];
  partituur.elementen.forEach((e) => e.classList.remove("actief"));
  partituurSpeelKnop.textContent = "Afspelen";
  if (partituur.speelt) { partituur.speelt = false; stopAfspelen(); }
}

function toonPartituur(tekst, titel) {
  stopAfspelen();
  const noten = notenMetWaarde(tekst);
  partituurTitel.textContent = titel; // textContent: namen van bezoekers nooit als HTML tonen
  partituurUitleg.textContent = `${notenWoord(noten.length)}. De notenwaarden zijn afgeleid uit hoe het liedje gespeeld werd; onder elke noot staat de naam.`;
  partituurNoten.replaceChildren();
  partituurVenster.showModal();
  const { svg, elementen } = tekenPartituur(noten, partituurNoten.clientWidth);
  partituurNoten.append(svg);
  partituur = { tekst, noten, elementen, timers: [], speelt: false };
  partituurSpeelKnop.focus();
}

partituurSpeelKnop.addEventListener("click", () => {
  if (partituur.speelt) return stopPartituurSpel();
  const p = partituur;
  speel(p.tekst, () => { if (p.speelt) { p.speelt = false; stopPartituurSpel(); } });
  p.speelt = true;
  partituurSpeelKnop.textContent = "Stoppen";
  p.noten.forEach((nt, i) => p.timers.push(setTimeout(() => {
    p.elementen.forEach((e) => e.classList.remove("actief"));
    p.elementen[i].classList.add("actief");
    p.elementen[i].scrollIntoView({ block: "nearest", behavior: rustig ? "auto" : "smooth" });
  }, nt.t)));
});
document.getElementById("partituur-sluit").addEventListener("click", () => partituurVenster.close());
partituurVenster.addEventListener("close", stopPartituurSpel);
partituurEigenKnop.addEventListener("click", () => toonPartituur(liedjeTekst(), "Jouw liedje"));
document.getElementById("liedje-partituur").addEventListener("click", () => toonPartituur(liedjeTekst(), "Jouw liedje"));

// ---------- Botcontrole (Cloudflare Turnstile) ----------
// De server geeft de openbare sleutel door als de controle aanstaat. Meestal merkt een bezoeker er niets van.
let botWidget = null;
let botcontroleGestart = false;

function startBotcontrole(sitekey) {
  if (botcontroleGestart) return;
  botcontroleGestart = true;
  const script = document.createElement("script");
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.onload = () => {
    botWidget = turnstile.render("#botcontrole", { sitekey, language: "nl", appearance: "interaction-only" });
  };
  document.head.append(script);
}

// Geen foto's (nog niet ingesteld, of geblokkeerd)? Dan liever niemand dan figuren zonder hoofd.
document.querySelectorAll(".persoon image").forEach((beeld) => {
  beeld.addEventListener("error", () => { beeld.closest(".gezin").hidden = true; });
  beeld.setAttribute("href", beeld.getAttribute("href")); // opnieuw laden, zodat een eerdere fout niet gemist wordt
});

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

  if (botcontroleGestart) {
    data.botcontrole = botWidget && turnstile.getResponse(botWidget);
    if (!data.botcontrole) {
      status.textContent = "We controleren nog even of je geen robot bent. Probeer het over enkele seconden opnieuw.";
      return;
    }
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
      ? `Dankjewel, ${data.naam.trim()}! Je kaartje is aangekomen en je liedje komt in de jukebox zodra we het beluisterd hebben.`
      : `Dankjewel, ${data.naam.trim()}! Je kaartje is goed aangekomen.`;
    form.classList.add("verstuurd");
    fieldset.disabled = true;
    document.getElementById("bedankt").hidden = false;
    setTimeout(() => bel(196, 0.25), rustig ? 0 : 300); // de doffe tik van de stempel
  } catch (err) {
    status.textContent = `${err.message} Controleer je verbinding en probeer opnieuw.`;
    if (botWidget) turnstile.reset(botWidget); // een controle geldt maar één keer
    verstuur.disabled = false;
    verstuur.textContent = "Kaartje versturen";
  }
});
