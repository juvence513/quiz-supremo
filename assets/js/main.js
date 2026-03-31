// ============================================================
// QUIZ SUPREMO v4 — main.js
// ============================================================

// ─── PWA ───────────────────────────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .then(r => console.log('[SW] OK:', r.scope))
      .catch(e => console.warn('[SW] Failed:', e));
  });
}

const IS_STANDALONE = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  if (IS_STANDALONE) return;
  deferredInstallPrompt = e;
  if (!localStorage.getItem('qs_install_dismissed'))
    setTimeout(showInstallBanner, 3000);
  const s = document.getElementById('home-install-section');
  if (s) s.style.display = 'block';
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  hideInstallBanner();
  const s = document.getElementById('home-install-section');
  if (s) s.style.display = 'none';
  showToast('Aplicação instalada!');
});
function showInstallBanner() { document.getElementById('install-banner')?.classList.remove('hidden'); }
function hideInstallBanner() { document.getElementById('install-banner')?.classList.add('hidden'); }
function dismissInstallBanner() { hideInstallBanner(); localStorage.setItem('qs_install_dismissed','1'); }
function showInstallModal(p) { const m=document.getElementById('install-modal'); m?.classList.add('show'); switchInstallTab(p||'android'); }
function closeInstallModal() { document.getElementById('install-modal')?.classList.remove('show'); }
function switchInstallTab(t) {
  document.getElementById('tab-android').classList.toggle('active', t==='android');
  document.getElementById('tab-ios').classList.toggle('active', t==='ios');
  document.getElementById('install-android').style.display = t==='android'?'block':'none';
  document.getElementById('install-ios').style.display     = t==='ios'?'block':'none';
}
function triggerAndroidInstall() {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.then(r => {
      if (r.outcome==='accepted') { closeInstallModal(); hideInstallBanner(); }
      deferredInstallPrompt = null;
    });
  } else {
    document.getElementById('android-install-btn').style.display='none';
    document.getElementById('android-install-note').style.display='block';
  }
}

// ─── AUDIO ─────────────────────────────────────────────────
const TRACKS = {
  menu:       {id:'audio-menu',         loop:true },
  game:       {id:'audio-game',         loop:true },
  winExc:     {id:'audio-win-exc',      loop:false},
  winAns:     {id:'audio-win-ans',      loop:false},
  loseAns:    {id:'audio-lose-ans',     loop:false},
  levelPas:   {id:'audio-level-pas',    loop:false},
  levelNotPas:{id:'audio-level-pasnot', loop:false},
};
let currentTrackKey = null;
let musicVolume = 0.35;
let musicEnabled = true, sfxEnabled = true, clickSoundEnabled = true;

function getAudioEl(k) { return document.getElementById(TRACKS[k]?.id||''); }
function stopAllMusic() {
  Object.keys(TRACKS).forEach(k => { const e=getAudioEl(k); if(e){e.pause();e.currentTime=0;} });
}
function playMusic(k, vol) {
  if (!musicEnabled) return;
  const t=TRACKS[k]; if(!t) return;
  const e=getAudioEl(k); if(!e) return;
  if (currentTrackKey===k && !e.paused) return;
  stopAllMusic();
  currentTrackKey=k;
  e.loop=t.loop; e.volume=vol!==undefined?vol:musicVolume; e.currentTime=0;
  const p=e.play(); if(p) p.catch(()=>{queuedTrack=k;});
}
function playOneShot(k) {
  if (!sfxEnabled) return;
  const e=getAudioEl(k); if(!e) return;
  const bg=currentTrackKey?getAudioEl(currentTrackKey):null;
  if(bg&&!bg.paused) bg.volume=musicVolume*0.25;
  e.volume=musicVolume; e.currentTime=0;
  e.play().catch(()=>{});
  e.onended=()=>{ e.onended=null; if(bg&&!bg.paused) bg.volume=musicVolume; };
}

const AudioCtxClass = window.AudioContext||window.webkitAudioContext;
let audioCtx = null;
function playClickSound() {
  if (!clickSoundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new AudioCtxClass();
    const o=audioCtx.createOscillator(), g=audioCtx.createGain();
    o.connect(g); g.connect(audioCtx.destination);
    o.type='sine'; o.frequency.setValueAtTime(600,audioCtx.currentTime);
    o.frequency.exponentialRampToValueAtTime(400,audioCtx.currentTime+0.06);
    g.gain.setValueAtTime(0.06,audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+0.08);
    o.start(audioCtx.currentTime); o.stop(audioCtx.currentTime+0.1);
  } catch(e){}
}
function attachClickSounds() {
  document.addEventListener('click', e => {
    const el=e.target.closest('button,.category-card:not(.locked),.challenge-mode-card,.shop-item,.ranking-item,.conq-item');
    if (el && !el.disabled) playClickSound();
  });
}
let queuedTrack=null;
function unlockAudio() { if(queuedTrack){playMusic(queuedTrack);queuedTrack=null;} document.removeEventListener('click',unlockAudio); document.removeEventListener('touchstart',unlockAudio); }
document.addEventListener('click',unlockAudio);
document.addEventListener('touchstart',unlockAudio);

// ─── CONSTANTS ──────────────────────────────────────────────
const LEVELS = [
  {level:1,minXP:0,    maxXP:1000},  {level:2,minXP:1001,  maxXP:3500},
  {level:3,minXP:3501, maxXP:7500},  {level:4,minXP:7501,  maxXP:13000},
  {level:5,minXP:13001,maxXP:20000}, {level:6,minXP:20001, maxXP:28000},
  {level:7,minXP:28001,maxXP:37000}, {level:8,minXP:37001, maxXP:47000},
  {level:9,minXP:47001,maxXP:58000}, {level:10,minXP:58001,maxXP:70000},
];
const COMBO_MSGS = {3:'Boa sequência!',5:'Incrível!',8:'Fantástico!',10:'LENDÁRIO!',15:'INVENCÍVEL!'};
const AVATARS = Array.from({length:8},(_,i)=>`assets/images/avatars/avatar_${String(i+1).padStart(2,'0')}.jpg`);
const REWARDS = {
  bronze:  {name:'Bronze',  img:'assets/images/rewards/prize_bronze.png',  xp:150,  coins:30},
  silver:  {name:'Prata',   img:'assets/images/rewards/prize_silver.png',  xp:350,  coins:60},
  gold:    {name:'Ouro',    img:'assets/images/rewards/prize_gold.png',    xp:700,  coins:120},
  diamond: {name:'Diamante',img:'assets/images/rewards/prize_diamond.png', xp:1500, coins:250},
  daily:   {name:'Diário',  img:'assets/images/rewards/prize_daily.png',   xp:200,  coins:40},
  weekly:  {name:'Semanal', img:'assets/images/rewards/prize_weekly.png',  xp:1000, coins:200},
  streak:  {name:'Streak',  img:'assets/images/rewards/prize_streak.png',  xp:500,  coins:100},
};

// Challenge mode configs
const CHALLENGE_CONFIGS = {
  relampago:    {name:'Relâmpago',    time:8,  lifelines:false, xpMulti:2,   coinsMulti:2,   topClass:'q-top--relampago'},
  sobrevivencia:{name:'Sobrevivência',time:15, lifelines:true,  xpMulti:3,   coinsMulti:3,   topClass:'q-top--sobrev',   lives:1},
  comboRush:    {name:'Combo Rush',   time:15, lifelines:false, xpMulti:2.5, coinsMulti:2.5, topClass:'q-top--combo',    comboTime:true},
};

// Shop items
const SHOP_ITEMS = [
  // Protections
  {id:'shield',       cat:'protections', name:'Escudo de Streak',   desc:'Protege a sequência se falhares 1 dia.',         price:30,  img:'assets/images/shop/shop_shield.png',      icon:'shield',       type:'consumable', max:3},
  {id:'lifeline_pack',cat:'protections', name:'Pack de Lifelines',  desc:'Adiciona 1 lifeline de cada tipo ao próximo jogo.',price:20, img:'assets/images/shop/shop_lifeline.png',    icon:'lifeline',     type:'consumable', max:5},
  {id:'unlock_cat',   cat:'protections', name:'Acesso Antecipado',  desc:'Desbloqueia uma categoria 1 nível antes.',        price:100, img:'assets/images/shop/shop_unlock.png',      icon:'unlock',       type:'consumable', max:3},
  // Boosts
  {id:'xp_boost',     cat:'boosts',      name:'XP Boost x2',        desc:'Duplica o XP ganho nos próximos 3 jogos.',        price:50,  img:'assets/images/shop/shop_boost.png',       icon:'boost',        type:'boost',      max:3},
  // Visual
  {id:'frame_gold',   cat:'visual',      name:'Moldura Ouro',       desc:'Moldura dourada para o teu avatar.',              price:60,  img:'assets/images/shop/shop_frame_gold.png',  icon:'frame',        type:'frame',      frameId:'gold'},
  {id:'frame_neon',   cat:'visual',      name:'Moldura Neon',       desc:'Moldura neon para o teu avatar.',                 price:80,  img:'assets/images/shop/shop_frame_neon.png',  icon:'frame',        type:'frame',      frameId:'neon'},
  {id:'frame_fire',   cat:'visual',      name:'Moldura Fogo',       desc:'Moldura de fogo para o teu avatar.',              price:80,  img:'assets/images/shop/shop_frame_fire.png',  icon:'frame',        type:'frame',      frameId:'fire'},
];

// Badges definition
const BADGES_DEF = [
  {id:'first_win',   name:'Primeira Vitória',   desc:'Completa o primeiro jogo',                 img:'assets/images/badges/badge_first.png',    cond:(g)=>g.totalGames>=1},
  {id:'streak3',     name:'3 Dias Seguidos',     desc:'3 dias de jogo consecutivos',              img:'assets/images/badges/badge_streak3.png',   cond:(g)=>g.bestStreak>=3},
  {id:'streak7',     name:'Semana de Fogo',      desc:'7 dias de jogo consecutivos',              img:'assets/images/badges/badge_streak7.png',   cond:(g)=>g.bestStreak>=7},
  {id:'streak30',    name:'Mês de Elite',        desc:'30 dias de jogo consecutivos',             img:'assets/images/badges/badge_streak30.png',  cond:(g)=>g.bestStreak>=30},
  {id:'perfect',     name:'Jogo Perfeito',       desc:'100% numa partida',                        img:'assets/images/badges/badge_perfect.png',   cond:(g)=>g.perfectGames>=1},
  {id:'perfect5',    name:'5 Perfeitos',         desc:'5 jogos com 100%',                         img:'assets/images/badges/badge_perfect5.png',  cond:(g)=>g.perfectGames>=5},
  {id:'combo10',     name:'Combo x10',           desc:'Combo de 10 numa partida',                 img:'assets/images/badges/badge_combo10.png',   cond:(g)=>g.bestCombo>=10},
  {id:'combo15',     name:'Lendário',            desc:'Combo de 15 numa partida',                 img:'assets/images/badges/badge_combo15.png',   cond:(g)=>g.bestCombo>=15},
  {id:'speed',       name:'Velocista',           desc:'5 respostas em menos de 3s',               img:'assets/images/badges/badge_speed.png',     cond:(g)=>g.totalFastAnswers>=5},
  {id:'survivor',    name:'Sobrevivente',        desc:'Completa o modo Sobrevivência',            img:'assets/images/badges/badge_survivor.png',  cond:(g)=>(g.challengeWins?.sobrevivencia||0)>=1},
  {id:'lightning',   name:'Relâmpago',           desc:'Completa o modo Relâmpago com 80%+',       img:'assets/images/badges/badge_lightning.png', cond:(g)=>(g.challengeWins?.relampago||0)>=1},
  {id:'scholar50',   name:'Estudioso',           desc:'500 perguntas respondidas corretamente',   img:'assets/images/badges/badge_scholar.png',   cond:(g)=>g.totalCorrect>=500},
  {id:'games25',     name:'Veterano',            desc:'25 partidas completadas',                  img:'assets/images/badges/badge_veteran.png',   cond:(g)=>g.totalGames>=25},
  {id:'coins100',    name:'Colecionador',        desc:'Acumula 100 coins',                        img:'assets/images/badges/badge_coins.png',     cond:(g)=>g.totalCoinsEarned>=100},
];

// Daily/Weekly task templates
const DAILY_TEMPLATES = [
  {id:'d_games',   title:'Jogador Ativo',  desc:'Complete {n} partidas hoje',           type:'games',    targets:[2,3,5],   reward:'bronze'},
  {id:'d_correct', title:'Mira Certeira',  desc:'Acerte {n} questões hoje',             type:'correct',  targets:[8,15,25], reward:'silver'},
  {id:'d_combo',   title:'Combo Master',   desc:'Alcance um combo de {n}',              type:'combo',    targets:[3,5,8],   reward:'silver'},
  {id:'d_fast',    title:'Velocista',      desc:'Responda {n} questões em menos de 3s', type:'fast',     targets:[3,5,8],   reward:'bronze'},
  {id:'d_perfect', title:'Sem Erros',      desc:'Termine {n} jogo(s) com 100%',         type:'perfect',  targets:[1,2,3],   reward:'gold'},
  {id:'d_cats',    title:'Explorador',     desc:'Joga em {n} categorias diferentes',    type:'categories',targets:[2,3,4], reward:'bronze'},
];
const WEEKLY_TEMPLATES = [
  {id:'w_marathon',title:'Maratonista',  desc:'Complete {n} partidas esta semana',  type:'games',    targets:[10,15,20],  reward:'gold'},
  {id:'w_scholar', title:'Estudioso',   desc:'Acerte {n} questões esta semana',     type:'correct',  targets:[50,75,100], reward:'diamond'},
  {id:'w_king',    title:'Rei do Combo',desc:'Alcance combo de {n} numa partida',   type:'combo',    targets:[5,8,10],    reward:'gold'},
  {id:'w_legend',  title:'Lendário',    desc:'Obtém 100% em {n} partidas',          type:'perfect',  targets:[1,3,5],     reward:'diamond'},
  {id:'w_explore', title:'Aventureiro', desc:'Joga em todas as {n} categorias',     type:'categories',targets:[4,5,6],   reward:'weekly'},
];

// Key mapping: category.id → question key in data.json
const KEY_MAP = {1:'matematica',2:'portugues',3:'historia',4:'ciencias',5:'geografia',6:'filosofia',7:'programacao'};
const KEY_MAP_DESAFIO = {1:'mat_desafio',2:'port_desafio',3:'hist_desafio',4:'cien_desafio',5:'geo_desafio',6:'fil_desafio',7:'prog_desafio'};

// ─── STATE ──────────────────────────────────────────────────
let gameData      = null;
let gameState     = {};
let settings      = {sound:true,music:true,clickSound:true,musicVolume:0.35};
let quizData      = null;
let challengesData= null;
let pendingChallengeMode = null; // 'relampago' | 'sobrevivencia' | 'comboRush'
let currentShopItem = null;
let currentConqFilter = 'daily';

// ─── STORAGE ────────────────────────────────────────────────
const storage = {
  save(k,v){ try{localStorage.setItem(k,JSON.stringify(v));}catch(e){} },
  load(k,d){ try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;} },
  del(k)   { try{localStorage.removeItem(k);}catch(e){} },
};

// ─── DATES ──────────────────────────────────────────────────
function getTodayKey(){ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function getWeekKey(){  const d=new Date(),s=new Date(d.getFullYear(),0,1); return `${d.getFullYear()}-W${Math.floor((d-s)/(7*86400000))}`; }

// ─── INIT ────────────────────────────────────────────────────
async function init() {
  settings = storage.load('quiz_settings',{sound:true,music:true,clickSound:true,musicVolume:0.35});
  musicEnabled   = settings.music      !==false;
  sfxEnabled     = settings.sound      !==false;
  clickSoundEnabled = settings.clickSound!==false;
  musicVolume    = settings.musicVolume ?? 0.35;

  document.getElementById('volume-label').textContent = Math.round(musicVolume*100)+'%';
  document.getElementById('music-volume').value = Math.round(musicVolume*100);
  updateSettingsUI();
  attachClickSounds();

  if (IS_STANDALONE) {
    const s=document.getElementById('home-install-section');
    if(s) s.style.display='none';
    hideInstallBanner();
  }

  try {
    const r = await fetch('assets/data/data.json');
    if (!r.ok) throw new Error(r.status);
    quizData = await r.json();
  } catch(e) {
    console.warn('[QS] Using embedded data');
    quizData = getEmbeddedData();
  }

  gameData = storage.load('quiz_gamedata', null);
  if (!gameData) { showSplashForNewUser(); return; }

  // Migrate old data
  if (!gameData.coins) gameData.coins = 0;
  if (!gameData.totalCoinsEarned) gameData.totalCoinsEarned = 0;
  if (!gameData.perfectGames) gameData.perfectGames = 0;
  if (!gameData.bestCombo) gameData.bestCombo = 0;
  if (!gameData.totalFastAnswers) gameData.totalFastAnswers = 0;
  if (!gameData.badges) gameData.badges = [];
  if (!gameData.challengeWins) gameData.challengeWins = {};
  if (!gameData.lifelineStock) gameData.lifelineStock = {fiftyFifty:3,skip:3,help:3};
  if (!gameData.boosts) gameData.boosts = {xpBoostGames:0,shieldActive:false};
  if (!gameData.shop) gameData.shop = {purchased:[]};
  storage.save('quiz_gamedata',gameData);

  initChallenges();
  updateHomeUI();
  showScreen('screen-home', true);
  playMusic('menu');
}

// ─── SPLASH ──────────────────────────────────────────────────
function showSplashForNewUser() {
  document.querySelectorAll('.screen.active').forEach(s=>s.classList.remove('active'));
  document.getElementById('screen-splash').classList.add('active');
}
function startFromSplash() {
  playClickSound();
  if (!gameData) {
    setTimeout(()=>{
      document.getElementById('screen-splash').classList.remove('active');
      document.getElementById('screen-home').classList.add('active');
      document.getElementById('name-modal').classList.add('show');
    },300);
  } else {
    showScreen('screen-home',true);
    playMusic('menu');
  }
}

// ─── PLAYER SETUP ────────────────────────────────────────────
function saveName() {
  const name = document.getElementById('name-input').value.trim();
  if (!name) { showToast('Escreve o teu nome!'); return; }
  gameData = {
    playerName:name, totalXP:0, level:1,
    coins:0, totalCoinsEarned:0,
    bestStreak:0, currentStreak:0, totalGames:0, totalCorrect:0,
    perfectGames:0, bestCombo:0, totalFastAnswers:0,
    globalRanking:generateDummyRanking(), gameHistory:[],
    profile:{avatar:null,customAvatar:null,frameId:null},
    lifelineStock:{fiftyFifty:3,skip:3,help:3},
    boosts:{xpBoostGames:0,shieldActive:false},
    badges:[], challengeWins:{},
    shop:{purchased:[]},
  };
  storage.save('quiz_gamedata',gameData);
  document.getElementById('name-modal').classList.remove('show');
  initChallenges();
  updateHomeUI();
  showToast('Bem-vindo, '+name+'!');
  playMusic('menu');
}
function showEditNameModal() { playClickSound(); const m=document.getElementById('edit-name-modal'); document.getElementById('edit-name-input').value=gameData?.playerName||''; m.classList.add('show'); setTimeout(()=>document.getElementById('edit-name-input').focus(),300); }
function closeEditNameModal() { playClickSound(); document.getElementById('edit-name-modal').classList.remove('show'); }
function saveEditedName() {
  const n=document.getElementById('edit-name-input').value.trim();
  if (!n) { showToast('Nome inválido!'); return; }
  gameData.playerName=n;
  storage.save('quiz_gamedata',gameData);
  updateHomeUI(); updateSettingsUI(); closeEditNameModal();
  showToast('Nome alterado!');
}
function generateDummyRanking() {
  const names=['Beatriz','Rafael','Camila','Lucas','Fernanda','Pedro','Juliana','Carlos'];
  return names.map(n=>({name:n,xp:Math.floor(Math.random()*8000+2000),level:Math.floor(Math.random()*5+1)})).sort((a,b)=>b.xp-a.xp);
}

// ─── LEVEL SYSTEM ────────────────────────────────────────────
function getLevelInfo(xp) {
  let level=1,minXP=0,maxXP=1000;
  for(const l of LEVELS){ if(xp>=l.minXP){level=l.level;minXP=l.minXP;maxXP=l.maxXP;} }
  if(xp>LEVELS[LEVELS.length-1].maxXP){
    const ex=xp-LEVELS[LEVELS.length-1].minXP,el=Math.floor(ex/10000);
    level=LEVELS[LEVELS.length-1].level+el; minXP=LEVELS[LEVELS.length-1].minXP+el*10000; maxXP=minXP+10000;
  }
  return {level,minXP,maxXP,progress:Math.min(100,((xp-minXP)/(maxXP-minXP))*100),xpToNext:maxXP-xp};
}
function addXP(amount) {
  const prev=getLevelInfo(gameData.totalXP);
  gameData.totalXP+=amount;
  const next=getLevelInfo(gameData.totalXP);
  gameData.level=next.level;
  return {levelUp:next.level>prev.level,newLevel:next.level};
}
function addCoins(amount) {
  gameData.coins=(gameData.coins||0)+amount;
  gameData.totalCoinsEarned=(gameData.totalCoinsEarned||0)+amount;
}

// ─── HOME UI ─────────────────────────────────────────────────
function updateHomeUI() {
  if (!gameData) return;
  const info=getLevelInfo(gameData.totalXP);
  document.getElementById('home-player-name').textContent = gameData.playerName;
  document.getElementById('home-level-badge').textContent = 'Nv '+info.level;
  document.getElementById('home-xp').textContent = gameData.totalXP.toLocaleString();
  document.getElementById('home-xp-bar').style.width = info.progress+'%';
  document.getElementById('home-coins').textContent = (gameData.coins||0).toLocaleString();
  setAvatarEl(document.getElementById('home-avatar-img'));
  setFrameEl(document.getElementById('home-avatar-frame'));
}

// ─── SCREEN NAVIGATION ───────────────────────────────────────
function showScreen(id, instant) {
  const cur = document.querySelector('.screen.active');
  if (cur && cur.id!==id) {
    cur.classList.remove('active');
    if (!instant) { cur.classList.add('exit-left'); setTimeout(()=>cur.classList.remove('exit-left'),300); }
  }
  setTimeout(()=>{
    const target=document.getElementById(id);
    if (!target) return;
    target.classList.add('active');
    if (id==='screen-home')         { updateHomeUI(); playMusic('menu'); }
    if (id==='screen-categories')   { renderCategories(); playMusic('menu'); }
    if (id==='screen-challenge-categories') renderChallengeCategories();
    if (id==='screen-challenges')   playMusic('menu');
    if (id==='screen-ranking')      { renderRanking(); playMusic('menu'); }
    if (id==='screen-conquistas')   { renderConquistas(); playMusic('menu'); }
    if (id==='screen-shop')         { renderShop(); playMusic('menu'); }
    if (id==='screen-settings')     { updateHomeUI(); updateSettingsUI(); playMusic('menu'); }
  }, instant?0:80);
}

// ─── CATEGORIES ──────────────────────────────────────────────
function renderCategories() {
  if (!quizData) return;
  const info=getLevelInfo(gameData.totalXP);
  document.getElementById('cat-player-level-badge').textContent='Nv '+info.level;
  const grid=document.getElementById('categories-grid');
  grid.innerHTML='';
  quizData.categories.forEach(cat=>{
    const unlocked=info.level>=cat.levelRequired;
    grid.appendChild(buildCategoryCard(cat,unlocked,()=>startGame(cat,'normal')));
  });
}
function renderChallengeCategories() {
  if (!quizData||!pendingChallengeMode) return;
  const cfg=CHALLENGE_CONFIGS[pendingChallengeMode];
  document.getElementById('challenge-cat-title').textContent=cfg.name;
  document.getElementById('challenge-cat-subtitle').textContent='Escolhe a categoria para '+cfg.name;
  const info=getLevelInfo(gameData.totalXP);
  const grid=document.getElementById('challenge-categories-grid');
  grid.innerHTML='';
  quizData.categories.forEach(cat=>{
    const unlocked=info.level>=cat.levelRequired;
    grid.appendChild(buildCategoryCard(cat,unlocked,()=>startGame(cat,pendingChallengeMode),true));
  });
}
function buildCategoryCard(cat,unlocked,onClick,dark) {
  const card=document.createElement('div');
  card.className='category-card'+(unlocked?'':' locked');
  const stars=Array.from({length:3},(_,i)=>`<div class="cat-star ${i<cat.difficulty?'filled':'empty'}"></div>`).join('');
  const right=unlocked
    ?`<div class="cat-unlock-badge" style="background:${cat.color}22"><svg viewBox="0 0 24 24" style="stroke:${cat.color};fill:none;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round"><polyline points="9 18 15 12 9 6"/></svg></div>`
    :`<div class="cat-lock-icon"><svg viewBox="0 0 24 24" style="stroke:var(--text-muted);fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></div><div class="cat-level-req">Nv ${cat.levelRequired}</div>`;
  card.innerHTML=`
    <div class="cat-icon-wrap" style="background:${cat.color}18">${cat.icon}</div>
    <div class="cat-info">
      <div class="cat-name">${cat.name}</div>
      <div class="cat-desc">${cat.description}</div>
      <div class="cat-meta"><div class="cat-stars">${stars}</div></div>
    </div>
    <div class="cat-right">${right}</div>`;
  card.onclick = unlocked ? onClick : ()=>showToast(`Desbloqueado no Nível ${cat.levelRequired}`);
  return card;
}

// ─── CHALLENGE MODE SELECT ────────────────────────────────────
function selectChallengeMode(mode) {
  pendingChallengeMode = mode;
  showScreen('screen-challenge-categories');
}

// ─── GAME START ──────────────────────────────────────────────
function startGame(category, mode) {
  const m = mode || 'normal';
  const cfg = CHALLENGE_CONFIGS[m] || null;

  // Question pool
  const qKey = (m!=='normal') ? (KEY_MAP_DESAFIO[category.id]||KEY_MAP[category.id]) : KEY_MAP[category.id];
  const allQ = (quizData.questions[qKey]||quizData.questions[KEY_MAP[category.id]]||[]);
  let pool = [...allQ];
  if (m!=='normal') pool=pool.filter(q=>q.difficulty>=2).concat(pool.filter(q=>q.difficulty<2));
  const questions = pool.sort(()=>Math.random()-0.5).slice(0,12);

  const baseTime = cfg ? cfg.time : 15;

  gameState = {
    category, mode:m, cfg,
    questions, currentIndex:0,
    score:0, coins:0, correctCount:0, wrongCount:0,
    combo:0, maxCombo:0, multiplier:1,
    timerInterval:null, timeLeft:baseTime, totalTime:baseTime,
    answered:false, results:[], totalTimeUsed:0,
    sessionFast:0, sessionPerfect:0,
    categoriesPlayed:new Set([category.name]),
    lifelines:{fiftyFifty:cfg?false:true, skip:cfg?false:true, help:cfg?false:true},
    lives: cfg?.lives || null,  // for sobrevivencia
    gameOver: false,
  };

  // Challenge-specific overrides
  if (m==='sobrevivencia') {
    gameState.lifelines = {fiftyFifty:true,skip:false,help:true}; // keep some
    gameState.lives = 1;
  }
  if (m==='relampago') {
    gameState.lifelines = {fiftyFifty:false,skip:false,help:false};
  }
  if (m==='comboRush') {
    gameState.lifelines = {fiftyFifty:false,skip:false,help:false};
  }

  // Apply XP boost
  if ((gameData.boosts?.xpBoostGames||0)>0) {
    gameState.xpBoostActive = true;
  }

  playMusic('game');
  showScreen('screen-question');
  setTimeout(()=>renderQuestion(),200);
}

// ─── RENDER QUESTION ─────────────────────────────────────────
function renderQuestion() {
  if (gameState.gameOver) return;
  const q=gameState.questions[gameState.currentIndex];
  const total=gameState.questions.length;
  const cur=gameState.currentIndex+1;
  const cfg=gameState.cfg;

  // Theme the top bar
  const qTop=document.getElementById('q-top');
  qTop.className='q-top';
  if (cfg) qTop.classList.add(cfg.topClass);

  document.getElementById('q-cat-tag').textContent = gameState.category.name;
  document.getElementById('q-current').textContent = cur;
  document.getElementById('q-total').textContent   = total;
  document.getElementById('q-score').textContent   = gameState.score;
  document.getElementById('q-coins-display').textContent = gameState.coins;

  // Lives display (Sobrevivência)
  const livesBar=document.getElementById('q-lives-bar');
  if (gameState.mode==='sobrevivencia') {
    livesBar.style.display='flex';
    const lifeEl=document.getElementById('q-life-1');
    lifeEl.classList.toggle('lost', (gameState.lives||0)<1);
  } else {
    livesBar.style.display='none';
  }

  // Progress dots
  const dots=document.getElementById('q-dots');
  dots.innerHTML='';
  for(let i=0;i<total;i++){
    const d=document.createElement('div');
    d.className='q-dot'+(i<gameState.currentIndex?(gameState.results[i]===true?' done':gameState.results[i]===false?' wrong':''):i===gameState.currentIndex?' current':'');
    dots.appendChild(d);
  }

  // Question text
  document.getElementById('question-text').textContent=q.text;

  // Options
  const letters=['A','B','C','D'];
  const opts=document.getElementById('options-grid');
  opts.innerHTML='';
  const shuffled=shuffleOptions(q.options,q.correct);
  gameState._currentOpts=shuffled;
  shuffled.forEach((opt,i)=>{
    const btn=document.createElement('button');
    btn.className='option-btn';
    btn.dataset.idx=i;
    btn.innerHTML=`<div class="option-letter">${letters[i]}</div><div class="option-text">${opt.text}</div><div class="option-check"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></div>`;
    btn.onclick=()=>submitAnswer(opt.isCorrect,btn,i,q,shuffled);
    opts.appendChild(btn);
  });

  // Feedback strip reset
  document.getElementById('feedback-strip').classList.remove('show','correct-fb','wrong-fb');

  // Lifelines
  updateLifelinesUI();
  updateComboBadge();

  // Timer
  gameState.answered=false;
  gameState.gameOver=false;

  // ComboRush: reduce max time each question
  if (gameState.mode==='comboRush') {
    gameState.totalTime = Math.max(8, 15 - gameState.currentIndex);
    gameState.timeLeft  = gameState.totalTime;
  } else {
    const baseTime = gameState.cfg ? gameState.cfg.time : 15;
    gameState.totalTime = baseTime;
    gameState.timeLeft  = baseTime;
  }

  startTimer();
}

function shuffleOptions(options,correct) {
  const arr=options.map((text,i)=>({text,isCorrect:i===correct}));
  for(let i=arr.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; }
  return arr;
}

// ─── LIFELINES ───────────────────────────────────────────────
function updateLifelinesUI() {
  const ll=gameState.lifelines;
  const llBar=document.getElementById('q-lifelines');
  const cfg=gameState.cfg;

  // Hide lifelines entirely for relampago and comboRush
  if (gameState.mode==='relampago'||gameState.mode==='comboRush') {
    llBar.style.display='none'; return;
  }
  llBar.style.display='flex';

  const set=(id,active)=>{ const b=document.getElementById(id); if(b){b.classList.toggle('used',!active);b.disabled=!active;} };
  set('ll-fifty',ll.fiftyFifty);
  set('ll-skip',ll.skip);
  set('ll-help',ll.help);
}

function useLifeline(type) {
  if (gameState.answered) return;
  const ll=gameState.lifelines;
  if (type==='fifty') {
    if (!ll.fiftyFifty) { showToast('Já usada!'); return; }
    ll.fiftyFifty=false;
    const wrong=[];
    document.querySelectorAll('.option-btn').forEach((b,i)=>{ if(!gameState._currentOpts[i].isCorrect) wrong.push(b); });
    wrong.sort(()=>Math.random()-0.5).slice(0,2).forEach(b=>{ b.classList.add('eliminated'); b.disabled=true; });
    showToast('Duas opções eliminadas!');
  } else if (type==='skip') {
    if (!ll.skip) { showToast('Já usada!'); return; }
    ll.skip=false;
    gameState.answered=true;
    clearInterval(gameState.timerInterval);
    gameState.results.push(null);
    showToast('Questão ignorada!');
    setTimeout(()=>nextQuestion(),800);
  } else if (type==='help') {
    if (!ll.help) { showToast('Já usada!'); return; }
    ll.help=false;
    const diff=gameState.questions[gameState.currentIndex].difficulty||2;
    const hints=['Lê com atenção todas as opções — uma delas contradiz a lógica.','Pensa na definição exacta. Extremos (sempre, nunca) costumam ser falsos.','Elimina as mais extremas. A correcta tende a ser equilibrada.'];
    showHintModal(hints[diff-1]||hints[0]);
  }
  updateLifelinesUI();
}

function showHintModal(t) { document.getElementById('hint-text').textContent=t; document.getElementById('hint-modal').classList.add('show'); }
function closeHintModal() { document.getElementById('hint-modal').classList.remove('show'); }

// ─── TIMER ───────────────────────────────────────────────────
function startTimer() {
  clearInterval(gameState.timerInterval);
  const timerEl=document.getElementById('timer-display');
  const barEl  =document.getElementById('timer-bar');
  const wrap   =document.querySelector('.q-timer-wrap');
  timerEl.textContent=gameState.timeLeft;
  timerEl.parentElement.classList.remove('urgent');
  barEl.style.width='100%';
  barEl.classList.remove('urgent');

  gameState.timerInterval=setInterval(()=>{
    gameState.timeLeft--;
    timerEl.textContent=gameState.timeLeft;
    barEl.style.width=((gameState.timeLeft/gameState.totalTime)*100)+'%';
    if (gameState.timeLeft<=4) { barEl.classList.add('urgent'); wrap.classList.add('urgent'); }
    if (gameState.timeLeft<=0) {
      clearInterval(gameState.timerInterval);
      if (!gameState.answered) timeOut();
    }
  },1000);
}

function timeOut() {
  gameState.answered=true;
  document.querySelectorAll('.option-btn').forEach(b=>{b.disabled=true;b.classList.add('disabled-opt');});
  showFeedback(false,0,'Tempo esgotado!','Responde mais rápido da próxima vez');
  gameState.combo=0; gameState.multiplier=1;
  gameState.results.push(false); gameState.wrongCount++;
  playOneShot('loseAns');

  if (gameState.mode==='sobrevivencia') {
    gameState.lives=0;
    gameState.gameOver=true;
    setTimeout(()=>endGame(),1500);
  } else {
    setTimeout(()=>nextQuestion(),1800);
  }
}

// ─── SUBMIT ANSWER ───────────────────────────────────────────
function submitAnswer(isCorrect,btn,idx,q,shuffled) {
  if (gameState.answered) return;
  gameState.answered=true;
  clearInterval(gameState.timerInterval);
  const timeUsed=gameState.totalTime-gameState.timeLeft;
  gameState.totalTimeUsed+=timeUsed;

  const btns=document.querySelectorAll('.option-btn');
  btns.forEach((b,i)=>{ b.disabled=true; if(!shuffled[i].isCorrect) b.classList.add('disabled-opt'); });
  btns.forEach((b,i)=>{ if(shuffled[i].isCorrect){b.classList.add('correct');b.classList.remove('disabled-opt');} });

  if (isCorrect) {
    btn.classList.add('correct'); btn.classList.remove('disabled-opt');
    gameState.correctCount++;
    gameState.combo++;
    gameState.maxCombo=Math.max(gameState.maxCombo,gameState.combo);
    gameState.multiplier=gameState.combo>=10?2.5:gameState.combo>=5?2.0:gameState.combo>=3?1.5:1;

    const modeMulti  = (gameState.cfg?.xpMulti||1);
    const boostMulti = gameState.xpBoostActive ? 2 : 1;
    const timeFactor = Math.max(0.1,gameState.timeLeft/gameState.totalTime);
    let xp  = Math.round(100*timeFactor*gameState.multiplier*modeMulti*boostMulti);
    let coins= Math.round(5*gameState.multiplier*(gameState.cfg?.coinsMulti||1));
    if (timeUsed<3) { xp+=25; coins+=3; gameState.sessionFast++; }

    gameState.score += xp;
    gameState.coins += coins;
    gameState.results.push(true);

    const comboMsg=Object.entries(COMBO_MSGS).reverse().find(([k])=>gameState.combo>=parseInt(k));
    showFeedback(true,xp,'Correto!',comboMsg?`${comboMsg[1]} Combo x${gameState.combo}`:`+${xp} XP`);
    playOneShot('winAns');
    spawnFlyout('+'+xp+' XP','xp-flyout');
    spawnFlyout('+'+coins+' C','coin-flyout');

    // ComboRush: restore time on correct
    if (gameState.mode==='comboRush') {
      gameState.timeLeft = Math.min(gameState.totalTime, gameState.timeLeft+5);
      document.getElementById('timer-display').textContent=gameState.timeLeft;
      document.getElementById('timer-bar').style.width=((gameState.timeLeft/gameState.totalTime)*100)+'%';
    }

    setTimeout(()=>nextQuestion(),1800);

  } else {
    btn.classList.add('wrong'); btn.classList.remove('disabled-opt');
    const wSvg=btn.querySelector('.option-check svg');
    if (wSvg) wSvg.innerHTML='<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>';
    gameState.combo=0; gameState.multiplier=1;
    gameState.wrongCount++; gameState.results.push(false);
    showFeedback(false,0,'Incorreto!','Continua a tentar!');
    playOneShot('loseAns');

    if (gameState.mode==='sobrevivencia') {
      gameState.lives=0;
      gameState.gameOver=true;
      setTimeout(()=>endGame(),1500);
    } else {
      setTimeout(()=>nextQuestion(),1800);
    }
  }
  updateComboBadge();
}

function nextQuestion() {
  gameState.currentIndex++;
  if (gameState.currentIndex>=gameState.questions.length) { endGame(); }
  else { document.getElementById('feedback-strip').classList.remove('show'); setTimeout(()=>renderQuestion(),200); }
}

// ─── FEEDBACK ────────────────────────────────────────────────
function showFeedback(correct,xp,title,sub) {
  const s=document.getElementById('feedback-strip');
  const svg=document.getElementById('feedback-svg');
  const xpBadge=document.getElementById('feedback-xp-badge');
  s.classList.remove('correct-fb','wrong-fb','show');
  if (correct) { s.classList.add('correct-fb'); svg.innerHTML='<polyline points="20 6 9 17 4 12"/>'; }
  else         { s.classList.add('wrong-fb');   svg.innerHTML='<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'; }
  document.getElementById('feedback-title').textContent=title;
  document.getElementById('feedback-sub').textContent=sub;
  if (correct&&xp>0) { xpBadge.textContent='+'+xp; xpBadge.style.display='block'; }
  else xpBadge.style.display='none';
  requestAnimationFrame(()=>s.classList.add('show'));
}

function updateComboBadge() {
  const b=document.getElementById('combo-badge');
  const v=document.getElementById('combo-val');
  if (gameState.combo>=3) { b.style.display='flex'; if(v) v.textContent=gameState.multiplier.toFixed(1); }
  else b.style.display='none';
}

// ─── END GAME ────────────────────────────────────────────────
function endGame() {
  clearInterval(gameState.timerInterval);
  const total  =gameState.questions.length;
  const correct=gameState.correctCount;
  const played =gameState.currentIndex;  // sobrevivencia may end early
  const rate   =Math.round((correct/Math.max(1,played+gameState.wrongCount+(gameState.results.filter(r=>r===null).length)))*100);
  const rateDisplay=Math.round((correct/total)*100);

  let bonusXP=0, bonusCoins=0;
  if (correct===total) { bonusXP+=200; bonusCoins+=20; gameState.sessionPerfect=1; }
  if (gameState.maxCombo>=10) { bonusXP+=100; bonusCoins+=10; }

  const modeMulti = gameState.cfg?.xpMulti||1;
  const finalXP   = gameState.score+bonusXP;
  const finalCoins= gameState.coins+bonusCoins;

  const {levelUp,newLevel}=addXP(finalXP);
  addCoins(finalCoins);

  gameData.totalGames   =(gameData.totalGames||0)+1;
  gameData.totalCorrect =(gameData.totalCorrect||0)+correct;
  gameData.bestCombo    =Math.max(gameData.bestCombo||0,gameState.maxCombo);
  gameData.totalFastAnswers=(gameData.totalFastAnswers||0)+gameState.sessionFast;
  if (gameState.sessionPerfect) gameData.perfectGames=(gameData.perfectGames||0)+1;
  gameData.currentStreak=correct>0?(gameData.currentStreak||0)+1:0;
  gameData.bestStreak=Math.max(gameData.bestStreak||0,gameData.currentStreak,gameState.maxCombo);

  // Track challenge wins
  if (gameState.mode!=='normal' && rateDisplay>=70) {
    if (!gameData.challengeWins) gameData.challengeWins={};
    gameData.challengeWins[gameState.mode]=(gameData.challengeWins[gameState.mode]||0)+1;
  }

  // XP boost decrement
  if (gameState.xpBoostActive && (gameData.boosts?.xpBoostGames||0)>0) {
    gameData.boosts.xpBoostGames--;
  }

  updateRanking();
  gameData.gameHistory=gameData.gameHistory||[];
  gameData.gameHistory.unshift({cat:gameState.category.name,correct,total,xp:finalXP,coins:finalCoins,date:Date.now(),mode:gameState.mode});
  if (gameData.gameHistory.length>10) gameData.gameHistory.pop();

  // Check challenges
  updateChallengeProgress(gameState,rateDisplay);

  // Check badges
  const newBadges=checkBadges();

  storage.save('quiz_gamedata',gameData);

  // Result screen
  const title   =rateDisplay>=90?'Perfeito!':rateDisplay>=70?'Excelente!':rateDisplay>=50?'Bom trabalho!':'Continue a tentar!';
  const sub     =rateDisplay>=90?'Desempenho extraordinário!':rateDisplay>=70?'Muito bem!':rateDisplay>=50?'Dentro da média!':'A prática leva à perfeição!';
  const iconCls =rateDisplay>=70?'success':rateDisplay>=50?'partial':'fail';
  const iconPaths={
    success:'<path d="M24 12 L10 26 L4 20" stroke="#10B981" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    partial:'<path d="M24 8L8 24M8 8l16 16" stroke="#F59E0B" stroke-width="4" stroke-linecap="round" fill="none"/>',
    fail:   '<path d="M24 8L8 24M8 8l16 16" stroke="#EF4444" stroke-width="4" stroke-linecap="round" fill="none"/>',
  };

  document.getElementById('result-icon-wrap').className='result-icon-wrap '+iconCls;
  document.getElementById('result-icon-svg').innerHTML=iconPaths[iconCls];
  document.getElementById('result-title').textContent=title;
  document.getElementById('result-subtitle').textContent=sub;
  document.getElementById('res-correct').textContent=correct;
  document.getElementById('res-total').textContent=total;
  document.getElementById('res-rate').textContent=rateDisplay+'%';
  document.getElementById('res-best-combo').textContent='x'+gameState.maxCombo;
  document.getElementById('res-time').textContent=gameState.totalTimeUsed>0?(gameState.totalTimeUsed/Math.max(1,played)).toFixed(1)+'s':'--';
  document.getElementById('res-xp').textContent=finalXP.toLocaleString();
  document.getElementById('res-coins-earned').textContent=finalCoins;

  const luEl=document.getElementById('result-levelup');
  if (levelUp){luEl.style.display='flex';document.getElementById('res-new-level').textContent=newLevel;}
  else luEl.style.display='none';

  // New badges
  const nbEl=document.getElementById('result-new-badges');
  const nbRow=document.getElementById('result-badges-row');
  if (newBadges.length>0) {
    nbEl.style.display='block'; nbRow.innerHTML='';
    newBadges.forEach(b=>{
      const el=document.createElement('div'); el.className='result-badge-item';
      el.innerHTML=`<img src="${b.img}" alt="${b.name}" onerror="this.style.opacity='0'">`;
      nbRow.appendChild(el);
    });
  } else nbEl.style.display='none';

  document.getElementById('res-play-again-btn').onclick=()=>startGame(gameState.category,gameState.mode);
  showScreen('screen-result');

  if (rateDisplay>=90) { setTimeout(()=>{playOneShot('winExc');spawnConfetti();},400); }
  else if (rateDisplay>=70) { setTimeout(()=>{playOneShot('levelPas');spawnConfetti();},400); }
  else { setTimeout(()=>playOneShot('levelNotPas'),400); }
  if (levelUp) { setTimeout(()=>{showToast('Subiu para Nível '+newLevel+'!');spawnConfetti();},800); }
  setTimeout(()=>playMusic('menu'),2200);
}

// ─── BADGES ──────────────────────────────────────────────────
function checkBadges() {
  const newBadges=[];
  BADGES_DEF.forEach(def=>{
    if (!gameData.badges.includes(def.id) && def.cond(gameData)) {
      gameData.badges.push(def.id);
      newBadges.push(def);
    }
  });
  return newBadges;
}

// ─── RANKING ─────────────────────────────────────────────────
function updateRanking() {
  gameData.globalRanking=gameData.globalRanking||[];
  const ex=gameData.globalRanking.find(r=>r.name===gameData.playerName);
  if(ex){ex.xp=gameData.totalXP;ex.level=getLevelInfo(gameData.totalXP).level;}
  else gameData.globalRanking.push({name:gameData.playerName,xp:gameData.totalXP,level:getLevelInfo(gameData.totalXP).level});
  gameData.globalRanking.sort((a,b)=>b.xp-a.xp);
}
function renderRanking() {
  const list=document.getElementById('ranking-list');
  list.innerHTML='';
  const ranking=[...(gameData.globalRanking||[])].sort((a,b)=>b.xp-a.xp);
  ranking.slice(0,10).forEach((p,i)=>{
    const isMe=p.name===gameData.playerName;
    const item=document.createElement('div');
    item.className='ranking-item'+(isMe?' highlight':'');
    item.style.animationDelay=(i*0.04)+'s';
    const pos=['pos-1','pos-2','pos-3'][i]||'pos-other';
    item.innerHTML=`<div class="ranking-position ${pos}">${i+1}</div><div class="ranking-name">${p.name}${isMe?' (Tu)':''}<span>Nível ${p.level||1}</span></div><div class="ranking-xp">${(p.xp||0).toLocaleString()} XP</div>`;
    list.appendChild(item);
  });
  const myPos=ranking.findIndex(r=>r.name===gameData.playerName);
  const yc=document.getElementById('ranking-you-card');
  if(myPos>=0){yc.style.display='flex';document.getElementById('ranking-you-name').textContent=gameData.playerName+' · #'+(myPos+1);document.getElementById('ranking-you-xp').textContent=gameData.totalXP.toLocaleString()+' XP';}
  else yc.style.display='none';
}

// ─── PROFILE ─────────────────────────────────────────────────
function setAvatarEl(el) {
  if (!el||!gameData?.profile) return;
  const {customAvatar,avatar}=gameData.profile;
  if (customAvatar) { el.style.backgroundImage=`url(${customAvatar})`; el.innerHTML=''; }
  else if (avatar!==null&&avatar!==undefined) { el.style.backgroundImage=`url(${AVATARS[avatar]||''})`;el.innerHTML=''; }
  else { el.style.backgroundImage=''; el.innerHTML=`<div class="avatar-initials">${(gameData.playerName||'?')[0].toUpperCase()}</div>`; }
}
function setFrameEl(el) {
  if (!el) return;
  const frameId=gameData?.profile?.frameId;
  if (frameId) { el.style.backgroundImage=`url(assets/images/frames/frame_${frameId}.png)`; }
  else { el.style.backgroundImage=''; }
}

function openProfileModal() {
  playClickSound();
  updateProfileModal();
  document.getElementById('profile-modal').classList.add('show');
}
function closeProfileModal(e) {
  if (e&&e.target!==document.getElementById('profile-modal')) return;
  document.getElementById('profile-modal').classList.remove('show');
}
function switchProfileTab(t) {
  document.querySelectorAll('.profile-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));
  document.querySelectorAll('.profile-tab-content').forEach(c=>c.classList.toggle('active',c.id==='ptab-'+t));
}
function updateProfileModal() {
  if (!gameData) return;
  const info=getLevelInfo(gameData.totalXP);

  // Card
  setAvatarEl(document.getElementById('profile-card-avatar'));
  setFrameEl(document.getElementById('profile-card-frame'));
  document.getElementById('profile-card-name').textContent=gameData.playerName;
  document.getElementById('profile-card-level').textContent='Nível '+info.level;
  document.getElementById('profile-card-xp').textContent=gameData.totalXP.toLocaleString()+' XP';

  // Top 3 badges on card
  const cardBadgesRow=document.getElementById('profile-card-top-badges');
  cardBadgesRow.innerHTML='';
  const earned=BADGES_DEF.filter(b=>gameData.badges.includes(b.id)).slice(0,3);
  earned.forEach(b=>{
    const el=document.createElement('div'); el.className='profile-card-badge';
    el.innerHTML=`<img src="${b.img}" alt="${b.name}" onerror="this.style.opacity='0'">`;
    cardBadgesRow.appendChild(el);
  });

  // Avatar grid
  const ag=document.getElementById('avatar-grid');
  ag.innerHTML='';
  AVATARS.forEach((src,i)=>{
    const item=document.createElement('div');
    item.className='avatar-item'+(gameData.profile?.avatar===i?' selected':'');
    const img=document.createElement('img');
    img.src=src; img.alt='Avatar '+(i+1);
    img.onerror=()=>{item.innerHTML=`<div class="avatar-placeholder">${String.fromCharCode(128100+i)}</div>`;};
    item.appendChild(img); item.onclick=()=>selectAvatar(i);
    ag.appendChild(item);
  });
  const up=document.createElement('div');
  up.className='avatar-item avatar-upload-btn';
  up.innerHTML=`<svg viewBox="0 0 24 24" width="20" height="20" stroke="var(--primary)" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><span>Upload</span>`;
  up.onclick=()=>document.getElementById('avatar-upload').click();
  ag.appendChild(up);

  // Badges grid
  const bg=document.getElementById('badges-grid');
  bg.innerHTML='';
  BADGES_DEF.forEach(def=>{
    const earned=gameData.badges.includes(def.id);
    const item=document.createElement('div');
    item.className='badge-item'+(earned?'':' locked');
    item.innerHTML=`<div class="badge-item-img"><img src="${def.img}" alt="${def.name}" onerror="this.style.opacity='0'"></div><div class="badge-item-name">${def.name}</div>`;
    item.title=def.desc;
    bg.appendChild(item);
  });

  // Stats
  const sg=document.getElementById('stats-grid');
  sg.innerHTML='';
  const totalQ=(gameData.totalGames||0)*12;
  const rate=totalQ>0?Math.round(((gameData.totalCorrect||0)/totalQ)*100):0;
  [
    {v:gameData.totalGames||0,     l:'Partidas'},
    {v:gameData.totalCorrect||0,   l:'Acertos'},
    {v:rate+'%',                   l:'Taxa de Acerto'},
    {v:gameData.bestStreak||0,     l:'Melhor Streak'},
    {v:gameData.bestCombo||0,      l:'Melhor Combo'},
    {v:(gameData.coins||0).toLocaleString(),l:'Coins Actuais'},
    {v:gameData.perfectGames||0,   l:'Jogos Perfeitos'},
    {v:gameData.totalCoinsEarned||0,l:'Coins Ganhos'},
  ].forEach(s=>{
    const c=document.createElement('div'); c.className='stats-card';
    c.innerHTML=`<div class="stats-card-val">${s.v}</div><div class="stats-card-lbl">${s.l}</div>`;
    sg.appendChild(c);
  });

  // History
  const ph=document.getElementById('profile-history');
  ph.innerHTML='';
  const hist=gameData.gameHistory||[];
  if (!hist.length) { ph.innerHTML='<div style="color:var(--text-muted);font-size:13px;text-align:center;padding:20px">Nenhuma partida ainda.</div>'; return; }
  hist.slice(0,8).forEach(h=>{
    const r=Math.round((h.correct/h.total)*100);
    const sc=r>=80?'good':r>=50?'mid':'bad';
    const d=new Date(h.date);
    const ds=`${d.getDate()}/${d.getMonth()+1} ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;
    const item=document.createElement('div'); item.className='history-item';
    item.innerHTML=`<div><div class="history-cat">${h.cat}${h.mode&&h.mode!=='normal'?' · '+h.mode:''}</div><div class="history-date">${ds}</div></div><div class="history-info"><span class="history-detail">${h.correct}/${h.total}</span><span class="history-score ${sc}">${r}%</span><span class="history-detail">+${h.xp} XP</span></div>`;
    ph.appendChild(item);
  });
}

function selectAvatar(i) {
  if(!gameData.profile) gameData.profile={};
  gameData.profile.avatar=i; gameData.profile.customAvatar=null;
  storage.save('quiz_gamedata',gameData);
  updateProfileModal(); updateHomeUI(); showToast('Avatar alterado!');
}
function handleAvatarUpload(input) {
  const file=input.files[0]; if(!file) return;
  const reader=new FileReader();
  reader.onload=e=>{
    if(!gameData.profile) gameData.profile={};
    gameData.profile.customAvatar=e.target.result; gameData.profile.avatar=null;
    storage.save('quiz_gamedata',gameData);
    updateProfileModal(); updateHomeUI(); showToast('Foto carregada!');
  };
  reader.readAsDataURL(file);
}

function shareProfileCard() {
  if (navigator.share) {
    navigator.share({title:'Quiz Supremo',text:`${gameData.playerName} · Nível ${getLevelInfo(gameData.totalXP).level} · ${gameData.totalXP.toLocaleString()} XP`,url:window.location.href}).catch(()=>{});
  } else {
    showToast('Partilha não disponível neste browser');
  }
}

// ─── CONQUISTAS ──────────────────────────────────────────────
function setConqFilter(f) {
  currentConqFilter=f;
  document.querySelectorAll('.conq-tab').forEach(t=>t.classList.toggle('active',t.dataset.filter===f));
  renderConquistasList();
}

function renderConquistas() {
  if (!challengesData) initChallenges();
  const info=getLevelInfo(gameData.totalXP);

  // Stats
  document.getElementById('conq-streak').textContent=gameData.currentStreak||0;
  document.getElementById('conq-total-badges').textContent=(gameData.badges||[]).length;

  // Trend: compare last 3 games vs 3 before that
  const hist=gameData.gameHistory||[];
  let trend=0;
  if (hist.length>=2) {
    const last3=hist.slice(0,3).reduce((s,h)=>s+Math.round(h.correct/h.total*100),0)/Math.min(3,hist.length);
    const prev3=hist.slice(3,6).length>0?hist.slice(3,6).reduce((s,h)=>s+Math.round(h.correct/h.total*100),0)/hist.slice(3,6).length:last3;
    trend=Math.round(last3-prev3);
  }
  const trendEl=document.getElementById('conq-trend-val');
  const trendIcon=document.getElementById('conq-trend-icon');
  trendEl.textContent=(trend>=0?'+':'')+trend+'%';
  trendIcon.innerHTML=trend>=0
    ?'<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>'
    :'<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>';

  document.querySelectorAll('.conq-tab').forEach(t=>t.classList.toggle('active',t.dataset.filter===currentConqFilter));
  renderConquistasList();
}

function renderConquistasList() {
  const list=document.getElementById('conq-list');
  list.innerHTML='';

  if (currentConqFilter==='badges') {
    // Show all badges
    const wrap=document.createElement('div'); wrap.className='badges-grid';
    BADGES_DEF.forEach(def=>{
      const earned=gameData.badges.includes(def.id);
      const item=document.createElement('div');
      item.className='badge-item'+(earned?'':' locked');
      item.innerHTML=`<div class="badge-item-img"><img src="${def.img}" alt="${def.name}" onerror="this.style.opacity='0'"></div><div class="badge-item-name">${def.name}</div>`;
      wrap.appendChild(item);
    });
    list.appendChild(wrap);
    return;
  }

  let challenges, progress, claimed, type;
  if (currentConqFilter==='daily') {
    challenges=challengesData.daily||[]; progress=challengesData.dailyProgress||{}; claimed=challengesData.dailyClaimed||{}; type='daily';
  } else if (currentConqFilter==='weekly') {
    challenges=challengesData.weekly||[]; progress=challengesData.weeklyProgress||{}; claimed=challengesData.weeklyClaimed||{}; type='weekly';
  } else {
    // 30 days: show all completed + history
    challenges=[...(challengesData.daily||[]),...(challengesData.weekly||[])];
    progress={...challengesData.dailyProgress||{},...challengesData.weeklyProgress||{}};
    claimed={...challengesData.dailyClaimed||{},...challengesData.weeklyClaimed||{}};
    type='daily';
  }

  if (!challenges.length) {
    list.innerHTML='<div style="text-align:center;color:var(--text-muted);padding:30px;font-size:13px">Nenhuma tarefa disponível</div>';
    return;
  }

  challenges.forEach(c=>{
    const prog=Math.min(c.target,progress[c.id]||0);
    const pct=Math.round((prog/c.target)*100);
    const done=prog>=c.target;
    const isClaimed=claimed[c.id];
    const reward=REWARDS[c.reward]||REWARDS.bronze;

    const item=document.createElement('div'); item.className='conq-item';
    const claimOrClaimed=done&&!isClaimed
      ?`<button class="conq-claim-btn" onclick="claimReward('${type}','${c.id}',${reward.xp},${reward.coins})">Resgatar</button>`
      :isClaimed?'<span class="conq-claimed-lbl">Resgatado</span>':'';

    item.innerHTML=`
      <div class="conq-item-img">
        <img src="${reward.img}" alt="${reward.name}" onerror="this.style.display='none'">
      </div>
      <div class="conq-item-body">
        <div class="conq-item-title">${c.title}</div>
        <div class="conq-item-desc">${c.desc}</div>
        <div class="conq-item-progress"><div class="conq-item-progress-fill" style="width:${pct}%"></div></div>
        <div class="conq-item-progress-text">${prog}/${c.target}</div>
      </div>
      ${claimOrClaimed}`;
    list.appendChild(item);
  });
}

function claimReward(type,id,xp,coins) {
  const key=type+'Claimed';
  if (!challengesData[key]) challengesData[key]={};
  if (challengesData[key][id]) return;
  challengesData[key][id]=true;
  storage.save('quiz_challenges',challengesData);
  addXP(xp); addCoins(coins||0);
  storage.save('quiz_gamedata',gameData);
  updateHomeUI();
  showToast(`+${xp} XP  +${coins} Coins!`);
  spawnConfetti();
  renderConquistas();
}

// ─── CHALLENGES / TASKS ──────────────────────────────────────
function initChallenges() {
  challengesData=storage.load('quiz_challenges',null);
  const today=getTodayKey(), week=getWeekKey();
  if (!challengesData||challengesData.dailyDate!==today) {
    challengesData=challengesData||{};
    challengesData.daily        =generateTasks(DAILY_TEMPLATES,3);
    challengesData.dailyDate    =today;
    challengesData.dailyProgress=challengesData.dailyProgress||{};
    challengesData.dailyClaimed =challengesData.dailyClaimed||{};
  }
  if (!challengesData||challengesData.weeklyDate!==week) {
    challengesData.weekly        =generateTasks(WEEKLY_TEMPLATES,3);
    challengesData.weeklyDate    =week;
    challengesData.weeklyProgress=challengesData.weeklyProgress||{};
    challengesData.weeklyClaimed =challengesData.weeklyClaimed||{};
  }
  storage.save('quiz_challenges',challengesData);
}
function generateTasks(templates,count) {
  const s=[...templates].sort(()=>Math.random()-0.5).slice(0,count);
  return s.map(t=>{
    const ti=Math.floor(Math.random()*t.targets.length);
    return {id:t.id,title:t.title,type:t.type,target:t.targets[ti],reward:t.reward,desc:t.desc.replace('{n}',t.targets[ti])};
  });
}
function updateChallengeProgress(gs,rate) {
  if (!challengesData) return;
  const session={games:1,correct:gs.correctCount,combo:gs.maxCombo,fast:gs.sessionFast,perfect:rate===100?1:0,categories:1,category:gs.category.name};
  const upd=(challenges,progress)=>{
    if (!challenges) return;
    challenges.forEach(c=>{
      const cur=progress[c.id]||0;
      switch(c.type){
        case 'games':    progress[c.id]=Math.min(c.target,cur+1); break;
        case 'correct':  progress[c.id]=Math.min(c.target,cur+session.correct); break;
        case 'combo':    progress[c.id]=Math.max(cur,session.combo); break;
        case 'fast':     progress[c.id]=Math.min(c.target,cur+session.fast); break;
        case 'perfect':  progress[c.id]=Math.min(c.target,cur+session.perfect); break;
        case 'categories':
          const cats=progress['_cats_'+(challengesData.dailyDate||'')]||[];
          if(!cats.includes(session.category)) cats.push(session.category);
          progress['_cats_'+(challengesData.dailyDate||'')]=cats;
          progress[c.id]=cats.length; break;
      }
    });
  };
  upd(challengesData.daily,  challengesData.dailyProgress);
  upd(challengesData.weekly, challengesData.weeklyProgress);
  storage.save('quiz_challenges',challengesData);
  [...(challengesData.daily||[]),...(challengesData.weekly||[])].forEach(c=>{
    const isD=challengesData.daily?.includes(c);
    const prog=(isD?challengesData.dailyProgress:challengesData.weeklyProgress)[c.id]||0;
    const cl=(isD?challengesData.dailyClaimed:challengesData.weeklyClaimed)[c.id];
    if(prog>=c.target&&!cl) setTimeout(()=>showToast('Tarefa concluída: '+c.title+'!'),2000);
  });
}

// ─── SHOP ────────────────────────────────────────────────────
function renderShop() {
  document.getElementById('shop-coins-balance').textContent=(gameData.coins||0).toLocaleString();
  const sections={protections:'shop-protections',boosts:'shop-boosts',visual:'shop-visual'};
  Object.entries(sections).forEach(([cat,id])=>{
    const grid=document.getElementById(id); grid.innerHTML='';
    SHOP_ITEMS.filter(i=>i.cat===cat).forEach(item=>grid.appendChild(buildShopItemEl(item)));
  });
}
function buildShopItemEl(item) {
  const owned=isItemOwned(item);
  const el=document.createElement('div');
  el.className='shop-item'+(owned?' owned':'');
  el.onclick=()=>openShopItemModal(item);

  const fallbackColor=item.cat==='protections'?'#EEF2FF':item.cat==='boosts'?'#FEF3C7':'#F0FDF4';
  const fallbackStroke=item.cat==='protections'?'var(--primary)':item.cat==='boosts'?'var(--warning)':'var(--success)';
  const fallbackSvg=getShopSVG(item.icon,fallbackStroke);

  el.innerHTML=`
    <div class="shop-item-img">
      <img src="${item.img}" alt="${item.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'">
      <div class="shop-item-img-fallback" style="background:${fallbackColor};display:none">${fallbackSvg}</div>
    </div>
    <div class="shop-item-name">${item.name}</div>
    <div class="shop-item-price${owned?' owned':''}">
      <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#F59E0B"/></svg>
      ${owned?'Activo':item.price}
    </div>`;
  return el;
}
function getShopSVG(icon,stroke) {
  const svgs={
    shield: `<svg viewBox="0 0 24 24" width="28" height="28" stroke="${stroke}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    lifeline:`<svg viewBox="0 0 24 24" width="28" height="28" stroke="${stroke}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    unlock: `<svg viewBox="0 0 24 24" width="28" height="28" stroke="${stroke}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>`,
    boost:  `<svg viewBox="0 0 24 24" width="28" height="28" stroke="${stroke}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    frame:  `<svg viewBox="0 0 24 24" width="28" height="28" stroke="${stroke}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><rect x="7" y="7" width="10" height="10" rx="2"/></svg>`,
  };
  return svgs[icon]||svgs.boost;
}
function isItemOwned(item) {
  if (!gameData?.shop?.purchased) return false;
  if (item.type==='frame') return gameData.profile?.frameId===item.frameId;
  const owned=gameData.shop.purchased.filter(p=>p===item.id).length;
  return owned>0;
}
function openShopItemModal(item) {
  currentShopItem=item;
  document.getElementById('sim-img').src=item.img;
  document.getElementById('sim-name').textContent=item.name;
  document.getElementById('sim-desc').textContent=item.desc;
  document.getElementById('sim-price-val').textContent=item.price;

  const fallbackColor=item.cat==='protections'?'#EEF2FF':item.cat==='boosts'?'#FEF3C7':'#F0FDF4';
  const fallbackStroke=item.cat==='protections'?'var(--primary)':item.cat==='boosts'?'var(--warning)':'var(--success)';
  const fb=document.getElementById('sim-img-fallback');
  fb.style.background=fallbackColor;
  fb.innerHTML=getShopSVG(item.icon,fallbackStroke);

  const owned=isItemOwned(item);
  const canAfford=(gameData.coins||0)>=item.price;
  const buyBtn=document.getElementById('sim-buy-btn');
  buyBtn.textContent=owned?'Já tens':'Comprar';
  buyBtn.disabled=owned||!canAfford;
  buyBtn.style.opacity=owned||!canAfford?'0.5':'1';

  document.getElementById('shop-item-modal').classList.add('show');
}
function closeShopItemModal() { document.getElementById('shop-item-modal').classList.remove('show'); currentShopItem=null; }
function confirmShopPurchase() {
  if (!currentShopItem) return;
  const item=currentShopItem;
  if ((gameData.coins||0)<item.price) { showToast('Coins insuficientes!'); return; }
  gameData.coins-=item.price;
  if (!gameData.shop) gameData.shop={purchased:[]};

  if (item.type==='frame') {
    gameData.profile.frameId=item.frameId;
    showToast('Moldura activada!');
  } else if (item.type==='boost') {
    gameData.boosts.xpBoostGames=(gameData.boosts.xpBoostGames||0)+3;
    showToast('XP Boost activo por 3 jogos!');
  } else if (item.id==='shield') {
    gameData.boosts.shieldActive=true;
    showToast('Escudo activado!');
  } else if (item.id==='lifeline_pack') {
    gameData.lifelineStock.fiftyFifty=(gameData.lifelineStock.fiftyFifty||0)+1;
    gameData.lifelineStock.skip=(gameData.lifelineStock.skip||0)+1;
    gameData.lifelineStock.help=(gameData.lifelineStock.help||0)+1;
    showToast('+1 Lifeline de cada!');
  } else if (item.id==='unlock_cat') {
    // Store unlock credits — used in renderCategories to offset levelRequired
    gameData.boosts.catUnlocks=(gameData.boosts.catUnlocks||0)+1;
    showToast('Acesso antecipado desbloqueado!');
  }

  if (!gameData.shop.purchased.includes(item.id)) {
    if (item.type!=='consumable') gameData.shop.purchased.push(item.id);
  }
  storage.save('quiz_gamedata',gameData);
  updateHomeUI();
  closeShopItemModal();
  renderShop();
  spawnConfetti();
}

// ─── SETTINGS ────────────────────────────────────────────────
function updateSettingsUI() {
  const s=settings;
  document.getElementById('toggle-music')?.classList.toggle('on',s.music!==false);
  document.getElementById('toggle-sound')?.classList.toggle('on',s.sound!==false);
  document.getElementById('toggle-click')?.classList.toggle('on',s.clickSound!==false);
  const sa=document.getElementById('settings-avatar-img');
  if(sa) setAvatarEl(sa);
  if(gameData) document.getElementById('settings-player-name').textContent=gameData.playerName;
}
function toggleSetting(k) {
  settings[k]=!settings[k];
  storage.save('quiz_settings',settings);
  updateSettingsUI();
  if (k==='music'){ musicEnabled=settings.music; if(!musicEnabled)stopAllMusic(); else playMusic('menu'); }
  if (k==='sound') sfxEnabled=settings.sound;
  if (k==='clickSound') clickSoundEnabled=settings.clickSound;
  showToast(settings[k]?'Activado':'Desactivado');
}
function setMusicVolume(v) {
  musicVolume=v/100;
  Object.keys(TRACKS).forEach(k=>{const e=getAudioEl(k);if(e)e.volume=musicVolume;});
  settings.musicVolume=musicVolume;
  storage.save('quiz_settings',settings);
  document.getElementById('volume-label').textContent=v+'%';
}
function confirmResetData() { playClickSound(); document.getElementById('confirm-modal').classList.add('show'); }
function closeConfirmModal() { playClickSound(); document.getElementById('confirm-modal').classList.remove('show'); }
function resetData() {
  closeConfirmModal();
  storage.del('quiz_gamedata'); storage.del('quiz_challenges');
  gameData=null; challengesData=null;
  stopAllMusic();
  document.getElementById('name-input').value='';
  document.querySelectorAll('.screen.active').forEach(s=>s.classList.remove('active'));
  document.getElementById('screen-splash').classList.add('active');
  showToast('Dados apagados!');
}

// ─── QUIT GAME ───────────────────────────────────────────────
function confirmQuitGame() { playClickSound(); document.getElementById('quit-modal').classList.add('show'); }
function closeQuitModal()  { playClickSound(); document.getElementById('quit-modal').classList.remove('show'); }
function quitGame() {
  clearInterval(gameState.timerInterval);
  closeQuitModal();
  showScreen('screen-home');
}

// ─── TOAST & FX ──────────────────────────────────────────────
let toastTO;
function showToast(msg) {
  const t=document.getElementById('toast');
  t.textContent=msg; t.classList.add('show');
  clearTimeout(toastTO);
  toastTO=setTimeout(()=>t.classList.remove('show'),2800);
}

function spawnFlyout(text,cls) {
  const el=document.createElement('div');
  el.className='xp-flyout '+(cls||'');
  el.textContent=text;
  el.style.left=(Math.random()*50+20)+'%';
  el.style.bottom='140px';
  document.getElementById('xp-flyout-container').appendChild(el);
  setTimeout(()=>el.remove(),950);
}

function spawnConfetti() {
  const c=document.getElementById('confetti-container');
  const colors=['#6366F1','#10B981','#F59E0B','#EC4899','#3B82F6','#8B5CF6','#EF4444'];
  for(let i=0;i<70;i++){
    const p=document.createElement('div'); p.className='confetti-piece';
    p.style.cssText=`left:${Math.random()*100}%;top:-10px;background:${colors[Math.floor(Math.random()*colors.length)]};width:${Math.random()*8+5}px;height:${Math.random()*8+5}px;animation-duration:${Math.random()*2+1.5}s;animation-delay:${Math.random()*0.5}s;border-radius:${Math.random()>0.5?'50%':'2px'};`;
    c.appendChild(p); setTimeout(()=>p.remove(),3500);
  }
}

// ─── KEYBOARD ────────────────────────────────────────────────
document.addEventListener('keydown', e=>{
  if (e.key==='Enter'){
    if(document.getElementById('name-modal')?.classList.contains('show'))      saveName();
    if(document.getElementById('edit-name-modal')?.classList.contains('show')) saveEditedName();
  }
  if (e.key==='Escape'){
    closeEditNameModal(); closeConfirmModal(); closeHintModal();
    closeInstallModal(); closeQuitModal(); closeShopItemModal();
    document.getElementById('profile-modal')?.classList.remove('show');
  }
  // A/B/C/D shortcuts during game
  const keyMap = {a:0,b:1,c:2,d:3,'1':0,'2':1,'3':2,'4':3};
  const idx = keyMap[e.key.toLowerCase()];
  if (idx !== undefined && document.getElementById('screen-question')?.classList.contains('active') && !gameState.answered) {
    const btns = document.querySelectorAll('.option-btn:not(:disabled):not(.eliminated)');
    const allBtns = document.querySelectorAll('.option-btn');
    if (allBtns[idx] && !allBtns[idx].disabled && !allBtns[idx].classList.contains('eliminated')) {
      allBtns[idx].click();
    }
  }
});

// ─── EMBEDDED FALLBACK ───────────────────────────────────────
function getEmbeddedData() {
  return {
    categories:[
      {id:1,name:'MATEMÁTICA',icon:'📐',color:'#3B82F6',gradient:'linear-gradient(135deg,#3B82F6,#1D4ED8)',levelRequired:1,difficulty:2,description:'Álgebra, Geometria & Lógica'},
      {id:2,name:'PORTUGUÊS', icon:'📝',color:'#8B5CF6',gradient:'linear-gradient(135deg,#8B5CF6,#6D28D9)',levelRequired:2,difficulty:2,description:'Gramática, Literatura & Escrita'},
      {id:3,name:'HISTÓRIA',  icon:'🏛️',color:'#EC4899',gradient:'linear-gradient(135deg,#EC4899,#BE185D)',levelRequired:3,difficulty:2,description:'Brasil, Mundo & Civilizações'},
      {id:4,name:'CIÊNCIAS',  icon:'🔬',color:'#10B981',gradient:'linear-gradient(135deg,#10B981,#047857)',levelRequired:4,difficulty:2,description:'Física, Química & Biologia'},
      {id:5,name:'GEOGRAFIA', icon:'🌍',color:'#F59E0B',gradient:'linear-gradient(135deg,#F59E0B,#D97706)',levelRequired:5,difficulty:3,description:'Espaço, Clima & Geopolítica'},
      {id:6,name:'FILOSOFIA', icon:'💡',color:'#06B6D4',gradient:'linear-gradient(135deg,#06B6D4,#0284C7)',levelRequired:6,difficulty:3,description:'Pensamento, Ética & Lógica'},
      {id:7,name:'PROGRAMAÇÃO',icon:'🦾',color:'#6366F1',gradient:'linear-gradient(135deg,#6366F1,#4F46E5)',levelRequired:7,difficulty:3,description:'Lógica & Linguagens Web'},
    ],
    questions:{
      matematica:[
        {id:1,text:'Qual é o valor de x na equação 2x + 6 = 18?',options:['4','5','6','7'],correct:2,difficulty:1},
        {id:2,text:'Quanto é a raiz quadrada de 144?',options:['11','12','13','14'],correct:1,difficulty:1},
        {id:3,text:'A soma dos ângulos internos de um triângulo é:',options:['90°','180°','270°','360°'],correct:1,difficulty:1},
        {id:4,text:'Qual é o MMC de 4 e 6?',options:['8','10','12','24'],correct:2,difficulty:1},
        {id:5,text:'Um quadrado com lado 7 cm tem área de:',options:['14 cm²','28 cm²','42 cm²','49 cm²'],correct:3,difficulty:1},
        {id:6,text:'Quanto é 3² + 4²?',options:['14','25','49','7'],correct:1,difficulty:1},
        {id:7,text:'A área de um círculo de raio r é:',options:['2πr','πr²','2πr²','πr/2'],correct:1,difficulty:1},
        {id:8,text:'Se f(x)=2x−3, quanto vale f(5)?',options:['5','7','10','13'],correct:1,difficulty:2},
        {id:9,text:'Qual é o MDC de 12 e 18?',options:['3','6','9','12'],correct:1,difficulty:2},
        {id:10,text:'O volume de um cubo com aresta 3 cm é:',options:['9 cm³','18 cm³','27 cm³','36 cm³'],correct:2,difficulty:2},
        {id:11,text:'Qual é o valor de log₁₀(1000)?',options:['2','3','4','10'],correct:1,difficulty:2},
        {id:12,text:'Num triângulo retângulo com catetos 3 e 4, a hipotenusa é:',options:['5','6','7','√7'],correct:0,difficulty:1},
      ],
    }
  };
}

window.addEventListener('DOMContentLoaded', init);
