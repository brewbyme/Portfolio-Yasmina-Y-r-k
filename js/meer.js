// Bewegtes Meer auf der Startseite und im Banner der Unterseiten.
// 3D (WebGL2): Wellen als Fläche im Raum, mit Himmelsspiegelung und Sonnenlicht.
// 2D (Canvas): einfachere Ebenen, falls WebGL2 fehlt (oder mit ?meer=2d).
// Ohne JavaScript bleibt die Illustration la-pena.svg stehen.
(function () {
  const hero = document.querySelector(".hero, .seiten-banner");
  if (!hero) return;
  const istBanner = hero.classList.contains("seiten-banner");
  let canvas = document.querySelector(".hero__meer");
  if (istBanner) {
    canvas = document.createElement("canvas");
    canvas.className = "hero__meer";
    canvas.setAttribute("aria-hidden", "true");
    const sonne = document.createElement("div");
    sonne.className = "hero__sonne";
    hero.querySelector(".seiten-banner__bild").after(canvas, sonne);
  }
  const knopf = document.querySelector(".meer-schalter");
  const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)");
  const FARBEN = ["#8ECEC3", "#7BBFB6", "#65ADA8", "#4F9699", "#3E828D", "#2F6D7C", "#245768", "#1A4556", "#123246"]
    .map((f) => [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16) / 255));

  // Kamera: Horizont wie in der Illustration (Startseite 40 %, Banner 62 % der Höhe)
  const HORIZONT = istBanner ? 0.62 : 0.4;
  const FOKUS = 1.6;
  const HOEHE = 6;
  // Wellen: Amplitude, Richtung x, Richtung z, Tempo
  const WELLEN = [
    [0.34, 0.16, 0.42, 0.75],
    [0.17, -0.34, 0.62, 1.05],
    [0.08, 0.95, 0.75, 1.5],
  ];
  const RINGE = 10;

  function merken(name, wert) {
    try {
      if (wert === undefined) return localStorage.getItem(name);
      localStorage.setItem(name, wert);
    } catch (e) { /* ohne Speicher gilt die Wahl nur auf dieser Seite */ }
    return null;
  }

  let breite = 1;
  let hoehe = 1;
  let zeit = 0;
  let sonne = 0.88;
  let sonneY = 0.32;
  let drift = 0;
  // Poniente, der Wind vom Atlantik: Alles fährt nach links, ins Bild hinein
  let windIst = -0.7;
  let kraft = 1;
  let blick = 0;
  let blickSoll = 0;
  let zeiger = false;
  let ringe = [];
  let buehne = null;
  let surfer = null;
  let zeigerOrt = null;
  let guete = 1; // sinkt, wenn das Gerät die Bilder nicht flüssig schafft
  let sonneFrei = 0; // höchster Platz der Sonne, bei dem sie das Menü nicht berührt
  let feinheit = 1;
  let seeB = 0;
  let seeH = 0;
  let dauer = 0;
  let anzahl = 0;
  let nacht = 0;
  let nachtFarbe = [1, 1, 1];
  let segel = [];
  // Die Wahl am Pause-Knopf gilt für alle Seiten
  let angehalten = merken("bewegung") ? merken("bewegung") === "aus" : ruhig.matches;
  let sichtbar = true;
  let letzte = 0;
  let bild = 0;

  const kameraX = () => blick * 0.45;

  function welle(x, z) {
    let h = 0;
    for (const [a, kx, kz, w] of WELLEN) h += a * Math.sin(kx * (x - drift) + kz * z + w * zeit);
    h *= kraft * Math.exp(-z / 110);
    for (const r of ringe) {
      const alter = zeit - r.t;
      const g = r.z * 0.055;
      const d = Math.hypot(x - r.x, z - r.z) / g - alter * 3.2;
      h += r.s * g * 0.42 * Math.cos(d * 2.4) * Math.exp(-d * d * 0.35 - alter * 1.1);
    }
    return h;
  }

  /* ---------- 3D ---------- */

  const VERTEX = `#version 300 es
    in vec2 ort;
    uniform float seite, zeit, drift, kamera, kraft;
    uniform vec4 ringe[${RINGE}];
    out vec2 vOrt; out vec2 vHang;
    float welle(vec2 p) {
      float h = 0.0;
      ${WELLEN.map(([a, kx, kz, w]) => `h += ${a.toFixed(3)} * sin(${kx.toFixed(3)} * (p.x - drift) + ${kz.toFixed(3)} * p.y + ${w.toFixed(3)} * zeit);`).join("\n      ")}
      h *= kraft * exp(-p.y / 110.0);
      for (int i = 0; i < ${RINGE}; i++) {
        vec4 r = ringe[i];
        if (r.w <= 0.0) continue;
        float g = r.y * 0.055;
        float d = distance(p, r.xy) / g - r.z * 3.2;
        h += r.w * g * 0.42 * cos(d * 2.4) * exp(-d * d * 0.35 - r.z * 1.1);
      }
      return h;
    }
    void main() {
      float s = 0.004 + 1.6 * pow(ort.y, 1.3);
      float z = ${(FOKUS * HOEHE).toFixed(2)} / s;
      float sx = ort.x * 1.15;
      vec2 p = vec2(sx * seite * z / ${FOKUS.toFixed(2)} + kamera, z);
      float h = welle(p);
      float e = z * 0.01;
      vHang = vec2(welle(p + vec2(e, 0.0)) - h, welle(p + vec2(0.0, e)) - h) / e;
      vOrt = p;
      gl_Position = vec4(sx, ${(1 - 2 * HORIZONT).toFixed(2)} - s + ${FOKUS.toFixed(2)} * h / z, 1.0 - 4.0 / z, 1.0);
    }`;

  const FRAGMENT = `#version 300 es
    precision highp float;
    in vec2 vOrt; in vec2 vHang;
    uniform float zeit, drift, kamera, sonne, sonneHoch, seite, warm, gespiegelt;
    uniform vec3 nachtFarbe;
    uniform vec2 aufloesung;
    uniform sampler2D spiegel;
    out vec4 farbe;
    // Wertrauschen mit Ableitung: liefert direkt die Neigung kleiner Wellen
    float zufall(vec2 p) {
      p = fract(p * vec2(0.1031, 0.1030));
      p += dot(p, p.yx + 33.33);
      return fract((p.x + p.y) * p.x * 7.13);
    }
    vec2 neigung(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
      vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
      float a = zufall(i), b = zufall(i + vec2(1, 0)), c = zufall(i + vec2(0, 1)), d = zufall(i + vec2(1, 1));
      return du * vec2(b - a + (a - b - c + d) * u.y, c - a + (a - b - c + d) * u.x);
    }
    void main() {
      float z = vOrt.y;
      vec2 hang = vHang;
      vec2 p = vec2(vOrt.x - drift, z);
      float f = 0.55, staerke = 0.17;
      for (int i = 0; i < 5; i++) {
        float nah = exp(-z * f * 0.022);
        hang += neigung(p * f * vec2(0.75, 1.25) + vec2(zeit * 0.35, zeit * (0.5 + 0.12 * float(i)))) * staerke * nah;
        p = mat2(0.8, 0.6, -0.6, 0.8) * p + 17.0;
        f *= 1.95;
        staerke *= 0.72;
      }
      vec3 n = normalize(vec3(-hang.x, 1.0, -hang.y));
      vec3 blick = normalize(vec3(vOrt.x - kamera, -${HOEHE.toFixed(1)}, z));
      vec3 r = reflect(blick, n);
      r.y = abs(r.y);
      float fresnel = 0.03 + 0.97 * pow(1.0 - max(dot(n, -blick), 0.0), 5.0);
      vec3 himmel = mix(mix(vec3(0.70, 0.89, 0.88), vec3(0.88, 0.98, 0.96), warm), mix(vec3(0.24, 0.62, 0.66), vec3(0.42, 0.86, 0.81), warm), smoothstep(0.0, 0.55, r.y));
      vec3 tief = mix(mix(vec3(0.00, 0.22, 0.26), vec3(0.00, 0.36, 0.36), warm), mix(vec3(0.02, 0.45, 0.49), vec3(0.04, 0.65, 0.60), warm), smoothstep(6.0, 70.0, z));
      tief += vec3(0.03, 0.15, 0.15) * clamp(0.5 + hang.y * 1.6, 0.0, 1.0);
      vec3 c = mix(tief, himmel, min(fresnel, 0.72));
      // Tief stehende Sonne: breite warme Bahn und einzelne Lichtpunkte
      vec3 s = normalize(vec3(sonne * seite, sonneHoch, ${FOKUS.toFixed(2)}));
      float treffer = max(dot(r, s), 0.0);
      c += mix(vec3(0.95, 0.95, 0.90), vec3(1.0, 0.60, 0.46), warm) * (0.55 * pow(treffer, 45.0) + 1.1 * pow(treffer, 600.0));
      // Spiegelbild der Geräte und des Surfers, von den Wellen verzogen
      if (gespiegelt > 0.5) {
        vec2 uv = gl_FragCoord.xy / aufloesung;
        vec2 zug = vec2(hang.x * 0.10, hang.y * 0.16) * clamp(12.0 / z, 0.12, 1.0);
        vec4 s0 = texture(spiegel, uv + zug);
        s0 += texture(spiegel, uv + zug * 1.35 + vec2(0.0, 0.006));
        s0 += texture(spiegel, uv + zug * 0.7 - vec2(0.0, 0.006));
        s0 /= 3.0;
        c = mix(c, c * (1.0 - s0.a) + s0.rgb * 0.92 + vec3(0.0, 0.05, 0.05) * s0.a, 0.62);
      }
      // Dunst am Horizont
      c = mix(c, mix(vec3(0.66, 0.86, 0.86), vec3(0.82, 0.96, 0.94), warm), 0.75 * smoothstep(90.0, 900.0, z));
      farbe = vec4(c * nachtFarbe, 1.0);
    }`;

  function meer3d() {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
    if (!gl) return null;
    const programm = gl.createProgram();
    for (const [art, quelle] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(art);
      gl.shaderSource(shader, quelle);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn("Meer:", gl.getShaderInfoLog(shader));
        return null;
      }
      gl.attachShader(programm, shader);
    }
    gl.linkProgram(programm);
    if (!gl.getProgramParameter(programm, gl.LINK_STATUS)) return null;
    gl.useProgram(programm);

    const SPALTEN = 200;
    const REIHEN = 260;
    const punkte = new Float32Array((SPALTEN + 1) * (REIHEN + 1) * 2);
    const ecken = new Uint32Array(SPALTEN * REIHEN * 6);
    let p = 0;
    let e = 0;
    for (let r = 0; r <= REIHEN; r++) {
      for (let s = 0; s <= SPALTEN; s++) {
        punkte[p++] = (s / SPALTEN) * 2 - 1;
        punkte[p++] = r / REIHEN;
        if (r < REIHEN && s < SPALTEN) {
          const a = r * (SPALTEN + 1) + s;
          const b = a + SPALTEN + 1;
          ecken.set([a, b, a + 1, a + 1, b, b + 1], e);
          e += 6;
        }
      }
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, punkte, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ecken, gl.STATIC_DRAW);
    const ort = gl.getAttribLocation(programm, "ort");
    gl.enableVertexAttribArray(ort);
    gl.vertexAttribPointer(ort, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.DEPTH_TEST);

    const u = {};
    for (const name of ["seite", "zeit", "drift", "kamera", "sonne", "sonneHoch", "kraft", "warm", "ringe", "gespiegelt", "nachtFarbe", "aufloesung", "spiegel"]) u[name] = gl.getUniformLocation(programm, name);
    const ringDaten = new Float32Array(RINGE * 4);

    /* Das Meer ist teuer, Projekte und Surfer sind es nicht: Auf feinen Displays wird das
       Meer deshalb gröber berechnet und vergrößert, alles andere in voller Schärfe gemalt */
    const decke = gl.createProgram();
    for (const [art, quelle] of [[gl.VERTEX_SHADER, `#version 300 es
      out vec2 uv;
      void main() {
        uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
        gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
      }`], [gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      precision highp sampler2D;
      in vec2 uv;
      uniform sampler2D bild, tiefe;
      out vec4 farbe;
      void main() {
        farbe = texture(bild, uv);
        gl_FragDepth = texture(tiefe, uv).r;
      }`]]) {
      const shader = gl.createShader(art);
      gl.shaderSource(shader, quelle);
      gl.compileShader(shader);
      gl.attachShader(decke, shader);
    }
    gl.linkProgram(decke);
    const deckeGeht = gl.getProgramParameter(decke, gl.LINK_STATUS);
    const deckeVao = gl.createVertexArray();
    const uBild = gl.getUniformLocation(decke, "bild");
    const uTiefe = gl.getUniformLocation(decke, "tiefe");
    const seeBild = gl.createTexture();
    const seeTiefe = gl.createTexture();
    const seePuffer = gl.createFramebuffer();
    let pufferB = 0;
    let pufferH = 0;
    function seeMass() {
      if (pufferB === seeB && pufferH === seeH) return;
      pufferB = seeB;
      pufferH = seeH;
      gl.activeTexture(gl.TEXTURE0);
      for (const [t, innen, format, typ, filter] of [
        [seeBild, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR],
        [seeTiefe, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST],
      ]) {
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, innen, seeB, seeH, 0, format, typ, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, seePuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, seeBild, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, seeTiefe, 0);
    }

    gl.bindVertexArray(null);

    surfer = window.Surfer ? window.Surfer.drei({ gl, horizont: HORIZONT, fokus: FOKUS, kamerahoehe: HOEHE, welle }) : null;
    if (surfer) hero.classList.add("mit-surfer");

    // Auf der Startseite schwimmen die Projekte im selben Raum (js/buehne.js)
    if (!istBanner && window.Buehne) {
      buehne = window.Buehne.drei({
        gl,
        horizont: HORIZONT,
        fokus: FOKUS,
        kamerahoehe: HOEHE,
        welle,
        surfer,
        ring(x, z, s) {
          ringe.push({ x, z, t: zeit, s });
          if (ringe.length > RINGE) ringe.shift();
        },
      });
    }

    return {
      zeichne() {
        const stand = { zeit, kamera: kameraX(), blick, wind: windIst, nacht, zeiger: zeiger ? zeigerOrt : null, dichte: canvas.height / hoehe };
        const getrennt = deckeGeht && seeB < canvas.width;
        const b = getrennt ? seeB : canvas.width;
        const h = getrennt ? seeH : canvas.height;
        if (buehne) buehne.spiegeln({ ...stand, dichte: h / hoehe }, b, h);
        if (getrennt) {
          seeMass();
          gl.bindFramebuffer(gl.FRAMEBUFFER, seePuffer);
        }
        gl.viewport(0, 0, b, h);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(programm);
        gl.bindVertexArray(vao);
        gl.uniform1f(u.gespiegelt, buehne ? 1 : 0);
        gl.uniform3f(u.nachtFarbe, ...nachtFarbe);
        gl.uniform2f(u.aufloesung, b, h);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, buehne ? buehne.spiegel : null);
        gl.uniform1i(u.spiegel, 0);
        gl.uniform1f(u.seite, breite / hoehe);
        gl.uniform1f(u.zeit, zeit);
        gl.uniform1f(u.drift, drift);
        gl.uniform1f(u.kamera, kameraX());
        gl.uniform1f(u.kraft, kraft);
        gl.uniform1f(u.warm, 0.9);
        gl.uniform1f(u.sonne, sonne * 2 - 1);
        gl.uniform1f(u.sonneHoch, (HORIZONT - sonneY) * 2);
        ringDaten.fill(0);
        ringe.forEach((r, i) => ringDaten.set([r.x, r.z, zeit - r.t, r.s], i * 4));
        gl.uniform4fv(u.ringe, ringDaten);
        gl.drawElements(gl.TRIANGLES, ecken.length, gl.UNSIGNED_INT, 0);
        if (getrennt) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.useProgram(decke);
          gl.bindVertexArray(deckeVao);
          gl.uniform1i(uBild, 0);
          gl.uniform1i(uTiefe, 1);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, seeTiefe);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, seeBild);
          gl.depthFunc(gl.ALWAYS);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.depthFunc(gl.LESS);
          // Nicht gebunden lassen: beide sind im nächsten Bild wieder Ziel
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, null);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, null);
        }
        gl.bindVertexArray(null);
        if (buehne) buehne.male(stand);
        else if (surfer && segel[0]) surfer.male(stand, segel[0].platz, breite, hoehe, false);
      },
      lage(s) {
        const x = s.sx * (breite / hoehe) * s.z / FOKUS;
        const h = welle(x, s.z);
        const g = s.z * 0.05;
        return {
          x: (-FOKUS * kameraX() / s.z) * hoehe / 2,
          y: (-FOKUS * h / s.z) * hoehe / 2,
          grad: (-Math.atan((welle(x + g, s.z) - welle(x - g, s.z)) / (2 * g)) * 180) / Math.PI,
        };
      },
    };
  }

  /* ---------- 2D ---------- */

  const stufeY = (n) => HORIZONT + 0.02 + 0.03 * n + 0.005 * n * n;
  const schwung = (n, x) => {
    const p = x - (windIst * 14 * (n + 1)) / 900;
    return (0.004 + n * 0.0016) * (Math.sin(p * 7 + n * 2.1 + zeit * 0.7) + 0.5 * Math.sin(p * 13 + n * 4.7 - zeit * 0.9));
  };

  function meer2d() {
    const c = canvas.getContext("2d");
    if (!c) return null;
    return {
      zeichne() {
        const f = canvas.width / breite;
        c.setTransform(f, 0, 0, f, 0, 0);
        c.clearRect(0, 0, breite, hoehe);
        FARBEN.forEach((farbe, n) => {
          const linie = new Path2D();
          for (let x = -10; x <= breite + 10; x += 10) linie.lineTo(x, (stufeY(n) + schwung(n, x / hoehe)) * hoehe);
          const flaeche = new Path2D(linie);
          flaeche.lineTo(breite + 10, hoehe + 10);
          flaeche.lineTo(-10, hoehe + 10);
          c.fillStyle = `rgb(${farbe.map((w) => w * 255).join(" ")})`;
          c.fill(flaeche);
          c.lineWidth = 3;
          c.strokeStyle = "rgb(247 242 230 / 22%)";
          c.stroke(linie);
        });
      },
      lage(s) {
        const n = Math.max(0, Math.min(8, s.stufe));
        const x = (s.sx + 1) * 0.5 * (breite / hoehe);
        return {
          x: -windIst * 3 * (n + 1),
          y: schwung(n, x) * hoehe,
          grad: (Math.atan((schwung(n, x + 0.04) - schwung(n, x - 0.04)) / 0.08) * 180) / Math.PI,
        };
      },
    };
  }

  const nur2d = new URLSearchParams(location.search).get("meer") === "2d";
  const meer = (!nur2d && meer3d()) || meer2d();
  if (!meer) return;

  /* ---------- Gemeinsam ---------- */

  function messen() {
    breite = hero.clientWidth;
    hoehe = hero.clientHeight;
    const stil = getComputedStyle(hero);
    sonne = parseFloat(stil.getPropertyValue("--sonne-x")) / 100;
    sonneY = parseFloat(stil.getPropertyValue("--sonne-y")) / 100;
    if (buehne || surfer) {
      nacht = parseFloat(stil.getPropertyValue("--nacht")) || 0;
    }
    if (buehne) {
      const f = nacht ? stil.getPropertyValue("--szene-nacht").trim() : "#ffffff";
      nachtFarbe = [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
      buehne.anordnen(breite, hoehe);
      // Sonne und Mond bleiben unter dem Menü, sonst ist es davor nicht zu lesen
      const menue = hero.querySelector(".hero__menue");
      const unten = menue ? menue.getBoundingClientRect().bottom - hero.getBoundingClientRect().top - 10 : 0;
      // In flachen Bannern wird sie kleiner, damit sie nicht ganz im Meer verschwindet
      sonnenbild.style.width = "";
      const radius = Math.min(sonnenbild.offsetWidth / 2, Math.max((HORIZONT * hoehe - unten) / 0.7, 24));
      sonnenbild.style.width = `${(radius * 2).toFixed(1)}px`;
      sonneFrei = (unten + radius) / hoehe;
      sonneStellen();
    }
    const display = window.devicePixelRatio || 1;
    const grob = Math.min(display, 1.5) * guete;
    // Höchstens rund fünf Millionen Bildpunkte, damit große Displays nicht ruckeln
    const fein = Math.max(Math.min(display, 3, Math.max(Math.sqrt(5.2e6 / (breite * hoehe)), 1.5)) * feinheit, grob);
    seeB = Math.round(breite * grob);
    seeH = Math.round(hoehe * grob);
    canvas.width = Math.round(breite * fein);
    canvas.height = Math.round(hoehe * fein);
    segel = Array.from(document.querySelectorAll(".seiten-banner__segler")).map((a) => {
      const img = a.querySelector("img") || a;
      let x = img.offsetWidth / 2;
      let y = img.offsetHeight * 0.94;
      for (let el = img; el && el !== hero; el = el.offsetParent) {
        x += el.offsetLeft;
        y += el.offsetTop;
      }
      const s = Math.max((y / hoehe - HORIZONT) * 2, 0.03);
      const d = Math.max(s / 2 - 0.02, 0);
      return { a, img, platz: { x, y: Math.max(y, hoehe * (HORIZONT + 0.12)), hoch: img.offsetHeight }, sx: (x / breite) * 2 - 1, z: (FOKUS * HOEHE) / s, stufe: (-0.03 + Math.sqrt(0.0009 + 0.02 * d)) / 0.01 };
    });
  }

  const sonnenbild = hero.querySelector(".hero__sonne");
  function sonneStellen() {
    [sonne, sonneY] = buehne.stand.sonne;
    sonneY = Math.max(sonneY, sonneFrei);
    sonnenbild.style.left = `${(sonne * 100).toFixed(3)}%`;
    sonnenbild.style.top = `${(sonneY * 100).toFixed(3)}%`;
  }

  function ring(event, staerke) {
    if (angehalten) return;
    const r = hero.getBoundingClientRect();
    const s = ((event.clientY - r.top) / hoehe - HORIZONT) * 2;
    if (s < 0.03) return;
    const z = (FOKUS * HOEHE) / s;
    const x = (((event.clientX - r.left) / breite) * 2 - 1) * (breite / hoehe) * z / FOKUS + kameraX();
    ringe.push({ x, z, t: zeit, s: staerke });
    if (ringe.length > RINGE) ringe.shift();
  }

  function zeichne() {
    meer.zeichne();
    for (const s of segel) {
      const l = meer.lage(s);
      s.a.style.translate = `${l.x.toFixed(2)}px ${l.y.toFixed(2)}px`;
      s.img.style.rotate = `${(l.grad * 0.8 + windIst * 4).toFixed(2)}deg`;
      s.img.style.scale = "1 1"; // fährt mit dem Wind nach links
    }
  }

  function takt(jetzt) {
    const roh = jetzt - letzte;
    const dt = Math.min(roh / 1000, 0.05);
    // Lange Pausen (Tab im Hintergrund) zählen nicht mit
    if (roh < 200) {
      dauer += roh;
      anzahl++;
    }
    if (anzahl === 60) {
      if (dauer / anzahl > 24) {
        // Zuerst wird das Meer gröber, erst danach die Projekte, und die nur bis zweifach
        if (guete > 0.5) {
          guete *= 0.75;
          messen();
        } else if (canvas.width / breite > 2.1) {
          feinheit *= 0.8;
          messen();
        }
      }
      dauer = 0;
      anzahl = 0;
    }
    letzte = jetzt;
    zeit += dt;
    const boe = Math.sin(zeit * 0.9) * Math.sin(zeit * 0.37);
    windIst = -0.7 - 0.12 * boe;
    kraft = 0.95 + 0.1 * boe;
    blick += ((zeiger ? blickSoll : 0) - blick) * Math.min(dt * 1.6, 1);
    drift += windIst * dt * 1.4;
    ringe = ringe.filter((r) => zeit - r.t < 4);
    if (surfer) surfer.schritt(dt);
    if (buehne) {
      buehne.schritt(dt);
      sonneStellen();
    }
    zeichne();
    bild = requestAnimationFrame(takt);
  }

  function schalte() {
    cancelAnimationFrame(bild);
    document.body.classList.toggle("bewegung-aus", angehalten);
    if (!angehalten && sichtbar && !document.hidden) {
      letzte = performance.now();
      bild = requestAnimationFrame(takt);
    } else {
      // Angehalten wird nie mitten in der Verwandlung
      if (angehalten) {
        if (surfer) surfer.schritt(0, true);
        if (buehne) {
          buehne.schritt(0, true);
          sonneStellen();
        }
      }
      zeichne();
    }
    if (knopf) {
      knopf.setAttribute("aria-pressed", String(angehalten));
    }
  }

  let letzterRing = 0;
  let ringOrt = [0, 0];
  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    zeiger = true;
    blickSoll = (event.clientX / breite) * 2 - 1;
    const rahmen = hero.getBoundingClientRect();
    zeigerOrt = [((event.clientX - rahmen.left) / breite) * 2 - 1, 1 - ((event.clientY - rahmen.top) / hoehe) * 2];
    const weg = Math.hypot(event.clientX - ringOrt[0], event.clientY - ringOrt[1]);
    if (event.timeStamp - letzterRing > 260 && weg > 40) {
      letzterRing = event.timeStamp;
      ringOrt = [event.clientX, event.clientY];
      ring(event, 0.5);
    }
  });
  hero.addEventListener("pointerleave", () => { zeiger = false; });
  hero.addEventListener("pointerdown", (event) => ring(event, 1.3));

  if (knopf) {
    knopf.hidden = false;
    knopf.addEventListener("click", () => {
      angehalten = !angehalten;
      merken("bewegung", angehalten ? "aus" : "an");
      schalte();
    });
  }
  ruhig.addEventListener("change", () => {
    if (merken("bewegung")) return;
    angehalten = ruhig.matches;
    schalte();
  });
  document.addEventListener("visibilitychange", schalte);
  canvas.addEventListener("webglcontextlost", () => {
    // Illustration übernimmt wieder
    cancelAnimationFrame(bild);
    canvas.hidden = true;
    hero.classList.remove("mit-3d", "mit-surfer");
    sichtbar = false;
  });
  new IntersectionObserver((e) => {
    if (canvas.hidden) return;
    sichtbar = e[e.length - 1].isIntersecting;
    schalte();
  }).observe(hero);
  new ResizeObserver(() => {
    messen();
    zeichne();
  }).observe(hero);
  document.fonts?.ready.then(messen);

  if (surfer) surfer.schritt(0, angehalten);
  if (buehne || surfer) {
    const farbwechsel = () => { messen(); if (angehalten) zeichne(); };
    new MutationObserver(farbwechsel).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", farbwechsel);
  }
  if (buehne) {
    // Angehaltene Bewegung: Wechsel ohne Fahrt, ein einzelnes neues Bild
    buehne.beiNeuem(() => {
      if (!angehalten) return;
      buehne.schritt(0, true);
      sonneStellen();
      zeichne();
    });
    buehne.schritt(0, angehalten);
  }

  messen();
  schalte();
})();
