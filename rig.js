// 관절에 묶인 3D 손: 모형 읽기, 뼈대, 재질, 자세 적용
THREE.ColorManagement.legacyMode = false;
const un64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const vec = a => new THREE.Vector3(...a), dirOf = (a, b) => b.clone().sub(a).normalize();

// 손 좌표계: Y 원위, R 요측, N 손바닥 쪽 (왼손 기준). 모형과 카메라 손에 같은 식을 쓴다
function handFrame(w, m2, m3, m4, m5) {
  const Y = m2.clone().add(m3).add(m4).add(m5).multiplyScalar(.25).sub(w).normalize(), R = m2.clone().sub(m5); R.addScaledVector(Y, -R.dot(Y)).normalize();
  return { Y, R, N: Y.clone().cross(R), get q() { return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(this.Y, this.R, this.N)); }, in(d) { return [d.dot(this.Y), d.dot(this.N), d.dot(this.R)]; }, out([y, n, r]) { return new THREE.Vector3().addScaledVector(this.Y, y).addScaledVector(this.N, n).addScaledVector(this.R, r); } };
}
// 21개 점(왼손 모양) → 관절각
function solve(P) {
  const fr = handFrame(P[0], P[5], P[9], P[13], P[17]), ang = (a, b) => a.angleTo(b) / deg, seg = i => dirOf(P[i], P[i + 1]);
  const f = [5, 9, 13, 17].map(i => { const a = seg(i), b = seg(i + 1), c = seg(i + 2), [y, n, r] = fr.in(a); return [Math.atan2(n, y) / deg, ang(a, b), ang(b, c), Math.asin(Math.max(-1, Math.min(1, r))) / deg]; });
  for (const x of f) if (x[0] < -100) x[0] += 360;
  const a = seg(1), b = seg(2), c = seg(3);
  return { f, t: fr.in(a), tm: ang(a, b), ti: ang(b, c), frame: fr };
}

const NOISE = `float h31(vec3 p){p=fract(p*.3183+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function muscleMat() {
  const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .55, clearcoat: .28, clearcoatRoughness: .42, side: THREE.DoubleSide }), u = m.userData.u = { uAct: { value: new THREE.Vector4() }, uFade: { value: 0 }, uDead: { value: new THREE.Vector4() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fib;attribute float ten;attribute vec4 ray;uniform vec4 uAct,uDead;varying vec3 vF;varying float vT,vA,vD;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=fib;vT=ten;vD=dot(ray,uDead)/max(.001,dot(ray,vec4(1.)));vec4 ra=ray*uAct;vA=max(max(ra.x,ra.y),max(ra.z,ra.w));transformed+=objectNormal*vA*(1.-ten)*.0009;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;varying float vT,vA,vD;uniform float uFade;' + NOISE)
      .replace('#include <color_fragment>', `float st=vn(vec3(vF.xy*1500.,vF.z*40.))*.6+vn(vec3(vF.xy*600.,vF.z*18.))*.4;
        vec3 calm=mix(vec3(.115,.020,.021),vec3(.34,.078,.072),st),hot=mix(vec3(.85,.13,.01),vec3(1.,.42,.07),st);
        calm=mix(calm,mix(vec3(.05,.047,.05),vec3(.15,.14,.145),st),vD);
        vec3 tc=mix(vec3(.26,.29,.34),vec3(.50,.55,.62),st);
        diffuseColor.rgb=mix(mix(calm,hot,vA),mix(tc,vec3(1.,.56,.27),vA*.75),vT);`)
      .replace('#include <output_fragment>', 'float nv=clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.);outgoingLight+=vec3(1.,.2,.03)*vA*(.10+.5*pow(1.-nv,2.));\n#include <output_fragment>\ngl_FragColor.a=mix(1.,.05+.5*pow(1.-nv,2.4),uFade);');
  };
  m.customProgramCacheKey = () => 'muscle'; return m;
}

// 신경: 켜지면 cut 보다 근위 구간이 밝아진다. over 는 같은 신경을 근육 위로 비쳐 보이게 겹쳐 그리는 재질
function nerveMat(u, over) {
  const m = over ? new THREE.MeshBasicMaterial({ color: '#ffd91f', toneMapped: false, transparent: true, depthTest: false, depthWrite: false }) : new THREE.MeshPhysicalMaterial({ color: '#a08a3e', roughness: .42, clearcoat: .35, clearcoatRoughness: .4 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uN,uCut,uGrey;varying float vN,vG;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvG=1.-smoothstep(uGrey-.006,uGrey+.006,position.y);vN=uN*smoothstep(uCut-.012,uCut+.012,position.y)*(1.-vG);transformed+=objectNormal*vN*${over ? '.0006' : '.0006'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vN,vG;').replace('#include <color_fragment>', over ? '' : 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.095,.11),vG);').replace('#include <output_fragment>', over ? '#include <output_fragment>\ngl_FragColor.a=.8*vN;if(vN<.02)discard;' : 'outgoingLight+=vec3(1.,.72,.05)*vN*.9;\n#include <output_fragment>');
  }; m.customProgramCacheKey = () => over ? 'nerve-over' : 'nerve'; return m;
}

class Hand {
  constructor(data) {
    const J = this.J = {}; for (const k in data.joints) J[k] = vec(data.joints[k]);
    this.flip = new THREE.Group(); this.root = new THREE.Group(); this.flip.add(this.root);
    // 뼈대: 쉬는 자세의 회전은 모두 0, 축은 모형 좌표 그대로
    const B = this.bones = Array.from({ length: 17 }, () => new THREE.Bone()), at = [], link = (c, p, j) => { at[c] = j; B[p].add(B[c]); B[c].position.copy(j).sub(at[p]); };
    this.pivot = J.wrist.clone().lerp(J.mcp3, .75); at[0] = this.pivot; this.root.add(B[0]);
    link(1, 0, J.wrist); link(2, 1, J.cmc1); link(3, 2, J.mcp1); link(4, 3, J.ip1);
    for (let r = 2; r <= 5; r++) { const b = 5 + (r - 2) * 3; link(b, 1, J['mcp' + r]); link(b + 1, b, J['pip' + r]); link(b + 2, b + 1, J['dip' + r]); }
    this.root.updateMatrixWorld(true);
    const inv = at.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)); this.skel = new THREE.Skeleton(B, inv);
    // 모형 자신의 21개 점과 쉬는 각도
    const w = J.wrist.clone().add(new THREE.Vector3(-.002, .008, 0)), P = [w, J.cmc1, J.mcp1, J.ip1, J.tip1]; for (let r = 2; r <= 5; r++) P.push(J['mcp' + r], J['pip' + r], J['dip' + r], J['tip' + r]);
    this.rest = solve(P); this.restQ = this.rest.frame.q; const x = (a, b, c, d) => { const u = dirOf(P[a], P[b]), v = dirOf(P[b], P[c]), z = dirOf(P[c], P[d]); return u.cross(v).add(v.clone().cross(z)).normalize(); };
    this.dirs = [1, 5, 9, 13, 17].map(i => dirOf(P[i], P[i + 1])); this.ax = this.dirs.map((d, i) => i ? d.clone().cross(this.rest.frame.N).normalize() : x(1, 2, 3, 4)); // 손가락은 손바닥 쪽으로, 엄지는 모형이 굽은 면으로 굽힌다
    this.meshes = {}; this.nv = {}; const tube = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .35, clearcoatRoughness: .4 }), NV = { artery: tube('#c4141f'), vein: tube('#2b5fa8') };
    const boneMat = new THREE.MeshStandardMaterial({ color: '#b8986a', roughness: .62 }), ligMat = new THREE.MeshPhysicalMaterial({ color: '#d6d3cc', roughness: .66, clearcoat: .1, side: THREE.DoubleSide });
    for (const o of data.meshes) {
      const q = un64(o.p, Uint16Array), n = q.length / 3, V = new Float32Array(q.length); for (let i = 0; i < q.length; i++) V[i] = o.o[i % 3] + q[i] * o.s[i % 3];
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(V, 3)); g.setIndex(new THREE.BufferAttribute(un64(o.i, Uint16Array), 1)); g.computeVertexNormals();
      if (o.g === 'bone') { const m = new THREE.Mesh(g, boneMat), p = at[o.b]; g.translate(-p.x, -p.y, -p.z); B[o.b].add(m); m.frustumCulled = false; continue; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(un64(o.bi, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(un64(o.bw, Uint8Array), 4, true));
      if (o.g === 'ligament') { const m = new THREE.SkinnedMesh(g, ligMat); m.bind(this.skel, new THREE.Matrix4()); m.frustumCulled = false; this.root.add(m); continue; }
      if (NV[o.g] || o.g === 'nerve') { // 가는 가지가 화면에서 끊겨 보이지 않게 조금 굵게 한다
        const N = g.attributes.normal.array, fat = o.g !== 'nerve' ? .0002 : /-n|ain|pin/.test(o.n) ? .0005 : .0002; for (let i = 0; i < V.length; i++) V[i] += N[i] * fat; const u = { uN: { value: 0 }, uCut: { value: 0 }, uGrey: { value: -1 } }, m = new THREE.SkinnedMesh(g, NV[o.g] || nerveMat(u)); m.bind(this.skel, new THREE.Matrix4()); m.frustumCulled = false; let id = 0, best = 9; if (VESSELS[o.n]) for (let i = 0; i < n; i++) { const d = Math.abs(V[i * 3 + 1] - VESSELS[o.n].y); if (d < best) { best = d; id = i; } }
        m.userData = { nerve: o.g === 'nerve', anchor: id, u }; if (Object.values(NERVES).some(x => x.on.some(y => y[0] === o.n))) { const t = new THREE.SkinnedMesh(g, nerveMat(u, true)); t.bind(this.skel, new THREE.Matrix4()); t.frustumCulled = false; t.renderOrder = 9; t.visible = false; this.root.add(t); m.userData.over = t; } this.root.add(m); this.nv[o.n] = m; continue; }
      const T = un64(o.t, Uint8Array); g.setAttribute('ten', new THREE.BufferAttribute(T, 1, true));
      g.setAttribute('ray', o.r ? new THREE.BufferAttribute(un64(o.r, Uint8Array), 4, true) : new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4));
      const A = vec(o.a), U = new THREE.Vector3(1, .1, .2).cross(A).normalize(), W = A.clone().cross(U), Fb = new Float32Array(n * 3), p = new THREE.Vector3(), c = new THREE.Vector3(); let s = 0;
      for (let i = 0; i < n; i++) { p.fromArray(V, i * 3); Fb[i * 3] = p.dot(U); Fb[i * 3 + 1] = p.dot(W); Fb[i * 3 + 2] = p.dot(A); const k = 1 - T[i] / 255; c.addScaledVector(p, k); s += k; }
      g.setAttribute('fib', new THREE.BufferAttribute(Fb, 3)); c.multiplyScalar(1 / s); let best = 9, id = 0; for (let i = 0; i < n; i++) { const d = p.fromArray(V, i * 3).distanceTo(c); if (d < best) { best = d; id = i; } }
      const m = new THREE.SkinnedMesh(g, muscleMat()); m.bind(this.skel, new THREE.Matrix4()); m.frustumCulled = false; m.userData = { k: o.n, anchor: id, act: new Float32Array(4) }; this.root.add(m); this.meshes[o.n] = m;
    }
    this.q = new THREE.Quaternion();
  }
  // p: 관절각, Q: 손의 방향(화면 공간 손 좌표계)
  pose(p, Q) {
    const B = this.bones, rf = this.rest.frame, q = this.q, c = (x, a, b) => Math.min(b, Math.max(a, x)), D = new THREE.Vector3();
    p.f.forEach(([m, i, d, a], k) => {
      m = c(m, -35, 95); a = c(a, -30, 30) * (1 - .8 * step(35, 75, m)) + this.rest.f[k][3] * .8 * step(35, 75, m); const b = 5 + k * 3, x = Math.cos(a * deg);
      D.copy(rf.out([x * Math.cos(m * deg), x * Math.sin(m * deg), Math.sin(a * deg)])); B[b].quaternion.setFromUnitVectors(this.dirs[k + 1], D);
      B[b + 1].quaternion.setFromAxisAngle(this.ax[k + 1], (c(i, -5, 110) - this.rest.f[k][1]) * deg); B[b + 2].quaternion.setFromAxisAngle(this.ax[k + 1], (c(d, -8, 80) - this.rest.f[k][2]) * deg);
    });
    D.copy(rf.out(p.t)).normalize(); q.setFromUnitVectors(this.dirs[0], D); const an = 2 * Math.acos(Math.min(1, q.w)), mx = 55 * deg; B[2].quaternion.identity().slerp(q, an > mx ? mx / an : 1);
    B[3].quaternion.setFromAxisAngle(this.ax[0], (c(p.tm, -10, 65) - this.rest.tm) * deg); B[4].quaternion.setFromAxisAngle(this.ax[0], (c(p.ti, -15, 85) - this.rest.ti) * deg);
    // 손목: 굽힘·편위를 손 뼈에 주고, 전완은 반대로 돌려 손 방향을 유지한다
    const w = B[1].quaternion.identity(); if (p.wf !== undefined) w.setFromAxisAngle(rf.N, (p.wd || 0) * deg).premultiply(q.setFromAxisAngle(rf.R, -p.wf * deg));
    this.root.quaternion.copy(Q).multiply(q.copy(this.restQ).invert()); if (p.wf !== undefined && !p.lockArm) this.root.quaternion.multiply(q.copy(w).invert());
  }
  setAct(k, x, ray, dt) { const m = this.meshes[k]; if (!m) return; const a = m.userData.act, r = 1 - Math.exp(-dt * 9); for (let i = 0; i < 4; i++) a[i] += ((ray ? ray[i] : x) - a[i]) * r; m.material.userData.u.uAct.value.fromArray(a); }
  setFade(k, x, dt) { const m = this.meshes[k], M = m.material, u = M.userData.u.uFade; u.value += (x - u.value) * (1 - Math.exp(-dt * 6)); if (Math.abs(x - u.value) < .01) u.value = x; const t = u.value > 0; if (M.transparent !== t) { M.transparent = t; M.depthWrite = !t; M.needsUpdate = true; } }
  layer(v) { for (const k in this.meshes) { const M = MUSCLES[k]; this.meshes[k].visible = v === 'all' || v === 'glass' || (v === 'deep' && !!M.deep) || (v === 'intrinsic' && !!M.in); } }
  setLesion(L) { for (const k in this.meshes) this.meshes[k].material.userData.u.uDead.value.fromArray(deadRays(L, k)); for (const k in this.nv) if (this.nv[k].userData.nerve) this.nv[k].userData.u.uGrey.value = L?.grey[k] ?? -1; }
  setNerve(k, x, cut, dt) { const m = this.nv[k], { uN, uCut } = m.userData.u, r = 1 - Math.exp(-dt * 8); if (x) uCut.value = uN.value < .05 ? cut : uCut.value + (cut - uCut.value) * r; uN.value += (x - uN.value) * r; m.userData.over.visible = m.visible && uN.value > .02; }
  show(vessel, nerve) { for (const k in this.nv) { const m = this.nv[k]; m.visible = m.userData.nerve ? nerve : vessel; } }
  anchor(k, out) { const m = this.meshes[k] || this.nv[k], g = m.geometry.attributes, i = m.userData.anchor, p = new THREE.Vector3().fromBufferAttribute(g.position, i), t = new THREE.Vector3(); out.set(0, 0, 0); for (let j = 0; j < 4; j++) { const w = g.skinWeight.array[i * 4 + j] / 255, b = g.skinIndex.array[i * 4 + j]; if (w) out.addScaledVector(t.copy(p).applyMatrix4(this.skel.boneInverses[b]).applyMatrix4(this.bones[b].matrixWorld), w); } return out; }
}
