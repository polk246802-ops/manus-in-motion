// 화면: 3D 무대, 카메라 연결, 동작 예시, 주동근 목록
{
  const $ = i => document.getElementById(i), stage = $('stage'), say = t => { $('state').textContent = t; }, warn = t => { $('msg').hidden = !t; $('msg').textContent = t || ''; };
  const ren = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true }); ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.outputEncoding = THREE.sRGBEncoding; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = .95;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .01, 10), orb = new THREE.OrbitControls(cam, $('gl')); orb.enableDamping = true; orb.enablePan = false; orb.minDistance = .25; orb.maxDistance = 1.8;
  { const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(ren), box = (c, i, p, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...z), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); b.position.set(...p); s.add(b); }; s.background = new THREE.Color('#15171a'); box('#fff3e2', 5, [3, 6, 5], [5, .2, 5]); box('#cfe2f5', 4.5, [-7, 2, -1], [.2, 6, 4]); box('#ffe6cc', 4, [7, 0, -3], [.2, 5, 3]); scene.environment = pm.fromScene(s, .04).texture; pm.dispose(); }
  const key = new THREE.DirectionalLight('#fff1de', 1.9); key.position.set(-2, 1.8, 1.7); scene.add(key); const rim = new THREE.DirectionalLight('#cfe4ff', 2.2); rim.position.set(2.2, .6, -1.4); scene.add(rim);
  const home = () => { cam.position.set(0, 0, stage.clientWidth < 600 ? 1.02 : .9); orb.target.set(0, 0, 0); orb.update(); };
  const size = () => { const w = stage.clientWidth, h = stage.clientHeight; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; const ro = new ResizeObserver(size); ro.observe(stage); size(); home(); $('reset').onclick = home;

  const tr = new Tracker($('video'), $('view2d')); let hand, layer = 'all', nvOn = { vessel: null, nerve: null }, view = 'follow', wrist = false, ref = null, demo = 0, live = false, seen = 0, said;
  const pick = (id, v) => [...$(id).children].forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $('layer').onclick = e => { const v = e.target.dataset.v; if (v) { pick('layer', layer = v); hand && hand.layer(v); nv(); } }; $('view').onclick = e => { const v = e.target.dataset.v; if (v) { pick('view', view = v); home(); } }; pick('layer', layer); pick('view', view);
  // 휴대폰의 '보기' 단추: 고르면 접혀서 모형을 가리지 않는다
  const fold = o => { $('tools').classList.toggle('open', o); $('more').setAttribute('aria-expanded', o); $('more').textContent = o ? '접기' : '보기: ' + $('layer').querySelector('.on').textContent; };
  $('more').onclick = () => fold(!$('tools').classList.contains('open')); for (const k of ['layer', 'view', 'wrist']) $(k).addEventListener('click', () => fold(false)); $('gl').addEventListener('pointerdown', () => fold(false));
  // 처음에는 근육만 보인다. 단추를 누르기 전까지는 투시에서 혈관·신경이, 신경 손상에서 신경이 저절로 켜진다
  const nvShown = k => nvOn[k] ?? (layer === 'glass' || (k === 'nerve' && !!lesion)), nv = () => { for (const k of ['vessel', 'nerve']) $(k).setAttribute('aria-pressed', nvShown(k)); hand && hand.show(nvShown('vessel'), nvShown('nerve')); tagT = -9; };
  for (const k of ['vessel', 'nerve']) $(k).onclick = () => { nvOn[k] = !nvShown(k); nv(); };
  $('wrist').onclick = () => { wrist = !wrist; ref = null; $('wrist').setAttribute('aria-pressed', wrist); if (live && wrist) say('지금 손 자세를 손목 중립으로 잡았습니다'); };
  $('demos').innerHTML = DEMOS.map((d, i) => `<button type="button" data-i="${i}">${d.n}</button>`).join(''); const mark = () => [...$('demos').children].forEach((b, i) => b.classList.toggle('on', !live && i === demo));
  let t0 = 0, auto = true; $('demos').onclick = e => { const i = e.target.dataset.i; if (i === undefined) return; held = false; if (live) off(); demo = +i; auto = false; t0 = clock; mark(); say(DEMOS[demo].n + ' 반복 중'); };

  // 카메라와 파일
  const go = async (start, label) => {
    warn(''); $('start').disabled = true;
    try { const s = start(); s.catch(() => { }); say('손 인식 모델을 불러오는 중'); await Promise.all([s, tr.load(p => say(`손 인식 모델을 불러오는 중 ${Math.round(p * 100)}%`))]); live = true; held = false; seen = 0; prev = null; ref = null; $('intro').hidden = true; $('view2d').hidden = false; $('stop').hidden = false; $('stop').textContent = label; $('swap').hidden = !(tr.s && label === '카메라 끄기' && matchMedia('(pointer:coarse)').matches); document.body.classList.toggle('live', true); mark(); say('손을 화면 안에 넣어 주세요'); }
    catch (e) { console.warn(e); off(); warn(e.name === 'NotAllowedError' ? '카메라 사용이 막혀 있습니다. 앱 안에서 열었다면 Safari나 Chrome에서 이 페이지를 열어 주세요. 브라우저라면 카메라 권한을 확인해 주세요. 사진·영상 파일은 지금도 열 수 있습니다.' : e.name === 'NotFoundError' ? '연결된 카메라가 없습니다. 사진·영상 파일은 열 수 있습니다.' : e.name === 'NotReadableError' ? '다른 프로그램이 카메라를 쓰고 있습니다. 그 프로그램을 끄고 다시 눌러 주세요.' : '손 인식을 시작하지 못했습니다. 새로고침한 뒤 다시 시도해 주세요. (' + (e.message || e.name || e) + ')'); }
    $('start').disabled = false;
  };
  const off = () => { tr.close(); live = false; prev = null; $('intro').hidden = false; $('view2d').hidden = true; $('stop').hidden = $('swap').hidden = true; document.body.classList.remove('live'); hand && (hand.flip.scale.x = 1); auto = true; t0 = clock; mark(); say('준비된 동작을 보여 주는 중'); };
  tr.onend = off; $('stop').onclick = () => { warn(''); off(); };
  $('start').onclick = () => navigator.mediaDevices?.getUserMedia ? go(() => tr.camera(face), '카메라 끄기') : warn('이 화면에서는 카메라를 쓸 수 없습니다. 사진·영상 파일은 열 수 있습니다.');
  let face = 'user'; $('swap').onclick = () => { face = face === 'user' ? 'environment' : 'user'; go(() => tr.camera(face), '카메라 끄기'); };
  $('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) go(() => tr.file(f), '파일 닫기'); };
  const pol = document.featurePolicy || document.permissionsPolicy; if (navigator.mediaDevices?.getDisplayMedia && window.top === window && (!pol || pol.allowsFeature('display-capture'))) { $('screen').hidden = false; $('screen').onclick = () => go(() => tr.screen(), '공유 멈추기'); }

  // 사용법 창: 처음 열면 뜨고, 끄기로 하면 이 브라우저에서는 단추로만 연다
  const pop = (d, h) => { d.showModal(); $(h).focus({ preventScroll: true }); d.scrollTop = 0; }; // 브라우저가 첫 단추로 내려가지 않고 제목부터 보이게
  const G = $('guide'), KEY = 'manus-guide-off'; let skip = false; try { skip = localStorage.getItem(KEY) === '1'; } catch (e) { }
  $('g-skip').checked = skip; $('g-skip').onchange = e => { try { e.target.checked ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch (x) { } };
  $('help').onclick = () => pop(G, 'g-t'); $('g-demo').onclick = () => G.close(); $('g-cam').onclick = () => { G.close(); $('start').click(); scrollTo(0, 0); }; G.onclick = e => { if (e.target === G) G.close(); }; if (!skip) pop(G, 'g-t');

  // 신경 손상 모드
  const NG = $('nerveguide'), look = az => { home(); const d = cam.position.z; cam.position.set(Math.sin(az * deg) * d, 0, Math.cos(az * deg) * d); orb.update(); };
  const show = n => { const i = DEMOS.findIndex(d => d.n === n); if (live) return; held = false; look(lesion.azs?.[n] ?? lesion.az); demo = i; auto = false; t0 = clock; mark(); say(`${lesion.s} 손상, ${n}`); [...$('l-see').children].forEach(b => b.classList.toggle('on', b.textContent === n)); };
  $('l-list').innerHTML = Object.entries(LESIONS).map(([k, l]) => `<button type="button" data-k="${k}"><b>${l.n}</b><span>${l.at}</span></button>`).join('');
  const hurt = k => {
    const was = lesion; lesion = LESIONS[k] || null; tagT = listT = -9; if (hand) hand.setLesion(lesion); nv(); $('l-open').textContent = lesion ? '손상: ' + lesion.s : '신경 손상'; $('l-open').classList.toggle('on', !!lesion); $('l-card').hidden = $('l-heal').hidden = !lesion; [...$('l-list').children].forEach(b => b.classList.toggle('on', b.dataset.k === k));
    if (!lesion) { if (was && !live) { pick('view', view = 'follow'); home(); auto = true; t0 = clock; say('준비된 동작을 보여 주는 중'); } return; }
    const dead = Object.keys(MUSCLES).filter(m => deadRays(lesion, m).some(x => x)).map(m => m === 'FDP' && !deadRays(lesion, m).every(x => x) ? `FDP (${lesion.dead.includes('ain') ? 'index, middle' : 'ring, little'})` : MUSCLES[m].name.replace(' (', ', ').replace(')', ''));
    $('l-name').textContent = lesion.n; $('l-sign').textContent = lesion.sign; $('l-dead').textContent = dead.join(' · '); const s = lesion.src; $('l-src').hidden = !s; if (s) { $('l-src').textContent = s[0]; $('l-src').href = s[1].startsWith('http') ? s[1] : 'https://doi.org/' + s[1]; }
    $('l-see').innerHTML = lesion.see.map(n => `<button type="button">${n}</button>`).join(''); if (!live) { pick('view', view = 'palm'); show(lesion.see[0]); }
  };
  $('l-open').onclick = () => pop(NG, 'l-t'); NG.onclick = e => { const b = e.target.closest('[data-k]'); if (b) { hurt(b.dataset.k); NG.close(); scrollTo(0, 0); } else if (e.target === NG) NG.close(); }; $('l-close').onclick = () => NG.close(); $('l-heal').onclick = $('l-heal2').onclick = () => { hurt(null); NG.close(); };
  $('l-see').onclick = e => { if (e.target.tagName !== 'BUTTON') return; if (live) off(); show(e.target.textContent); if (innerWidth < 821) scrollTo(0, 0); };

  // 자세 섞기와 각속도
  let lesion = null, lost = []; const flatP = p => [...p.f.flat(), ...p.t, p.tm, p.ti, p.wf || 0, p.wd || 0], build = (a, w) => ({ f: [0, 1, 2, 3].map(i => a.slice(i * 4, i * 4 + 4)), t: a.slice(16, 19), tm: a[19], ti: a[20], ...(w ? { wf: a[21], wd: a[22] } : {}) });
  const spread = [9, 1, -6, -15], demoPose = d => ({ f: d.f.map((x, i) => [...x, spread[i] * d.sp]), t: d.t, tm: d.tm, ti: d.ti, wf: d.wf, wd: d.wd }), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const qPalm = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1))), qDors = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI).multiply(qPalm), Q = qPalm.clone(), want = qPalm.clone();
  let held = false, clock = 0, prev = null, vel = null, cur = flatP(demoPose(REST)), tgt = cur, hasW = false, acts = {}, lit = {}, listT = 0, tagT = 0, shown = [];
  const wristOf = q => { // 기준 방향에서 본 손의 굽힘·편위
    if (!ref) ref = q.clone(); const y = new THREE.Vector3(1, 0, 0).applyQuaternion(ref.clone().invert().multiply(q)); return [Math.atan2(y.z, y.x) / deg, Math.asin(Math.max(-1, Math.min(1, y.y))) / deg]; };

  const lines = $('lines'), tags = $('tags'), tmp = new THREE.Vector3();
  function label() {
    const w = stage.clientWidth, h = stage.clientHeight, max = w < 600 ? 3 : 5; if (clock - tagT > .35) { tagT = clock; const on = Object.entries(acts).filter(([k, a]) => hand.meshes[k].visible && a[0] > (shown.includes(k) ? .3 : .45)).sort((a, b) => b[1][0] - a[1][0]).map(a => a[0]);
      const bare = layer === 'glass' || layer === 'bone', face = tmp.copy(hand.rest.frame.N).applyQuaternion(hand.root.quaternion).multiply(hand.flip.scale).dot(cam.position) > 0 ? 'palm' : 'dorsum', nv = bare ? Object.keys(VESSELS).filter(k => VESSELS[k].s === face && hand.nv[k].visible) : []; // 혈관·신경 이름은 근육이 비치거나 없을 때만
      const glow = Object.keys(lit).filter(k => hand.nv[k].visible && lit[k][0] > .4 && lit[k][1] < VESSELS[k].y); nv.sort((a, b) => glow.includes(b) - glow.includes(a)); nv.unshift(...glow.filter(k => !nv.includes(k)));
      const keep = bare && nv.length ? 1 : max - (glow.length && w >= 600 ? 1 : 0); shown = [...[...shown.filter(k => on.includes(k)), ...on.filter(k => !shown.includes(k))].slice(0, keep), ...nv.slice(0, bare ? (w < 600 ? 5 : 6) : 2)]; }
    const L = shown.map(k => { hand.anchor(k, tmp).project(cam); return { k, x: (tmp.x + 1) / 2 * w, y: (1 - tmp.y) / 2 * h }; }).filter(l => l.x > 0 && l.x < w && l.y > 0 && l.y < h); L.sort((a, b) => a.x - b.x); const half = Math.ceil(L.length / 2);
    while (tags.children.length < L.length) tags.append(document.createElement('span')); while (tags.children.length > L.length) tags.lastChild.remove(); let s = '';
    [L.slice(0, half), L.slice(half)].forEach((g, side) => { g.sort((a, b) => a.y - b.y); let y = side && w < 600 && live ? 30 + $('cam').offsetHeight : $('state').offsetParent.offsetTop + $('state').offsetParent.offsetHeight + 12; g.forEach((l, i) => { l.ty = Math.max(y, Math.min(l.y - 20, h - $('tools').offsetHeight - 58 - (g.length - 1 - i) * 36)); y = l.ty + 36; l.side = side; }); });
    L.forEach((l, i) => { const el = tags.children[i]; el.className = lit[l.k] ? 'n' : ''; const M = MUSCLES[l.k] || VESSELS[l.k], n = w < 600 ? M.t || l.k.replace(/-.*/, '') : M.tag || M.name; if (el.textContent !== n) el.textContent = n; const ew = el.offsetWidth, x = l.side ? w - ew - 18 : 18; el.style.transform = `translate(${x}px,${l.ty}px)`; s += `<line x1="${l.side ? x : x + ew}" y1="${l.ty + 14}" x2="${l.x}" y2="${l.y}"/><circle cx="${l.x}" cy="${l.y}" r="4"/>`; }); lines.innerHTML = s;
  }
  function list() {
    const on = Object.entries(acts).filter(a => a[1][0] > .3).sort((a, b) => b[1][0] - a[1][0]).slice(0, 12), ol = $('list'); $('none').hidden = on.length > 0;
    while (ol.children.length < on.length) { const li = document.createElement('li'); li.innerHTML = '<b></b><small></small><em></em><i></i>'; ol.append(li); } while (ol.children.length > on.length) ol.lastChild.remove();
    const L = $('lost'), h = lost.map(([k, w]) => `<li><b>${MUSCLES[k].name}</b><small>${w}</small></li>`).join(''); $('lostw').hidden = !h; if (L.innerHTML !== h) L.innerHTML = h;
    on.forEach(([k, a], i) => { const [b, s, em, bar] = ol.children[i].children, nt = supply(k, a[2]).filter(n => !lesion || !lesion.dead.includes(n)).map(n => NERVES[n].name).join(' + '); if (em.textContent !== nt) em.textContent = nt; if (b.textContent !== MUSCLES[k].name) b.textContent = MUSCLES[k].name; if (s.textContent !== a[1]) s.textContent = a[1]; bar.style.transform = `scaleX(${Math.min(1, a[0]).toFixed(2)})`; });
  }

  let then = performance.now();
  function frame(now, still) {
    const dt = Math.min(.1, Math.max(.001, (now - then) / 1000)); then = now; clock += dt;
    if (live) {
      let r; try { r = tr.tick(now); } catch (e) { console.warn(e); off(); warn('손 인식이 멈췄습니다. 다시 켜 주세요.'); }
      if (r) {
        const p = solve(r.P), q = p.frame.q; hasW = wrist; if (wrist) [p.wf, p.wd] = wristOf(q).map((x, i) => Math.max(i ? -40 : -75, Math.min(i ? 30 : 80, x))); const a = flatP(p), t = now / 1000;
        if (prev && t > prev.t) { const k = Math.min(1, (t - prev.t) * 10); vel = a.map((x, i) => { const o = vel ? vel[i] : 0; return o + ((x - prev.a[i]) / (t - prev.t) - o) * k; }); } else vel = null; prev = { a, t }; tgt = a;
        hand.flip.scale.x = r.right === tr.mirror ? 1 : -1; want.copy(q); if (!seen || said !== r.right) say(r.right ? '오른손을 따라 하는 중' : '왼손을 따라 하는 중'); said = r.right; seen = clock; window.__t.p = p;
      } else if (r === null) { vel = null; prev = null; if (!seen || clock - seen > .8) { say('손이 보이지 않습니다. 손 전체를 화면에 넣어 주세요'); seen = 0; } }
    } else {
      const T = 4.6, e = (clock - t0) % T, k = step(.3, 1.3, e) * (1 - step(3.4, 4.3, e)); if (auto && clock - t0 > T) { t0 = clock; demo = (demo + 1) % DEMOS.length; mark(); }
      const D = DEMOS[demo].p, a = mix(flatP(demoPose(REST)), flatP(demoPose(D)), k); hasW = true; vel = a.map((x, i) => (x - (cur[i] ?? x)) / dt); tgt = a; want.copy(qPalm);
    }
    cur = live ? mix(cur, tgt, 1 - Math.exp(-dt * 30)) : tgt; const p = build(cur, hasW); if (!live) p.lockArm = true; if (lesion) { if (!hasW) { p.wf = p.wd = 0; } p.lockArm = p.lockArm || !hasW; lesion.pose(p); }
    Q.slerp(view === 'palm' ? qPalm : view === 'dorsum' ? qDors : want, still ? 1 : 1 - Math.exp(-dt * 22)); hand.pose(p, Q); hand.flip.position.set(.055, 0, 0).applyQuaternion(Q); hand.flip.position.x *= hand.flip.scale.x; // 전완까지 화면에 들어오게
   
    const v = vel && !still ? build(vel, true) : build(cur.map(() => 0), true); acts = drive(build(tgt, hasW), v); lost = [];
    if (lesion) for (const k in acts) { const d = deadRays(lesion, k), a = acts[k]; if (!d.some(x => x) || a[0] <= .3) continue; const all4 = d.every(x => x), hit = a[2] ? a[2].map((x, i) => x * d[i]) : d.map(x => x * a[0]); if (Math.max(...hit) > .3) lost.push([k, a[2] ? a[1].split(':')[0] + ': ' + fingers(hit) : a[1]]); if (all4) delete acts[k]; else { const r = a[2].map((x, i) => x * (1 - d[i])); acts[k] = [Math.max(...r), a[1].split(':')[0] + ': ' + fingers(r), r]; } }
    const alive = n => !lesion || !lesion.dead.includes(n);
    for (const k in hand.meshes) hand.setAct(k, acts[k]?.[0] || 0, acts[k]?.[2], still ? 9 : dt);
    const veil = {}; for (const k in COVER) if (acts[k]?.[0] > .4 && hand.meshes[k].visible) for (const c of COVER[k]) if (!(acts[c]?.[0] > .3)) veil[c] = 1; for (const k in hand.meshes) hand.setFade(k, layer === 'glass' ? (acts[k]?.[0] > .4 ? .7 : 1) : veil[k] || 0, still ? 9 : dt);
    const nz = {}; for (const k in acts) if (acts[k][0] > .3) for (const n of supply(k, acts[k][2]).filter(alive)) for (const [m, c] of NERVES[n].on) { const o = nz[m] ||= [0, 9]; o[0] = Math.max(o[0], step(.3, .6, acts[k][0])); o[1] = Math.min(o[1], c); }
    lit = nz; for (const k in hand.nv) if (hand.nv[k].userData.over) hand.setNerve(k, nz[k]?.[0] || 0, nz[k]?.[1] ?? 0, still ? 9 : dt);
    if (clock - listT > .2) { listT = clock; list(); } orb.update(); ren.render(scene, cam); label();
  }
  const loop = now => { if (!held) frame(now); requestAnimationFrame(loop); };
  window.__t = { hold(i, s = 2.4) { held = auto = false; held = true; demo = i; mark(); t0 = clock - s; listT = tagT = -9; frame(then + 1, true); }, get acts() { return acts; }, get hand() { return hand; }, get lost() { return lost; }, hurt: k => hurt(k), orb, cam }; // 점검용: 한 자세에서 멈추기

  (async () => {
    const r = await fetch('data/hand-rig.json'); if (!r.ok) throw Error(r.status); const rd = r.body.getReader(), dec = new TextDecoder; let s = '', n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; s += dec.decode(value, { stream: true }); $('bar').value = n / 3128363 * 100; }
    hand = new Hand(JSON.parse(s)); scene.add(hand.flip); hand.setLesion(lesion); hand.layer(layer); nv(); $('load').hidden = true; mark(); requestAnimationFrame(loop);
  })().catch(e => { console.error(e); $('load').firstElementChild.textContent = '3D 모형을 불러오지 못했습니다. 새로고침해 주세요.'; });
}
