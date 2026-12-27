// Startseite: Es ist immer nur eines auf der Bühne. Der Windsurfer aus
// js/surfer.js löst sich in Gischt auf, und aus denselben Punkten entsteht der
// Bildschirm eines Projekts. Danach das nächste Projekt, dann wieder der Surfer.
// Gezeichnet wird in den Kontext von js/meer.js, damit Wellen alles verdecken
// und das Wasser es spiegelt.
// Zeigen oder Tastaturfokus auf einen Namen holt das Projekt sofort, auf dem
// Handy auch Wischen. Ohne WebGL2 zeigt die Seite Bilder der Geräte.
(function () {
  const hero = document.querySelector(".hero");
  const buehne = document.querySelector(".buehne");
  const liste = document.querySelector(".flotte");
  // Unterseiten: Aus dem Surfer wird genau ein Bild (Foto oder App) und bleibt
  // stehen. Seiten ohne Bild zeigen nur den Surfer.
  const einzeln = document.querySelector(".buehne__foto");
  const wechselnd = !einzeln && !!liste?.querySelector("[data-bild]");
  if (!hero || !buehne) return;
  const kurz = hero.classList.contains("hero--kurz");
  const fern = hero.classList.contains("hero--fern"); // 404: der Surfer ist weit draußen
  const geraetLink = buehne.querySelector(".buehne__geraet");
  const SURFER = -1;
  const DAUER = 6.5; // Sekunden je Projekt, mit Verwandlung
  const DAUER_SURFER = !einzeln ? 4 : einzeln.dataset.form ? 0.5 : 2;
  const VERWANDLUNG = 2;

  const projekte = einzeln ? [{
    li: einzeln,
    bild: einzeln.dataset.bild || einzeln.src,
    foto: !einzeln.dataset.form,
    tablet: einzeln.dataset.form === "tablet",
  }] : !wechselnd ? [] : Array.from(liste.children, (li) => ({
    li,
    link: li.querySelector("a"),
    bild: li.dataset.bild,
    tablet: li.dataset.form === "tablet",
  }));
  let soll = 0;
  let gehalten = false;
  let seitWechsel = 0;
  let nachWechsel = () => {};
  function zeige(i) {
    seitWechsel = 0;
    if (i === soll) return;
    soll = i;
    projekte.forEach((p, k) => p.li.classList.toggle("aktiv", k === i));
    hero.classList.toggle("zeigt-surfer", i === SURFER);
    if (geraetLink) {
      geraetLink.hidden = i === SURFER;
      if (i !== SURFER) geraetLink.href = projekte[i].link.href;
    }
    nachWechsel();
  }
  if (wechselnd) projekte.forEach((p, i) => {
    p.link.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") zeige(i); });
    p.link.addEventListener("focus", () => zeige(i));
  });
  // Die Fläche ist nur für die Maus da: kein Fokus beim Klick
  geraetLink?.addEventListener("mousedown", (e) => e.preventDefault());
  // Wer liest oder zielt, dem läuft das Projekt nicht davon
  if (wechselnd) for (const el of [liste, geraetLink]) {
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") gehalten = true; });
    el.addEventListener("pointerleave", () => { gehalten = false; seitWechsel = 0; });
  }
  let wischt = null;
  buehne.addEventListener("pointerdown", (e) => { wischt = e.pointerType === "mouse" ? null : e.clientX; });
  buehne.addEventListener("pointerup", (e) => {
    if (wischt === null || !wechselnd) return;
    const weg = e.clientX - wischt;
    wischt = null;
    if (Math.abs(weg) < 40) return;
    const n = projekte.length;
    zeige(weg < 0 ? (soll + 1) % n : (Math.max(soll, 0) - 1 + n) % n);
  });

  /* ---------- 3D ---------- */

  function drei({ gl, horizont, fokus, kamerahoehe, welle, ring, surfer }) {
    if (location.protocol === "file:") return null; // Browser sperren dort Bilder als Textur

    const KOPF = `#version 300 es
      precision highp float;
      uniform float seite, kamera, spiegelnd;
      vec4 aufSchirm(vec3 p) {
        float y = mix(p.y, -p.y, spiegelnd);
        return vec4(${fokus.toFixed(2)} * (p.x - kamera) / seite,
          ${(1 - 2 * horizont).toFixed(3)} * p.z + ${fokus.toFixed(2)} * (y - ${kamerahoehe.toFixed(1)}),
          p.z - 4.0, p.z);
      }`;

    function programm(vertex, fragment, namen) {
      const p = gl.createProgram();
      for (const [art, quelle] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const s = gl.createShader(art);
        gl.shaderSource(s, quelle);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("Bühne:", gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const u = {};
      for (const n of ["seite", "kamera", "spiegelnd", "nacht", ...namen]) u[n] = gl.getUniformLocation(p, n);
      return { p, u };
    }

    // Bildschirm mit schmalem dunklem Rand; scheibe = 1 zeichnet das Gehäuse dahinter
    const geraet = programm(`${KOPF}
      layout(location = 0) in vec2 ort;
      uniform mat3 dreh; uniform vec3 lage; uniform vec2 mass; uniform float groesse, tiefe;
      out vec2 vOrt; out float vHoehe;
      void main() {
        vOrt = ort * (mass + 0.05);
        vec3 welt = dreh * (vec3(vOrt, tiefe) * groesse) + lage;
        vHoehe = welt.y;
        gl_Position = aufSchirm(welt);
      }`, `#version 300 es
      precision highp float;
      in vec2 vOrt; in float vHoehe;
      uniform float spiegelnd, nacht, radius, kraft, blick, scheibe, hell;
      uniform vec2 mass;
      uniform sampler2D schirm;
      out vec4 aus;
      const float RAND = 0.011;
      float ecke(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) - r + min(max(q.x, q.y), 0.0); }
      void main() {
        if (spiegelnd > 0.5 && vHoehe < -0.1) discard;
        float d = ecke(vOrt, mass * 0.5 + RAND, radius + RAND);
        float w = fwidth(d);
        float a = smoothstep(w * 0.5, -w * 0.5, d) * kraft;
        if (a < 0.004) discard;
        vec3 rand = mix(vec3(0.035, 0.075, 0.08), vec3(0.03, 0.06, 0.065), nacht);
        rand = mix(rand, mix(vec3(0.95, 0.98, 0.97), vec3(0.72, 0.82, 0.81), nacht), hell);
        // Lichtkante oben, wo der Himmel das Gehäuse trifft
        rand += scheibe * (1.0 - hell) * vec3(0.32, 0.42, 0.42) * smoothstep(-0.2, 1.0, vOrt.y / mass.y + 0.5);
        vec3 c = rand;
        if (scheibe < 0.5) {
          vec2 uv = vOrt / mass + 0.5;
          vec3 bild = textureGrad(schirm, vec2(uv.x, 1.0 - uv.y), dFdx(uv) * 0.7 * vec2(1.0, -1.0), dFdy(uv) * 0.7 * vec2(1.0, -1.0)).rgb;
          bild += smoothstep(0.35, 0.0, abs(uv.x + uv.y * 0.45 - 1.05 + blick * 0.3)) * 0.05;
          bild *= mix(1.0, 0.9, nacht);
          float innen = ecke(vOrt, mass * 0.5, radius);
          c = mix(rand, bild, smoothstep(w * 0.5, -w * 0.5, innen));
        }
        aus = vec4(c * a, a);
      }`, ["dreh", "lage", "groesse", "tiefe", "radius", "mass", "schirm", "kraft", "blick", "scheibe", "hell"]);
    if (!geraet || !surfer) return null;

    const flaeche = gl.createVertexArray();
    gl.bindVertexArray(flaeche);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    // Maße bezogen auf die längere Kante
    const HANDY = { b: 0.481, h: 1, r: 0.066, t: 0.034 };
    const TABLET = { b: 1, h: 0.646, r: 0.014, t: 0.016 };
    const FOTO = { b: 1, h: 1, r: 0.012, t: 0.018 };

    const schaerfe = gl.getExtension("EXT_texture_filter_anisotropic");
    function textur(quelle) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, quelle);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (schaerfe) gl.texParameterf(gl.TEXTURE_2D, schaerfe.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return t;
    }
    const leer = textur(new ImageData(1, 1));
    let neu = () => {};
    function lade(src, dann) {
      const img = new Image();
      img.onload = () => { dann(img); neu(); };
      img.src = src;
    }

    projekte.forEach((p) => {
      p.form = p.foto ? FOTO : p.tablet ? { ...TABLET } : HANDY;
      lade(p.bild, (img) => {
        p.schirm = textur(img);
        if (!p.tablet) return;
        p.form.h = img.naturalHeight / img.naturalWidth; // der Screenshot bleibt unbeschnitten
        linkLegen();
      });
    });

    /* Spiegelbild */
    const spiegel = gl.createTexture();
    const tiefe = gl.createRenderbuffer();
    const puffer = gl.createFramebuffer();
    let sb = 0;
    let sh = 0;
    function spiegelMass(b, h) {
      if (b === sb && h === sh) return;
      sb = b;
      sh = h;
      gl.bindTexture(gl.TEXTURE_2D, spiegel);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, b, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [n, w] of [["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"], ["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"]]) gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + n], gl[w]);
      gl.bindRenderbuffer(gl.RENDERBUFFER, tiefe);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, b, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, puffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, spiegel, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, tiefe);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    /* Anordnung: rechnet Bildschirmpunkte in den Raum um */
    let B = 1;
    let H = 1;
    let zeigerY = 0;
    hero.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") zeigerY = (e.clientY / H) * 2 - 1; });

    const zBei = (y) => (fokus * kamerahoehe) / ((y - horizont) * 2);
    const jePixel = (z) => (2 * z) / (fokus * H);
    const xBei = (px, z) => ((px / B) * 2 - 1) * (B / H) * z / fokus;

    // Surfer und Projekt teilen sich einen Platz, die Sonne steht dahinter
    const platz = { x: 0.5, y: 0.75 };
    const surfplatz = { x: 0, y: 0, hoch: 1 };
    const stand = { sonne: [0.6, 0.25] };

    function anordnen(b, h) {
      B = b;
      H = h;
      const schmal = B < 760;
      platz.x = schmal ? 0.5 : 0.645;
      platz.y = schmal ? (!einzeln ? 0.69 : einzeln.dataset.form ? 0.64 : 0.595) : 0.76;
      stand.sonne = schmal ? [0.6, 0.315] : [0.645, 0.285];
      surfplatz.x = platz.x * B;
      surfplatz.y = (schmal ? 0.62 : 0.72) * H;
      surfplatz.hoch = Math.min((schmal ? 0.4 : 0.55) * H, (schmal ? 0.95 : 0.5) * B);
      if (kurz) {
        platz.x = schmal ? 0.74 : 0.7;
        stand.sonne = schmal ? [0.74, 0.35] : [0.72, 0.32];
        surfplatz.x = platz.x * B;
        surfplatz.y = (schmal ? 0.62 : 0.8) * H;
        // Das Segel bleibt unter dem Menü
        const menue = hero.querySelector(".hero__menue");
        const unten = menue ? menue.getBoundingClientRect().bottom - hero.getBoundingClientRect().top : 84;
        surfplatz.hoch = Math.min((surfplatz.y - unten) / 1.13, 0.55 * H, 0.6 * B);
      }
      if (fern) {
        surfplatz.y = 0.5 * H;
        surfplatz.hoch = 0.13 * H;
      }
      projekte.forEach((p) => {
        if (p.foto) p.lang = Math.min((schmal ? 0.36 : 0.47) * H, (schmal ? 0.76 : 0.34) * B);
        else p.lang = p.tablet ? Math.min((schmal ? 0.94 : 0.53) * B, 0.96 * H) : Math.min((schmal ? (einzeln ? 0.38 : 0.42) : 0.5) * H, 1.05 * B);
      });
      linkLegen();
    }

    // Klickfläche genau über dem sichtbaren Teil des Bildschirms
    function linkLegen() {
      const p = projekte[soll];
      if (!p || !p.lang || !geraetLink) return;
      const [breit, hoch] = [p.lang * p.form.b, p.lang * p.form.h * 0.88];
      geraetLink.style.cssText = `left:${platz.x * B - breit / 2}px;top:${platz.y * H - hoch}px;width:${breit}px;height:${hoch}px`;
    }

    /* Ablauf */
    let ist = SURFER;
    let ziel = SURFER;
    let wandel = 1;

    nachWechsel = () => {
      linkLegen();
      neu();
    };
    zeige(SURFER);

    function aufwuehlen(staerke) {
      const z = zBei(platz.y);
      ring(xBei(platz.x * B, z), z, staerke);
    }

    function schritt(dt, sofort) {
      if (sofort) {
        if (einzeln) zeige(0);
        ist = ziel = soll;
        wandel = 1;
        return;
      }
      if (surfer.fertig()) seitWechsel += dt;
      const dauer = soll === SURFER ? DAUER_SURFER : DAUER;
      if (einzeln ? soll === SURFER && seitWechsel > dauer : wechselnd && seitWechsel > dauer && !gehalten && !liste.contains(document.activeElement)) {
        zeige(soll + 1 < projekte.length ? soll + 1 : SURFER);
      }
      if (wandel < 1) {
        const vorher = wandel;
        // Wartet schon das nächste, geht es schneller
        wandel = Math.min(1, wandel + (dt / VERWANDLUNG) * (soll === ziel ? 1 : 2.2));
        if (vorher < 0.45 && wandel >= 0.45) aufwuehlen(1.3);
        if (wandel === 1) ist = ziel;
      } else if (soll !== ist && surfer.fertig() && (soll === SURFER || projekte[soll].schirm)) {
        ziel = soll;
        wandel = 0;
        aufwuehlen(0.7);
      }
      hero.style.setProperty("--fortschritt", soll === SURFER || gehalten ? 1 : Math.min(seitWechsel / dauer, 1).toFixed(3));
    }

    const dreh = (gier, nick, roll) => {
      const [a, b, c, d, e, f] = [Math.cos(gier), Math.sin(gier), Math.cos(nick), Math.sin(nick), Math.cos(roll), Math.sin(roll)];
      // Ry * Rx * Rz, spaltenweise
      return [a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c];
    };

    // Lage eines Bildschirms im Raum
    function pose(p, s) {
      const z = zBei(platz.y);
      const g = z * 0.06;
      const x = xBei(platz.x * B, z);
      const kipp = Math.atan((welle(x + g, z) - welle(x - g, z)) / (2 * g));
      const nick = Math.atan((welle(x, z + g) - welle(x, z - g)) / (2 * g));
      const lang = p.lang * jePixel(z);
      const gier = (p.tablet ? -0.2 : 0.24) - s.blick * 0.22 + 0.04 * Math.sin(s.zeit * 0.5);
      const flaechePx = p.lang * p.form.b * p.lang * p.form.h;
      return {
        lang,
        dreh: dreh(gier, 0.08 + zeigerY * 0.05 + nick * 0.5, (p.tablet ? 0.035 : -0.05) - kipp * 0.4 + 0.02 * Math.sin(s.zeit * 0.7)),
        lage: [x, lang * p.form.h * (p.foto ? 0.45 : 0.38) + welle(x, z) * 0.8, z],
        mass: [lang * p.form.b, lang * p.form.h],
        punkt: 1.45 * Math.sqrt(flaechePx / surfer.zahl),
        bild: p.schirm,
      };
    }

    function maleGeraet(p, o, s, kraft, gespiegelt) {
      const u = geraet.u;
      gl.useProgram(geraet.p);
      gl.uniform1f(u.seite, B / H);
      gl.uniform1f(u.kamera, s.kamera);
      gl.uniform1f(u.spiegelnd, gespiegelt ? 1 : 0);
      gl.uniform1f(u.nacht, s.nacht);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniform1i(u.schirm, 0);
      gl.uniformMatrix3fv(u.dreh, false, o.dreh);
      gl.uniform3f(u.lage, ...o.lage);
      gl.uniform1f(u.groesse, o.lang);
      gl.uniform1f(u.radius, p.form.r);
      gl.uniform2f(u.mass, p.form.b, p.form.h);
      gl.uniform1f(u.blick, s.blick);
      gl.uniform1f(u.hell, p.foto ? 1 : 0);
      gl.bindTexture(gl.TEXTURE_2D, o.bild || leer);
      gl.bindVertexArray(flaeche);
      const LAGEN = 9;
      for (let i = LAGEN; i >= 0; i--) {
        gl.uniform1f(u.scheibe, i ? 1 : 0);
        gl.uniform1f(u.tiefe, (p.form.t * i) / LAGEN);
        gl.uniform1f(u.kraft, i ? kraft * kraft * kraft : kraft);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    }

    const weich = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };

    function male(s, gespiegelt) {
      if (H === 1) return; // noch nicht vermessen
      gl.activeTexture(gl.TEXTURE0);
      surfer.maleFerne(s, surfplatz, B, H, gespiegelt);
      if (wandel === 1 && ist === SURFER) {
        surfer.male(s, surfplatz, B, H, gespiegelt);
        return;
      }
      const a = ist === SURFER ? null : projekte[ist];
      const b = ziel === SURFER ? null : projekte[ziel];
      const pa = a && pose(a, s);
      const pb = b && pose(b, s);
      // Scharf ist der Bildschirm nur am Anfang und am Ende der Verwandlung
      const scharfA = a && wandel < 1 ? 1 - weich(0.02, 0.16, wandel) : 0;
      const scharfB = b ? weich(0.86, 1, wandel) : 0;
      if (wandel < 1) {
        surfer.male(s, surfplatz, B, H, gespiegelt, {
          von: a ? 1 : 0,
          nach: b ? 2 : 0,
          wandel,
          kraft: 1,
          schirme: [pa || pb, pb || pa],
        });
      }
      if (scharfA) maleGeraet(a, pa, s, scharfA, gespiegelt);
      if (scharfB) maleGeraet(b, pb, s, scharfB, gespiegelt);
    }

    hero.classList.add("mit-3d");

    return {
      spiegel,
      stand,
      anordnen,
      beiNeuem(f) { neu = f; },
      schritt,
      spiegeln(s, b, h) {
        spiegelMass(Math.max(1, Math.round(b / 2)), Math.max(1, Math.round(h / 2)));
        gl.bindFramebuffer(gl.FRAMEBUFFER, puffer);
        gl.viewport(0, 0, sb, sh);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        male(s, true);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      },
      male: (s) => male(s, false),
    };
  }

  window.Buehne = { drei };
})();
