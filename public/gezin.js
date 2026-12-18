// ---------- Het gezin rond de kerstboom ----------
// Zes figuren met een echt hoofd (foto) op een getekend lijf in een foute kersttrui.
// Iedereen wiegt zachtjes; tik je op iemand, dan doet die iets.
// Alle maten zijn in het viewBox van één figuur: 120 breed en 360 hoog, de voeten onderaan.
// Dit bestand komt na app.js en gebruikt daar bel(), rustig en geluidAan.
(() => {
  const NS = 'viewBox="0 0 120 360" aria-hidden="true"';

  // ---- bouwstenen ----
  const zigzag = (y, kleur, breed = 2.6) => {
    let d = `M20 ${y}`;
    for (let x = 20; x < 100; x += 5) d += ` L${x + 2.5} ${y - 4} L${x + 5} ${y}`;
    return `<path d="${d}" stroke="${kleur}" stroke-width="${breed}" fill="none" stroke-linejoin="round"/>`;
  };
  const stippen = (y, kleur, van = 24, tot = 97, stap = 7) => {
    let s = "";
    for (let x = van; x <= tot; x += stap) s += `<circle cx="${x}" cy="${y}" r="1.7" fill="${kleur}"/>`;
    return s;
  };
  const vlok = (cx, cy, r, kleur) =>
    `<g stroke="${kleur}" stroke-width="2" stroke-linecap="round">` +
    [0, 60, 120].map((h) => {
      const a = (h * Math.PI) / 180, dx = Math.cos(a) * r, dy = Math.sin(a) * r;
      return `<path d="M${cx - dx} ${cy - dy} L${cx + dx} ${cy + dy}"/>`;
    }).join("") + `</g>`;

  const LIJF = "M22 124 Q24 106 46 100 Q60 110 74 100 Q96 106 98 124 L101 234 L19 234Z";
  const MOUW_L = "M26 118 Q13 160 16 224 L32 225 Q31 172 38 134Z";
  const MOUW_R = "M94 118 Q107 160 104 224 L88 225 Q89 172 82 134Z";

  function benen(p) {
    if (p.rok) {
      return `
        <path d="M37 280 L57 280 L56 344 L42 344Z M63 280 L83 280 L78 344 L64 344Z" fill="${p.kousen}"/>
        <path d="M22 226 L98 226 L107 296 Q60 304 13 296Z" fill="${p.rok}"/>
        <path d="M40 232 L34 294 M60 232 V300 M80 232 L86 294" stroke="#000" stroke-opacity=".18" fill="none"/>
        ${schoenen(p)}`;
    }
    return `
      <path d="M33 230 L59 230 L57 344 L40 344Z" fill="${p.broek}"/>
      <path d="M61 230 L87 230 L80 344 L63 344Z" fill="${p.broek}" style="filter:brightness(1.12)"/>
      ${schoenen(p)}`;
  }
  const schoenen = (p) =>
    `<ellipse cx="47" cy="347" rx="13" ry="6" fill="${p.schoen}"/><ellipse cx="72" cy="347" rx="13" ry="6" fill="${p.schoen}"/>`;

  function trui(p) {
    let ribbels = "";
    for (let x = 23; x <= 97; x += 4) ribbels += `M${x} 226 V233 `;
    return `
      <rect x="52" y="80" width="16" height="26" rx="5" fill="${p.huid}"/>
      <path d="${LIJF}" fill="${p.trui}"/>
      ${p.motief}
      <path d="${LIJF}" fill="url(#brei)"/>
      <rect x="19" y="223" width="82" height="11" rx="3" fill="${p.boord}"/>
      <path d="${ribbels}" stroke="#000" stroke-opacity=".25"/>
      <path d="M45 100 Q60 114 75 100" stroke="${p.boord}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  }

  function arm(p, kant, extra = "", vorm) {
    const l = kant === "l";
    const d = vorm || (l ? MOUW_L : MOUW_R);
    const hand = l ? [24, 231] : [96, 231];
    return `
      <g class="arm-${kant}">
        <path d="${d}" fill="${p.trui}"/>
        <path d="${d}" fill="url(#brei)"/>
        ${vorm ? "" : `<rect x="${l ? 15 : 87}" y="216" width="18" height="9" rx="3" fill="${p.boord}"/>`}
        ${vorm ? "" : `<circle cx="${hand[0]}" cy="${hand[1]}" r="7" fill="${p.huid}"/>`}
        ${extra}
      </g>`;
  }

  const hoofd = (p) => `
    <g class="hoofd">
      <image href="${p.foto}" x="${60 - p.fotoB / 2}" y="${p.fotoY}" width="${p.fotoB}" height="${p.fotoH}"
             preserveAspectRatio="xMidYMid meet" transform="rotate(${p.kantel} 60 96)"/>
      ${p.hoed ? `<g transform="translate(0 ${p.hoedY || 0})">${p.hoed}</g>` : ""}
    </g>`;

  // ---- de zes ----
  // Lang haar valt achter de schouders en een stukje ervoor.
  const haar = (kleur) => ({
    achter: `<path d="M23 53 Q10 132 19 209 Q30 217 42 203 Q35 148 40 106Z M97 53 Q110 132 101 209 Q90 217 78 203 Q85 148 80 106Z" fill="${kleur}"/>`,
    voor: `<path d="M30 95 Q25 143 34 173 Q42 157 44 111Z M90 95 Q95 143 86 173 Q78 157 76 111Z" fill="${kleur}"/>`,
  });

  const GEZIN = {
    broer: {
      foto: "/foto/persoon-3.webp", fotoB: 88, fotoH: 106, fotoY: -2, hoedY: 9, kantel: 0,
      huid: "#e9b99d", trui: "#1f2f5c", boord: "#16213f", broek: "#30343c", schoen: "#e8e6e0",
      motief: (() => {
        // een boompje van breisteken, met een ster en ballen
        const rijen = [[156, 10], [161, 20], [166, 30], [171, 20], [176, 30], [181, 40], [186, 30], [191, 40], [196, 50]];
        let s = `<rect x="57.5" y="150" width="5" height="5" fill="#f2c14e"/>`;
        for (const [y, b] of rijen) s += `<rect x="${60 - b / 2}" y="${y}" width="${b}" height="5" fill="#3a9a55"/>`;
        s += `<rect x="55" y="201" width="10" height="7" fill="#7a4a2a"/>`;
        for (const [x, y] of [[50, 181], [65, 171], [45, 196], [70, 191], [57.5, 186]]) s += `<rect x="${x}" y="${y}" width="5" height="5" fill="#e0453f"/>`;
        return zigzag(134, "#f3efe6") + stippen(142, "#e0453f") + stippen(215, "#f3efe6") + s;
      })(),
      // elfenmuts met een belletje
      hoed: `<path d="M27 12 C30 -14 18 -36 -6 -42 C14 -26 44 -30 70 -18 C84 -10 92 0 93 12Z" fill="#2f8a4a"/>
             <path d="M-6 -42 C14 -26 44 -30 70 -18" stroke="#1f6a36" stroke-width="2" fill="none"/>
             <rect x="23" y="5" width="74" height="13" rx="6.5" fill="#d23a3a"/>
             ${stippen(11.5, "#f3efe6", 29, 92, 8)}
             <circle cx="-6" cy="-42" r="5.5" fill="#f2c14e"/><circle cx="-7.5" cy="-43.5" r="1.6" fill="#fff6cf"/>`,
      voor: `<g class="sb-x"><g class="sb-y"><circle class="sneeuwbal" cx="24" cy="12" r="8" fill="#f7fbff" stroke="#c9d8e6" stroke-width="1.5"/></g></g>
             <g class="plof" fill="#f7fbff">
               <circle cx="24" cy="12" r="9"/><circle cx="8" cy="-2" r="4"/><circle cx="42" cy="-4" r="5"/>
               <circle cx="2" cy="24" r="3.5"/><circle cx="46" cy="28" r="4"/><circle cx="28" cy="-14" r="3"/>
             </g>`,
      armen: (p) => arm(p, "l") + arm(p, "r"),
      ballon: "Pas op, sneeuwbal!",
      klank: [[1047, 0], [784, 90], [523, 180]],
      label: "Broer. Tik en hij gooit een sneeuwbal.",
    },

    zus: {
      foto: "/foto/persoon-4.webp", fotoB: 80, fotoH: 106, fotoY: -2, hoedY: 13, kantel: 0,
      huid: "#efc2a8", trui: "#efe6d4", boord: "#cfc1a5", broek: "#3f5f8c", schoen: "#7a2a2e",
      ...(() => { const h = haar("#3a271c"); return { achter: h.achter, haarVoor: h.voor }; })(),
      motief: `
        ${zigzag(132, "#c8303b")}${stippen(140, "#2f7a45")}
        <path d="M60 146 L86 206 L34 206Z" fill="#2f7a45"/>
        <path d="M50 168 Q62 174 70 166 M42 188 Q60 196 78 184" stroke="#e8b04a" stroke-width="1.6" fill="none"/>
        <g class="lampjes">
          <circle cx="56" cy="164" r="2.6" fill="#e0453f"/><circle cx="66" cy="172" r="2.6" fill="#4d8de0"/>
          <circle cx="47" cy="184" r="2.6" fill="#f2c14e"/><circle cx="62" cy="190" r="2.6" fill="#e0453f"/>
          <circle cx="75" cy="196" r="2.6" fill="#f2c14e"/><circle cx="44" cy="200" r="2.6" fill="#4d8de0"/>
        </g>
        <path d="M60 138 l2.4 5 5.4 .6 -4 3.7 1.1 5.4 -4.9 -2.7 -4.9 2.7 1.1 -5.4 -4 -3.7 5.4 -.6z" fill="#e8b04a"/>
        ${stippen(216, "#c8303b")}`,
      // rode muts met een witte pompon
      hoed: `<path d="M24 20 C22 -12 98 -12 96 20Z" fill="#c8303b"/>
             <path d="M40 -2 V18 M52 -6 V18 M64 -6 V18 M76 -3 V18" stroke="#9e2230" stroke-width="1.4"/>
             <rect x="20" y="12" width="80" height="14" rx="7" fill="#f4efe6"/>
             <path d="M26 19 H94" stroke="#d9d0bf" stroke-width="1.5" stroke-dasharray="3 3"/>
             <circle cx="60" cy="-12" r="10" fill="#f4efe6"/>`,
      voor: `<g class="noten" fill="#c8303b">
               <text x="92" y="40" font-size="20">♪</text><text x="6" y="34" font-size="16">♫</text><text x="100" y="2" font-size="14">♪</text>
               <text x="14" y="-6" font-size="18" fill="#2f7a45">♬</text><text x="80" y="-26" font-size="15" fill="#e8b04a">♪</text>
             </g>`,
      armen: (p) => arm(p, "l") + arm(p, "r"),
      ballon: "Jingle bells!",
      klank: [[659, 0], [659, 160], [659, 320], [659, 640], [659, 800], [659, 960], [659, 1280], [784, 1440], [523, 1600], [587, 1760], [659, 1920]],
      label: "Zus. Tik en ze danst.",
    },

    vader: {
      foto: "/foto/persoon-6.webp", fotoB: 74, fotoH: 96, fotoY: 4, hoedY: 11, kantel: 0,
      huid: "#e8b597", trui: "#1f5a3a", boord: "#163f29", broek: "#3a3f47", schoen: "#3b2a22",
      motief: `
        ${zigzag(132, "#f3efe6")}${stippen(140, "#d23a3a")}
        <g stroke="#6b4426" stroke-width="3" stroke-linecap="round" fill="none">
          <path d="M51 166 Q42 156 46 144 M46 154 L38 151 M45 148 L41 140"/>
          <path d="M69 166 Q78 156 74 144 M74 154 L82 151 M75 148 L79 140"/>
        </g>
        <ellipse cx="46" cy="168" rx="5" ry="3" fill="#8a5a3b" transform="rotate(-25 46 168)"/>
        <ellipse cx="74" cy="168" rx="5" ry="3" fill="#8a5a3b" transform="rotate(25 74 168)"/>
        <ellipse cx="60" cy="182" rx="14" ry="17" fill="#8a5a3b"/>
        <circle cx="54.5" cy="177" r="3.2" fill="#fff"/><circle cx="65.5" cy="177" r="3.2" fill="#fff"/>
        <circle cx="55" cy="177.5" r="1.6" fill="#222"/><circle cx="65" cy="177.5" r="1.6" fill="#222"/>
        <circle class="neus" cx="60" cy="190" r="5.5" fill="#e0303c"/><circle cx="58.3" cy="188.4" r="1.5" fill="#ffb3b8"/>
        ${zigzag(216, "#f3efe6")}`,
      // kerstmuts
      hoed: `<path d="M30 14 C32 -14 56 -32 80 -24 C96 -18 104 -4 106 10 L96 12 C93 2 88 -6 82 -8 C88 2 90 8 90 14Z" fill="#c8202e"/>
             <path d="M44 -8 C60 -24 82 -22 94 -8" stroke="#9c1622" stroke-width="2" fill="none"/>
             <rect x="25" y="7" width="70" height="15" rx="7.5" fill="#f6f3ee"/>
             <circle cx="103" cy="12" r="7.5" fill="#f6f3ee"/>`,
      armen: (p) => arm(p, "l") + arm(p, "r"),
      ballon: "Ho ho ho!",
      klank: [[392, 0], [330, 260], [262, 520]],
      label: "Vader. Tik en hij zwaait.",
    },

    moeder: {
      foto: "/foto/persoon-5.webp", fotoB: 76, fotoH: 96, fotoY: 4, kantel: 0,
      huid: "#efc0a4", trui: "#b52433", boord: "#8e1a27", broek: "#2e3a52", schoen: "#2b2324",
      motief: `
        ${zigzag(132, "#f3efe6")}${stippen(141, "#f3efe6")}
        ${vlok(38, 168, 8, "#f3efe6")}${vlok(60, 176, 9, "#f3efe6")}${vlok(82, 168, 8, "#f3efe6")}
        ${stippen(196, "#f3efe6")}${zigzag(212, "#f3efe6")}`,
      // gewei met belletjes
      hoed: `<g stroke="#7a4a2a" stroke-width="4" stroke-linecap="round" fill="none">
               <path d="M38 12 L30 -16 M33 -2 L21 -7 M31 -10 L37 -24"/>
               <path d="M82 12 L90 -16 M87 -2 L99 -7 M89 -10 L83 -24"/>
             </g>
             <circle cx="36" cy="10" r="4" fill="#e8b04a"/><circle cx="84" cy="10" r="4" fill="#e8b04a"/>`,
      // linkerarm geplooid, met een mok warme choco
      armen: (p) => arm(p, "l", `
          <g class="mok">
            <path class="stoom" d="M55 152 q-4 -6 0 -12 q4 -6 0 -12 M63 150 q-4 -6 0 -12 q4 -6 0 -12" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".55"/>
            <rect x="49" y="158" width="20" height="23" rx="3" fill="#f4efe6"/>
            <rect x="49" y="165" width="20" height="4" fill="#b52433"/>
            <path d="M49 163 q-8 0 -8 7 q0 7 8 7" stroke="#f4efe6" stroke-width="3" fill="none"/>
            <rect x="51" y="158" width="16" height="3" rx="1.5" fill="#6b3f26"/>
            <g class="klink" fill="#ffe08a">
              <path d="M74 146 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z"/>
              <path d="M44 140 l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5 -3.5 -3.5 -1.5 3.5 -1.5z"/>
              <path d="M66 132 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2z"/>
            </g>
          </g>
          <circle cx="44" cy="176" r="7" fill="${p.huid}"/>`,
          "M26 118 Q14 150 16 186 Q20 198 34 194 L46 186 L42 172 L34 178 Q31 160 38 134Z") + arm(p, "r"),
      ballon: "Proost met warme choco!",
      klank: [[2093, 0], [2637, 90], [2093, 420], [2637, 510]],
      label: "Moeder. Tik en ze heft haar warme choco.",
    },

    man: {
      foto: "/foto/persoon-1.webp", fotoB: 78, fotoH: 104, fotoY: 0, kantel: 4,
      huid: "#f0c3a8", trui: "#1e5a63", boord: "#15424a", broek: "#2f3136", schoen: "#3b2a22",
      motief: `
        ${zigzag(132, "#f3efe6")}${stippen(140, "#e0453f")}
        <g fill="#b06a35">
          <circle cx="60" cy="160" r="8"/>
          <path d="M52 168 H68 L82 176 Q84 182 78 182 L68 178 L72 204 Q70 210 64 206 L60 194 L56 206 Q50 210 48 204 L52 178 L42 182 Q36 182 38 176Z"/>
        </g>
        <path d="M55 165 Q60 169 65 165 M44 178 l4 -3 M76 178 l-4 -3 M51 202 l4 -2 M69 202 l-4 -2" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        <circle cx="57" cy="158" r="1.2" fill="#fff"/><circle cx="63" cy="158" r="1.2" fill="#fff"/>
        <circle cx="60" cy="180" r="2" fill="#e0453f"/><circle cx="60" cy="188" r="2" fill="#e0453f"/>
        ${zigzag(216, "#f3efe6")}`,
      // rood-witte sjaal
      hoed: `<path d="M40 98 Q60 114 80 98 L83 110 Q60 126 37 110Z" fill="#d23a3a"/>
             <path d="M48 104 l-2 9 M58 107 v10 M68 106 l1 10" stroke="#f3efe6" stroke-width="3"/>
             <path d="M66 112 L80 112 L82 152 L68 152Z" fill="#d23a3a"/>
             <path d="M67 122 H81 M68 134 H81 M68 146 H82" stroke="#f3efe6" stroke-width="3"/>`,
      // zijn rechterarm gaat achter haar rug door; zijn hand rust op haar verre heup (getekend bij haar)
      armen: (p) => arm(p, "l") + `<path d="M94 118 Q112 130 124 152 Q132 166 140 176 L132 186 Q118 170 104 156 Q94 146 88 136Z" fill="${p.trui}"/>`,
      voor: `<g class="maretak">
               <path d="M102 -260 V-44" stroke="#d8c8a0" stroke-width="1.2"/>
               <g transform="translate(102 -30) scale(1.6) translate(-102 30)">
               <path d="M102 -36 q-6 -8 -1 -12 q5 4 1 12 q6 -8 11 -4 q-4 6 -11 4z" fill="#c8303b"/>
               <ellipse cx="92" cy="-24" rx="11" ry="5" fill="#3d8a4a" transform="rotate(25 92 -24)"/>
               <ellipse cx="112" cy="-24" rx="11" ry="5" fill="#2f7a3e" transform="rotate(-25 112 -24)"/>
               <ellipse cx="102" cy="-18" rx="5" ry="10" fill="#357f44"/>
               <circle cx="98" cy="-28" r="3" fill="#f4f1e8"/><circle cx="104" cy="-30" r="3" fill="#f4f1e8"/><circle cx="101" cy="-24" r="3" fill="#f4f1e8"/>
               </g>
             </g>
             <g class="hartjes" fill="#e0453f">
               <path d="M96 -6 c-4 -6 -12 -2 -8 4 l8 8 8 -8 c4 -6 -4 -10 -8 -4z"/>
               <path d="M112 4 c-3 -4 -9 -1 -6 3 l6 6 6 -6 c3 -4 -3 -7 -6 -3z"/>
               <path d="M86 10 c-3 -4 -9 -1 -6 3 l6 6 6 -6 c3 -4 -3 -7 -6 -3z"/>
               <path d="M104 -14 c-3 -4 -9 -1 -6 3 l6 6 6 -6 c3 -4 -3 -7 -6 -3z" fill="#ff8a9a"/>
               <path d="M120 -2 c-2.5 -3.5 -7.5 -1 -5 2.5 l5 5 5 -5 c2.5 -3.5 -2.5 -6 -5 -2.5z" fill="#ff8a9a"/>
               <path d="M78 -6 c-2.5 -3.5 -7.5 -1 -5 2.5 l5 5 5 -5 c2.5 -3.5 -2.5 -6 -5 -2.5z"/>
             </g>`,
      ballon: "Kijk eens wat daar hangt!",
      klank: [[523, 0], [659, 110], [784, 220], [1047, 330], [1319, 440]],
      label: "Tik en er verschijnt een maretak boven het koppel.",
    },

    vrouw: {
      foto: "/foto/persoon-2.webp", fotoB: 78, fotoH: 106, fotoY: 0, kantel: -4,
      huid: "#f2c7ae", trui: "#2a5b9a", boord: "#1f4473", rok: "#7a1f2d", kousen: "#2d2a33", schoen: "#1f1b1d",
      ...(() => { const h = haar("#6b4730"); return { achter: h.achter, haarVoor: h.voor }; })(),
      motief: `
        ${zigzag(132, "#f3efe6")}${stippen(140, "#f3efe6")}
        <circle cx="60" cy="196" r="15" fill="#f7f5ef"/><circle cx="60" cy="168" r="11" fill="#f7f5ef"/>
        <rect x="52" y="148" width="16" height="9" fill="#222"/><rect x="48" y="156" width="24" height="3" fill="#222"/>
        <circle cx="56" cy="166" r="1.4" fill="#222"/><circle cx="64" cy="166" r="1.4" fill="#222"/>
        <path d="M60 169 L70 171 L60 172Z" fill="#f08a24"/>
        <path d="M50 178 Q60 184 70 178" stroke="#d23a3a" stroke-width="4" fill="none"/>
        <circle cx="60" cy="191" r="1.8" fill="#222"/><circle cx="60" cy="200" r="1.8" fill="#222"/>
        ${stippen(216, "#f3efe6")}`,
      // zijn hand op haar verre heup
      handOpHeup: `<rect x="93" y="196" width="9" height="13" rx="2" fill="#1e5a63"/>
                   <path d="M94 199 Q84 195 72 197 Q68 199 71 204 Q80 207 94 207Z" fill="#f0c3a8"/>
                   <path d="M72 199.5 h4 M72.5 203 h4.5" stroke="#c99a80" stroke-width=".7"/>`,
      armen: (p) => arm(p, "l") + arm(p, "r", `
          <g class="sterretje">
            <path d="M96 231 L119 198" stroke="#8a8a8a" stroke-width="2"/>
            <g class="vonken" stroke="#ffd27a" stroke-width="1.6" stroke-linecap="round">
              <path d="M119 186 V180 M119 210 V216 M107 198 H101 M131 198 H137 M110 189 l-4 -4 M128 189 l4 -4 M110 207 l-4 4 M128 207 l4 4"/>
            </g>
            <circle cx="119" cy="198" r="4" fill="#fff4c4"/>
          </g>`),
      ballon: "Gelukkig nieuwjaar!",
      klank: [[2093, 0], [2637, 70], [3136, 140], [2637, 210], [3136, 280], [3951, 350]],
      label: "Tik en ze steekt een sterretje aan.",
    },
  };

  function tekenFiguur(naam) {
    const p = GEZIN[naam];
    return `
      <svg ${NS}>
        <g class="raak">
          <ellipse cx="60" cy="351" rx="44" ry="6" fill="#000" opacity=".3"/>
          ${p.achter || ""}
          ${benen(p)}
          ${trui(p)}
          ${p.haarVoor || ""}
          ${p.handOpHeup || ""}
          ${hoofd(p)}
          ${p.armen(p)}
          ${p.voor || ""}
        </g>
      </svg>
      <span class="ballon" aria-hidden="true">${p.ballon}</span>`;
  }

  // Het breipatroon staat één keer in de pagina; alle truien gebruiken het.
  document.body.insertAdjacentHTML("beforeend", `
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
      <defs>
        <pattern id="brei" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 .5 L3 4.5 L6 .5" stroke="#000" stroke-opacity=".13" stroke-width="1" fill="none"/>
        </pattern>
      </defs>
    </svg>`);

  const knoppen = [...document.querySelectorAll(".persoon[data-persoon]")];
  for (const knop of knoppen) {
    knop.innerHTML = tekenFiguur(knop.dataset.persoon);
    knop.setAttribute("aria-label", GEZIN[knop.dataset.persoon].label);
  }

  // Geen foto's (nog niet ingesteld, of geblokkeerd)? Dan liever niemand dan figuren zonder hoofd.
  document.querySelectorAll(".persoon image").forEach((beeld) => {
    beeld.addEventListener("error", () => document.querySelectorAll(".gezin").forEach((g) => (g.hidden = true)));
  });

  // Een regen van glitter rond het hoofd: kleine stipjes die de boom al kent (.glitter in style.css).
  function glitterRondHoofd(knop) {
    if (rustig) return;
    const boomEl = document.getElementById("boom");
    const b = boomEl.getBoundingClientRect();
    const r = knop.querySelector(".hoofd image").getBoundingClientRect();
    const x = ((r.left + r.width / 2 - b.left) / b.width) * 100;
    const y = ((r.top + r.height * 0.35 - b.top) / b.height) * 100;
    for (let i = 0; i < 16; i++) {
      const g = document.createElement("span");
      g.className = "glitter";
      const hoek = Math.random() * Math.PI * 2;
      const afstand = r.width * (0.6 + Math.random() * 0.7);
      g.style.setProperty("--x", `${x}%`);
      g.style.setProperty("--y", `${y}%`);
      g.style.setProperty("--dx", `${Math.cos(hoek) * afstand}px`);
      g.style.setProperty("--dy", `${Math.sin(hoek) * afstand - r.width * 0.4}px`);
      g.style.animationDelay = `${Math.random() * 150}ms`;
      boomEl.append(g);
      setTimeout(() => g.remove(), 1300);
    }
  }

  // ---- de sneeuwbal van de broer landt op een willekeurig hoofd ----
  const LANDT = 1140; // ms na de tik: vertrek (.57 s) plus vlucht (.57 s), zie sb-x in style.css
  function mikSneeuwbal(broer) {
    const anderen = knoppen.filter((k) => k !== broer && !k.classList.contains("doet") && !k.classList.contains("kus"));
    const doel = anderen[Math.floor(Math.random() * anderen.length)];
    if (!doel) return;
    // alles in de maat van zijn figuur: 360 eenheden is de hoogte van het vak
    const vak = broer.querySelector("svg").getBoundingClientRect();
    const schaal = vak.height / 360;
    const hoofd = doel.querySelector(".hoofd image").getBoundingClientRect();
    const dx = (hoofd.left + hoofd.width / 2 - (vak.left + 24 * schaal)) / schaal;
    const dy = (hoofd.top + hoofd.height * 0.12 - (vak.top + 12 * schaal)) / schaal;
    broer.style.setProperty("--sb-dx", `${dx}px`);
    broer.style.setProperty("--sb-dy", `${dy}px`);
    broer.style.setProperty("--sb-top", `${Math.min(0, dy) - 70 - Math.abs(dx) * 0.2}px`);
    setTimeout(() => raak(doel), rustig ? 300 : LANDT);
  }
  function raak(doel) {
    const ballon = doel.querySelector(".ballon");
    doel.classList.remove("gebaar");
    if (doel.classList.contains("doet")) return; // intussen zelf aangetikt: dan gaat zijn eigen actie voor
    ballon.textContent = "Brrr!";
    doel.classList.add("geraakt");
    bel(392, 0.06);
    setTimeout(() => bel(330, 0.05), 90);
    setTimeout(() => {
      doel.classList.remove("geraakt");
      ballon.textContent = GEZIN[doel.dataset.persoon].ballon;
    }, 1300);
  }

  // ---- tikken ----
  const DUUR = { broer: 1900, zus: 2400, vader: 2000, moeder: 2200, man: 2800, vrouw: 2600 };
  for (const knop of knoppen) {
    knop.addEventListener("click", () => {
      const naam = knop.dataset.persoon;
      if (knop.classList.contains("doet")) return;
      const samen = naam === "man" ? document.querySelector('.persoon[data-persoon="vrouw"]') : null;
      knop.classList.remove("gebaar", "geraakt");
      knop.querySelector(".ballon").textContent = GEZIN[naam].ballon;
      samen?.classList.remove("gebaar");
      if (naam === "broer") mikSneeuwbal(knop);
      knop.classList.add("doet");
      samen?.classList.add("kus"); // zij buigt mee naar hem toe
      for (const [f, t] of GEZIN[naam].klank) setTimeout(() => bel(f, 0.09), t);
      glitterRondHoofd(knop);
      setTimeout(() => {
        knop.classList.remove("doet");
        samen?.classList.remove("kus");
      }, rustig ? 1800 : DUUR[naam]);
    });
  }

  // ---- af en toe doet iemand vanzelf iets kleins: zonder geluid en zonder ballon ----
  if (rustig) return;
  const raamEl = document.getElementById("raam");
  const GEBAREN = [["broer"], ["zus"], ["vader"], ["moeder"], ["man", "vrouw"]];
  let vorige = null;
  function gebaar() {
    setTimeout(gebaar, 4500 + Math.random() * 4000);
    if (document.hidden || !raamEl.classList.contains("helder")) return;
    const keuzes = GEBAREN.filter((g) => g !== vorige);
    const wie = keuzes[Math.floor(Math.random() * keuzes.length)];
    const ks = wie.map((n) => document.querySelector(`.persoon[data-persoon="${n}"]`));
    if (ks.some((k) => !k || k.classList.contains("doet") || k.classList.contains("kus"))) return;
    vorige = wie;
    ks.forEach((k) => k.classList.add("gebaar"));
    setTimeout(() => ks.forEach((k) => k.classList.remove("gebaar")), 2500);
  }
  setTimeout(gebaar, 3000);
})();
