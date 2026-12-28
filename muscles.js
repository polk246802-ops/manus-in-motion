// 근육 이름, 층, 그리고 자세 → 주동근 규칙. 각도는 도(°), 결과는 0~1 표시 세기(근활성 측정값 아님)
const F = ['', '', 'index', 'middle', 'ring', 'little'];
const MUSCLES = {
  FDS: { name: 'Flexor digitorum superficialis' }, FDP: { name: 'Flexor digitorum profundus', deep: 1 }, EDC: { name: 'Extensor digitorum' },
  EIP: { name: 'Extensor indicis', deep: 1 }, EDM: { name: 'Extensor digiti minimi' },
  FPL: { name: 'Flexor pollicis longus', deep: 1 }, EPL: { name: 'Extensor pollicis longus', deep: 1 }, EPB: { name: 'Extensor pollicis brevis', deep: 1 }, APL: { name: 'Abductor pollicis longus', deep: 1 },
  APB: { name: 'Abductor pollicis brevis', in: 1 }, OP: { name: 'Opponens pollicis', in: 1, deep: 1 }, 'FPB-s': { name: 'Flexor pollicis brevis (superficial head)', tag: 'FPB, superficial head', in: 1 }, 'FPB-d': { name: 'Flexor pollicis brevis (deep head)', tag: 'FPB, deep head', in: 1, deep: 1 },
  'AdP-o': { name: 'Adductor pollicis (oblique head)', tag: 'Adductor pollicis, oblique', in: 1, deep: 1 }, 'AdP-t': { name: 'Adductor pollicis (transverse head)', tag: 'Adductor pollicis, transverse', in: 1, deep: 1 },
  ADM: { name: 'Abductor digiti minimi', in: 1 }, FDMB: { name: 'Flexor digiti minimi brevis', in: 1 }, ODM: { name: 'Opponens digiti minimi', in: 1, deep: 1 },
  L1: { name: '1st lumbrical', in: 1, deep: 1 }, L2: { name: '2nd lumbrical', in: 1, deep: 1 }, L3: { name: '3rd lumbrical', in: 1, deep: 1 }, L4: { name: '4th lumbrical', in: 1, deep: 1 },
  DI1: { name: '1st dorsal interosseous', in: 1, deep: 1 }, DI2: { name: '2nd dorsal interosseous', in: 1, deep: 1 }, DI3: { name: '3rd dorsal interosseous', in: 1, deep: 1 }, DI4: { name: '4th dorsal interosseous', in: 1, deep: 1 }, PI3: { name: '3rd palmar interosseous', in: 1, deep: 1 },
  FCR: { name: 'Flexor carpi radialis' }, FCU: { name: 'Flexor carpi ulnaris' }, PL: { name: 'Palmaris longus' }, ECRL: { name: 'Extensor carpi radialis longus' }, ECRB: { name: 'Extensor carpi radialis brevis' }, ECU: { name: 'Extensor carpi ulnaris' },
  PT: { name: 'Pronator teres' }, PQ: { name: 'Pronator quadratus', deep: 1 }, SUP: { name: 'Supinator', deep: 1 }, BR: { name: 'Brachioradialis' }
};
// 혈관·신경 이름표. s: 보이는 쪽(palm, dorsum), y: 이름을 붙일 높이(모형 좌표 m, 작을수록 원위), t: 휴대폰용 짧은 이름
const VESSELS = {
  'median-n': { name: 'Median nerve', t: 'Median n.', s: 'palm', y: .935 }, 'ulnar-n': { name: 'Ulnar nerve', t: 'Ulnar n.', s: 'palm', y: .94 }, 'radial-a': { name: 'Radial artery', t: 'Radial a.', s: 'palm', y: .905 }, 'ulnar-a': { name: 'Ulnar artery', t: 'Ulnar a.', s: 'palm', y: .9 }, 'arch-a': { name: 'Superficial palmar arch', t: 'Palmar arch', s: 'palm', y: 0 }, ain: { name: 'Anterior interosseous nerve', t: 'AIN', s: 'palm', y: .955 },
  'sr-n': { name: 'Superficial radial nerve', t: 'Superficial radial n.', s: 'dorsum', y: .9 }, pin: { name: 'Posterior interosseous nerve', t: 'PIN', s: 'dorsum', y: .95 }, 'cephalic-v': { name: 'Cephalic vein', t: 'Cephalic v.', s: 'dorsum', y: .93 }, 'basilic-v': { name: 'Basilic vein', t: 'Basilic v.', s: 'dorsum', y: .92 }, 'dorsal-v': { name: 'Dorsal venous network', t: 'Dorsal veins', s: 'dorsum', y: 0 }
};
// 지배 신경. on: [신경 모형, 그 높이(m)보다 근위만 밝힘]. 근육으로 들어가는 가는 운동 가지는 원본에 없어 본줄기만 밝힌다
const NERVES = {
  med: { name: 'Median n.', on: [['median-n', .92]] }, rec: { name: 'Median n., recurrent branch', on: [['median-n', 0]] }, medh: { name: 'Median n.', on: [['median-n', 0]] }, ain: { name: 'Anterior interosseous n.', on: [['ain', 0], ['median-n', 1.09]] },
  uln: { name: 'Ulnar n.', on: [['ulnar-n', .92]] }, dul: { name: 'Ulnar n., deep branch', on: [['ulnar-n', 0]] }, rad: { name: 'Radial n.', on: [['pin', 1.08]] }, drn: { name: 'Radial n., deep branch', on: [['pin', 1.06]] }, pin: { name: 'Posterior interosseous n.', on: [['pin', .93]] }
};
const SUPPLY = { FDS: ['med'], FCR: ['med'], PL: ['med'], PT: ['med'], FPL: ['ain'], PQ: ['ain'], FCU: ['uln'], APB: ['rec'], OP: ['rec'], 'FPB-s': ['rec'], 'FPB-d': ['dul', 'rec'], L1: ['medh'], L2: ['medh'],
  EDC: ['pin'], EDM: ['pin'], EIP: ['pin'], ECU: ['pin'], EPL: ['pin'], EPB: ['pin'], APL: ['pin'], SUP: ['pin'], ECRB: ['drn'], ECRL: ['rad'], BR: ['rad'] };
for (const k of ['AdP-o', 'AdP-t', 'ADM', 'FDMB', 'ODM', 'L3', 'L4', 'DI1', 'DI2', 'DI3', 'DI4', 'PI3']) SUPPLY[k] = ['dul'];
// FDP 는 손가락에 따라 갈린다: 검지·중지 AIN, 약지·소지 ulnar
const supply = (k, ray) => k === 'FDP' ? [ray && Math.max(ray[0], ray[1]) > .3 && 'ain', ray && Math.max(ray[2], ray[3]) > .3 && 'uln'].filter(Boolean) : SUPPLY[k] || [];
// 깊은 근육을 덮는 근육. 덮인 쪽이 주동근이면 덮은 쪽을 비치게 한다
const VOLAR = ['PL', 'FCR', 'FCU', 'PT', 'BR'], DORSAL = ['EDC', 'EDM', 'ECU', 'ECRL', 'ECRB'];
const COVER = { FDS: VOLAR, FDP: [...VOLAR, 'FDS'], FPL: [...VOLAR, 'FDS'], EPL: DORSAL, EPB: DORSAL, APL: DORSAL, EIP: DORSAL, OP: ['APB', 'PL'], 'FPB-d': ['PL', 'FPB-s', 'APB'], 'AdP-o': ['PL', 'FDS', 'FDP', 'APB', 'FPB-s'], 'AdP-t': ['PL', 'FDS', 'FDP'], ODM: ['ADM', 'FDMB'], L1: ['PL'], L2: ['PL', 'FDS'], L3: ['PL', 'FDS'], L4: ['PL', 'FDS'] };
const step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const deg = Math.PI / 180;

// p: 자세 {f:[[mcp,pip,dip,abd]×4], t:[Y,N,R 방향], tm, ti, wf, wd}, v: 같은 모양의 각속도(°/s). abd 는 요측이 +
// 반환: 근육 → [세기, 작용, 손가락별 세기]
function drive(p, v) {
  const out = {}, put = (k, x, why, ray) => { if (!out[k] || x > out[k][0]) out[k] = [x, why, ray]; };
  const up = x => .75 * step(60, 260, x); // 움직이는 쪽
  const flat = p.f.map(f => 1 - step(25, 50, f[0]));
  const names = fingers;
  const fdp = p.f.map((f, i) => Math.max(step(28, 60, f[2]), step(20, 40, f[2]) * up(v.f[i][2])));
  const fds = p.f.map((f, i) => Math.max(step(50, 85, f[1]), step(30, 50, f[1]) * up(v.f[i][1])));
  const ext = p.f.map((f, i) => Math.max(step(12, -8, f[0]), up(-v.f[i][0]), .8 * up(-v.f[i][1])));
  const ipx = p.f.map((f, i) => (1 - step(18, 45, f[1])) * step(38, 65, f[0]));
  put('FDP', Math.max(...fdp), 'DIP flexion: ' + names(fdp), fdp); put('FDS', Math.max(...fds), 'PIP flexion: ' + names(fds), fds); put('EDC', Math.max(...ext), 'MCP extension: ' + names(ext), ext);
  put('EIP', ext[0], 'Index extension'); put('EDM', ext[3], 'Little finger extension');
  ipx.forEach((x, i) => put('L' + (i + 1), x, 'MCP flexion with IP extension: ' + F[i + 2]));
  put('DI1', .8 * ipx[0], 'MCP flexion with IP extension: index'); put('DI2', .8 * ipx[1], 'MCP flexion with IP extension: middle'); put('DI3', .8 * ipx[1], 'MCP flexion with IP extension: middle'); put('DI4', .8 * ipx[2], 'MCP flexion with IP extension: ring'); put('PI3', .8 * ipx[3], 'MCP flexion with IP extension: little');
  put('FDMB', step(40, 70, p.f[3][0]), 'Little finger MCP flexion');
  // 벌림·모음은 중지 기준. 이웃 손가락 사이 각으로 본다
  const g = [0, 1, 2].map(i => p.f[i][3] - p.f[i + 1][3]), gv = [0, 1, 2].map(i => v.f[i][3] - v.f[i + 1][3]), fl = i => Math.min(flat[i], flat[i + 1]);
  put('DI1', fl(0) * Math.max(step(10, 17, g[0]), up(gv[0] * 2)), 'Index abduction'); put('DI4', fl(1) * Math.max(step(9, 15, g[1]), up(gv[1] * 2)), 'Ring finger abduction');
  put('ADM', fl(2) * Math.max(step(11, 19, g[2]), up(gv[2] * 2)), 'Little finger abduction'); put('PI3', fl(2) * Math.max(step(5, -2, g[2]), up(-gv[2] * 2)), 'Little finger adduction');
  // 엄지: Y 원위, N 손바닥 쪽, R 요측
  const palmar = Math.asin(p.t[1]) / deg, radial = Math.atan2(p.t[2], p.t[0]) / deg, opp = step(30, 48, palmar) * step(32, 14, radial), ipE = 1 - step(15, 35, p.ti);
  put('FPL', Math.max(step(30, 60, p.ti), step(18, 35, p.ti) * up(v.ti)), 'Thumb IP flexion');
  const fpb = step(25, 48, p.tm); put('FPB-s', fpb, 'Thumb MCP flexion'); put('FPB-d', .85 * fpb, 'Thumb MCP flexion');
  put('APB', step(33, 50, palmar), 'Thumb palmar abduction'); put('OP', opp, 'Thumb opposition'); put('ODM', opp * step(35, 60, p.f[3][0]), 'Little finger opposition');
  const rad = step(37, 47, radial) * step(38, 25, palmar); put('APL', rad, 'Thumb radial abduction'); put('EPB', rad * (1 - step(25, 45, p.tm)), 'Thumb MCP extension'); put('EPL', rad * ipE, 'Thumb IP extension');
  const add = step(24, 14, radial) * step(36, 29, palmar); put('AdP-t', add, 'Thumb adduction'); put('AdP-o', add, 'Thumb adduction');
  if (p.wf !== undefined) {
    const fx = step(18, 45, p.wf), ex = step(18, 45, -p.wf), rd = step(9, 20, p.wd), ud = step(12, 28, -p.wd);
    put('FCR', Math.max(fx, .8 * rd), fx > rd ? 'Wrist flexion' : 'Radial deviation'); put('FCU', Math.max(fx, ud), fx > ud ? 'Wrist flexion' : 'Ulnar deviation'); put('PL', .8 * fx, 'Wrist flexion');
    put('ECRL', Math.max(ex, rd), ex > rd ? 'Wrist extension' : 'Radial deviation'); put('ECRB', ex, 'Wrist extension'); put('ECU', Math.max(ex, ud), ex > ud ? 'Wrist extension' : 'Ulnar deviation');
  }
  return out;
}

// 준비된 동작. f 는 [mcp,pip,dip], sp 는 벌림 정도, t 는 엄지 중수골 방향 [Y,N,R]
const REST = { f: [[22, 28, 12], [25, 30, 13], [28, 32, 14], [30, 32, 14]], sp: .5, t: [.78, .42, .46], tm: 15, ti: 15 };
const fingers = a => { const i = a.map((x, k) => [x, k]).filter(x => x[0] > .3).map(x => F[x[1] + 2]); return i.length === 4 ? 'all fingers' : i.join(', '); };
const all = (a, b, c) => [[a, b, c], [a, b, c], [a, b, c], [a, b, c]];
const DEMOS = [
  { n: 'Fist', p: { f: all(75, 95, 60), sp: .3, t: [.72, .62, .3], tm: 40, ti: 50 } },
  { n: 'Finger extension', p: { f: all(-12, 4, 2), sp: .5, t: [.7, .2, .68], tm: 5, ti: 0 } },
  { n: 'Hook fist', p: { f: all(8, 95, 60), sp: .3, t: [.8, .3, .52], tm: 15, ti: 10 } },
  { n: 'Intrinsic plus', p: { f: all(75, 6, 3), sp: .3, t: [.8, .4, .45], tm: 12, ti: 8 } },
  { n: 'Finger abduction', p: { f: all(16, 6, 3), sp: 2.1, t: [.7, .4, .58], tm: 8, ti: 5 } },
  { n: 'Thumb opposition', p: { f: [[20, 22, 10], [24, 26, 12], [36, 34, 16], [62, 42, 22]], sp: .3, t: [.66, .75, .02], tm: 38, ti: 28 } },
  { n: 'Thumb radial abduction', p: { f: all(60, 80, 45), sp: .3, t: [.42, .18, .89], tm: 2, ti: 0 } },
  { n: 'Index DIP and PIP flexion', p: { f: [[30, 80, 55], [15, 15, 8], [18, 16, 8], [20, 18, 8]], sp: .6, t: [.75, .45, .48], tm: 14, ti: 12 } },
  { n: 'OK pinch', p: { f: [[42, 62, 48], [24, 28, 14], [18, 22, 11], [14, 18, 10]], sp: .9, t: [.66, .72, .2], tm: 14, ti: 52 } },
  { n: 'Key pinch', p: { f: [[62, 78, 38], [68, 82, 40], [72, 84, 40], [74, 84, 40]], sp: .3, t: [.86, .47, .2], tm: 4, ti: 4 } },
  { n: 'Wrist flexion', p: { ...REST, wf: 60, wd: 0 } }, { n: 'Wrist extension', p: { ...REST, wf: -55, wd: 0 } }
];

// 신경 손상. dead: 끊긴 NERVES, grey: 회색으로 둘 신경 모형과 그 높이(m)보다 원위, see: 볼 동작, az: 보기 좋은 각도, pose: 마비된 손이 실제로 취하는 자세
// 완전 손상을 가정한 도식이며 각도는 모양을 보이려고 정한 값이지 측정값이 아니다
const lerp = (a, b, k) => a + (b - a) * k;
const claw = (p, pip, dip) => { [2, 3].forEach(i => { const f = p.f[i], x = step(35, 75, f[1]); f[0] = lerp(-25 + .35 * Math.max(0, f[0]), f[0], x); f[1] = lerp(pip, f[1], x); f[2] = lerp(dip, f[2], x); }); p.f.forEach((f, i) => f[3] = [3, 0, -3, -12][i]);
  const add = step(24, 14, Math.atan2(p.t[2], p.t[0]) / deg) * step(36, 29, Math.asin(p.t[1]) / deg); p.ti = Math.max(p.ti, 62 * add); };
const palmarMax = (p, a) => { const n = Math.min(p.t[1], Math.sin(a * deg)), k = Math.sqrt((1 - n * n) / Math.max(1e-6, p.t[0] ** 2 + p.t[2] ** 2)); p.t = [p.t[0] * k, n, p.t[2] * k]; };
const radialMax = (p, a) => { const h = Math.hypot(p.t[0], p.t[2]), r = Math.min(Math.atan2(p.t[2], p.t[0]), a * deg); p.t = [h * Math.cos(r), p.t[1], h * Math.sin(r)]; };
const dropFingers = p => { p.f.forEach((f, i) => f[0] = Math.max(f[0], 38 + i * 3)); radialMax(p, 24); p.tm = Math.max(p.tm, 22); p.ti = Math.max(p.ti, 24); };
const LESIONS = {
  medlow: { n: 'Median nerve, 손목', s: 'Median', at: '손목 (carpal tunnel 부위)', dead: ['rec', 'medh'], grey: { 'median-n': .86, mn: .845 }, see: ['Thumb opposition', 'OK pinch'], az: -25, sign: '엄지를 손바닥 앞으로 세우지 못해 opposition이 안 됩니다. 손가락을 굽히는 긴 근육은 살아 있어 주먹은 쥡니다.', pose: p => { palmarMax(p, 10); const h = Math.hypot(p.t[0], p.t[2]), a = Math.max(Math.atan2(p.t[2], p.t[0]), 24 * deg); p.t = [h * Math.cos(a), p.t[1], h * Math.sin(a)]; p.tm = Math.min(p.tm, 20); } },
  medhigh: { n: 'Median nerve, 팔꿈치', s: 'Median', at: '팔꿈치 또는 그 근위', dead: ['med', 'ain', 'rec', 'medh'], grey: { 'median-n': 9, mn: 9, ain: 9 }, see: ['Fist', 'Thumb opposition'], az: -30, sign: '주먹을 쥐면 검지는 MCP만 굽고(interossei) PIP·DIP는 펴진 채 남습니다. 엄지는 벌어지고 IP가 펴집니다. 중지는 ulnar 쪽 FDP에 이끌려 굽습니다. 교과서의 hand of benediction과 다르다는 보고를 따랐습니다.', src: ['Duraku 2022', '10.1097/GOX.0000000000004598'],
    pose: p => { palmarMax(p, 14); const x = step(40, 85, p.f[0][1]), r = p.t[0], h = Math.hypot(p.t[0], p.t[2]), a = lerp(Math.atan2(p.t[2], r), 46 * deg, x); p.t = [h * Math.cos(a), p.t[1], h * Math.sin(a)]; p.ti = Math.min(p.ti, 4); p.tm = Math.min(p.tm, 12); p.f[0][1] = Math.min(p.f[0][1], 14); p.f[0][2] = Math.min(p.f[0][2], 6); p.f[0][0] = Math.min(p.f[0][0], 58); p.f[1][1] = Math.min(p.f[1][1], 70); p.f[1][2] = Math.min(p.f[1][2], 40); if (p.wf > 15) p.wd = (p.wd || 0) - 16; } },
  ain: { n: 'Anterior interosseous nerve', s: 'AIN', at: '전완 근위부', dead: ['ain'], grey: { ain: 9 }, see: ['OK pinch', 'Index DIP and PIP flexion'], az: -82, sign: '엄지 IP와 검지 DIP를 굽히지 못해 OK 모양이 동그라미가 아니라 납작한 집기가 됩니다. 감각은 정상입니다.', src: ['StatPearls, AIN Syndrome', 'https://www.ncbi.nlm.nih.gov/books/NBK525956/'],
    pose: p => { p.ti = Math.min(p.ti, -4); p.f[0][2] = Math.min(p.f[0][2], -4); p.f[1][2] = Math.min(p.f[1][2], 22); } },
  ulnlow: { n: 'Ulnar nerve, 손목', s: 'Ulnar', at: '손목 (Guyon canal 부위)', dead: ['dul'], grey: { 'ulnar-n': .865, un: 9 }, see: ['Finger extension', 'Finger abduction', 'Key pinch'], az: 48, azs: { 'Key pinch': -82 }, sign: '손을 펴면 약지·소지가 MCP는 젖혀지고 PIP·DIP는 굽는 claw hand가 됩니다. 손가락을 벌리지 못하고, key pinch에서 엄지 IP가 굽습니다(Froment sign).', src: ['StatPearls, Claw Hand', 'https://www.ncbi.nlm.nih.gov/books/NBK507781/'], pose: p => claw(p, 60, 40) },
  ulnhigh: { n: 'Ulnar nerve, 팔꿈치', s: 'Ulnar', at: '팔꿈치 (cubital tunnel 부위)', dead: ['uln', 'dul'], grey: { 'ulnar-n': 9, un: 9, ud: 9 }, see: ['Finger extension', 'Fist', 'Key pinch'], az: 48, azs: { 'Key pinch': -82 }, sign: '약지·소지의 FDP까지 마비되어 DIP가 덜 굽으므로, 손목에서 다쳤을 때보다 claw가 약해 보입니다(ulnar paradox).', src: ['StatPearls, Claw Hand', 'https://www.ncbi.nlm.nih.gov/books/NBK507781/'],
    pose: p => { claw(p, 36, 8); [2, 3].forEach(i => p.f[i][2] = Math.min(p.f[i][2], 10)); if (p.wf > 15) p.wd = (p.wd || 0) + 12; } },
  radial: { n: 'Radial nerve, 상완', s: 'Radial', at: '상완 중간 (humerus shaft 부위)', dead: ['rad', 'drn', 'pin'], grey: { pin: 9, rn: 9, 'sr-n': 9 }, see: ['Wrist extension', 'Finger extension'], az: -72, sign: '손목과 MCP를 펴지 못해 wrist drop이 됩니다. IP는 interossei와 lumbricals로 펼 수 있습니다. 전완을 세우고 손이 아래로 떨어진 모습으로 그렸습니다.', src: ['StatPearls, Wrist Drop', 'https://www.ncbi.nlm.nih.gov/books/NBK532993/'],
    pose: p => { p.wf = Math.max(p.wf || 0, 58); dropFingers(p); } },
  pin: { n: 'Posterior interosseous nerve', s: 'PIN', at: '전완 근위부 (supinator 부위)', dead: ['pin'], grey: { pin: 1.06 }, see: ['Finger extension', 'Wrist extension'], az: -60, sign: '손가락과 엄지는 펴지 못하지만 ECRL이 살아 있어 손목은 요측으로 치우치며 펴집니다. 감각은 정상입니다.', src: ['J Hand Surg 2023', '10.1016/j.jhsa.2023.01.007'],
    pose: p => { dropFingers(p); if (p.wf < 0) p.wd = (p.wd || 0) + 22 * step(5, 40, -p.wf); } }
};
// 살아 있는 지배 신경이 하나도 없으면 마비. FDP 는 손가락별로 본다. 반환: 손가락 네 개의 마비 여부
const deadRays = (L, k) => { if (!L) return [0, 0, 0, 0]; const d = n => +L.dead.includes(n); if (k === 'FDP') return [d('ain'), d('ain'), d('uln'), d('uln')]; const s = SUPPLY[k] || [], x = +(s.length > 0 && s.every(n => L.dead.includes(n))); return [x, x, x, x]; };
