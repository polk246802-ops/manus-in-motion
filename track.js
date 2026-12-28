// 카메라·영상·사진·화면 → MediaPipe 21개 점 → 떨림을 줄인 자세
class Tracker {
  constructor(video, canvas) { this.v = video; this.c = canvas; this.x = canvas.getContext('2d'); this.mirror = false; this.on = false; this.last = -1; this.side = 0; this.stamp = 0; }
  async load(progress) {
    if (this.lm) return; const V = await import('./vendor/vision_bundle.mjs');
    const r = await fetch('vendor/hand_landmarker.task'); if (!r.ok) throw Error('model ' + r.status); const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; progress(n / 7819105); }
    const buf = new Uint8Array(n); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
    const base = new URL('vendor/', document.baseURI).href, files = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' };
    const make = d => V.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: buf.slice(), delegate: d }, runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: .5, minTrackingConfidence: .5 });
    try { this.lm = await make('GPU'); } catch (e) { console.warn(e); this.lm = await make('CPU'); }
  }
  async camera(face = 'user') { this.close(); await this.stream(await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, height: { ideal: 720 }, frameRate: { ideal: 30 }, facingMode: face }, audio: false }), face === 'user'); }
  async screen() { this.close(); await this.stream(await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false }), false); }
  async stream(s, mirror) { this.s = s; this.mirror = mirror; this.v.srcObject = s; s.getTracks()[0].onended = () => this.onend && this.onend(); await this.v.play(); this.begin(this.v); }
  async file(f) {
    this.close(); this.mirror = false; this.url = URL.createObjectURL(f);
    if (f.type.startsWith('image/')) { const i = new Image(); i.src = this.url; await i.decode(); this.begin(i); this.left = 12; } else { this.v.srcObject = null; this.v.src = this.url; this.v.loop = true; await this.v.play(); this.begin(this.v); }
  }
  begin(src) { this.src = src; this.on = true; this.last = -1; this.fil = null; this.side = 0; }
  close() { this.on = false; if (this.s) this.s.getTracks().forEach(t => { t.onended = null; t.stop(); }); this.s = null; this.v.pause(); this.v.srcObject = null; this.v.removeAttribute('src'); if (this.url) URL.revokeObjectURL(this.url); this.url = null; }
  // 새 화면이 있으면 {P:왼손 모양의 21점, right, frame}, 손이 없으면 null, 새 화면이 없으면 undefined
  tick(now) {
    if (!this.on || !this.lm) return; const s = this.src, img = s instanceof Image, w = img ? s.naturalWidth : s.videoWidth, h = img ? s.naturalHeight : s.videoHeight; if (!w) return;
    if (img) { if (this.left-- <= 0) return; } else { if (s.currentTime === this.last || s.readyState < 2) return; this.last = s.currentTime; }
    this.stamp = Math.max(this.stamp + 1, now); const r = this.lm.detectForVideo(s, this.stamp), c = this.c, x = this.x, k = Math.min(1, 720 / w); c.width = w * k; c.height = h * k;
    x.save(); if (this.mirror) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(s, 0, 0, c.width, c.height);
    const L = r.landmarks[0]; if (L) { x.lineWidth = Math.max(2, c.width / 220); x.strokeStyle = '#fff'; x.beginPath(); for (const [a, b] of LINKS) { x.moveTo(L[a].x * c.width, L[a].y * c.height); x.lineTo(L[b].x * c.width, L[b].y * c.height); } x.stroke(); x.fillStyle = '#ff5a2b'; for (const p of L) { x.beginPath(); x.arc(p.x * c.width, p.y * c.height, c.width / 130, 0, 7); x.fill(); } }
    x.restore(); if (!L) { this.fil = null; return null; }
    // 뒤집지 않은 원본 화면을 넣으면 이 판(0.10.21)의 좌우 표시는 실제 손과 같다 (left_hands, right_hands, 주먹 사진으로 확인)
    const H = r.handedness[0][0]; this.side = this.side * .85 + (H.categoryName === 'Right' ? 1 : -1) * H.score * .15; const right = this.side > 0, W = r.worldLandmarks[0], raw = new Float64Array(63);
    W.forEach((p, i) => { raw[i * 3] = right ? -p.x : p.x; raw[i * 3 + 1] = -p.y; raw[i * 3 + 2] = -p.z; }); if (this.was !== right) { this.fil = null; this.was = right; }
    const f = this.filter(raw, now / 1000); return { P: Array.from({ length: 21 }, (_, i) => new THREE.Vector3(f[i * 3], f[i * 3 + 1], f[i * 3 + 2])), right };
  }
  filter(z, t) { // one-euro: 멈추면 잔잔하게, 빠르면 바로 따라간다
    if (!this.fil) { this.fil = { x: z.slice(), d: new Float64Array(z.length), t }; return this.fil.x; } const f = this.fil, dt = Math.max(.001, t - f.t), al = c => 1 / (1 + 1 / (2 * Math.PI * c * dt)), ad = al(1); f.t = t;
    for (let i = 0; i < z.length; i++) { f.d[i] += ad * ((z[i] - f.x[i]) / dt - f.d[i]); f.x[i] += al(1.6 + 22 * Math.abs(f.d[i])) * (z[i] - f.x[i]); } return f.x;
  }
}
const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];
