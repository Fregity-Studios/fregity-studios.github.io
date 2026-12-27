const $ = id => document.getElementById(id);
const KEY = 'johnWedding';
const WEDDING = 1000000;

// name, love per second (0 = tap upgrade), starting price
const ITEMS = [
  ['👍 Buff Forearm (+1 per tap)', 0, 15],
  ['🥀 Dead Flowers', 5, 30],
  ['🎂 Tom Pearl Cake', 40, 300],
  ['🎧 DJ Peter', 150, 2500],
  ['🤵 Monster and Chocolate Milk', 500, 18000],
  ['🏰 Bouncy Castle Chapel', 3000, 120000]
];

const fresh = () => ({love:0, earned:0, lv:ITEMS.map(()=>0), rebirths:0, secret:false, done:false});
let S = fresh();
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY))); } catch(e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e) {} };

/* ---------- pictures ---------- */
const pic = (file, emoji, label) =>
  `<span class="pic"><b>${emoji}</b><img src="./images/${file}.png" alt="" onload="this.previousElementSibling.style.visibility='hidden'" onerror="this.remove()"><i>${label}</i></span>`;
const JOHN = () => pic('john','🧍','John');
const ADRIAN = () => pic('adrian','🕺','Adrian');
const LUIGI = () => pic('luigi','💃','Luigi');
const LONG = () => pic('john_longhair','💇','John (hair++)');



/* ---------- sounds ---------- */
let ac;
const files = {};
['tap','buy','secret','wedding','interrupt'].forEach(n => {
  const a = new Audio(`sounds/${n}.mp3`);
  a.oncanplaythrough = () => files[n] = a;
});
const BEEPS = {tap:[180], buy:[300,600], secret:[900,200,900,1400], wedding:[523,523,523,400,523,300], interrupt:[800,100,800,100,60]};
function sfx(n) {
  if (files[n]) { const a = files[n].cloneNode(); if (n === 'tap') { a.preservesPitch = a.webkitPreservesPitch = false; a.playbackRate = 0.85 + Math.random()*0.3; } a.play().catch(()=>{}); return; }
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    BEEPS[n].forEach((f,i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i*.11;
      o.type = 'square';
      o.frequency.value = f * (0.9 + Math.random()*.2); // out of tune on purpose
      g.gain.value = .06;
      o.connect(g).connect(ac.destination);
      o.start(t); o.stop(t+.1);
    });
  } catch(e) {}
}

/* ---------- game math ---------- */
const mult = () => 1 + S.rebirths;
const perSec = () => ITEMS.reduce((t,it,i) => t + it[1]*S.lv[i], 0) * mult();
const perTap = () => (1 + S.lv[0]) * mult() + perSec()*.03;
const price = i => Math.floor(ITEMS[i][2] * Math.pow(i ? 1.15 : 1.4, S.lv[i]));
const rebirthCost = () => 200000 * (S.rebirths+1);
const gain = n => { S.love += n; S.earned += n; };
const fmt = n => Math.floor(n).toLocaleString('en-US');

/* ---------- screen ---------- */
ITEMS.forEach((it,i) => {
  const b = document.createElement('button');
  b.onclick = () => {
    if (S.love < price(i)) return;
    S.love -= price(i); S.lv[i]++; sfx('buy'); draw(); save();
  };
  $('shop').appendChild(b);
});

function draw() {
  $('love').textContent = fmt(S.love);
  $('rate').textContent = `${fmt(perSec())}/sec, ${fmt(perTap())}/tap, x${mult()} rebirth bonus`;
  [...$('shop').children].forEach((b,i) => {
    b.textContent = `${ITEMS[i][0]} [${S.lv[i]}] costs ${fmt(price(i))}`;
    b.disabled = S.love < price(i);
  });
  $('wed').textContent = `💒 THE WEDDING (${fmt(WEDDING)})`;
  $('wed').disabled = S.love < WEDDING;
  $('rebirth').textContent = S.earned >= rebirthCost()
    ? `REBIRTH (next run is x${mult()+1})`
    : `Rebirth unlocks: ${fmt(S.earned)} / ${fmt(rebirthCost())}`;
  $('rebirth').disabled = S.earned < rebirthCost();
  $('gallery').classList.toggle('hide', !S.done);
}

$('tap').innerHTML = JOHN();
$('tap').onpointerdown = e => {
  const n = perTap();
  gain(n); sfx('tap'); draw();
  const f = document.createElement('div');
  f.className = 'float';
  f.textContent = '+' + fmt(n) + '❤';
  f.style.left = e.clientX + 'px';
  f.style.top = e.clientY - 30 + 'px';
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 700);
};

/* ---------- the secret ---------- */
const sec = document.createElement('button');
sec.id = 'secret';
sec.innerHTML = '<img src="images/john_sonic.png" alt="" onload="this.previousSibling.textContent=\'\'" onerror="this.remove()">';
sec.onclick = () => {
  S.secret = true; save(); sfx('secret'); sec.remove();
  show(`<h2>U FOUND JOHN SONIC</h2>${pic('john_sonic','🦔','gotta go wed')}<p>something is different about the wedding now...</p>`, [['ok??', close]]);
};
if (!S.secret) $('secretspot').appendChild(sec);

/* ---------- cutscenes ---------- */
function show(html, buttons) {
  const s = $('scene');
  s.innerHTML = html;
  s.classList.remove('hide','shake');
  s.scrollTop = 0;
  buttons.forEach(([text, fn]) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.disabled = true; // stops frantic tapping from skipping the story
    setTimeout(() => b.disabled = false, 800);
    b.onclick = fn;
    s.appendChild(b);
  });
}
function close() { $('scene').classList.add('hide'); }

function chooseEnding() {
  if (!S.secret) return mainEnding();
  show('<h2>THE BIG DAY</h2><p>pick an ending. you can watch both.</p>', [
    ['💍 Ending 1: the normal wedding', mainEnding],
    ['🚪 Ending 2: who is at the door??', secretEnding]
  ]);
}

function mainEnding() {
  sfx('wedding');
  show(`<h2>💒 THE WEDDING 💒</h2>${JOHN()}${ADRIAN()}<p>"do u take this guy?"<br>"ooh yes"<br>"help me"</p><h2>JOHN AND ADRIAN ARE MARRIED!!!</h2><p><br>THE END (main ending)</p>`,
    [['yay', after]]);
}

function secretEnding() {
  sfx('wedding');
  show(`<h2>💒 THE WEDDING 💒</h2>${JOHN()}${ADRIAN()}<p>"if anyone objects, speak now or forever goon alone"</p>`, [['...', () => {
    sfx('interrupt');
    show(`<h2>STOP THE WEDDING</h2>${LUIGI()}<p>Luigi kicks the door in. Adrian screams.</p>`, [['oh no', () => {
      sfx('secret');
      show(`<h2>HAIR TIME</h2>${LONG()}<p>John's hair grows 4 feet in 2 seconds. His penis vanishes.</p>`, [['wow', () => {
        sfx('wedding');
        show(`${LONG()}${LUIGI()}<h2>JOHN MARRIES LUIGI!!!</h2><p>Adrian eats the cake alone.<br>THE END (secret ending)</p>`, [['incredible', after]]);
      }]]);
    }]]);
    $('scene').classList.add('shake');
  }]]);
}

function after() {
  S.done = true; save(); draw();
  const list = [['keep playing', close]]; if (S.earned >= rebirthCost()) list.push(['Rebirth (start over stronger)', rebirth]);
  if (S.secret) list.unshift(['🎬 see the other ending', chooseEnding]);
  show('<h2>nice.</h2>' + (S.secret ? '' : '<p>psst... there is another ending. something is hiding at the very bottom of the shop.</p>'), list);
}

function rebirth() {
  S = Object.assign(fresh(), {rebirths:S.rebirths+1, secret:S.secret, done:S.done});
  save(); close(); draw(); sfx('secret'); scrollTo(0,0);
}

$('wed').onclick = () => {
  if (S.love < WEDDING) return;
  S.love -= WEDDING; S.done = true; save(); draw(); chooseEnding();
};
$('rebirth').onclick = () => { if (confirm('Rebirth? Love and upgrades reset.')) rebirth(); };
$('gallery').onclick = chooseEnding;
$('reset').onclick = () => {
  if (!confirm('Delete everything?')) return;
  S = fresh();
  save(); location.reload();
};

setInterval(() => { gain(perSec()/10); draw(); }, 100);
setInterval(save, 3000);
draw();
