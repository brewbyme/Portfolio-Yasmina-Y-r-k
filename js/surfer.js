// Windsurfer aus Lichtpunkten: ein 3D-Modell aus rund 32.000 Punkten, gezeichnet
// im selben Raum wie das Meer (js/meer.js). Dieselben Punkte können sich in
// Gischt auflösen und zum Bildschirm eines Projekts zusammensetzen
// (gesteuert von js/buehne.js). Vor dem Mauszeiger weichen sie aus.
(function () {
  // Maße in Metern: Fahrt nach +x, Höhe y, Betrachter bei -z
  function modell() {
    const p = [];
    let saat = 7;
    const zufall = () => {
      saat = (saat * 16807) % 2147483647;
      return saat / 2147483647;
    };
    const streu = (w) => (zufall() + zufall() + zufall() - 1.5) * w;
    // Art: 0 Person und Material, 1 Mast und Latten, 1.5 Segelbahn (nachts farbig),
    // 2 Segel hell, 3 Gischt
    const punkt = (o, art, dicke = 1) => p.push(o[0], o[1], o[2], art, zufall(), dicke);
    const misch = (a, b, t) => a.map((w, i) => w + (b[i] - w) * t);

    /* Mast und Segel */
    const FUSS = [0.12, 0.12, 0];
    const mast = (t) => [FUSS[0] - 0.62 * t - 0.16 * t * t, FUSS[1] + 4.55 * t, -0.78 * t + 0.12 * t * t];
    const tiefe = (t) => (t < 0.3 ? 0.55 + (1.4 * (t - 0.05)) / 0.25 : 1.95 * (1 - 0.8 * Math.pow((t - 0.3) / 0.7, 1.55)));
    const segel = (t, s) => {
      const m = mast(t);
      const c = tiefe(t) * s;
      const bauch = 0.3 * Math.sin(Math.PI * Math.pow(s, 0.65)) * (1 - 0.45 * t);
      return [m[0] - c * 0.95, m[1] - c * 0.05, m[2] + c * 0.3 + bauch];
    };
    const farbe = (t, s) => (t > 0.72 || t < 0.2 || s < 0.09 || (t > 0.46 && t < 0.52) ? 1.5 : 2);
    for (let i = 0; i < 9500; ) {
      const t = 0.05 + 0.95 * zufall();
      if (zufall() * 1.95 > tiefe(t)) continue;
      const s = zufall();
      punkt(segel(t, s), farbe(t, s), 0.8);
      i++;
    }
    for (let i = 0; i < 2600; i++) {
      const t = 0.02 + 0.98 * zufall();
      const m = mast(t);
      punkt([m[0] + streu(0.05), m[1], m[2] + streu(0.05)], 1, 1.1);
    }
    for (let i = 0; i < 1500; i++) punkt(segel(0.05 + 0.95 * zufall(), 1 - Math.abs(streu(0.012))), 1, 1.05);
    for (let i = 0; i < 500; i++) punkt(segel(1, zufall()), 1);
    for (const t of [0.14, 0.27, 0.42, 0.57, 0.72, 0.87]) {
      for (let i = 0; i < 520; i++) punkt(segel(t + streu(0.003), zufall()), 1, 1);
    }

    /* Gabelbaum */
    const BAUM = 0.31;
    const baum = (s, seite) => {
      const o = segel(BAUM, s);
      return [o[0], o[1], o[2] + seite * 0.3 * Math.sin(Math.PI * s) - (seite < 0 ? 0.12 : 0)];
    };
    for (let i = 0; i < 1300; i++) punkt(baum(zufall(), i % 2 ? 1 : -1).map((w) => w + streu(0.018)), 0);

    /* Brett */
    for (let i = 0; i < 4600; i++) {
      const u = zufall() * 2 - 1;
      const breit = 0.31 * Math.pow(1 - Math.pow(Math.abs(u), 2.6), 0.55);
      const v = Math.sin(zufall() * Math.PI * 2);
      const rand = Math.sqrt(Math.max(0, 1 - v * v));
      const oben = zufall() < 0.7 ? 1 : -1;
      punkt([1.24 * u, 0.09 + oben * 0.055 * rand + 0.2 * Math.pow(Math.max(u, 0), 3.2), breit * v], u > 0.45 && u < 0.62 ? 1 : 2, 0.9);
    }

    /* Person: Kapseln mit verlaufender Dicke */
    const kapsel = (a, b, ra, rb, n, art = 0) => {
      const d = b.map((w, i) => w - a[i]);
      const l = Math.hypot(...d);
      const e = d.map((w) => w / l);
      const h = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const q = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
      const ql = Math.hypot(...q);
      const x = q.map((w) => w / ql);
      const y = [e[1] * x[2] - e[2] * x[1], e[2] * x[0] - e[0] * x[2], e[0] * x[1] - e[1] * x[0]];
      for (let i = 0; i < n; i++) {
        const t = zufall();
        const w = zufall() * Math.PI * 2;
        const r = (ra + (rb - ra) * t) * (1 + 0.14 * Math.sin(Math.PI * t));
        punkt(a.map((o, k) => o + d[k] * t + (x[k] * Math.cos(w) + y[k] * Math.sin(w)) * r), art, 0.95);
      }
    };
    const kugel = (m, r, n, art = 0) => {
      for (let i = 0; i < n; i++) {
        const y = zufall() * 2 - 1;
        const w = zufall() * Math.PI * 2;
        const q = Math.sqrt(1 - y * y);
        punkt([m[0] + r[0] * q * Math.cos(w), m[1] + r[1] * y, m[2] + r[2] * q * Math.sin(w)], art);
      }
    };
    const huefte = [-0.86, 0.86, -0.64];
    const brust = [-0.8, 1.33, -0.98];
    const beine = [[[-0.42, 0.2, -0.1], [-0.6, 0.56, -0.24], 0.1], [[-1.02, 0.2, -0.12], [-1.05, 0.53, -0.3], -0.1]];
    for (const [fuss, knie, x] of beine) {
      kapsel(fuss, knie, 0.05, 0.068, 700);
      kapsel(knie, [huefte[0] + x, huefte[1] - 0.02, huefte[2]], 0.07, 0.1, 800);
      kapsel([fuss[0] - 0.06, fuss[1] - 0.03, fuss[2] - 0.06], [fuss[0] + 0.05, fuss[1] - 0.03, fuss[2] + 0.13], 0.04, 0.032, 240);
    }
    for (let i = 0; i < 2600; i++) {
      const t = zufall();
      const w = zufall() * Math.PI * 2;
      const m = misch(huefte, brust, t);
      const b = 0.165 - 0.04 * Math.sin(Math.PI * Math.min(t * 1.5, 1)) + 0.05 * t;
      punkt([m[0] + b * Math.cos(w), m[1] + 0.06 * Math.sin(w), m[2] + 0.115 * Math.sin(w)], t > 0.35 && t < 0.42 ? 1 : 0, 0.95);
    }
    [[0.2, 0.24], [-0.2, 0.5]].forEach(([x, s]) => {
      const schulter = [brust[0] + x, brust[1] + 0.02, brust[2]];
      const hand = baum(s, -1);
      const ellbogen = misch(schulter, hand, 0.5);
      ellbogen[1] -= 0.08;
      kugel(schulter, [0.07, 0.07, 0.07], 200);
      kapsel(schulter, ellbogen, 0.056, 0.044, 420);
      kapsel(ellbogen, hand, 0.043, 0.032, 420);
      kugel(hand, [0.045, 0.045, 0.045], 130);
    });
    const kopf = [brust[0] + 0.05, brust[1] + 0.32, brust[2] - 0.05];
    kapsel([brust[0], brust[1] + 0.05, brust[2]], kopf, 0.055, 0.05, 260);
    kugel(kopf, [0.1, 0.125, 0.105], 850);
    // Haare wehen nach hinten
    for (let i = 0; i < 420; i++) {
      const t = zufall();
      punkt([kopf[0] - 0.06 - 0.32 * t, kopf[1] + 0.05 - 0.12 * t * t + streu(0.05 * (1.3 - t)), kopf[2] + streu(0.06)], 0, 0.9);
    }

    /* Gischt am Heck: Startwerte, bewegt wird sie im Shader */
    for (let i = 0; i < 3400; i++) punkt([zufall(), zufall(), zufall() * 2 - 1], 3, 0.7 + zufall() * 0.7);
    return new Float32Array(p);
  }

  // Jeder Punkt bekommt einen festen Platz auf dem Bildschirm. Unten bleibt
  // unten, damit die Wege beim Verwandeln fließen und sich nicht kreuzen.
  function mitFeld(daten) {
    const n = daten.length / 6;
    const wert = (i) => (daten[i * 6 + 3] > 2.5 ? daten[i * 6 + 1] * 1.2 : daten[i * 6 + 1]) + daten[i * 6 + 4] * 0.9;
    const punkte = Array.from({ length: n }, (_, i) => i).sort((a, b) => wert(a) - wert(b));
    const plaetze = Array.from({ length: n }, (_, i) => [(0.5 + i * 0.7548776662) % 1, (0.5 + i * 0.5698402910) % 1]).sort((a, b) => a[1] - b[1]);
    const aus = new Float32Array(n * 8);
    punkte.forEach((p, i) => {
      // Reihenfolge bleibt: erst das Segel, dann die Figur davor
      aus.set(daten.subarray(p * 6, p * 6 + 6), p * 8);
      aus.set(plaetze[i], p * 8 + 6);
    });
    return aus;
  }

  const SURFER = 0;
  const GISCHT = 3;
  const EINHEIT = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const KEIN = { dreh: EINHEIT, lage: [0, 0, 0], mass: [0, 0], punkt: 1 };

  function drei({ gl, horizont, fokus, kamerahoehe, welle }) {
    const VERTEX = `#version 300 es
      precision highp float;
      layout(location = 0) in vec3 ort;
      layout(location = 1) in vec3 art; // Art, Zufall, Dicke
      layout(location = 2) in vec2 feld; // Platz auf dem Bildschirm
      uniform float seite, kamera, spiegelnd, nacht, zeit, tempo, mass, punkt, wende, wandel, kraft;
      uniform int von, nach; // 0 Surfer, 1 und 2 Bildschirme, 3 Gischt
      uniform mat3 dreh; uniform vec3 lage; uniform vec2 zeiger;
      uniform mat3 gDreh[2]; uniform vec3 gLage[2]; uniform vec2 gMass[2]; uniform float gPunkt[2];
      uniform sampler2D schirm0, schirm1;
      out vec4 vFarbe; out float vHoehe;
      struct Form { vec3 ort; vec4 farbe; float punkt; };
      float zufall(float n) { return fract(sin(n) * 43758.5453); }

      Form surfer() {
        float w = art.y;
        vec3 p = ort;
        float alpha = 0.95;
        if (art.x > 2.5) {
          float t = fract(w * 7.0 + zeit * (0.55 + 0.5 * ort.y));
          float bug = step(0.8, ort.x);
          p = vec3(mix(-0.75, 0.35, bug) - t * (2.6 + 1.6 * ort.x) * mix(1.0, 0.5, bug),
            (0.18 + 0.75 * ort.y * ort.y) * 4.0 * t * (1.0 - t) * mix(1.0, 0.5, bug),
            ort.z * (0.12 + 0.75 * t));
          alpha = (1.0 - t) * 0.8 * tempo;
        } else {
          // Das Segel flattert leicht am Achterliek
          if (art.x > 0.5) p.z += 0.03 * sin(zeit * 5.0 + ort.y * 3.0 - ort.x * 4.0) * clamp(-ort.x, 0.0, 2.0) * step(0.4, ort.y);
          p += 0.006 * vec3(sin(zeit * 1.7 + w * 80.0), cos(zeit * 1.3 + w * 60.0), sin(zeit + w * 90.0));
        }
        p.z *= wende;
        vec3 tag = art.x < 0.5 ? vec3(0.02, 0.13, 0.14) : art.x < 1.5 ? vec3(0.03, 0.27, 0.29) : vec3(1.0);
        vec3 nachts = art.x < 0.5 ? vec3(0.60, 0.84, 0.83) : art.x < 1.6 ? vec3(1.0, 0.52, 0.39) : vec3(0.88, 1.0, 0.98);
        return Form(dreh * p * mass + lage, vec4(mix(tag, nachts, nacht), alpha), punkt * art.z * (0.7 + 0.55 * zufall(w * 17.0)));
      }
      Form schirm(int i) {
        vec3 p = vec3((feld - 0.5) * gMass[i], 0.0);
        vec2 uv = vec2(feld.x, 1.0 - feld.y);
        vec3 c = i == 0 ? textureLod(schirm0, uv, 1.5).rgb : textureLod(schirm1, uv, 1.5).rgb;
        return Form(gDreh[i] * p + gLage[i], vec4(c, 1.0), gPunkt[i]);
      }
      Form gischt() {
        float w = art.y;
        float hoch = zufall(w * 37.3);
        vec3 p = vec3((zufall(w * 91.7) + zufall(w * 23.9) - 1.0) * 2.7, 0.05 + 1.1 * hoch * hoch * hoch, (zufall(w * 53.1) * 2.0 - 1.0) * 0.9);
        p.y += 0.06 * sin(zeit * 2.0 + w * 70.0);
        return Form(lage + p * mass, vec4(mix(vec3(1.0), vec3(0.80, 0.96, 0.95), nacht), 0.55), punkt * (0.6 + 0.7 * zufall(w * 17.0)));
      }
      Form form(int i) {
        if (i == 0) return surfer();
        if (i == 3) return gischt();
        return schirm(i - 1);
      }
      void main() {
        Form f = form(nach);
        if (von != nach) {
          Form a = form(von);
          float w = art.y;
          // Oben beginnt es zu wehen, unten setzt sich das Neue zuerst zusammen
          float t = clamp(wandel * 1.5 - 0.3 * (1.0 - feld.y) * step(wandel, 0.999) - 0.2 * w, 0.0, 1.0);
          t = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
          Form g = gischt();
          vec3 weg = g.ort + vec3(sin(w * 40.0 + zeit), 0.35 * sin(w * 90.0), 0.0) * 0.25 * mass;
          vec3 p = mix(mix(a.ort, weg, t), mix(weg, f.ort, t), t);
          float mitte = 4.0 * t * (1.0 - t);
          vec4 c = mix(a.farbe, f.farbe, smoothstep(0.35, 0.75, t));
          c.rgb = mix(c.rgb, g.farbe.rgb, 0.55 * mitte);
          c.a = mix(c.a, g.farbe.a, 0.8 * mitte);
          f = Form(p, c, mix(mix(a.punkt, f.punkt, t), g.punkt, 0.8 * mitte));
        }
        vec3 welt = f.ort;
        vHoehe = welt.y;
        float y = mix(welt.y, -welt.y, spiegelnd);
        gl_Position = vec4(${fokus.toFixed(2)} * (welt.x - kamera) / seite,
          ${(1 - 2 * horizont).toFixed(3)} * welt.z + ${fokus.toFixed(2)} * (y - ${kamerahoehe.toFixed(1)}),
          welt.z - 4.0, welt.z);
        // Punkte weichen dem Zeiger aus
        vec2 fern = (gl_Position.xy / gl_Position.w - zeiger) * vec2(seite, 1.0);
        float nah = exp(-dot(fern, fern) * 60.0) * (1.0 - spiegelnd);
        gl_Position.xy += normalize(fern + 1e-4) * nah * (0.03 + 0.09 * art.y) / vec2(seite, 1.0) * gl_Position.w;
        gl_PointSize = max(f.punkt, 1.0);
        vFarbe = vec4(f.farbe.rgb, f.farbe.a * kraft);
      }`;
    const FRAGMENT = `#version 300 es
      precision highp float;
      in vec4 vFarbe; in float vHoehe;
      uniform float spiegelnd;
      out vec4 aus;
      void main() {
        if (spiegelnd > 0.5 && vHoehe < -0.1) discard;
        float a = smoothstep(0.5, 0.25, length(gl_PointCoord - 0.5)) * vFarbe.a;
        if (a < 0.03) discard;
        aus = vec4(vFarbe.rgb * a, a);
      }`;
    const programm = gl.createProgram();
    for (const [art, quelle] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const s = gl.createShader(art);
      gl.shaderSource(s, quelle);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn("Surfer:", gl.getShaderInfoLog(s));
        return null;
      }
      gl.attachShader(programm, s);
    }
    gl.linkProgram(programm);
    if (!gl.getProgramParameter(programm, gl.LINK_STATUS)) return null;
    const u = {};
    for (const n of ["seite", "kamera", "spiegelnd", "nacht", "zeit", "tempo", "mass", "punkt", "wende", "wandel", "kraft", "von", "nach", "dreh", "lage", "zeiger", "gDreh", "gLage", "gMass", "gPunkt", "schirm0", "schirm1"]) u[n] = gl.getUniformLocation(programm, n);

    // je Punkt: Ort (3), Art, Zufall, Dicke, Platz auf dem Bildschirm (2)
    function wolke(daten) {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, daten, gl.STATIC_DRAW);
      [[3, 0], [3, 12], [2, 24]].forEach(([n, ab], i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, ab);
      });
      gl.bindVertexArray(null);
      return { vao, zahl: daten.length / 8 };
    }
    const daten = mitFeld(modell());
    const figur = wolke(daten);
    // Für die Ferne genügt jeder vierte Punkt
    const klein = wolke(daten.filter((_, i) => Math.floor(i / 8) % 4 === 0));

    // Weiter draußen: Abstand als Vielfaches, Platz quer, Tempo, Fahrtrichtung
    const draussen = [
      { fern: 8, n: -0.62, tempo: 0.012, richtung: 1, phase: 41 },
      { fern: 4.6, n: 0.93, tempo: 0.018, richtung: -1, phase: 23 },
    ];

    // platz: x und y der Wasserlinie sowie Höhe in Bildpunkten, b und h: Fläche
    const masse = (platz, h) => {
      const z = (fokus * kamerahoehe) / ((platz.y / h - horizont) * 2);
      return { z, masz: (platz.hoch * 2 * z) / (fokus * h) / 4.7 };
    };

    function male(was, s, o, b, h, gespiegelt) {
      const { x, z, masz, richtung, phase, hoch } = o;
      const zeit = s.zeit + phase;
      const g = masz * 0.9;
      const nick = Math.atan((welle(x + g, z) - welle(x - g, z)) / (2 * g)) * 0.7;
      const kraengt = 0.05 * Math.sin(zeit * 0.9) * richtung;
      // Schräg von hinten gesehen, egal wo im Bild er fährt
      const gier = (1 - richtung) * Math.PI / 2 + 0.72 * richtung - Math.atan((x - s.kamera) / z) + 0.08 * Math.sin(zeit * 0.4) - s.blick * 0.35;
      const roll = nick * richtung + 0.05;
      const [cg, sg, cr, sr, ck, sk] = [Math.cos(gier), Math.sin(gier), Math.cos(roll), Math.sin(roll), Math.cos(kraengt), Math.sin(kraengt)];
      const schirme = o.schirme || [KEIN, KEIN];
      gl.useProgram(programm);
      gl.bindVertexArray(was.vao);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniform1f(u.seite, b / h);
      gl.uniform1f(u.kamera, s.kamera);
      gl.uniform1f(u.spiegelnd, gespiegelt ? 1 : 0);
      gl.uniform1f(u.nacht, s.nacht);
      gl.uniform1f(u.zeit, zeit % 1000);
      gl.uniform1f(u.tempo, 1);
      gl.uniform1f(u.mass, masz);
      gl.uniform1f(u.wende, richtung);
      gl.uniform1f(u.wandel, o.wandel);
      gl.uniform1f(u.kraft, o.kraft);
      gl.uniform1i(u.von, o.von);
      gl.uniform1i(u.nach, o.nach);
      const fein = s.dichte * (gespiegelt ? 0.75 : 1);
      gl.uniform1f(u.punkt, Math.max(1.1, hoch / 175) * fein);
      // Ry(gier) * Rz(roll) * Rx(krängung), spaltenweise
      gl.uniformMatrix3fv(u.dreh, false, [cg * cr, sr, sg * cr, -cg * sr * ck - sg * sk, cr * ck, -sg * sr * ck + cg * sk, cg * sr * sk - sg * ck, -cr * sk, sg * sr * sk + cg * ck]);
      gl.uniform3f(u.lage, x, welle(x, z) * 0.85 + 0.02 * masz, z);
      gl.uniform2f(u.zeiger, ...(s.zeiger || [9, 9]));
      gl.uniformMatrix3fv(u.gDreh, false, schirme.flatMap((g) => g.dreh));
      gl.uniform3fv(u.gLage, schirme.flatMap((g) => g.lage));
      gl.uniform2fv(u.gMass, schirme.flatMap((g) => g.mass));
      gl.uniform1fv(u.gPunkt, schirme.map((g) => g.punkt * fein));
      schirme.forEach((g, i) => {
        gl.uniform1i(u["schirm" + i], i + 1);
        gl.activeTexture(gl.TEXTURE1 + i);
        gl.bindTexture(gl.TEXTURE_2D, g.bild || leer);
      });
      gl.activeTexture(gl.TEXTURE0);
      gl.drawArrays(gl.POINTS, 0, was.zahl);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    }
    const leer = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, leer);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

    let form = 0; // Beim Laden entsteht der Surfer aus der Gischt

    return {
      zahl: figur.zahl,
      schritt(dt, sofort) {
        form = sofort ? 1 : Math.min(1, form + dt / 1.9);
        for (const d of draussen) {
          d.n += d.richtung * d.tempo * dt;
          if (Math.abs(d.n) > 1) d.n = -Math.sign(d.n);
        }
      },
      fertig: () => form === 1,
      maleFerne(s, platz, b, h, gespiegelt) {
        const { z, masz } = masse(platz, h);
        for (const d of draussen) {
          const weit = z * d.fern;
          male(klein, s, { x: d.n * ((b / h) * weit / fokus + 4), z: weit, masz, richtung: d.richtung, phase: d.phase, hoch: platz.hoch / d.fern, von: GISCHT, nach: SURFER, wandel: form, kraft: 0.9 }, b, h, gespiegelt);
        }
      },
      // o: von, nach, wandel, kraft und schirme, sonst steht der Surfer für sich
      male(s, platz, b, h, gespiegelt, o) {
        const { z, masz } = masse(platz, h);
        const richtung = s.wind < 0 ? -1 : 1;
        // mittig um Rumpf und Segel
        const x = ((platz.x / b) * 2 - 1) * (b / h) * z / fokus + masz * (0.65 * richtung + 0.2 * Math.sin(s.zeit * 0.35));
        male(figur, s, { x, z, masz, richtung, phase: 0, hoch: platz.hoch, von: GISCHT, nach: SURFER, wandel: form, kraft: 1, ...o }, b, h, gespiegelt);
      },
    };
  }

  window.Surfer = { drei };
})();
