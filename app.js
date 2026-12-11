/* =========================================================
   POKÉMON REAL-LIFE RPG - APP.JS (TEIL 1 VON 4)
   1. SETUP, SYSTEM, ELEMENT-REGELN & DATENBANK (151 KANTO POKÉMON)
   ========================================================= */

// Service Worker & Cache-Auto-Update (verhindert veraltete Dateien auf dem Handy)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.getRegistrations().then(registrations => {
      for (let reg of registrations) {
        reg.update();
      }
    });
    if ('caches' in window) {
      caches.keys().then(names => {
        for (let name of names) caches.delete(name);
      });
    }
  });
}

// Globale Audio-Kontext Verwaltung
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) audioCtx = new AudioCtx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function unlockAudio() {
  const ctx = getAudioContext();
  if (ctx) {
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch(e){}
  }
}

function playBeep(frequency, duration) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine'; // Klarer, klassischer Gameboy-Beep-Sound
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch(e){}
}

function triggerVibration(pattern = 50) {
  if ("vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch (e) {}
  }
}

function requestNotificationPermission() {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
}

function sendNotification(title, body) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body: body, icon: 'https://upload.wikimedia.org/wikipedia/commons/9/98/International_Pok%C3%A9mon_logo.svg' });
  }
}

/* =========================================================
   EVOLUTIONS-REGELN & SCHWELLENWERTE
   isTwoStage: true -> 2-Stufen-Kette (+20 SpcAtk, +10 MaxHP)
   isTwoStage: false -> 3-Stufen-Kette (+10 SpcAtk)
   ========================================================= */
const EVOLUTION_CHAINS = {
  // Starter
  "Bisasam":   { next: "Bisaknosp", cardUrl: "https://images.pokemontcg.io/base1/30_hires.png", requiredMaxHp: 77, isTwoStage: false },
  "Bisaknosp": { next: "Bisaflor",  cardUrl: "https://images.pokemontcg.io/base1/15_hires.png", requiredMaxHp: 115, isTwoStage: false },
  "Glumanda":  { next: "Glutexo",   cardUrl: "https://images.pokemontcg.io/base1/24_hires.png", requiredMaxHp: 77, isTwoStage: false },
  "Glutexo":   { next: "Glurak",    cardUrl: "https://images.pokemontcg.io/base1/4_hires.png",  requiredMaxHp: 115, isTwoStage: false },
  "Schiggy":   { next: "Schillok",  cardUrl: "https://images.pokemontcg.io/base1/42_hires.png", requiredMaxHp: 77, isTwoStage: false },
  "Schillok":  { next: "Turtok",    cardUrl: "https://images.pokemontcg.io/base1/2_hires.png",  requiredMaxHp: 115, isTwoStage: false },

  // 3-Stufen Gewöhnlich & Rare
  "Raupy":     { next: "Safcon",    cardUrl: "https://images.pokemontcg.io/base1/54_hires.png", requiredMaxHp: 53, isTwoStage: false },
  "Safcon":    { next: "Smettbo",   cardUrl: "https://images.pokemontcg.io/base2/33_hires.png", requiredMaxHp: 94, isTwoStage: false },
  "Hornliu":   { next: "Kokuna",    cardUrl: "https://images.pokemontcg.io/base1/33_hires.png", requiredMaxHp: 53, isTwoStage: false },
  "Kokuna":    { next: "Bibor",     cardUrl: "https://images.pokemontcg.io/base1/17_hires.png", requiredMaxHp: 94, isTwoStage: false },
  "Taubsi":    { next: "Tauboga",   cardUrl: "https://images.pokemontcg.io/base1/22_hires.png", requiredMaxHp: 61, isTwoStage: false },
  "Tauboga":   { next: "Tauboss",   cardUrl: "https://images.pokemontcg.io/base2/24_hires.png", requiredMaxHp: 99, isTwoStage: false },
  "Nidoran♀":  { next: "Nidorina",  cardUrl: "https://images.pokemontcg.io/base2/40_hires.png", requiredMaxHp: 61, isTwoStage: false },
  "Nidorina":  { next: "Nidoqueen", cardUrl: "https://images.pokemontcg.io/base2/23_hires.png",  requiredMaxHp: 99, isTwoStage: false },
  "Nidoran♂":  { next: "Nidorino",  cardUrl: "https://images.pokemontcg.io/base1/37_hires.png", requiredMaxHp: 61, isTwoStage: false },
  "Nidorino":  { next: "Nidoking",  cardUrl: "https://images.pokemontcg.io/base1/11_hires.png", requiredMaxHp: 99, isTwoStage: false },
  "Myrapla":   { next: "Duflor",    cardUrl: "https://images.pokemontcg.io/base2/37_hires.png", requiredMaxHp: 61, isTwoStage: false },
  "Duflor":    { next: "Giflor",    cardUrl: "https://images.pokemontcg.io/base2/15_hires.png", requiredMaxHp: 99, isTwoStage: false },
  "Quapsel":   { next: "Quaputzi",  cardUrl: "https://images.pokemontcg.io/base1/38_hires.png", requiredMaxHp: 61, isTwoStage: false },
  "Quaputzi":  { next: "Quappo",    cardUrl: "https://images.pokemontcg.io/base1/13_hires.png", requiredMaxHp: 99, isTwoStage: false },
  "Abra":      { next: "Kadabra",   cardUrl: "https://images.pokemontcg.io/base1/32_hires.png", requiredMaxHp: 77, isTwoStage: false },
  "Kadabra":   { next: "Simsala",   cardUrl: "https://images.pokemontcg.io/base1/1_hires.png",  requiredMaxHp: 115, isTwoStage: false },
  "Machollo":  { next: "Maschock",  cardUrl: "https://images.pokemontcg.io/base1/34_hires.png", requiredMaxHp: 61, isTwoStage: false },
  "Maschock":  { next: "Machomei",  cardUrl: "https://images.pokemontcg.io/base1/8_hires.png",  requiredMaxHp: 99, isTwoStage: false },
  "Knofensa":  { next: "Ultrigaria",cardUrl: "https://images.pokemontcg.io/base2/48_hires.png", requiredMaxHp: 61, isTwoStage: false },
  "Ultrigaria":{ next: "Sarzenia",  cardUrl: "https://images.pokemontcg.io/base2/30_hires.png", requiredMaxHp: 99, isTwoStage: false },
  "Kleinstein":{ next: "Georok",    cardUrl: "https://images.pokemontcg.io/base3/37_hires.png", requiredMaxHp: 61, isTwoStage: false },
  "Georok":    { next: "Geowaz",    cardUrl: "https://images.pokemontcg.io/base3/36_hires.png", requiredMaxHp: 99, isTwoStage: false },
  "Nebulak":   { next: "Alpollo",   cardUrl: "https://images.pokemontcg.io/base1/29_hires.png", requiredMaxHp: 61, isTwoStage: false },
  "Alpollo":   { next: "Gengar",    cardUrl: "https://images.pokemontcg.io/base3/5_hires.png", requiredMaxHp: 99, isTwoStage: false },
  "Dratini":   { next: "Dragonir",  cardUrl: "https://images.pokemontcg.io/base1/18_hires.png", requiredMaxHp: 80, isTwoStage: false },
  "Dragonir":  { next: "Dragoran",  cardUrl: "https://images.pokemontcg.io/base3/4_hires.png", requiredMaxHp: 120, isTwoStage: false },

  // 2-Stufen-Ketten (Überspringen Phase 1 -> Direkt Endstufe mit +20 SpcAtk & +10 KP)
  "Rattfratz": { next: "Rattikarl", cardUrl: "https://images.pokemontcg.io/base1/40_hires.png", requiredMaxHp: 65, isTwoStage: true },
  "Habitak":   { next: "Ibitak",    cardUrl: "https://images.pokemontcg.io/base2/36_hires.png",requiredMaxHp: 65, isTwoStage: true },
  "Rettan":    { next: "Arbok",     cardUrl: "https://images.pokemontcg.io/base3/31_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Pikachu":   { next: "Raichu",    cardUrl: "https://images.pokemontcg.io/base1/14_hires.png", requiredMaxHp: 80, isTwoStage: true },
  "Sandan":    { next: "Sandamer",  cardUrl: "https://images.pokemontcg.io/base3/41_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Piepi":     { next: "Pixi",      cardUrl: "https://images.pokemontcg.io/base2/17_hires.png",requiredMaxHp: 80, isTwoStage: true },
  "Vulpix":    { next: "Vulnona",   cardUrl: "https://images.pokemontcg.io/base1/12_hires.png", requiredMaxHp: 80, isTwoStage: true },
  "Pummeluff": { next: "Knuddeluff",cardUrl: "https://images.pokemontcg.io/base2/32_hires.png",requiredMaxHp: 70, isTwoStage: true },
  "Zubat":     { next: "Golbat",    cardUrl: "https://images.pokemontcg.io/base3/34_hires.png",requiredMaxHp: 65, isTwoStage: true },
  "Paras":     { next: "Parasek",   cardUrl: "https://images.pokemontcg.io/base2/41_hires.png",requiredMaxHp: 65, isTwoStage: true },
  "Bluzuk":    { next: "Omot",      cardUrl: "https://images.pokemontcg.io/base2/13_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Digda":     { next: "Digdri",    cardUrl: "https://images.pokemontcg.io/base1/19_hires.png", requiredMaxHp: 65, isTwoStage: true },
  "Mauzi":     { next: "Snobilikat",cardUrl: "https://images.pokemontcg.io/base2/42_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Enton":     { next: "Entoron",   cardUrl: "https://images.pokemontcg.io/base3/35_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Menki":     { next: "Rasaff",    cardUrl: "https://images.pokemontcg.io/base2/43_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Fukano":    { next: "Arkani",    cardUrl: "https://images.pokemontcg.io/base1/23_hires.png", requiredMaxHp: 80, isTwoStage: true },
  "Tentacha":  { next: "Tentoxa",   cardUrl: "https://images.pokemontcg.io/base3/44_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Ponita":    { next: "Gallopa",   cardUrl: "https://images.pokemontcg.io/base2/44_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Flegmon":   { next: "Lahmus",    cardUrl: "https://images.pokemontcg.io/base3/43_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Magnetilo": { next: "Magneton",  cardUrl: "https://images.pokemontcg.io/base1/9_hires.png",  requiredMaxHp: 65, isTwoStage: true },
  "Dodu":      { next: "Dodri",     cardUrl: "https://images.pokemontcg.io/base2/34_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Jurob":     { next: "Jugong",    cardUrl: "https://images.pokemontcg.io/base1/25_hires.png", requiredMaxHp: 67, isTwoStage: true },
  "Sleima":    { next: "Sleimok",   cardUrl: "https://images.pokemontcg.io/base3/13_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Muschas":   { next: "Austos",    cardUrl: "https://images.pokemontcg.io/base3/32_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Traumato":  { next: "Hypno",     cardUrl: "https://images.pokemontcg.io/base3/8_hires.png",  requiredMaxHp: 67, isTwoStage: true },
  "Krabby":    { next: "Kingler",   cardUrl: "https://images.pokemontcg.io/base3/38_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Voltobal":  { next: "Lektrobal", cardUrl: "https://images.pokemontcg.io/base1/21_hires.png", requiredMaxHp: 65, isTwoStage: true },
  "Owei":      { next: "Kokowei",   cardUrl: "https://images.pokemontcg.io/base2/35_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Tragosso":  { next: "Knogga",    cardUrl: "https://images.pokemontcg.io/base2/39_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Smogon":    { next: "Smogmog",   cardUrl: "https://images.pokemontcg.io/base3/45_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Rihorn":    { next: "Rizeros",   cardUrl: "https://images.pokemontcg.io/base2/45_hires.png",requiredMaxHp: 72, isTwoStage: true },
  "Seeper":    { next: "Seemon",    cardUrl: "https://images.pokemontcg.io/base3/42_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Goldini":   { next: "Golking",   cardUrl: "https://images.pokemontcg.io/base2/46_hires.png",requiredMaxHp: 67, isTwoStage: true },
  "Sterndu":   { next: "Starmie",   cardUrl: "https://images.pokemontcg.io/base1/64_hires.png", requiredMaxHp: 67, isTwoStage: true },
  "Karpador":  { next: "Garados",   cardUrl: "https://images.pokemontcg.io/base1/6_hires.png",  requiredMaxHp: 60, isTwoStage: true },
  "Evoli":     { next: "Aquana",    cardUrl: "https://images.pokemontcg.io/base2/12_hires.png",requiredMaxHp: 80, isTwoStage: true },
  "Amonitas":  { next: "Amoroso",   cardUrl: "https://images.pokemontcg.io/base3/26_hires.png",requiredMaxHp: 80, isTwoStage: true },
  "Kabuto":    { next: "Kabutops",  cardUrl: "https://images.pokemontcg.io/base3/9_hires.png",  requiredMaxHp: 80, isTwoStage: true }
};

/* =========================================================
   ELEMENT-SCHWÄCHEN & GESTEIN-SONDERREGEL
   - Reguläre Schwäche: 1,4x Schaden
   - Gestein (2 Schwächen: wasser, pflanze):
     * Normaler Angriff: 0,5x neutral | 0,7x bei Wasser/Pflanze
     * Spezialangriff:   1,5x neutral | 2,0x bei Wasser/Pflanze
   ========================================================= */
const ELEMENT_WEAKNESSES = {
  pflanze: ["feuer"],
  feuer: ["wasser"],
  wasser: ["pflanze"],
  käfer: ["feuer"],
  normal: ["kampf"],
  gift: ["psycho"],
  elektro: ["boden"],
  boden: ["wasser"],
  fee: ["gift"],
  kampf: ["psycho"],
  psycho: ["geist"],
  gestein: ["wasser", "pflanze"],
  geist: ["drache"],
  eis: ["elektro"],
  drache: ["eis"]
};

const ELEMENT_STONE_META = {
  feuer:   { icon: "🔥", baseName: "Feuerstein",  typeLabel: "Feuer" },
  wasser:  { icon: "💧", baseName: "Wasserstein", typeLabel: "Wasser" },
  elektro: { icon: "⚡", baseName: "Donnerstein", typeLabel: "Elektro" },
  pflanze: { icon: "🍃", baseName: "Blattstein",  typeLabel: "Pflanze" }
};

function calculateElementalDamage(attacker, defender, baseDamage, isSpecial = false) {
  const atkType = (attacker?.type || "normal").toLowerCase();
  const defType = (defender?.type || "normal").toLowerCase();
  const weaknesses = ELEMENT_WEAKNESSES[defType] || [];
  const isWeaknessHit = weaknesses.includes(atkType);

  let multiplier = 1.0;

  if (defType === "gestein") {
    if (isSpecial) {
      multiplier = isWeaknessHit ? 2.0 : 1.5;
    } else {
      multiplier = isWeaknessHit ? 0.7 : 0.5;
    }
  } else if (isWeaknessHit) {
    multiplier = 1.4;
  }

  return {
    damage: Math.max(1, Math.round(baseDamage * multiplier)),
    multiplier: multiplier,
    isWeaknessHit: isWeaknessHit,
    isRockArmor: defType === "gestein" && !isSpecial
  };
}

/* =========================================================
   VOLLSTÄNDIGE 151 POKÉMON DATENBANK (KANTO REGION)
   ========================================================= */
const POKEMON_DATABASE = [
  { id: 1, name: "Bisasam", type: "pflanze", stage: 0, isRare: true, isSingleStage: false, baseHp: 50, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base1/44_hires.png" },
  { id: 2, name: "Bisaknosp", type: "pflanze", stage: 1, isRare: true, isSingleStage: false, baseHp: 85, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base1/30_hires.png" },
  { id: 3, name: "Bisaflor", type: "pflanze", stage: 2, isRare: true, isSingleStage: false, baseHp: 135, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base1/15_hires.png" },
  { id: 4, name: "Glumanda", type: "feuer", stage: 0, isRare: true, isSingleStage: false, baseHp: 50, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base1/46_hires.png" },
  { id: 5, name: "Glutexo", type: "feuer", stage: 1, isRare: true, isSingleStage: false, baseHp: 85, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base1/24_hires.png" },
  { id: 6, name: "Glurak", type: "feuer", stage: 2, isRare: true, isSingleStage: false, baseHp: 135, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base1/4_hires.png" },
  { id: 7, name: "Schiggy", type: "wasser", stage: 0, isRare: true, isSingleStage: false, baseHp: 50, weakness: "pflanze", cardUrl: "https://images.pokemontcg.io/base1/63_hires.png" },
  { id: 8, name: "Schillok", type: "wasser", stage: 1, isRare: true, isSingleStage: false, baseHp: 85, weakness: "pflanze", cardUrl: "https://images.pokemontcg.io/base1/42_hires.png" },
  { id: 9, name: "Turtok", type: "wasser", stage: 2, isRare: true, isSingleStage: false, baseHp: 135, weakness: "pflanze", cardUrl: "https://images.pokemontcg.io/base1/2_hires.png" },
  { id: 10, name: "Raupy", type: "käfer", stage: 0, isRare: false, isSingleStage: false, baseHp: 35, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base1/45_hires.png" },
  { id: 11, name: "Safcon", type: "käfer", stage: 1, isRare: false, isSingleStage: false, baseHp: 70, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base1/54_hires.png" },
  { id: 12, name: "Smettbo", type: "käfer", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/33_hires.png" },
  { id: 13, name: "Hornliu", type: "käfer", stage: 0, isRare: false, isSingleStage: false, baseHp: 35, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base1/69_hires.png" },
  { id: 14, name: "Kokuna", type: "käfer", stage: 1, isRare: false, isSingleStage: false, baseHp: 70, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base1/33_hires.png" },
  { id: 15, name: "Bibor", type: "käfer", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base1/17_hires.png" },
  { id: 16, name: "Taubsi", type: "normal", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/57_hires.png" },
  { id: 17, name: "Tauboga", type: "normal", stage: 1, isRare: false, isSingleStage: false, baseHp: 75, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/22_hires.png" },
  { id: 18, name: "Tauboss", type: "normal", stage: 2, isRare: false, isSingleStage: false, baseHp: 115, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base2/24_hires.png" },
  { id: 19, name: "Rattfratz", type: "normal", stage: 0, isRare: false, isSingleStage: false, baseHp: 35, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base1/61_hires.png" },
  { id: 20, name: "Rattikarl", type: "normal", stage: 2, isRare: false, isSingleStage: false, baseHp: 105, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base1/40_hires.png" },
  { id: 21, name: "Habitak", type: "normal", stage: 0, isRare: false, isSingleStage: false, baseHp: 35, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base2/62_hires.png" },
  { id: 22, name: "Ibitak", type: "normal", stage: 2, isRare: false, isSingleStage: false, baseHp: 105, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base2/36_hires.png" },
  { id: 23, name: "Rettan", type: "gift", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base3/46_hires.png" },
  { id: 24, name: "Arbok", type: "gift", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base3/31_hires.png" },
  { id: 25, name: "Pikachu", type: "elektro", stage: 0, isRare: true, isSingleStage: false, baseHp: 50, weakness: "boden", cardUrl: "https://images.pokemontcg.io/base1/58_hires.png" },
  { id: 26, name: "Raichu", type: "elektro", stage: 2, isRare: true, isSingleStage: false, baseHp: 125, weakness: "boden", cardUrl: "https://images.pokemontcg.io/base1/14_hires.png" },
  { id: 27, name: "Sandan", type: "boden", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base1/62_hires.png" },
  { id: 28, name: "Sandamer", type: "boden", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base3/41_hires.png" },
  { id: 29, name: "Nidoran♀", type: "gift", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base2/57_hires.png" },
  { id: 30, name: "Nidorina", type: "gift", stage: 1, isRare: false, isSingleStage: false, baseHp: 75, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base2/40_hires.png" },
  { id: 31, name: "Nidoqueen", type: "gift", stage: 2, isRare: false, isSingleStage: false, baseHp: 115, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base2/23_hires.png" },
  { id: 32, name: "Nidoran♂", type: "gift", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base1/55_hires.png" },
  { id: 33, name: "Nidorino", type: "gift", stage: 1, isRare: false, isSingleStage: false, baseHp: 75, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base1/37_hires.png" },
  { id: 34, name: "Nidoking", type: "gift", stage: 2, isRare: false, isSingleStage: false, baseHp: 115, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base1/11_hires.png" },
  { id: 35, name: "Piepi", type: "fee", stage: 0, isRare: true, isSingleStage: false, baseHp: 50, weakness: "stahl", cardUrl: "https://images.pokemontcg.io/base1/5_hires.png" },
  { id: 36, name: "Pixi", type: "fee", stage: 2, isRare: true, isSingleStage: false, baseHp: 125, weakness: "stahl", cardUrl: "https://images.pokemontcg.io/base2/17_hires.png" },
  { id: 37, name: "Vulpix", type: "feuer", stage: 0, isRare: true, isSingleStage: false, baseHp: 50, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base1/68_hires.png" },
  { id: 38, name: "Vulnona", type: "feuer", stage: 2, isRare: true, isSingleStage: false, baseHp: 130, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base1/12_hires.png" },
  { id: 39, name: "Pummeluff", type: "normal", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base2/54_hires.png" },
  { id: 40, name: "Knuddeluff", type: "normal", stage: 2, isRare: false, isSingleStage: false, baseHp: 115, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base2/32_hires.png" },
  { id: 41, name: "Zubat", type: "gift", stage: 0, isRare: false, isSingleStage: false, baseHp: 35, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base3/57_hires.png" },
  { id: 42, name: "Golbat", type: "gift", stage: 2, isRare: false, isSingleStage: false, baseHp: 105, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base3/34_hires.png" },
  { id: 43, name: "Myrapla", type: "pflanze", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/58_hires.png" },
  { id: 44, name: "Duflor", type: "pflanze", stage: 1, isRare: false, isSingleStage: false, baseHp: 75, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/37_hires.png" },
  { id: 45, name: "Giflor", type: "pflanze", stage: 2, isRare: false, isSingleStage: false, baseHp: 115, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/15_hires.png" },
  { id: 46, name: "Paras", type: "käfer", stage: 0, isRare: false, isSingleStage: false, baseHp: 35, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/59_hires.png" },
  { id: 47, name: "Parasek", type: "käfer", stage: 2, isRare: false, isSingleStage: false, baseHp: 105, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/41_hires.png" },
  { id: 48, name: "Bluzuk", type: "käfer", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/63_hires.png" },
  { id: 49, name: "Omot", type: "käfer", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/13_hires.png" },
  { id: 50, name: "Digda", type: "boden", stage: 0, isRare: false, isSingleStage: false, baseHp: 35, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base1/47_hires.png" },
  { id: 51, name: "Digdri", type: "boden", stage: 2, isRare: false, isSingleStage: false, baseHp: 105, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base1/19_hires.png" },
  { id: 52, name: "Mauzi", type: "normal", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base2/56_hires.png" },
  { id: 53, name: "Snobilikat", type: "normal", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base2/42_hires.png" },
  { id: 54, name: "Enton", type: "wasser", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/53_hires.png" },
  { id: 55, name: "Entoron", type: "wasser", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/35_hires.png" },
  { id: 56, name: "Menki", type: "kampf", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base2/55_hires.png" },
  { id: 57, name: "Rasaff", type: "kampf", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base2/43_hires.png" },
  { id: 58, name: "Fukano", type: "feuer", stage: 0, isRare: true, isSingleStage: false, baseHp: 50, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base1/28_hires.png" },
  { id: 59, name: "Arkani", type: "feuer", stage: 2, isRare: true, isSingleStage: false, baseHp: 135, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base1/23_hires.png" },
  { id: 60, name: "Quapsel", type: "wasser", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/59_hires.png" },
  { id: 61, name: "Quaputzi", type: "wasser", stage: 1, isRare: false, isSingleStage: false, baseHp: 75, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/38_hires.png" },
  { id: 62, name: "Quappo", type: "wasser", stage: 2, isRare: false, isSingleStage: false, baseHp: 115, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/13_hires.png" },
  { id: 63, name: "Abra", type: "psycho", stage: 0, isRare: true, isSingleStage: false, baseHp: 50, weakness: "unlicht", cardUrl: "https://images.pokemontcg.io/base1/43_hires.png" },
  { id: 64, name: "Kadabra", type: "psycho", stage: 1, isRare: true, isSingleStage: false, baseHp: 85, weakness: "unlicht", cardUrl: "https://images.pokemontcg.io/base1/32_hires.png" },
  { id: 65, name: "Simsala", type: "psycho", stage: 2, isRare: true, isSingleStage: false, baseHp: 135, weakness: "unlicht", cardUrl: "https://images.pokemontcg.io/base1/1_hires.png" },
  { id: 66, name: "Machollo", type: "kampf", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base1/52_hires.png" },
  { id: 67, name: "Maschock", type: "kampf", stage: 1, isRare: false, isSingleStage: false, baseHp: 75, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base1/34_hires.png" },
  { id: 68, name: "Machomei", type: "kampf", stage: 2, isRare: false, isSingleStage: false, baseHp: 115, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base1/8_hires.png" },
  { id: 69, name: "Knofensa", type: "pflanze", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/49_hires.png" },
  { id: 70, name: "Ultrigaria", type: "pflanze", stage: 1, isRare: false, isSingleStage: false, baseHp: 75, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/48_hires.png" },
  { id: 71, name: "Sarzenia", type: "pflanze", stage: 2, isRare: false, isSingleStage: false, baseHp: 115, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/30_hires.png" },
  { id: 72, name: "Tentacha", type: "wasser", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/56_hires.png" },
  { id: 73, name: "Tentoxa", type: "wasser", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/44_hires.png" },
  { id: 74, name: "Kleinstein", type: "gestein", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base3/47_hires.png" },
  { id: 75, name: "Georok", type: "gestein", stage: 1, isRare: false, isSingleStage: false, baseHp: 75, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base3/37_hires.png" },
  { id: 76, name: "Geowaz", type: "gestein", stage: 2, isRare: false, isSingleStage: false, baseHp: 115, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base3/36_hires.png" },
  { id: 77, name: "Ponita", type: "feuer", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base1/60_hires.png" },
  { id: 78, name: "Gallopa", type: "feuer", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base2/44_hires.png" },
  { id: 79, name: "Flegmon", type: "wasser", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/55_hires.png" },
  { id: 80, name: "Lahmus", type: "wasser", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/43_hires.png" },
  { id: 81, name: "Magnetilo", type: "elektro", stage: 0, isRare: false, isSingleStage: false, baseHp: 35, weakness: "boden", cardUrl: "https://images.pokemontcg.io/base1/53_hires.png" },
  { id: 82, name: "Magneton", type: "elektro", stage: 2, isRare: false, isSingleStage: false, baseHp: 105, weakness: "boden", cardUrl: "https://images.pokemontcg.io/base1/9_hires.png" },
  { id: 83, name: "Porenta", type: "normal", stage: 0, isRare: false, isSingleStage: true, baseHp: 105, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/27_hires.png" },
  { id: 84, name: "Dodu", type: "normal", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/48_hires.png" },
  { id: 85, name: "Dodri", type: "normal", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base2/34_hires.png" },
  { id: 86, name: "Jurob", type: "wasser", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/41_hires.png" },
  { id: 87, name: "Jugong", type: "wasser", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/25_hires.png" },
  { id: 88, name: "Sleima", type: "gift", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base3/48_hires.png" },
  { id: 89, name: "Sleimok", type: "gift", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base3/13_hires.png" },
  { id: 90, name: "Muschas", type: "wasser", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/54_hires.png" },
  { id: 91, name: "Austos", type: "wasser", stage: 2, isRare: false, isSingleStage: false, baseHp: 115, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/32_hires.png" },
  { id: 92, name: "Nebulak", type: "geist", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "unlicht", cardUrl: "https://images.pokemontcg.io/base1/50_hires.png" },
  { id: 93, name: "Alpollo", type: "geist", stage: 1, isRare: false, isSingleStage: false, baseHp: 75, weakness: "unlicht", cardUrl: "https://images.pokemontcg.io/base1/29_hires.png" },
  { id: 94, name: "Gengar", type: "geist", stage: 2, isRare: false, isSingleStage: false, baseHp: 120, weakness: "unlicht", cardUrl: "https://images.pokemontcg.io/base3/5_hires.png" },
  { id: 95, name: "Onix", type: "gestein", stage: 0, isRare: false, isSingleStage: true, baseHp: 115, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base1/56_hires.png" },
  { id: 96, name: "Traumato", type: "psycho", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "unlicht", cardUrl: "https://images.pokemontcg.io/base1/49_hires.png" },
  { id: 97, name: "Hypno", type: "psycho", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "unlicht", cardUrl: "https://images.pokemontcg.io/base3/8_hires.png" },
  { id: 98, name: "Krabby", type: "wasser", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/51_hires.png" },
  { id: 99, name: "Kingler", type: "wasser", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/38_hires.png" },
  { id: 100, name: "Voltobal", type: "elektro", stage: 0, isRare: false, isSingleStage: false, baseHp: 35, weakness: "boden", cardUrl: "https://images.pokemontcg.io/base1/67_hires.png" },
  { id: 101, name: "Lektrobal", type: "elektro", stage: 2, isRare: false, isSingleStage: false, baseHp: 105, weakness: "boden", cardUrl: "https://images.pokemontcg.io/base1/21_hires.png" },
  { id: 102, name: "Owei", type: "pflanze", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/52_hires.png" },
  { id: 103, name: "Kokowei", type: "pflanze", stage: 2, isRare: false, isSingleStage: false, baseHp: 115, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/35_hires.png" },
  { id: 104, name: "Tragosso", type: "boden", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base2/50_hires.png" },
  { id: 105, name: "Knogga", type: "boden", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base2/39_hires.png" },
  { id: 106, name: "Kicklee", type: "kampf", stage: 0, isRare: false, isSingleStage: true, baseHp: 110, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base3/7_hires.png" },
  { id: 107, name: "Nockchan", type: "kampf", stage: 0, isRare: false, isSingleStage: true, baseHp: 110, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base1/7_hires.png" },
  { id: 108, name: "Schlurp", type: "normal", stage: 0, isRare: false, isSingleStage: true, baseHp: 110, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base2/38_hires.png" },
  { id: 109, name: "Smogon", type: "gift", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base1/51_hires.png" },
  { id: 110, name: "Smogmog", type: "gift", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "psycho", cardUrl: "https://images.pokemontcg.io/base3/45_hires.png" },
  { id: 111, name: "Rihorn", type: "boden", stage: 0, isRare: false, isSingleStage: false, baseHp: 45, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base2/61_hires.png" },
  { id: 112, name: "Rizeros", type: "boden", stage: 2, isRare: false, isSingleStage: false, baseHp: 120, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base2/45_hires.png" },
  { id: 113, name: "Chaneira", type: "normal", stage: 0, isRare: true, isSingleStage: true, baseHp: 140, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base1/3_hires.png" },
  { id: 114, name: "Tangela", type: "pflanze", stage: 0, isRare: false, isSingleStage: true, baseHp: 105, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base1/66_hires.png" },
  { id: 115, name: "Kangama", type: "normal", stage: 0, isRare: false, isSingleStage: true, baseHp: 115, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base2/5_hires.png" },
  { id: 116, name: "Seeper", type: "wasser", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/49_hires.png" },
  { id: 117, name: "Seemon", type: "wasser", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/42_hires.png" },
  { id: 118, name: "Goldini", type: "wasser", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base2/53_hires.png" },
  { id: 119, name: "Golking", type: "wasser", stage: 2, isRare: false, isSingleStage: false, baseHp: 110, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base2/46_hires.png" },
  { id: 120, name: "Sterndu", type: "wasser", stage: 0, isRare: false, isSingleStage: false, baseHp: 40, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/65_hires.png" },
  { id: 121, name: "Starmie", type: "wasser", stage: 2, isRare: false, isSingleStage: false, baseHp: 115, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/64_hires.png" },
  { id: 122, name: "Pantimos", type: "psycho", stage: 0, isRare: true, isSingleStage: true, baseHp: 110, weakness: "unlicht", cardUrl: "https://images.pokemontcg.io/base2/6_hires.png" },
  { id: 123, name: "Sichlor", type: "käfer", stage: 0, isRare: true, isSingleStage: true, baseHp: 115, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/10_hires.png" },
  { id: 124, name: "Rossana", type: "eis", stage: 0, isRare: true, isSingleStage: true, baseHp: 110, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base1/31_hires.png" },
  { id: 125, name: "Elektek", type: "elektro", stage: 0, isRare: true, isSingleStage: true, baseHp: 115, weakness: "boden", cardUrl: "https://images.pokemontcg.io/base1/20_hires.png" },
  { id: 126, name: "Magmar", type: "feuer", stage: 0, isRare: true, isSingleStage: true, baseHp: 115, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base3/39_hires.png" },
  { id: 127, name: "Pinsir", type: "käfer", stage: 0, isRare: true, isSingleStage: true, baseHp: 115, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base2/9_hires.png" },
  { id: 128, name: "Tauros", type: "normal", stage: 0, isRare: true, isSingleStage: true, baseHp: 115, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base2/47_hires.png" },
  { id: 129, name: "Karpador", type: "wasser", stage: 0, isRare: false, isSingleStage: false, baseHp: 30, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/35_hires.png" },
  { id: 130, name: "Garados", type: "wasser", stage: 2, isRare: true, isSingleStage: false, baseHp: 140, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base1/6_hires.png" },
  { id: 131, name: "Lapras", type: "wasser", stage: 0, isRare: true, isSingleStage: true, baseHp: 130, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base3/10_hires.png" },
  { id: 132, name: "Ditto", type: "normal", stage: 0, isRare: true, isSingleStage: true, baseHp: 100, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base3/3_hires.png" },
  { id: 133, name: "Evoli", type: "normal", stage: 0, isRare: true, isSingleStage: false, baseHp: 50, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base2/51_hires.png" },
  { id: 134, name: "Aquana", type: "wasser", stage: 2, isRare: true, isSingleStage: false, baseHp: 135, weakness: "elektro", cardUrl: "https://images.pokemontcg.io/base2/12_hires.png" },
  { id: 135, name: "Blitza", type: "elektro", stage: 2, isRare: true, isSingleStage: false, baseHp: 135, weakness: "boden", cardUrl: "https://images.pokemontcg.io/base2/4_hires.png" },
  { id: 136, name: "Flamara", type: "feuer", stage: 2, isRare: true, isSingleStage: false, baseHp: 135, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base2/3_hires.png" },
  { id: 137, name: "Porygon", type: "normal", stage: 0, isRare: true, isSingleStage: true, baseHp: 105, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base1/39_hires.png" },
  { id: 138, name: "Amonitas", type: "gestein", stage: 0, isRare: true, isSingleStage: false, baseHp: 50, weakness: "pflanze", cardUrl: "https://images.pokemontcg.io/base3/52_hires.png" },
  { id: 139, name: "Amoroso", type: "gestein", stage: 2, isRare: true, isSingleStage: false, baseHp: 125, weakness: "pflanze", cardUrl: "https://images.pokemontcg.io/base3/26_hires.png" },
  { id: 140, name: "Kabuto", type: "gestein", stage: 0, isRare: true, isSingleStage: false, baseHp: 50, weakness: "pflanze", cardUrl: "https://images.pokemontcg.io/base3/50_hires.png" },
  { id: 141, name: "Kabutops", type: "gestein", stage: 2, isRare: true, isSingleStage: false, baseHp: 125, weakness: "pflanze", cardUrl: "https://images.pokemontcg.io/base3/9_hires.png" },
  { id: 142, name: "Aerodactyl", type: "gestein", stage: 0, isRare: true, isSingleStage: true, baseHp: 130, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base3/1_hires.png" },
  { id: 143, name: "Relaxo", type: "normal", stage: 0, isRare: true, isSingleStage: true, baseHp: 140, weakness: "kampf", cardUrl: "https://images.pokemontcg.io/base2/11_hires.png" },
  { id: 144, name: "Arktos", type: "eis", stage: 0, isRare: true, isLegendary: true, isSingleStage: true, baseHp: 160, weakness: "feuer", cardUrl: "https://images.pokemontcg.io/base3/2_hires.png" },
  { id: 145, name: "Zapdos", type: "elektro", stage: 0, isRare: true, isLegendary: true, isSingleStage: true, baseHp: 160, weakness: "gestein", cardUrl: "https://images.pokemontcg.io/base1/16_hires.png" },
  { id: 146, name: "Lavados", type: "feuer", stage: 0, isRare: true, isLegendary: true, isSingleStage: true, baseHp: 160, weakness: "wasser", cardUrl: "https://images.pokemontcg.io/base3/12_hires.png" },
  { id: 147, name: "Dratini", type: "drache", stage: 0, isRare: true, isSingleStage: false, baseHp: 50, weakness: "eis", cardUrl: "https://images.pokemontcg.io/base1/26_hires.png" },
  { id: 148, name: "Dragonir", type: "drache", stage: 1, isRare: true, isSingleStage: false, baseHp: 85, weakness: "eis", cardUrl: "https://images.pokemontcg.io/base1/18_hires.png" },
  { id: 149, name: "Dragoran", type: "drache", stage: 2, isRare: true, isSingleStage: false, baseHp: 145, weakness: "eis", cardUrl: "https://images.pokemontcg.io/base3/4_hires.png" },
  { id: 150, name: "Mewtu", type: "psycho", stage: 0, isRare: true, isLegendary: true, isSingleStage: true, baseHp: 200, weakness: "unlicht", cardUrl: "https://images.pokemontcg.io/base1/10_hires.png" },
  { id: 151, name: "Mew", type: "psycho", stage: 0, isRare: true, isLegendary: true, isSingleStage: true, baseHp: 200, weakness: "unlicht", cardUrl: "https://images.pokemontcg.io/basep/9_hires.png" }
];

/* =========================================================
   POKÉMON REAL-LIFE RPG - APP.JS (TEIL 2 VON 4)
   2. STATE, GPS, MENÜS, ITEMS (SUPERTRANK/STEINE) & STARTER
   ========================================================= */

// Menü & UI State
let selectedFlowMode = 'continue';
let activeSlot = null;
let selectedStarter = null;

// Radar State
let isScanning = false;
let scanTimer = null;
let currentScanType = 'quick';

// Training & Trainer-Kampf State
let isTrainingMode = false;
let trainingPartnerMon = null;
let isTrainerBattle = false;
let currentTrainer = null;

// Battle State
let currentEnemy = null;
let playerBattlePokemon = null;
let playerEnergy = 0;
let isEnemyAttacking = false;
let isPlayerTurn = true;
let pendingEvoPokemon = null;
let pendingLevelUpData = null;
let pendingKoInfo = null;
let dodgeTimer = null;
let isDodgeWindowActive = false;
let isEvolutionFinished = false;

// Spieler Daten
let currentSaveData = {
  level: 1,
  exp: 0,
  maxExp: 100,
  pokeballs: 10,
  potions: 2,
  superPotions: 0,
  rareCandies: 0,
  evolutionStones: [],
  scanBoosterUntil: 0,
  pokemonTeam: [],
  pokemonBox: [],
  homePos: null,
  caughtLegendaries: [],
  pokedex: [] // Speichert gefangene/entwickelte IDs (1 bis 151)
};

function registerPokemonInPokedex(nameOrId) {
  if (!currentSaveData.pokedex) currentSaveData.pokedex = [];
  const entry = POKEMON_DATABASE.find(p => p.id === nameOrId || p.name === nameOrId);
  if (entry && !currentSaveData.pokedex.includes(entry.id)) {
    currentSaveData.pokedex.push(entry.id);
    currentSaveData.pokedex.sort((a, b) => a - b);
  }
}

function syncPokedexWithOwned() {
  if (!currentSaveData.pokedex) currentSaveData.pokedex = [];
  const owned = [
    ...(currentSaveData.pokemonTeam || []),
    ...(currentSaveData.pokemonBox || [])
  ];
  owned.forEach(mon => registerPokemonInPokedex(mon.name));
}

function getRequiredExpForLevel(level) {
  const lv = Math.max(1, level || 1);
  const d = lv - 1;
  return 50 + (d * 50) + Math.round(d * d * 2.4);
}

// Geo & Map State
let currentPosition = null;
let targetPokemonCoords = null;
let watchPositionId = null;
let currentHeading = 0;
let currentSpeedKmh = 0;
let drivingModeUntil = 0;
let lastSpeedFix = null;
let homeMap = null;
let homeMarker = null;
let tempHomeCoords = null;
let radarBgMap = null;
let lastRadarMapUpdate = 0;
let lastRadarMapCoords = null;

/* GEO & MAP LOGIK */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function calculateBearing(lat1, lon1, lat2, lon2) {
  const y = Math.sin((lon2 - lon1) * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180);
  const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
            Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos((lon2 - lon1) * Math.PI / 180);
  const brng = Math.atan2(y, x) * 180 / Math.PI;
  return (brng + 360) % 360;
}

function calculateDestination(lat, lon, distanceMeters, bearingDegrees) {
  const R = 6371000;
  const d = distanceMeters / R;
  const brng = bearingDegrees * Math.PI / 180;
  const lat1 = lat * Math.PI / 180;
  const lon1 = lon * Math.PI / 180;
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(brng));
  const lon2 = lon1 + Math.atan2(Math.sin(brng) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
  return { lat: lat2 * 180 / Math.PI, lon: lon2 * 180 / Math.PI };
}

function initGPSLiveTracking() {
  if ("geolocation" in navigator) {
    watchPositionId = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        const newPos = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        let speedKmh = 0;

        if (pos.coords.speed !== null && !isNaN(pos.coords.speed) && pos.coords.speed >= 0) {
          speedKmh = pos.coords.speed * 3.6;
        } else if (lastSpeedFix) {
          const dtSec = (now - lastSpeedFix.time) / 1000;
          if (dtSec >= 1) {
            const movedMeters = calculateDistance(lastSpeedFix.lat, lastSpeedFix.lon, newPos.lat, newPos.lon);
            const calcKmh = (movedMeters / dtSec) * 3.6;
            if (calcKmh < 250) {
              speedKmh = calcKmh;
            }
          }
        }

        lastSpeedFix = { lat: newPos.lat, lon: newPos.lon, time: now };
        currentSpeedKmh = speedKmh;
        if (speedKmh > 15) {
          drivingModeUntil = now + 15000; // 15 Sek. Nachlauf gegen Ampel-/GPS-Flackern
        }

        currentPosition = newPos;
        if (pos.coords.heading !== null && !isNaN(pos.coords.heading)) {
          currentHeading = pos.coords.heading;
        }
        onGPSPositionUpdated();
      },
      (err) => console.log("GPS Fehler:", err),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );
  }
}

function handleOrientation(event) {
  let heading = null;
  if (event.webkitCompassHeading !== undefined && event.webkitCompassHeading !== null) {
    heading = event.webkitCompassHeading;
  } else if (event.alpha !== null) {
    heading = (360 - event.alpha) % 360;
  }
  if (heading !== null && !isNaN(heading)) {
    currentHeading = heading;
    const ringContainer = document.getElementById('radar-ring-container');
    if (ringContainer) {
      ringContainer.style.transform = `rotate(${-currentHeading}deg)`;
    }
  }
}

function openHomeMapModal() {
  document.getElementById('modal-home-map').classList.remove('hidden');
  const startLat = (currentSaveData && currentSaveData.homePos) ? currentSaveData.homePos.lat : (currentPosition ? currentPosition.lat : 51.1657);
  const startLon = (currentSaveData && currentSaveData.homePos) ? currentSaveData.homePos.lon : (currentPosition ? currentPosition.lon : 10.4515);
  tempHomeCoords = { lat: startLat, lon: startLon };

  setTimeout(() => {
    const container = document.getElementById('map-container');
    if (!container) return;
    if (!homeMap) {
      homeMap = L.map('map-container').setView([startLat, startLon], 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(homeMap);
      homeMarker = L.marker([startLat, startLon], { draggable: true }).addTo(homeMap);
      homeMarker.on('dragend', function () {
        const position = homeMarker.getLatLng();
        tempHomeCoords = { lat: position.lat, lon: position.lng };
      });
      homeMap.on('click', function(e) {
        homeMarker.setLatLng(e.latlng);
        tempHomeCoords = { lat: e.latlng.lat, lon: e.latlng.lng };
      });
    } else {
      homeMap.setView([startLat, startLon], 16);
      homeMarker.setLatLng([startLat, startLon]);
    }
    homeMap.invalidateSize();
  }, 300);
}

function searchAddressOnMap() {
  const query = document.getElementById('map-search-input').value;
  if (!query) return;
  fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`)
    .then(res => res.json())
    .then(data => {
      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        homeMap.setView([lat, lon], 17);
        homeMarker.setLatLng([lat, lon]);
        tempHomeCoords = { lat, lon };
      } else {
        alert("Adresse leider nicht gefunden!");
      }
    }).catch(() => alert("Fehler bei der Adresssuche."));
}

let isSettingHomeForNewGame = false;

function saveHomeLocationFromMap() {
  if (tempHomeCoords) {
    currentSaveData.homePos = { ...tempHomeCoords };
    saveCurrentData();
    if (typeof updateHomeZoneUI === 'function') updateHomeZoneUI();
    alert("🏠 Zuhause-Standort erfolgreich gespeichert!");
    document.getElementById('modal-home-map').classList.add('hidden');

    if (isSettingHomeForNewGame) {
      isSettingHomeForNewGame = false;
      showScreen('screen-starter');
    }
  }
}

function closeHomeMapModal() {
  isSettingHomeForNewGame = false;
  document.getElementById('modal-home-map').classList.add('hidden');
}

/* ENTKOPPELTE KOMPASS-RECHTE (OHNE REJECTION-BLOCKER) */
function requestCompassPermission() {
  setTimeout(() => {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission()
          .then(response => {
            if (response === 'granted') {
              window.addEventListener('deviceorientation', handleOrientation, true);
            }
          })
          .catch(err => console.log("Kompass Rechte ignoriert:", err));
      } else {
        if ('ondeviceorientationabsolute' in window) {
          window.addEventListener('deviceorientationabsolute', handleOrientation, true);
        } else if ('ondeviceorientation' in window) {
          window.addEventListener('deviceorientation', handleOrientation, true);
        }
      }
    } catch (e) {
      console.log("Kompass API nicht verfügbar:", e);
    }
  }, 0);
}

/* CINEMATIC INTRO MANAGER (ROBUST & ENTKOPPELT) */
const IntroManager = {
  active: true,
  canInteractiveFinish: false,

  init() {
    const introScreen = document.getElementById('intro-screen');
    if (!introScreen) {
      this.finishIntro();
      return;
    }

    const safeUnlock = () => {
      try { if (typeof unlockAudio === 'function') unlockAudio(); } catch(e){}
      try { if (typeof requestCompassPermission === 'function') requestCompassPermission(); } catch(e){}
    };

    const triggerAudio = () => {
      safeUnlock();
      if (this.canInteractiveFinish || !this.active) {
        this.finishIntro();
      }
    };

    window.addEventListener('touchstart', triggerAudio, { passive: true });
    window.addEventListener('pointerdown', triggerAudio, { passive: true });
    window.addEventListener('click', triggerAudio, { passive: true });

    this.startCardRush();

    setTimeout(() => {
      if (this.active) this.playSlashSound();
    }, 5300);

    setTimeout(() => {
      if (!this.active) return;
      this.canInteractiveFinish = true;
      
      let promptEl = document.querySelector('.start-prompt') || document.getElementById('start-prompt');
      if (!promptEl) {
        promptEl = document.createElement('div');
        promptEl.className = 'start-prompt';
        introScreen.appendChild(promptEl);
      }
      promptEl.innerText = "TIPPE AUF DEN BILDSCHIRM";
      promptEl.classList.add('show-prompt');
    }, 7300);

    setTimeout(() => {
      if (this.active) {
        this.finishIntro();
      }
    }, 9500);
  },

  playWhooshSound() {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const bufferSize = ctx.sampleRate * 0.10;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(500 + Math.random() * 350, now);
      filter.frequency.exponentialRampToValueAtTime(120, now + 0.10);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.10);

      noise.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      noise.start(now);
    } catch(e){}
  },

  playSlashSound() {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const bufferSize = ctx.sampleRate * 0.28;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(4500, now);
      filter.frequency.exponentialRampToValueAtTime(250, now + 0.25);
      filter.Q.value = 4;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.95, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.26);

      noise.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      noise.start(now);
    } catch(e){}
  },

  startCardRush() {
    let cardStream = document.getElementById('cardStream') || document.querySelector('.card-stream');
    
    if (!cardStream) {
      const introScreen = document.getElementById('intro-screen');
      if (introScreen) {
        cardStream = document.createElement('div');
        cardStream.id = 'cardStream';
        cardStream.className = 'card-stream';
        introScreen.appendChild(cardStream);
      } else {
        return;
      }
    }

    const tcgCards = [
      { tcg: 'https://images.pokemontcg.io/base1/4_hires.png', fallback: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/6.png' },
      { tcg: 'https://images.pokemontcg.io/base1/58_hires.png', fallback: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png' },
      { tcg: 'https://images.pokemontcg.io/base1/10_hires.png', fallback: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/150.png' },
      { tcg: 'https://images.pokemontcg.io/base1/2_hires.png', fallback: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/9.png' },
      { tcg: 'https://images.pokemontcg.io/base1/15_hires.png', fallback: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/3.png' },
      { tcg: 'https://images.pokemontcg.io/fossil/5_hires.png', fallback: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/94.png' }
    ];

    const cardCount = 14;
    const totalDuration = 5000;

    for (let i = 0; i < cardCount; i++) {
      setTimeout(() => {
        if (!this.active) return;
        const cardData = tcgCards[i % tcgCards.length];
        const card = document.createElement('div');
        card.className = 'tcg-card';
        card.innerHTML = `<img src="${cardData.tcg}" onerror="this.src='${cardData.fallback}';" alt="Card">`;

        const startX = (Math.random() - 0.5) * 80;
        const startY = (Math.random() - 0.5) * 60;
        const endX = (Math.random() - 0.5) * 380;
        const endY = (Math.random() - 0.5) * 320;
        const rotZ = (Math.random() - 0.5) * 22;
        const rotY = (Math.random() - 0.5) * 18;
        cardStream.appendChild(card);

        if (typeof card.animate === 'function') {
          const animation = card.animate([
            { transform: `translate3d(${startX}px, ${startY}px, -600px) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(0.3)`, opacity: 0 },
            { opacity: 1, offset: 0.15 },
            { opacity: 1, offset: 0.70 },
            { transform: `translate3d(${endX}px, ${endY}px, 400px) rotateY(${rotY * 1.5}deg) rotateZ(${rotZ * 1.5}deg) scale(1.6)`, opacity: 0 }
          ], { duration: 600, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' });

          this.playWhooshSound();
          animation.onfinish = () => card.remove();
        } else {
          setTimeout(() => card.remove(), 600);
        }
      }, i * (totalDuration / cardCount));
    }
  },

  finishIntro() {
    if (!this.active) return;
    this.active = false;
    const introEl = document.getElementById('intro-screen');
    const gameScreen = document.getElementById('game-screen');
    if (introEl) {
      introEl.classList.add('fade-out');
      setTimeout(() => {
        introEl.style.display = 'none';
        if (gameScreen) gameScreen.classList.remove('hidden');
        if (typeof initApp === 'function') initApp();
      }, 500);
    }
  }
};

/* MENÜS & SPIELSTART LOGIK */
function initApp() {
  updateSlotUI();
  initGPSLiveTracking();
  requestCompassPermission();
  showScreen('screen-main-menu');
}

function updateSlotUI() {
  for (let i = 1; i <= 3; i++) {
    const data = localStorage.getItem('pokemon_rl_slot_' + i);
    const infoDiv = document.getElementById(`slot-${i}-info`);
    if (infoDiv) {
      if (data) {
        try {
          const parsed = JSON.parse(data);
          const activeMonName = parsed.pokemonTeam?.[0]?.name || 'Kein Pokémon';
          infoDiv.innerText = `Trainer Lv. ${parsed.level || 1} | ${activeMonName}`;
        } catch (e) {
          console.error(`Fehler beim Lesen von Slot ${i}:`, e);
          infoDiv.innerText = "Fehlerhafter Speicherstand";
        }
      } else {
        infoDiv.innerText = "Leer";
      }
    }
  }
}

function selectFlow(mode) {
  requestCompassPermission();
  selectedFlowMode = mode;
  document.getElementById('slot-screen-title').innerText = 
    (mode === 'new') ? "Neues Spiel: Wähle Slot" : "Spiel Laden: Wähle Slot";
  showScreen('screen-slots');
}

function onSlotSelected(slotNum) {
  activeSlot = slotNum;
  const saved = localStorage.getItem('pokemon_rl_slot_' + activeSlot);

  if (selectedFlowMode === 'continue') {
    if (saved) {
      try {
        currentSaveData = JSON.parse(saved);
        if (!currentSaveData.pokemonBox) currentSaveData.pokemonBox = [];
        loadDashboard();
        showScreen('screen-radar-hud');
      } catch (e) {
        console.error("Fehler beim Laden des Spielstands:", e);
        alert("Der Speicherstand in diesem Slot ist beschädigt und konnte nicht geladen werden.");
      }
    } else {
      alert("Dieser Speicherplatz ist leer! Bitte starte ein Neues Spiel.");
    }
  } else {
    currentSaveData = {
      level: 1,
      exp: 0,
      maxExp: 100,
      pokeballs: 10,
      potions: 2,
      superPotions: 0,
      rareCandies: 0,
      evolutionStones: [],
      scanBoosterUntil: 0,
      pokemonTeam: [],
      pokemonBox: [],
      homePos: null,
      caughtLegendaries: [],
      pokedex: []
    };
    isSettingHomeForNewGame = true;
    openHomeMapModal();
  }
}

function showScreen(screenId) {
  const allScreens = [
    'screen-main-menu',
    'screen-slots',
    'screen-starter',
    'screen-radar-hud',
    'screen-battle'
  ];

  allScreens.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });

  const target = document.getElementById(screenId);
  if (target) target.classList.remove('hidden');

  if (screenId === 'screen-radar-hud' && typeof initOrRefreshRadarBgMap === 'function') {
    initOrRefreshRadarBgMap();
  }
}

function chooseStarter(type, element) {
  document.querySelectorAll('.starter-card').forEach(c => c.classList.remove('selected'));
  element.classList.add('selected');
  selectedStarter = type;
  document.getElementById('confirm-starter-btn').disabled = false;
}

/* STARTER POKÉMON INITIALISIERUNG (EXAKT 50 KP RARE BASIC) */
function confirmStarter() {
  const reqExp = getRequiredExpForLevel(1);
  const starters = {
    bisasam:  { name: "Bisasam", type: "pflanze", stage: 0, isRare: true, isSingleStage: false, level: 1, hp: 50, maxHp: 50, cardUrl: "https://images.pokemontcg.io/base1/44_hires.png", weakness: "feuer", exp: 0, maxExp: reqExp, attack: 10, specialAttack: 16, bonusAttack: 0 },
    glumanda: { name: "Glumanda", type: "feuer", stage: 0, isRare: true, isSingleStage: false, level: 1, hp: 50, maxHp: 50, cardUrl: "https://images.pokemontcg.io/base1/46_hires.png", weakness: "wasser", exp: 0, maxExp: reqExp, attack: 10, specialAttack: 16, bonusAttack: 0 },
    schiggy:  { name: "Schiggy", type: "wasser", stage: 0, isRare: true, isSingleStage: false, level: 1, hp: 50, maxHp: 50, cardUrl: "https://images.pokemontcg.io/base1/63_hires.png", weakness: "pflanze", exp: 0, maxExp: reqExp, attack: 10, specialAttack: 16, bonusAttack: 0 }
  };

  currentSaveData.pokemonTeam = [starters[selectedStarter]];
  currentSaveData.pokemonBox = [];
  currentSaveData.pokeballs = 10;
  currentSaveData.potions = 2;
  currentSaveData.superPotions = 0;
  currentSaveData.rareCandies = 0;
  currentSaveData.evolutionStones = [];
  currentSaveData.scanBoosterUntil = 0;
  currentSaveData.pokedex = [];
  registerPokemonInPokedex(starters[selectedStarter].name);

  // Nur falls zuvor kein Zuhause-Standort auf der Karte gewählt wurde, aktuelles GPS als Fallback nutzen
  if (!currentSaveData.homePos && currentPosition) {
    currentSaveData.homePos = { ...currentPosition };
  }

  saveCurrentData();
  loadDashboard();
  showScreen('screen-radar-hud');
}

function saveCurrentData() {
  if (activeSlot) {
    localStorage.setItem('pokemon_rl_slot_' + activeSlot, JSON.stringify(currentSaveData));
  }
}

function loadDashboard() {
  if (currentSaveData.potions === undefined) currentSaveData.potions = 2;
  if (currentSaveData.superPotions === undefined) currentSaveData.superPotions = 0;
  if (currentSaveData.rareCandies === undefined) currentSaveData.rareCandies = 0;
  if (!Array.isArray(currentSaveData.evolutionStones)) currentSaveData.evolutionStones = [];
  if (currentSaveData.scanBoosterUntil === undefined) currentSaveData.scanBoosterUntil = 0;

  // Falls aus altem Spielstand mehr als 3 Pokémon im Team sind -> Überschuss automatisch in die Box
  if (!currentSaveData.pokemonBox) currentSaveData.pokemonBox = [];
  while (currentSaveData.pokemonTeam && currentSaveData.pokemonTeam.length > 3) {
    const movedMon = currentSaveData.pokemonTeam.pop();
    currentSaveData.pokemonBox.push(movedMon);
  }

  syncPokedexWithOwned();
  [...(currentSaveData.pokemonTeam || []), ...(currentSaveData.pokemonBox || [])].forEach(mon => {
    mon.maxExp = getRequiredExpForLevel(mon.level || 1);
    if ((mon.exp || 0) >= mon.maxExp) {
      mon.exp = mon.maxExp - 1;
    }
  });
  saveCurrentData();

  document.getElementById('scan-active-mon').innerText = currentSaveData.pokemonTeam[0]?.name || '--';
  document.getElementById('menu-item-pokeballs').innerText = currentSaveData.pokeballs;
  
  const potionsEl = document.getElementById('menu-item-potions');
  if (potionsEl) potionsEl.innerText = currentSaveData.potions;
  const candiesEl = document.getElementById('menu-item-candies');
  if (candiesEl) candiesEl.innerText = currentSaveData.rareCandies;

  document.getElementById('menu-trainer-level').innerText = "Level " + currentSaveData.level;

  const expPct = Math.min(100, (currentSaveData.exp / currentSaveData.maxExp) * 100);
  document.getElementById('menu-trainer-exp-bar').style.width = expPct + "%";
  document.getElementById('menu-trainer-exp-text').innerText = `${currentSaveData.exp} / ${currentSaveData.maxExp} EXP`;
  document.getElementById('menu-caught-count').innerText = `${currentSaveData.pokedex.length} / 151`;

  const candyList = document.getElementById('candy-target-list');
  if (candyList) candyList.classList.add('hidden');

  renderExtraItemsUI();
  renderPokemonTeam();
  renderPokedexAlbum();
  if (typeof updateHomeZoneUI === 'function') updateHomeZoneUI();
  if (typeof updateScanBoosterUI === 'function') updateScanBoosterUI();
}

/* ZUSATZ-ITEMS IM BEUTEL (SUPERTRÄNKE, RADAR-BOOSTER, ELEMENTSTEINE) */
function renderExtraItemsUI() {
  const itemsTab = document.getElementById('mtab-content-items');
  if (!itemsTab) return;

  let extraBox = document.getElementById('extra-items-container');
  if (!extraBox) {
    extraBox = document.createElement('div');
    extraBox.id = 'extra-items-container';
    extraBox.style.cssText = "margin-top:12px; display:flex; flex-direction:column; gap:8px;";
    itemsTab.appendChild(extraBox);
  }

  const superPotions = currentSaveData.superPotions || 0;
  const boosterRemainingMs = Math.max(0, (currentSaveData.scanBoosterUntil || 0) - Date.now());
  const boosterText = boosterRemainingMs > 0
    ? `Aktiv (noch ${Math.ceil(boosterRemainingMs / 60000)} Min.)`
    : "Inaktiv";

  const stones = currentSaveData.evolutionStones || [];
  let stonesHtml = `<div style="font-size:12px; color:#888; font-style:italic; padding:4px 0;">Keine Elementsteine im Beutel.</div>`;

  if (stones.length > 0) {
    stonesHtml = stones.map((stone, idx) => {
      const meta = ELEMENT_STONE_META[stone.element] || { icon: "💎", baseName: "Elementstein", typeLabel: stone.element };
      const sizeText = stone.size === 'large' ? 'Groß (Endstufe)' : 'Klein (Basis ➔ Stufe 1)';
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.06); padding:7px 10px; border-radius:8px; gap:8px;">
          <div style="text-align:left; font-size:12px;">
            <strong>${meta.icon} ${stone.label}</strong>
            <div style="font-size:10px; color:#cbd5e1;">${sizeText}</div>
          </div>
          <button type="button" class="btn-primary" style="width:auto; padding:5px 10px; font-size:10px;" onclick="openStoneSelection(${idx})">Einsetzen</button>
        </div>
      `;
    }).join('');
  }

  extraBox.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.35); padding:8px 12px; border-radius:10px;">
      <span style="font-size:13px;">🧪 <strong>Supertränke</strong> <span style="font-size:11px; color:#94a3b8;">(+50 KP im Kampf)</span></span>
      <strong style="color:#38bdf8;">${superPotions}</strong>
    </div>
    <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(250,204,21,0.10); border:1px solid rgba(250,204,21,0.35); padding:8px 12px; border-radius:10px;">
      <span style="font-size:13px;">⚡ <strong>Radar-Booster</strong> <span style="font-size:11px; color:#94a3b8;">(½ Power-Scan)</span></span>
      <strong style="color:${boosterRemainingMs > 0 ? '#4cd137' : '#94a3b8'}; font-size:12px;">${boosterText}</strong>
    </div>
    <div style="background:rgba(168,85,247,0.10); border:1px solid rgba(168,85,247,0.35); padding:10px 12px; border-radius:10px;">
      <div style="font-size:13px; font-weight:bold; color:#e9d5ff; margin-bottom:6px; text-align:left;">💎 Elementsteine (${stones.length})</div>
      <div style="display:flex; flex-direction:column; gap:6px;">${stonesHtml}</div>
      <div id="stone-target-list" class="hidden" style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.12);"></div>
    </div>
  `;
}

function canUseEvolutionStone(mon, stone) {
  if (!mon || !stone) return false;
  const evoData = EVOLUTION_CHAINS[mon.name];
  if (!evoData) return false;
  const monType = (mon.type || '').toLowerCase();
  if (monType !== stone.element) return false;

  const stage = mon.stage || 0;
  if (stone.size === 'small') {
    return stage === 0 && !evoData.isTwoStage;
  }
  if (stone.size === 'large') {
    if (evoData.isTwoStage) return stage === 0;
    return stage === 1;
  }
  return false;
}

function openStoneSelection(stoneIndex) {
  const stones = currentSaveData.evolutionStones || [];
  const stone = stones[stoneIndex];
  const container = document.getElementById('stone-target-list');
  if (!stone || !container) return;

  const matching = (currentSaveData.pokemonTeam || [])
    .map((mon, teamIdx) => ({ mon, teamIdx }))
    .filter(entry => canUseEvolutionStone(entry.mon, stone));

  container.classList.remove('hidden');

  if (matching.length === 0) {
    const meta = ELEMENT_STONE_META[stone.element] || { typeLabel: stone.element };
    const reqText = stone.size === 'small'
      ? `ein Basis-Pokémon (${meta.typeLabel}) aus einer 3-Stufen-Kette`
      : `ein Stufe-1-Pokémon (${meta.typeLabel}) oder ein Basis-Pokémon (${meta.typeLabel}) aus einer 2-Stufen-Kette`;
    container.innerHTML = `<div style="font-size:12px; color:#fca5a5; text-align:left;">Kein passendes Team-Pokémon für <strong>${stone.label}</strong> gefunden. Benötigt: ${reqText}.</div>`;
    return;
  }

  container.innerHTML = `<div style="font-size:12px; color:#ffcb05; font-weight:bold; margin-bottom:6px; text-align:left;">Wähle Pokémon für ${stone.label}:</div>`;
  matching.forEach(({ mon, teamIdx }) => {
    const nextName = EVOLUTION_CHAINS[mon.name]?.next || '???';
    const row = document.createElement('div');
    row.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:6px 8px; margin-bottom:4px; background:rgba(255,255,255,0.08); border-radius:8px; gap:8px;";
    row.innerHTML = `
      <span style="font-size:12px; text-align:left;"><strong>${mon.name}</strong> ➔ <span style="color:#ffcb05;">${nextName}</span></span>
      <button type="button" class="btn-primary" style="width:auto; padding:4px 10px; font-size:10px;" onclick="useEvolutionStoneOn(${stoneIndex}, ${teamIdx})">✨ Entwickeln</button>
    `;
    container.appendChild(row);
  });
}

function useEvolutionStoneOn(stoneIndex, teamIndex) {
  const stones = currentSaveData.evolutionStones || [];
  const stone = stones[stoneIndex];
  const mon = (currentSaveData.pokemonTeam || [])[teamIndex];
  if (!stone || !mon || !canUseEvolutionStone(mon, stone)) return;

  stones.splice(stoneIndex, 1);
  saveCurrentData();
  loadDashboard();
  closeMenuModal();

  pendingEvoPokemon = mon;
  triggerBackgroundEvolution(mon);
}

function openCandySelection() {
  if ((currentSaveData.rareCandies || 0) <= 0) {
    alert("Du hast aktuell kein Sonderbonbon im Beutel! Besiege Trainer, um welche zu gewinnen.");
    return;
  }
  const container = document.getElementById('candy-target-list');
  if (!container) return;

  container.classList.remove('hidden');
  container.innerHTML = `<div style="font-size:12px; color:#ffcb05; font-weight:bold; margin-bottom:6px;">Wähle ein Pokémon für +1 Level:</div>`;

  currentSaveData.pokemonTeam.forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = "pokemon-row";
    row.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:6px 8px; margin-bottom:4px; background:rgba(255,255,255,0.06); border-radius:8px;";
    row.innerHTML = `
      <span style="font-size:13px;"><strong>${p.name}</strong> (Lv. ${p.level} | ${p.maxHp} KP)</span>
      <button type="button" class="btn-primary" style="width:auto; padding:4px 10px; font-size:10px;" onclick="useRareCandyOn(${idx})">🍬 Geben</button>
    `;
    container.appendChild(row);
  });
}

function useRareCandyOn(teamIndex) {
  if ((currentSaveData.rareCandies || 0) <= 0) return;
  const mon = currentSaveData.pokemonTeam[teamIndex];
  if (!mon) return;

  currentSaveData.rareCandies--;
  mon.maxExp = getRequiredExpForLevel(mon.level || 1);
  const expNeeded = Math.max(1, mon.maxExp - (mon.exp || 0));

  const leveledUp = addPokemonExp(mon, expNeeded);

  let triggeredEvo = false;
  if (EVOLUTION_CHAINS[mon.name] && mon.maxHp >= EVOLUTION_CHAINS[mon.name].requiredMaxHp) {
    triggeredEvo = true;
    pendingEvoPokemon = mon;
  }

  saveCurrentData();
  loadDashboard();
  closeMenuModal();

  if (leveledUp && pendingLevelUpData) {
    window._pendingLevelUpInfo = pendingLevelUpData;
    window._launchEvolutionAfterVictory = triggeredEvo;
    closeVictoryOverlay();
  }
}

function renderPokedexAlbum() {
  const grid = document.getElementById('pokedex-grid');
  const progressText = document.getElementById('pokedex-progress-text');
  if (!grid) return;

  const caughtSet = new Set(currentSaveData.pokedex || []);
  if (progressText) {
    progressText.innerText = `${caughtSet.size} / ${POKEMON_DATABASE.length}`;
  }

  grid.innerHTML = POKEMON_DATABASE.map(p => {
    const numStr = `#${String(p.id).padStart(3, '0')}`;
    if (caughtSet.has(p.id)) {
      return `
        <div class="pokedex-slot caught">
          <div class="pokedex-num">${numStr}</div>
          <img src="${p.cardUrl}" alt="${p.name}" loading="lazy">
          <div class="pokedex-name">${p.name}</div>
        </div>
      `;
    } else {
      return `
        <div class="pokedex-slot missing">
          <div class="pokedex-num">${numStr}</div>
          <div class="pokedex-question">?</div>
          <div class="pokedex-name">???</div>
        </div>
      `;
    }
  }).join('');
}

function renderPokemonTeam() {
  const container = document.getElementById('pokemon-team-list');
  if (!container) return;
  container.innerHTML = `
    <h3 style="color:#ffcb05; margin-bottom:10px; font-size:16px;">Dein Team (Max. 3)</h3>
    <div id="team-cards-container" style="display:flex; flex-direction:column; gap:8px;"></div>
    <h3 style="color:#ffcb05; margin:20px 0 10px 0; font-size:16px;">Lagerbox (${currentSaveData.pokemonBox.length})</h3>
    <div id="box-cards-container" style="display:flex; flex-direction:column; gap:8px;"></div>
  `;

  const buildStatBarsHtml = (p) => {
    const level = p.level || 1;
    const hp = p.hp || 0;
    const maxHp = Math.max(1, p.maxHp || 1);
    const exp = p.exp || 0;
    const maxExp = p.maxExp || getRequiredExpForLevel(level);
    const missingExp = Math.max(0, maxExp - exp);

    const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
    const expPct = Math.max(0, Math.min(100, (exp / Math.max(1, maxExp)) * 100));

    return `
      <div style="margin-top:4px; width:145px;">
        <div style="display:flex; justify-content:space-between; font-size:11px; color:#4cd137; margin-bottom:2px;">
          <span>KP: ${hp}/${maxHp}</span>
        </div>
        <div style="width:100%; height:7px; background:rgba(255,255,255,0.14); border-radius:999px; overflow:hidden;">
          <div style="width:${hpPct}%; height:100%; background:#4cd137; border-radius:999px;"></div>
        </div>

        <div style="display:flex; justify-content:space-between; font-size:10px; color:#d8b4fe; margin-top:4px; margin-bottom:1px;">
          <span>EXP: ${exp}/${maxExp}</span>
          <span style="color:#c084fc;">noch ${missingExp}</span>
        </div>
        <div style="width:100%; height:4px; background:rgba(255,255,255,0.10); border-radius:999px; overflow:hidden;">
          <div style="width:${expPct}%; height:100%; background:linear-gradient(90deg, #9333ea, #c084fc); border-radius:999px;"></div>
        </div>
      </div>
    `;
  };

  const teamContainer = document.getElementById('team-cards-container');
  currentSaveData.pokemonTeam.forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = "pokemon-row";
    row.style.cssText = "display:flex; align-items:center; justify-content:space-between; background:rgba(255,255,255,0.08); padding:8px 12px; border-radius:8px; gap:8px;";
    row.innerHTML = `
      <div style="display:flex; align-items:center; gap:10px;">
        <img src="${p.cardUrl}" alt="${p.name}" style="width:40px; flex-shrink:0;">
        <div style="text-align:left;">
          <strong>${p.name}</strong> <span style="font-size:11px; color:#aaa;">Lv. ${p.level}</span>
          ${buildStatBarsHtml(p)}
        </div>
      </div>
      <div style="display:flex; gap:6px; align-items:center; flex-shrink:0;">
        ${idx === 0 ? '<span class="tag-active" style="background:#ffcb05; color:#000; padding:4px 8px; border-radius:4px; font-size:10px; font-weight:bold;">Aktiv</span>' : `<button class="btn-primary" style="font-size:10px; padding:4px 8px;" onclick="setActivePokemon(${idx})">Aktiv setzen</button>`}
        ${currentSaveData.pokemonTeam.length > 1 && idx !== 0 ? `<button class="btn-primary" style="font-size:10px; padding:4px 8px; background:#e74c3c;" onclick="moveToBox(${idx})">In Box</button>` : ''}
      </div>
    `;
    teamContainer.appendChild(row);
  });

  const boxContainer = document.getElementById('box-cards-container');
  if (currentSaveData.pokemonBox.length === 0) {
    boxContainer.innerHTML = `<p style="font-size:12px; color:#888; font-style:italic;">Box ist leer.</p>`;
  } else {
    currentSaveData.pokemonBox.forEach((p, idx) => {
      const row = document.createElement('div');
      row.className = "pokemon-row";
      row.style.cssText = "display:flex; align-items:center; justify-content:space-between; background:rgba(255,255,255,0.04); padding:8px 12px; border-radius:8px; gap:8px;";
      row.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px;">
          <img src="${p.cardUrl}" alt="${p.name}" style="width:40px; flex-shrink:0;">
          <div style="text-align:left;">
            <strong>${p.name}</strong> <span style="font-size:11px; color:#aaa;">Lv. ${p.level}</span>
            ${buildStatBarsHtml(p)}
          </div>
        </div>
        <button class="btn-primary" style="font-size:10px; padding:4px 8px; flex-shrink:0;" onclick="moveToTeam(${idx})">Ins Team</button>
      `;
      boxContainer.appendChild(row);
    });
  }
}

function setActivePokemon(index) {
  const chosen = currentSaveData.pokemonTeam.splice(index, 1)[0];
  currentSaveData.pokemonTeam.unshift(chosen);
  saveCurrentData();
  loadDashboard();
}

function moveToBox(index) {
  const mon = currentSaveData.pokemonTeam.splice(index, 1)[0];
  currentSaveData.pokemonBox.push(mon);
  saveCurrentData();
  loadDashboard();
}

function moveToTeam(index) {
  if (currentSaveData.pokemonTeam.length >= 3) {
    alert("Dein Team ist voll! (Maximal 3 Pokémon im Team).");
    return;
  }
  const mon = currentSaveData.pokemonBox.splice(index, 1)[0];
  currentSaveData.pokemonTeam.push(mon);
  saveCurrentData();
  loadDashboard();
}

function openMenuModal() {
  loadDashboard();
  document.getElementById('modal-menu').classList.remove('hidden');
}

function closeMenuModal() {
  document.getElementById('modal-menu').classList.add('hidden');
}

function switchMenuTab(tabName) {
  ['pokemon', 'items', 'album', 'exp'].forEach(t => {
    document.getElementById(`mtab-content-${t}`).classList.add('hidden');
    document.getElementById(`mtab-btn-${t}`).classList.remove('active');
  });
  document.getElementById(`mtab-content-${tabName}`).classList.remove('hidden');
  document.getElementById(`mtab-btn-${tabName}`).classList.add('active');
}

function exitToMainMenu() {
  clearTimeout(dodgeTimer);
  isDodgeWindowActive = false;
  if(typeof CatchEngine !== 'undefined') CatchEngine.stopCatchSession();
  closeMenuModal();
  cancelScan();
  saveCurrentData();
  updateSlotUI();
  showScreen('screen-main-menu');
}

// --- TAGES-POOL FÜR TRAINER LEVEL 1 BIS 5 (CASE-INSENSITIVE) ---
function getDailyLevel1To5Pool() {
  const fixedTargetIds = ['rattfratz', 'taubsi', 'hornliu', 'raupy'];
  const getCleanId = (p) => (p.id || p.name || '').toLowerCase();

  const fixedPokemon = POKEMON_DATABASE.filter(p => 
    fixedTargetIds.includes(getCleanId(p))
  );

  const commonBasicPool = POKEMON_DATABASE.filter(p => 
    p.stage === 0 && 
    !p.isRare && 
    !p.isSingleStage && 
    !fixedTargetIds.includes(getCleanId(p))
  );

  const d = new Date();
  const dateSeed = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  
  let hash = 0;
  for (let i = 0; i < dateSeed.length; i++) {
    hash = (hash << 5) - hash + dateSeed.charCodeAt(i);
    hash |= 0;
  }

  const dailyChosen = [];
  const tempPool = [...commonBasicPool];
  
  for (let i = 0; i < 6 && tempPool.length > 0; i++) {
    const index = Math.abs(hash + (i * 37)) % tempPool.length;
    dailyChosen.push(tempPool[index]);
    tempPool.splice(index, 1);
  }

  return [...fixedPokemon, ...dailyChosen];
}

/* =========================================================
   POKÉMON REAL-LIFE RPG - APP.JS (TEIL 3 VON 4)
   3. SPAWN-LOGIK, RADAR, HÄNDLER, COACH, KAMPFSYSTEM & FANG-ENGINE
   ========================================================= */

// Kampf-Tracker für EXP-Aufteilung & Gegner-Spezialangriff
let battleParticipants = new Set();
let enemyEnergy = 0;
let enemySpecialThreshold = 4;
let pendingEnemyAttackIsSpecial = false;

function resetEnemySpecialState() {
  enemyEnergy = 0;
  enemySpecialThreshold = Math.floor(Math.random() * 4) + 3; // 3 bis 6 Energiepunkte (4. bis 7. Angriff)
  pendingEnemyAttackIsSpecial = false;
}

/* MATCHUP-PFEILE (GRÜN HOCH = VORTEIL | ROT RUNTER = SCHWÄCHE) */
function getMatchupArrowHtml(myMon, enemyMon) {
  if (!myMon || !enemyMon || typeof ELEMENT_WEAKNESSES === 'undefined') return "";
  const myType = (myMon.type || "normal").toLowerCase();
  const enemyType = (enemyMon.type || "normal").toLowerCase();

  const enemyWeakToMe = (ELEMENT_WEAKNESSES[enemyType] || []).includes(myType);
  const meWeakToEnemy = (ELEMENT_WEAKNESSES[myType] || []).includes(enemyType);

  if (enemyWeakToMe) {
    return `<span title="Sehr effektiv gegen ${enemyMon.name}" style="display:inline-flex; align-items:center; vertical-align:middle; margin-left:5px;"><svg width="14" height="14" viewBox="0 0 24 24" fill="#22c55e" aria-label="Vorteil"><path d="M12 3l8 9h-5v9H9v-9H4l8-9z"/></svg></span>`;
  }
  if (meWeakToEnemy) {
    return `<span title="Schwach gegen ${enemyMon.name}" style="display:inline-flex; align-items:center; vertical-align:middle; margin-left:5px;"><svg width="14" height="14" viewBox="0 0 24 24" fill="#ef4444" aria-label="Nachteil"><path d="M12 21l-8-9h5V3h6v9h5l-8 9z"/></svg></span>`;
  }
  return "";
}

/* TEAM-HILFSFUNKTIONEN (HÖCHSTE STUFE & ZWEITSTÄRKSTES LEVEL) */
function getPlayerMaxStage(team) {
  if (!team || team.length === 0) return 0;
  return Math.max(...team.map(p => (p.isSingleStage ? 2 : (p.stage || 0))));
}

function getSecondStrongestLevel(team) {
  if (!team || team.length === 0) return 1;
  const sorted = team.map(p => p.level || 1).sort((a, b) => b - a);
  return sorted.length >= 2 ? sorted[1] : sorted[0];
}

function pickTrainerPokemonTemplate(targetStage) {
  let candidates = POKEMON_DATABASE.filter(p => {
    if (p.isLegendary) return false;
    if (targetStage === 2) {
      return p.stage === 2 || p.isSingleStage;
    }
    return p.stage === targetStage && !p.isSingleStage;
  });

  if (candidates.length === 0) {
    candidates = POKEMON_DATABASE.filter(p => !p.isLegendary && (p.stage === 0 || p.isSingleStage));
  }

  return candidates[Math.floor(Math.random() * candidates.length)];
}

/* DYNAMISCHE SPAWN-WAHRSCHEINLICHKEIT NACH TEAM-ZUSAMMENSETZUNG
   - Jedes Pokémon der Stufe 1 im Team erhöht die Stufe-1-Chance um 20%
   - Jedes Pokémon der Stufe 2 / Single-Stage im Team erhöht die Stufe-2-Chance um 20%
   - Der Rest verbleibt bei Stufe 0 (Basic)
*/
function determineSpawnStage(team) {
  let stage1Count = 0;
  let stage2Count = 0;

  team.forEach(mon => {
    if (mon.isSingleStage) {
      stage2Count++;
    } else if (mon.stage === 1) {
      stage1Count++;
    } else if (mon.stage === 2) {
      stage2Count++;
    }
  });

  let chanceStage1 = stage1Count * 20;
  let chanceStage2 = stage2Count * 20;

  if (chanceStage1 + chanceStage2 > 100) {
    const total = chanceStage1 + chanceStage2;
    chanceStage1 = Math.round((chanceStage1 / total) * 100);
    chanceStage2 = 100 - chanceStage1;
  }

  const roll = Math.random() * 100;

  if (roll < chanceStage2) {
    return 2;
  } else if (roll < chanceStage2 + chanceStage1) {
    return 1;
  } else {
    return 0;
  }
}

/* =========================================================
   VOLLSTÄNDIGE SPAWN-LOGIK (INKL. STUFEN- & SELEKTIONSFILTER)
   ========================================================= */

function generateWildPokemon(scanType = 'quick') {
  const playerLevel = currentSaveData.level || 1;
  const rareChanceQuick = Math.min(100, playerLevel);          // Trainer-Level × 1 %
  const legendaryChancePower = Math.min(100, playerLevel / 2); // Trainer-Level : 2 %
  const team = currentSaveData.pokemonTeam || [];
  const targetStage = determineSpawnStage(team);

  const ownedNames = new Set([
    ...(currentSaveData.pokemonTeam || []).map(p => p.name),
    ...(currentSaveData.pokemonBox || []).map(p => p.name)
  ]);

  if (!currentSaveData.caughtLegendaries) {
    currentSaveData.caughtLegendaries = [];
  }

  // --- ENDGAME-PRÜFUNG: MEW & MEWTU ---
  const catchableBaseList = POKEMON_DATABASE.filter(p => p.id < 150);
  const hasCaughtThemAll = catchableBaseList.every(p => ownedNames.has(p.name));

  if (hasCaughtThemAll) {
    if (!currentSaveData.caughtLegendaries.includes("Mew")) {
      const mewTemplate = POKEMON_DATABASE.find(p => p.id === 151);
      if (mewTemplate) return createPokemonInstance(mewTemplate);
    } else if (!currentSaveData.caughtLegendaries.includes("Mewtu")) {
      const mewtwoTemplate = POKEMON_DATABASE.find(p => p.id === 150);
      if (mewtwoTemplate) return createPokemonInstance(mewtwoTemplate);
    }
  }

  let candidates = [];

  if (scanType === 'power') {
    // 1. Legendär-Wurf (Arktos, Zapdos, Lavados – je nur 1×): Trainer-Level : 2 %
    const rollLegendary = (Math.random() * 100) < legendaryChancePower;

    if (rollLegendary) {
      candidates = POKEMON_DATABASE.filter(p =>
        p.isLegendary &&
        p.id < 150 &&
        !currentSaveData.caughtLegendaries.includes(p.name) &&
        !ownedNames.has(p.name)
      );
    }

    // 2. Sonst im Power-Scan garantiert ein normales Rare-Pokémon (100 % Rare)
    if (!candidates || candidates.length === 0) {
      candidates = POKEMON_DATABASE.filter(p => {
        if (p.isLegendary) return false;
        if (!p.isRare) return false;

        if (targetStage === 2) {
          return (p.stage === 2 || p.isSingleStage);
        } else {
          return p.stage === targetStage && !p.isSingleStage;
        }
      });
    }

    // Sicherheits-Fallback im Power-Scan: bleibt garantiert Rare
    if (!candidates || candidates.length === 0) {
      candidates = POKEMON_DATABASE.filter(p => !p.isLegendary && p.isRare);
    }
  } else {
    // Schneller Scan: Normale Rare-Pokémon mit Trainer-Level × 1 % (keine Legendären)
    const wantRare = (Math.random() * 100) < rareChanceQuick;

    candidates = POKEMON_DATABASE.filter(p => {
      if (p.isLegendary) return false;
      if (p.isRare !== wantRare) return false;

      if (targetStage === 2) {
        return (p.stage === 2 || p.isSingleStage);
      } else {
        return p.stage === targetStage && !p.isSingleStage;
      }
    });
  }

  if (!candidates || candidates.length === 0) {
    candidates = POKEMON_DATABASE.filter(p => !p.isLegendary && !p.isRare && p.stage === 0);
  }
  if (!candidates || candidates.length === 0) {
    candidates = POKEMON_DATABASE.filter(p => !p.isLegendary);
  }

  const template = candidates[Math.floor(Math.random() * candidates.length)];
  return createPokemonInstance(template);
}

function createPokemonInstance(template) {
  return {
    name: template.name,
    type: template.type,
    stage: template.stage || 0,
    isRare: template.isRare || false,
    isSingleStage: template.isSingleStage || false,
    isLegendary: template.isLegendary || false,
    baseHp: template.baseHp,
    level: 1,
    hp: template.baseHp,
    maxHp: template.baseHp,
    cardUrl: template.cardUrl,
    weakness: template.weakness,
    exp: 0,
    maxExp: getRequiredExpForLevel(1),
    attack: Math.round(template.baseHp * 0.20),
    specialAttack: Math.round(template.baseHp * 0.30),
    bonusAttack: 0
  };
}

/* RADAR-STEUERUNG */
function openScanModal() {
  requestCompassPermission();
  if (isScanning || targetPokemonCoords) {
    cancelScan();
    return;
  }
  updateScanBoosterUI();
  document.getElementById('modal-scan').classList.remove('hidden');
}

function closeScanModal() {
  document.getElementById('modal-scan').classList.add('hidden');
}

function isScanBoosterActive() {
  return Date.now() < (currentSaveData?.scanBoosterUntil || 0);
}

function updateScanBoosterUI() {
  const radarScreen = document.getElementById('screen-radar-hud');
  if (!radarScreen) return;

  let badge = document.getElementById('scan-booster-badge');
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'scan-booster-badge';
    badge.style.cssText = "position:absolute; top:72px; left:16px; background:rgba(250, 204, 21, 0.2); border:2px solid #facc15; color:#fef08a; padding:6px 12px; border-radius:20px; font-size:11px; font-weight:bold; display:none; align-items:center; gap:5px; z-index:50; box-shadow:0 4px 12px rgba(0,0,0,0.4); backdrop-filter:blur(4px); pointer-events:none;";
    radarScreen.appendChild(badge);
  }

  const remainingMs = Math.max(0, (currentSaveData?.scanBoosterUntil || 0) - Date.now());
  if (remainingMs > 0) {
    const mins = Math.ceil(remainingMs / 60000);
    badge.innerHTML = `<span>⚡</span><span>Booster ${mins}m</span>`;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
}

/* SOFORT-EREIGNIS FÜR 5 POKÉBÄLLE (NUR UNTERWEGS, NICHT ZUHAUSE ODER IM FAHRMODUS) */
const INSTANT_SPAWN_COST = 5;

function updateInstantSpawnButtonUI() {
  const radarScreen = document.getElementById('screen-radar-hud');
  if (!radarScreen) return;

  let btn = document.getElementById('btn-instant-spawn');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'btn-instant-spawn';
    btn.type = 'button';
    btn.className = 'btn-primary';
    btn.style.cssText = "position:relative; z-index:30; flex-shrink:0; margin:0 auto 10px auto; width:calc(100% - 40px); max-width:260px; display:flex; align-items:center; justify-content:center; gap:8px; background:linear-gradient(135deg, #dc2626, #ea580c); border:2px solid #facc15; color:#fff; font-weight:bold; font-size:13px; padding:10px 14px; border-radius:14px; box-shadow:0 4px 12px rgba(220,38,38,0.35); cursor:pointer;";
    btn.onclick = triggerInstantQuickSpawn;

    const hudFooter = radarScreen.querySelector('.hud-footer');
    if (hudFooter) {
      radarScreen.insertBefore(btn, hudFooter);
    } else {
      radarScreen.appendChild(btn);
    }
  }

  const inHomeZone = (typeof isWithinHomeZone === 'function' && isWithinHomeZone());
  const inDriving = (typeof isDrivingMode === 'function' && isDrivingMode());

  if (inHomeZone || inDriving) {
    btn.style.display = 'none';
    return;
  }

  btn.style.display = 'flex';
  const balls = currentSaveData?.pokeballs || 0;
  const canAfford = balls >= INSTANT_SPAWN_COST;
  btn.style.opacity = canAfford ? "1" : "0.45";
  btn.innerHTML = `<span aria-hidden="true">🔴</span><span>SOFORT-EREIGNIS (${INSTANT_SPAWN_COST} Bälle)</span>`;
}

function triggerInstantQuickSpawn() {
  if (typeof requestCompassPermission === 'function') requestCompassPermission();
  if (typeof unlockAudio === 'function') unlockAudio();

  if ((typeof isWithinHomeZone === 'function' && isWithinHomeZone()) ||
      (typeof isDrivingMode === 'function' && isDrivingMode())) {
    updateInstantSpawnButtonUI();
    return;
  }

  const team = currentSaveData?.pokemonTeam || [];
  if (team.length === 0) return;

  const balls = currentSaveData.pokeballs || 0;
  if (balls < INSTANT_SPAWN_COST) {
    alert(`Du benötigst mindestens ${INSTANT_SPAWN_COST} Pokébälle für ein sofortiges Pokémon-Ereignis! (Aktuell: ${balls})`);
    return;
  }

  const confirmed = confirm(
    `Möchtest du wirklich ${INSTANT_SPAWN_COST} Pokébälle für ein sofortiges Pokémon-Ereignis ausgeben?\n(Pokébälle: ${balls} ➔ ${balls - INSTANT_SPAWN_COST})`
  );
  if (!confirmed) return;

  cancelScan();

  currentSaveData.pokeballs -= INSTANT_SPAWN_COST;
  saveCurrentData();
  loadDashboard();
  updateInstantSpawnButtonUI();

  currentScanType = 'quick';
  triggerVibration([150, 80, 150]);
  try { playBeep(740, 0.15); } catch (e) {}
  triggerRadarEncounter();
}

setInterval(() => {
  if (typeof updateScanBoosterUI === 'function') updateScanBoosterUI();
  if (typeof updateHomeZoneUI === 'function') updateHomeZoneUI();
}, 5000);

// Bewegungs-Tracker für laufenden Scan (30 Sek. ohne >=15 m -> +20 Sek. Rücksprung, gedeckelt auf Startdauer)
const SCAN_STALL_CHECK_MS = 30000;
const SCAN_STALL_PENALTY_MS = 20000;
const SCAN_MIN_MOVE_METERS = 15;
let scanRemainingMs = 0;
let scanInitialDurationMs = 0;
let scanLastTickTime = 0;
let scanMoveAnchorPos = null;
let scanMoveAnchorTime = 0;
let scanStallNoticeUntil = 0;

function updateScanningStatusText(now = Date.now()) {
  if (!isScanning) return;
  const statusText = document.getElementById('radar-status-text');
  if (!statusText) return;

  if (now < scanStallNoticeUntil) {
    statusText.innerText = "🚶 Bewege dich weiter – Signal schwindet (+20s)!";
    return;
  }

  const boosterActive = isScanBoosterActive();
  statusText.innerText = (currentScanType === 'power' && boosterActive)
    ? "⚡ Power-Scan (Booster aktiv)..."
    : "Scanne Umgebung...";
}

function checkScanMovement(now = Date.now()) {
  if (!isScanning) return;

  const exempt = (typeof isWithinHomeZone === 'function' && isWithinHomeZone()) ||
                 (typeof isDrivingMode === 'function' && isDrivingMode());

  if (exempt) {
    scanMoveAnchorTime = now;
    if (currentPosition) {
      scanMoveAnchorPos = { lat: currentPosition.lat, lon: currentPosition.lon };
    }
    if (scanStallNoticeUntil > 0) {
      scanStallNoticeUntil = 0;
      updateScanningStatusText(now);
    }
    return;
  }

  if (!currentPosition) return;

  if (!scanMoveAnchorPos) {
    scanMoveAnchorPos = { lat: currentPosition.lat, lon: currentPosition.lon };
    scanMoveAnchorTime = now;
    return;
  }

  const movedMeters = calculateDistance(
    scanMoveAnchorPos.lat, scanMoveAnchorPos.lon,
    currentPosition.lat, currentPosition.lon
  );

  if (movedMeters >= SCAN_MIN_MOVE_METERS) {
    scanMoveAnchorPos = { lat: currentPosition.lat, lon: currentPosition.lon };
    scanMoveAnchorTime = now;
    if (scanStallNoticeUntil > 0) {
      scanStallNoticeUntil = 0;
      updateScanningStatusText(now);
    }
  }
}

function tickScanProcess() {
  if (!isScanning) {
    clearInterval(scanTimer);
    scanTimer = null;
    return;
  }

  const now = Date.now();
  const elapsed = Math.max(0, now - scanLastTickTime);
  scanLastTickTime = now;

  checkScanMovement(now);
  scanRemainingMs -= elapsed;

  const exempt = (typeof isWithinHomeZone === 'function' && isWithinHomeZone()) ||
                 (typeof isDrivingMode === 'function' && isDrivingMode());

  if (!exempt && scanMoveAnchorPos && (now - scanMoveAnchorTime) >= SCAN_STALL_CHECK_MS) {
    const cycles = Math.floor((now - scanMoveAnchorTime) / SCAN_STALL_CHECK_MS);
    scanRemainingMs = Math.min(scanInitialDurationMs, scanRemainingMs + (cycles * SCAN_STALL_PENALTY_MS));
    scanMoveAnchorTime = now;
    if (currentPosition) {
      scanMoveAnchorPos = { lat: currentPosition.lat, lon: currentPosition.lon };
    }
    scanStallNoticeUntil = now + 5000;
  }

  if (scanRemainingMs <= 0) {
    clearInterval(scanTimer);
    scanTimer = null;
    triggerSignalDetected();
    return;
  }

  updateScanningStatusText(now);
}

function startScanProcess(type) {
  closeScanModal();
  clearInterval(scanTimer);
  clearTimeout(scanTimer);
  scanTimer = null;

  currentScanType = type;
  isScanning = true;

  const triggerBtn = document.getElementById('btn-scan-trigger');
  const ringContainer = document.getElementById('radar-ring-container');

  const boosterActive = isScanBoosterActive();
  const powerFactor = boosterActive ? 0.5 : 1.0;

  triggerBtn.innerHTML = `<span aria-hidden="true">🛑</span><span>SCAN ABBRECHEN</span>`;
  ringContainer.className = "radar-rings state-scanning";

  // Im Heim-Bereich: Quick Scan 10–30 Sek. | Unterwegs: 30–180 Sek. | Power-Scan: 30–45 Min. (halbiert mit Booster)
  const durationMs = (type === 'quick')
    ? (isWithinHomeZone() ? (Math.random() * 20 + 10) * 1000 : (Math.random() * 150 + 30) * 1000)
    : ((Math.random() * 15 + 30) * 60 * 1000) * powerFactor;
    
  const now = Date.now();
  scanInitialDurationMs = durationMs;
  scanRemainingMs = durationMs;
  scanLastTickTime = now;
  scanMoveAnchorPos = currentPosition ? { lat: currentPosition.lat, lon: currentPosition.lon } : null;
  scanMoveAnchorTime = now;
  scanStallNoticeUntil = 0;

  updateScanningStatusText(now);
  scanTimer = setInterval(tickScanProcess, 1000);
}

function forceDevSpawn() {
  clearInterval(scanTimer);
  clearTimeout(scanTimer);
  scanTimer = null;
  isScanning = false;
  scanStallNoticeUntil = 0;
  currentScanType = 'quick';

  if (!currentPosition) {
    currentPosition = { lat: 51.1657, lon: 10.4515 };
  }

  const randomDistance = 9.5 + Math.random();
  const randomBearing = Math.random() * 360;
  targetPokemonCoords = calculateDestination(currentPosition.lat, currentPosition.lon, randomDistance, randomBearing);

  triggerSignalDetected();
}

function triggerSignalDetected() {
  clearInterval(scanTimer);
  clearTimeout(scanTimer);
  scanTimer = null;
  isScanning = false;
  scanStallNoticeUntil = 0;
  triggerVibration([300, 100, 300]);

  if (!targetPokemonCoords) {
    if (currentPosition) {
      const randomDistance = 9.5 + Math.random();
      const randomBearing = Math.random() * 360;
      targetPokemonCoords = calculateDestination(currentPosition.lat, currentPosition.lon, randomDistance, randomBearing);
    } else {
      currentPosition = { lat: 51.1657, lon: 10.4515 };
      const randomBearing = Math.random() * 360;
      targetPokemonCoords = calculateDestination(currentPosition.lat, currentPosition.lon, 10, randomBearing);
    }
  }

  const ringContainer = document.getElementById('radar-ring-container');
  const statusText = document.getElementById('radar-status-text');
  const triggerBtn = document.getElementById('btn-scan-trigger');
  const scareBtn = document.getElementById('btn-scare-overlay');

  ringContainer.className = "radar-rings state-detected";
  statusText.innerText = "⚠️ SIGNAL IN DER NÄHE!";
  triggerBtn.innerHTML = `<span aria-hidden="true">🛑</span><span>ENTFERNEN</span>`;

  if (scareBtn) scareBtn.classList.remove('hidden');

  triggerVibration([800, 200, 800, 200, 800]);

  try { playBeep(880, 0.4); } catch(e){}
  sendNotification("Pokémon MOVE", "⚠️ Ein Signal ist in deiner Nähe aufgetaucht!");

  updateBlipPosition();
}

function scarePokemon() {
  if (!currentPosition) return;
  const randomDistance = 9.5 + Math.random();
  const randomBearing = Math.random() * 360;
  targetPokemonCoords = calculateDestination(currentPosition.lat, currentPosition.lon, randomDistance, randomBearing);
  try { playBeep(1000, 0.15); } catch(e){}
  updateBlipPosition();
}

function isDrivingMode() {
  return currentSpeedKmh > 15 || Date.now() < drivingModeUntil;
}

function updateHomeZoneUI() {
  const radarScreen = document.getElementById('screen-radar-hud');
  if (!radarScreen) return;

  let badge = document.getElementById('home-zone-badge');
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'home-zone-badge';
    badge.style.cssText = "position:absolute; top:72px; right:16px; background:rgba(16, 185, 129, 0.2); border:2px solid #10b981; color:#ecfdf5; padding:6px 12px; border-radius:20px; font-size:12px; font-weight:bold; display:none; align-items:center; gap:6px; z-index:50; box-shadow:0 4px 12px rgba(0,0,0,0.4); backdrop-filter:blur(4px); pointer-events:none;";
    radarScreen.appendChild(badge);
  }

  if (isDrivingMode()) {
    badge.style.background = "rgba(245, 158, 11, 0.22)";
    badge.style.borderColor = "#f59e0b";
    badge.style.color = "#fef3c7";
    badge.innerHTML = `<span style="font-size:16px;">🚗</span><span>Fahrmodus</span>`;
    badge.style.display = 'flex';
  } else if (typeof isWithinHomeZone === 'function' && isWithinHomeZone()) {
    badge.style.background = "rgba(16, 185, 129, 0.2)";
    badge.style.borderColor = "#10b981";
    badge.style.color = "#ecfdf5";
    badge.innerHTML = `<span style="font-size:16px;">🏠</span><span>Zuhause</span>`;
    badge.style.display = 'flex';
    } else {
    badge.style.display = 'none';
  }

  if (typeof updateInstantSpawnButtonUI === 'function') updateInstantSpawnButtonUI();
}

/* =========================================================
   LATENTE RADAR-HINTERGRUNDKARTE (CARTODB DARK NO-LABELS)
   - Zoom 18: Straßen, Wege & Gebäude im Pokémon-GO-Stil ohne Text-Labels
   - Kompass-Drehung automatisch synchron mit #radar-ring-container
   - Im Fahrmodus (>15 km/h) gedrosselt auf 1 Update alle 2,5 Sek.
   ========================================================= */
const RADAR_MAP_ZOOM = 18;
const RADAR_MAP_OPACITY = 0.45;
const RADAR_MAP_DRIVING_THROTTLE_MS = 2500;
const RADAR_MAP_WALK_THROTTLE_MS = 800;

function ensureRadarBgMapContainer() {
  const ringContainer = document.getElementById('radar-ring-container');
  const radarScreen = document.getElementById('screen-radar-hud');
  if (!ringContainer || !radarScreen) return null;

  if (!document.getElementById('radar-bg-map-styles')) {
    const style = document.createElement('style');
    style.id = 'radar-bg-map-styles';
    style.textContent = `
      #radar-bg-map-wrap .leaflet-container {
        background: transparent !important;
      }
      #radar-bg-map-wrap .leaflet-tile-pane {
        filter: brightness(1.65) contrast(1.25);
      }
    `;
    document.head.appendChild(style);
  }

  let wrap = document.getElementById('radar-bg-map-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'radar-bg-map-wrap';
    wrap.style.cssText = `
      position: absolute;
      inset: 0;
      border-radius: 50%;
      overflow: hidden;
      pointer-events: none;
      z-index: 0;
      opacity: ${RADAR_MAP_OPACITY};
      isolation: isolate;
      -webkit-mask-image: radial-gradient(circle, rgba(0,0,0,1) 50%, rgba(0,0,0,0) 95%);
      mask-image: radial-gradient(circle, rgba(0,0,0,1) 50%, rgba(0,0,0,0) 95%);
    `;
    // 130 % Größe verhindert leere Kachel-Ecken beim Drehen mit dem Kompass
    wrap.innerHTML = `<div id="radar-bg-map" style="position:absolute; top:-15%; left:-15%; width:130%; height:130%; pointer-events:none;"></div>`;
    ringContainer.insertBefore(wrap, ringContainer.firstChild);
  }

  if (!document.getElementById('radar-bg-map-credit')) {
    const credit = document.createElement('div');
    credit.id = 'radar-bg-map-credit';
    credit.style.cssText = "position:absolute; bottom:6px; right:10px; font-size:9px; color:rgba(203,213,225,0.4); pointer-events:none; z-index:40;";
    credit.innerText = "© OpenStreetMap · CARTO";
    radarScreen.appendChild(credit);
  }

  return document.getElementById('radar-bg-map');
}

function initOrRefreshRadarBgMap() {
  if (typeof updateInstantSpawnButtonUI === 'function') updateInstantSpawnButtonUI();
  if (typeof L === 'undefined') return;
  const mapEl = ensureRadarBgMapContainer();
  if (!mapEl) return;
  const fallbackCenter = currentPosition
    || (currentSaveData && currentSaveData.homePos)
    || { lat: 51.1657, lon: 10.4515 };

  if (!radarBgMap) {
    radarBgMap = L.map(mapEl, {
      center: [fallbackCenter.lat, fallbackCenter.lon],
      zoom: RADAR_MAP_ZOOM,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      touchZoom: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
      tap: false,
      fadeAnimation: false,
      zoomAnimation: false
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png?key=cb1_5nq8_1_a6bbbebebc2e760af30cdda2', {
      subdomains: 'abcd',
      maxZoom: 20,
      maxNativeZoom: 19
    }).addTo(radarBgMap);

    lastRadarMapCoords = { ...fallbackCenter };
    lastRadarMapUpdate = Date.now();
  }

  setTimeout(() => {
    if (radarBgMap) {
      radarBgMap.invalidateSize(false);
      updateRadarBgMap(true);
    }
  }, 150);
}

function updateRadarBgMap(force = false) {
  if (typeof L === 'undefined') return;

  const radarScreen = document.getElementById('screen-radar-hud');
  if (!radarScreen || radarScreen.classList.contains('hidden')) return;

  const coords = currentPosition || (currentSaveData && currentSaveData.homePos);
  if (!coords) return;

  if (!radarBgMap) {
    initOrRefreshRadarBgMap();
    return;
  }

  const now = Date.now();
  const driving = (typeof isDrivingMode === 'function') && isDrivingMode();
  const throttleMs = driving ? RADAR_MAP_DRIVING_THROTTLE_MS : RADAR_MAP_WALK_THROTTLE_MS;
  const minMoveMeters = driving ? 5 : 1.5;

  if (!force) {
    if ((now - lastRadarMapUpdate) < throttleMs) return;
    if (lastRadarMapCoords) {
      const moved = calculateDistance(lastRadarMapCoords.lat, lastRadarMapCoords.lon, coords.lat, coords.lon);
      if (moved < minMoveMeters) return;
    }
  }

  lastRadarMapUpdate = now;
  lastRadarMapCoords = { lat: coords.lat, lon: coords.lon };
  radarBgMap.setView([coords.lat, coords.lon], RADAR_MAP_ZOOM, { animate: false });
}

function onGPSPositionUpdated() {
  updateHomeZoneUI();
  updateScanBoosterUI();
  updateRadarBgMap();
  if (isScanning) checkScanMovement(Date.now());

  const ringContainer = document.getElementById('radar-ring-container');
  if (ringContainer && !isNaN(currentHeading)) {
    ringContainer.style.transform = `rotate(${-currentHeading}deg)`;
  }

  // Pokéball sofort sperren, falls während eines laufenden Wildkampfs losgefahren wird
  if (isDrivingMode()) {
    const catchBtn = document.getElementById('battle-ready-ball');
    if (catchBtn) catchBtn.classList.add('hidden');
  }

  if (targetPokemonCoords && currentPosition) {
    updateBlipPosition();
  }
}

function updateBlipPosition() {
  const blip = document.getElementById('pokemon-radar-blip');
  if (!targetPokemonCoords || !currentPosition || !blip) return;

  blip.classList.remove('hidden');

  const distMeters = calculateDistance(
    currentPosition.lat, currentPosition.lon,
    targetPokemonCoords.lat, targetPokemonCoords.lon
  );

  const absoluteBearing = calculateBearing(
    currentPosition.lat, currentPosition.lon,
    targetPokemonCoords.lat, targetPokemonCoords.lon
  );

  const inHomeZone = (typeof isWithinHomeZone === 'function' && isWithinHomeZone());
  const inDrivingMode = isDrivingMode();

  if (inDrivingMode || inHomeZone) {
    document.getElementById('radar-status-text').innerText = inDrivingMode
      ? `🚗 Fahrmodus – Tippe auf den Punkt!`
      : `🏠 Zuhause (~${Math.round(distMeters)}m) – Tippe auf den Punkt!`;
    blip.style.pointerEvents = 'auto';
    blip.style.cursor = 'pointer';

    const startTapEncounter = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (!targetPokemonCoords) return;

      triggerVibration([200, 100, 200]);
      blip.classList.add('hidden');
      const scareBtn = document.getElementById('btn-scare-overlay');
      if (scareBtn) scareBtn.classList.add('hidden');
      targetPokemonCoords = null;

      triggerRadarEncounter();
    };

    blip.onclick = startTapEncounter;
    blip.ontouchstart = startTapEncounter;
  } else {
    document.getElementById('radar-status-text').innerText = `Entfernung: ~${Math.round(distMeters)}m`;
    blip.onclick = null;
    blip.ontouchstart = null;
    blip.style.pointerEvents = 'none';
    blip.style.cursor = 'default';
  }

  if (distMeters <= 3) {
    blip.classList.add('hidden');
    const scareBtn = document.getElementById('btn-scare-overlay');
    if (scareBtn) scareBtn.classList.add('hidden');
    targetPokemonCoords = null;
    triggerRadarEncounter();
    return;
  }

  const outerRingRadius = 130;
  const maxSearchRange = 10;
  const maxPixelRadius = inDrivingMode ? 110 : 150;
  const pixelDist = Math.min(maxPixelRadius, (distMeters / maxSearchRange) * outerRingRadius);

  const rad = absoluteBearing * Math.PI / 180;
  const x = 165 + pixelDist * Math.sin(rad);
  const y = 165 - pixelDist * Math.cos(rad);

  blip.style.left = x + "px";
  blip.style.top = y + "px";
}

/* RADAR-BEGEGNUNGEN:
   - Power-Scan: 100% Wildes Pokémon (garantiert Rare oder Legendär)
   - Schneller Scan: 70% Wild | 15% Trainer | 10% Händler | 5% Werte-Coach
*/
function triggerRadarEncounter() {
  try {
    if (currentScanType === 'power') {
      startBattleFromScan();
      return;
    }

    const roll = Math.random() * 100;
    if (roll < 70) {
      startBattleFromScan();
    } else if (roll < 85) {
      startTrainerBattle();
    } else if (roll < 95) {
      openMerchantEncounter();
    } else {
      openStatCoachEncounter();
    }
  } catch (err) {
    console.error("Fehler beim Starten der Begegnung, erzwinge wilden Kampf:", err);
    startBattleFromScan();
  }
}

/* =========================================================
   REISENDER HÄNDLER (10% BEGEGNUNG)
   ========================================================= */
let currentMerchantOffer = null;

function ensureEncounterModals() {
  const host = document.getElementById('game-screen') || document.body;

  if (!document.getElementById('modal-merchant')) {
    const m = document.createElement('div');
    m.id = 'modal-merchant';
    m.className = 'modal-overlay hidden';
    m.style.zIndex = '10020';
    m.innerHTML = `
      <div class="modal-card" style="max-width:360px; width:92%; border-color:#facc15; text-align:left;">
        <div style="text-align:center; margin-bottom:10px;">
          <div style="font-size:36px; line-height:1;">🎒</div>
          <h2 style="color:#ffcb05; margin:6px 0 2px 0; font-size:19px;">Reisender Händler</h2>
          <div style="font-size:12px; color:#cbd5e1;">Tausche Pokébälle gegen seltene Waren!</div>
          <div id="merchant-balls-display" style="margin-top:8px; display:inline-block; background:rgba(255,203,5,0.15); border:1px solid #ffcb05; color:#ffcb05; padding:4px 12px; border-radius:999px; font-size:13px; font-weight:bold;"></div>
        </div>
        <div id="merchant-items-list" style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;"></div>
        <button type="button" class="btn-primary" style="background:#475569;" onclick="closeMerchantEncounter()">Weiterziehen</button>
      </div>
    `;
    host.appendChild(m);
  }

  if (!document.getElementById('modal-stat-coach')) {
    const c = document.createElement('div');
    c.id = 'modal-stat-coach';
    c.className = 'modal-overlay hidden';
    c.style.zIndex = '10020';
    c.innerHTML = `
      <div class="modal-card" style="max-width:360px; width:92%; border-color:#38bdf8; text-align:left;">
        <div style="text-align:center; margin-bottom:10px;">
          <div style="font-size:36px; line-height:1;">🏋️</div>
          <h2 style="color:#38bdf8; margin:6px 0 2px 0; font-size:19px;">Werte-Coach</h2>
          <div style="font-size:12px; color:#cbd5e1;">KP: 100 Bälle | Angriff &amp; Spezial: je 50 Bälle.</div>
          <div id="coach-balls-display" style="margin-top:8px; display:inline-block; background:rgba(56,189,248,0.15); border:1px solid #38bdf8; color:#38bdf8; padding:4px 12px; border-radius:999px; font-size:13px; font-weight:bold;"></div>
        </div>
        <div id="coach-team-select" style="display:flex; gap:6px; justify-content:center; flex-wrap:wrap; margin-bottom:10px;"></div>
        <div id="coach-selected-stats" style="background:rgba(255,255,255,0.06); border-radius:10px; padding:10px; margin-bottom:10px; font-size:12px;"></div>
        <div id="coach-upgrade-buttons" style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;"></div>
        <button type="button" class="btn-primary" style="background:#475569;" onclick="closeStatCoachEncounter()">Training beenden</button>
      </div>
    `;
    host.appendChild(c);
  }
}

function openMerchantEncounter() {
  resetRadarUI();
  ensureEncounterModals();

  const elements = Object.keys(ELEMENT_STONE_META);
  const randEl = elements[Math.floor(Math.random() * elements.length)];
  const isLarge = Math.random() < 0.5;
  const meta = ELEMENT_STONE_META[randEl];

  currentMerchantOffer = {
    potionBought: false,
    superPotionBought: false,
    stoneBought: false,
    boosterBought: false,
    stone: {
      element: randEl,
      size: isLarge ? 'large' : 'small',
      price: isLarge ? 500 : 250,
      label: `${isLarge ? 'Großer' : 'Kleiner'} ${meta.baseName}`,
      icon: meta.icon,
      desc: isLarge
        ? `Entwickelt ${meta.typeLabel}-Stufe-1 oder 2-Stufen-Basis zur Endstufe`
        : `Entwickelt ${meta.typeLabel}-Basis (3-Stufen) auf Stufe 1`
    }
  };

  try {
    playBeep(587.33, 0.12);
    setTimeout(() => playBeep(880, 0.2), 120);
  } catch (e) {}

  renderMerchantModal();
  document.getElementById('modal-merchant').classList.remove('hidden');
}

function renderMerchantModal() {
  if (!currentMerchantOffer) return;
  const balls = currentSaveData.pokeballs || 0;
  const ballsDisplay = document.getElementById('merchant-balls-display');
  if (ballsDisplay) ballsDisplay.innerText = `🔴 Deine Pokébälle: ${balls}`;

  const list = document.getElementById('merchant-items-list');
  if (!list) return;

  const st = currentMerchantOffer.stone;
  const rows = [
    {
      key: 'potion',
      title: '🧪 1× Heiltrank',
      desc: 'Heilt +20 KP im Kampf',
      price: 10,
      bought: currentMerchantOffer.potionBought
    },
    {
      key: 'superPotion',
      title: '🧪 1× Supertrank',
      desc: 'Heilt +50 KP im Kampf',
      price: 20,
      bought: currentMerchantOffer.superPotionBought
    },
    {
      key: 'stone',
      title: `${st.icon} 1× ${st.label}`,
      desc: st.desc,
      price: st.price,
      bought: currentMerchantOffer.stoneBought
    },
    {
      key: 'booster',
      title: '⚡ 1× Radar-Booster',
      desc: '1 Std. halbe Wartezeit im Power-Scan',
      price: 50,
      bought: currentMerchantOffer.boosterBought
    }
  ];

  list.innerHTML = rows.map(r => {
    const canAfford = balls >= r.price;
    const btnHtml = r.bought
      ? `<span style="font-size:11px; color:#4cd137; font-weight:bold; white-space:nowrap;">✓ Gekauft</span>`
      : `<button type="button" class="btn-primary" style="width:auto; padding:6px 10px; font-size:11px; white-space:nowrap; opacity:${canAfford ? '1' : '0.4'};" ${canAfford ? '' : 'disabled'} onclick="buyMerchantItem('${r.key}')">${r.price} 🔴</button>`;

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; background:rgba(255,255,255,0.07); padding:9px 11px; border-radius:10px;">
        <div>
          <div style="font-size:13px; font-weight:bold; color:#fff;">${r.title}</div>
          <div style="font-size:11px; color:#94a3b8;">${r.desc}</div>
        </div>
        ${btnHtml}
      </div>
    `;
  }).join('');
}

function buyMerchantItem(key) {
  if (!currentMerchantOffer) return;
  const balls = currentSaveData.pokeballs || 0;

  if (key === 'potion') {
    if (currentMerchantOffer.potionBought || balls < 10) return;
    currentSaveData.pokeballs -= 10;
    currentSaveData.potions = (currentSaveData.potions || 0) + 1;
    currentMerchantOffer.potionBought = true;
  } else if (key === 'superPotion') {
    if (currentMerchantOffer.superPotionBought || balls < 20) return;
    currentSaveData.pokeballs -= 20;
    currentSaveData.superPotions = (currentSaveData.superPotions || 0) + 1;
    currentMerchantOffer.superPotionBought = true;
  } else if (key === 'stone') {
    const st = currentMerchantOffer.stone;
    if (currentMerchantOffer.stoneBought || balls < st.price) return;
    currentSaveData.pokeballs -= st.price;
    if (!Array.isArray(currentSaveData.evolutionStones)) currentSaveData.evolutionStones = [];
    currentSaveData.evolutionStones.push({
      id: Date.now() + Math.floor(Math.random() * 1000),
      size: st.size,
      element: st.element,
      label: st.label
    });
    currentMerchantOffer.stoneBought = true;
  } else if (key === 'booster') {
    if (currentMerchantOffer.boosterBought || balls < 50) return;
    currentSaveData.pokeballs -= 50;
    const baseTime = Math.max(Date.now(), currentSaveData.scanBoosterUntil || 0);
    currentSaveData.scanBoosterUntil = baseTime + (60 * 60 * 1000);
    currentMerchantOffer.boosterBought = true;
    updateScanBoosterUI();
  }

  try { playBeep(880, 0.15); } catch (e) {}
  saveCurrentData();
  loadDashboard();
  renderMerchantModal();
}

function closeMerchantEncounter() {
  currentMerchantOffer = null;
  const modal = document.getElementById('modal-merchant');
  if (modal) modal.classList.add('hidden');
  showScreen('screen-radar-hud');
}

/* =========================================================
   WERTE-COACH (5% BEGEGNUNG: 100 BÄLLE KP | 50 BÄLLE ATK/SPC)
   ========================================================= */
let selectedCoachTeamIndex = 0;

function openStatCoachEncounter() {
  resetRadarUI();
  ensureEncounterModals();
  selectedCoachTeamIndex = 0;

  try {
    playBeep(523.25, 0.12);
    setTimeout(() => playBeep(659.25, 0.18), 120);
  } catch (e) {}

  renderStatCoachModal();
  document.getElementById('modal-stat-coach').classList.remove('hidden');
}

function selectCoachPokemon(idx) {
  selectedCoachTeamIndex = idx;
  renderStatCoachModal();
}

function renderStatCoachModal() {
  const team = currentSaveData.pokemonTeam || [];
  if (team.length === 0) {
    closeStatCoachEncounter();
    return;
  }
  if (selectedCoachTeamIndex >= team.length) selectedCoachTeamIndex = 0;

  const mon = team[selectedCoachTeamIndex];
  const balls = currentSaveData.pokeballs || 0;

  const ballsDisplay = document.getElementById('coach-balls-display');
  if (ballsDisplay) ballsDisplay.innerText = `🔴 Deine Pokébälle: ${balls}`;

  const selectBox = document.getElementById('coach-team-select');
  if (selectBox) {
    selectBox.innerHTML = team.map((p, idx) => {
      const active = idx === selectedCoachTeamIndex;
      return `
        <button type="button" onclick="selectCoachPokemon(${idx})" style="padding:6px 10px; border-radius:10px; border:2px solid ${active ? '#38bdf8' : 'rgba(255,255,255,0.15)'}; background:${active ? 'rgba(56,189,248,0.2)' : 'rgba(255,255,255,0.05)'}; color:#fff; font-size:12px; font-weight:bold; cursor:pointer;">
          ${p.name} (Lv.${p.level || 1})
        </button>
      `;
    }).join('');
  }

  const currentAtk = mon.attack || (Math.round((mon.maxHp || 50) * 0.20) + (mon.bonusAttack || 0));
  const currentSpc = mon.specialAttack || Math.round((mon.maxHp || 50) * 0.30);

  const statsBox = document.getElementById('coach-selected-stats');
  if (statsBox) {
    statsBox.innerHTML = `
      <div style="display:flex; align-items:center; gap:10px;">
        <img src="${mon.cardUrl}" alt="${mon.name}" style="width:44px; flex-shrink:0;">
        <div>
          <div style="font-size:14px; font-weight:bold; color:#ffcb05;">${mon.name} <span style="font-size:11px; color:#94a3b8;">Lv. ${mon.level || 1}</span></div>
          <div style="margin-top:4px; color:#e2e8f0;">
            ❤️ Max-KP: <strong>${mon.maxHp}</strong> &nbsp;|&nbsp; ⚔️ Angriff: <strong>${currentAtk}</strong> &nbsp;|&nbsp; 🔥 Spezial: <strong>${currentSpc}</strong>
          </div>
        </div>
      </div>
    `;
  }

  const btnBox = document.getElementById('coach-upgrade-buttons');
  if (btnBox) {
    const upgrades = [
      { type: 'hp',  label: '❤️ +5 Max-KP',         sub: `${mon.maxHp} ➔ ${mon.maxHp + 5}`,         price: 100 },
      { type: 'atk', label: '⚔️ +2 Angriff',        sub: `${currentAtk} ➔ ${currentAtk + 2}`,       price: 50 },
      { type: 'spc', label: '🔥 +2 Spezialangriff', sub: `${currentSpc} ➔ ${currentSpc + 2}`,       price: 50 }
    ];

    btnBox.innerHTML = upgrades.map(u => {
      const canAfford = balls >= u.price;
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.07); padding:9px 11px; border-radius:10px; gap:10px;">
          <div>
            <div style="font-size:13px; font-weight:bold; color:#fff;">${u.label}</div>
            <div style="font-size:11px; color:#94a3b8;">${u.sub}</div>
          </div>
          <button type="button" class="btn-primary" style="width:auto; padding:6px 10px; font-size:11px; white-space:nowrap; opacity:${canAfford ? '1' : '0.4'};" ${canAfford ? '' : 'disabled'} onclick="buyStatCoachUpgrade('${u.type}')">${u.price} 🔴</button>
        </div>
      `;
    }).join('');
  }
}

function buyStatCoachUpgrade(statType) {
  const team = currentSaveData.pokemonTeam || [];
  const mon = team[selectedCoachTeamIndex];
  const price = (statType === 'hp') ? 100 : 50;
  if (!mon || (currentSaveData.pokeballs || 0) < price) return;

  currentSaveData.pokeballs -= price;

  if (statType === 'hp') {
    mon.maxHp = (mon.maxHp || 50) + 5;
    mon.hp = Math.min(mon.maxHp, (mon.hp || mon.maxHp) + 5);
    mon.attack = Math.round(mon.maxHp * 0.20) + (mon.bonusAttack || 0);
  } else if (statType === 'atk') {
    mon.bonusAttack = (mon.bonusAttack || 0) + 2;
    mon.attack = Math.round((mon.maxHp || 50) * 0.20) + mon.bonusAttack;
  } else if (statType === 'spc') {
    mon.specialAttack = (mon.specialAttack || Math.round((mon.maxHp || 50) * 0.30)) + 2;
  }

  try {
    playBeep(783.99, 0.12);
    setTimeout(() => playBeep(1046.5, 0.18), 110);
  } catch (e) {}

  saveCurrentData();
  loadDashboard();
  renderStatCoachModal();
}

function closeStatCoachEncounter() {
  const modal = document.getElementById('modal-stat-coach');
  if (modal) modal.classList.add('hidden');
  showScreen('screen-radar-hud');
}

function cancelScan() {
  clearInterval(scanTimer);
  clearTimeout(scanTimer);
  scanTimer = null;
  scanRemainingMs = 0;
  scanInitialDurationMs = 0;
  scanMoveAnchorPos = null;
  scanStallNoticeUntil = 0;
  targetPokemonCoords = null;
  resetRadarUI();
}

function resetRadarUI() {
  isScanning = false;
  document.getElementById('btn-scan-trigger').innerHTML = `<span aria-hidden="true">📡</span><span>SCAN STARTEN</span>`;
  document.getElementById('radar-ring-container').className = "radar-rings";
  document.getElementById('radar-status-text').innerText = "Bereit für Scan...";
  document.getElementById('pokemon-radar-blip').classList.add('hidden');
  const scareBtn = document.getElementById('btn-scare-overlay');
  if (scareBtn) scareBtn.classList.add('hidden');
}

function openTrainingSelection() {
  closeScanModal();

  if (currentSaveData.pokemonTeam.length < 2) {
    alert("Du benötigst mindestens 2 Pokémon in deinem Team für ein Training!");
    return;
  }

  const container = document.getElementById('training-partner-list');
  container.innerHTML = "";

  currentSaveData.pokemonTeam.forEach((p, idx) => {
    if (idx === 0) return;

    const div = document.createElement('div');
    div.className = "pokemon-row";
    div.style.cursor = "pointer";
    div.onclick = () => startTrainingMatch(p);
    div.innerHTML = `
      <div style="display:flex; align-items:center; gap:10px;">
        <img src="${p.cardUrl}" alt="${p.name}" style="width:40px;">
        <div style="text-align:left;">
          <strong>${p.name}</strong> <span style="font-size:11px; color:#aaa;">Lv. ${p.level}</span>
        </div>
      </div>
      <button type="button" class="btn-primary" style="font-size:10px; width:auto; padding:6px 12px;">Wählen</button>
    `;
    container.appendChild(div);
  });

  document.getElementById('modal-training-select').classList.remove('hidden');
}

function closeTrainingSelection() {
  document.getElementById('modal-training-select').classList.add('hidden');
}

function startTrainingMatch(partnerMon) {
  closeTrainingSelection();
  isTrainingMode = true;
  isTrainerBattle = false;
  currentTrainer = null;
  trainingPartnerMon = partnerMon;

  clearTimeout(dodgeTimer);
  isDodgeWindowActive = false;
  const dodgeBtn = document.getElementById('btn-dodge-action');
  if (dodgeBtn) dodgeBtn.classList.add('hidden');

  currentEnemy = { ...partnerMon, hp: partnerMon.maxHp };
  playerBattlePokemon = currentSaveData.pokemonTeam[0];
  battleParticipants = new Set();
  resetEnemySpecialState();
  playerEnergy = 0;
  isPlayerTurn = true;
  isEnemyAttacking = false;

  showScreen('screen-battle');
  updateBattleUI();

  const catchBtn = document.getElementById('battle-ready-ball');
  if (catchBtn) catchBtn.classList.add('hidden');
  document.getElementById('battle-warning-box').innerText = `🏋️ Trainingskampf: ${playerBattlePokemon.name} vs ${currentEnemy.name}!`;
}

// --- SPAWN SKALIERUNG (Wild = Top-2 bis Stärkstes +2 | Trainer/Belohnung = Festes Level) ---
function prepareSpawnPokemon(pokemonData, playerMaxStage, forcedLevel = null) {
  let spawn = { ...pokemonData };

  const team = currentSaveData.pokemonTeam || [];
  let targetLevel = 1;

  if (forcedLevel !== null) {
    targetLevel = Math.max(1, forcedLevel);
  } else if (team.length > 0) {
    const sortedLevels = team.map(p => p.level || 1).sort((a, b) => b - a);
    const maxLevel = sortedLevels[0];
    const minLevel = sortedLevels.length >= 2 ? sortedLevels[1] : maxLevel;
    const upperLevel = maxLevel + 2;
    targetLevel = Math.floor(Math.random() * (upperLevel - minLevel + 1)) + minLevel;
  }

  spawn.level = targetLevel;

  let level1Hp = spawn.baseHp || 50;
  if (spawn.isSingleStage) {
    let scaleFactor = 1.0;
    if (playerMaxStage === 0) scaleFactor = 0.35;
    else if (playerMaxStage === 1) scaleFactor = 0.70;
    else if (playerMaxStage === 2) scaleFactor = 1.00;
    level1Hp = Math.max(10, Math.round((spawn.baseHp || 100) * scaleFactor));
  }

  const levelUps = targetLevel - 1;
  let bonusHpFromLevels = 0;
  for (let i = 0; i < levelUps; i++) {
    bonusHpFromLevels += spawn.isSingleStage
      ? (Math.floor(Math.random() * 5) + 2)  // Single-Stage: +2 bis +6 KP pro Level
      : (Math.floor(Math.random() * 5) + 1); // Normal: +1 bis +5 KP pro Level
  }

  spawn.maxHp = level1Hp + bonusHpFromLevels;
  spawn.hp = spawn.maxHp;
  spawn.attack = Math.round(spawn.maxHp * 0.20);
  spawn.specialAttack = Math.round(level1Hp * 0.30) + levelUps;
  spawn.bonusAttack = 0;
  spawn.maxExp = getRequiredExpForLevel(targetLevel);
  return spawn;
}

function ensureTrainerUIElements() {
  const battleScreen = document.getElementById('screen-battle');
  if (!battleScreen) return;

  if (!document.getElementById('trainer-challenge-banner')) {
    const banner = document.createElement('div');
    banner.id = 'trainer-challenge-banner';
    banner.className = 'trainer-challenge-banner hidden';
    battleScreen.appendChild(banner);
  }

  if (!document.getElementById('battle-trainer-badge')) {
    const badge = document.createElement('div');
    badge.id = 'battle-trainer-badge';
    badge.className = 'battle-trainer-badge hidden';
    badge.innerHTML = `
      <div class="trainer-badge-avatar"></div>
      <div id="trainer-badge-name" class="trainer-badge-name">Trainer</div>
    `;
    battleScreen.appendChild(badge);
  }

  const enemyOverlay = document.querySelector('.enemy-hp-overlay');
  if (enemyOverlay && !document.getElementById('trainer-balls-hud')) {
    const ballsHud = document.createElement('div');
    ballsHud.id = 'trainer-balls-hud';
    ballsHud.className = 'trainer-balls-hud hidden';
    enemyOverlay.insertBefore(ballsHud, enemyOverlay.firstChild);
  }

  const playerOverlay = document.querySelector('.player-hp-overlay');
  if (playerOverlay && !document.getElementById('player-balls-hud')) {
    const pBallsHud = document.createElement('div');
    pBallsHud.id = 'player-balls-hud';
    pBallsHud.className = 'trainer-balls-hud hidden';
    playerOverlay.insertBefore(pBallsHud, playerOverlay.firstChild);
  }

  const mainEl = document.getElementById('game-screen') || document.body;
  if (!document.getElementById('trainer-defeat-screen')) {
    const defeatModal = document.createElement('div');
    defeatModal.id = 'trainer-defeat-screen';
    defeatModal.className = 'modal-overlay hidden';
    defeatModal.style.background = 'rgba(3, 7, 18, 0.92)';
    defeatModal.innerHTML = `
      <div class="modal-card" style="text-align: center; border-color: #ff3b5c; position: relative;">
        <h2 style="color: #ffcb05; margin-top: 0;">SIEG GEGEN TRAINER!</h2>
        <p style="color: #aaa; font-size: 13px; margin-bottom: 10px;">Der Herausforderer wurde geschlagen!</p>
        <div class="trainer-big-card-container">
          <div class="trainer-card-frame">
            <div class="trainer-card-avatar"></div>
            <div id="big-trainer-name" class="trainer-card-title">Trainer</div>
          </div>
          <div id="red-cross-overlay" class="red-cross-overlay hidden">
            <div class="cross-line-1"></div>
            <div class="cross-line-2"></div>
          </div>
        </div>
        <button type="button" id="trainer-defeat-next-btn" onclick="closeTrainerDefeatOverlay()" class="btn-primary hidden" style="margin-top: 20px;">BEUTE ABHOLEN</button>
      </div>
    `;
    mainEl.appendChild(defeatModal);
  }
}

function isWithinHomeZone() {
  if (!currentSaveData || !currentSaveData.homePos || !currentPosition) return false;
  const dist = calculateDistance(
    currentPosition.lat, currentPosition.lon,
    currentSaveData.homePos.lat, currentSaveData.homePos.lon
  );
  return dist <= 25;
}

/* KAMPFSYSTEM LOGIK (3v3 TRAINER, 1v1 BOSS-TRAINER & WILD-MODUS) */
function startBattleFromScan(rawPokemonData) {
  ensureTrainerUIElements();
  const team = currentSaveData.pokemonTeam || [];
  team.forEach(p => { p.hp = p.maxHp; });

  const playerMaxStage = getPlayerMaxStage(team);
  const baseData = rawPokemonData || generateWildPokemon(currentScanType);

  currentEnemy = prepareSpawnPokemon(baseData, playerMaxStage);

  playerBattlePokemon = team[0];
  battleParticipants = new Set();
  resetEnemySpecialState();
  isTrainingMode = false;
  isTrainerBattle = false;
  currentTrainer = null;
  playerEnergy = 0;
  isPlayerTurn = true;
  isEnemyAttacking = false;

  clearTimeout(dodgeTimer);
  isDodgeWindowActive = false;

  const dodgeBtn = document.getElementById('btn-dodge-action');
  if (dodgeBtn) dodgeBtn.classList.add('hidden');

  const badge = document.getElementById('battle-trainer-badge');
  if (badge) { badge.classList.add('hidden'); badge.style.display = 'none'; }
  const banner = document.getElementById('trainer-challenge-banner');
  if (banner) { banner.classList.add('hidden'); banner.style.display = 'none'; }
  const trainerHud = document.getElementById('trainer-balls-hud');
  if (trainerHud) { trainerHud.classList.add('hidden'); trainerHud.style.display = 'none'; }
  const playerBallsHud = document.getElementById('player-balls-hud');
  if (playerBallsHud) {
    playerBallsHud.classList.remove('hidden');
    playerBallsHud.style.display = 'flex';
  }

  const inHomeZone = isWithinHomeZone();
  const inDrivingMode = isDrivingMode();
  const catchBtn = document.getElementById('battle-ready-ball');
  if (catchBtn) {
    if (inHomeZone || inDrivingMode) {
      catchBtn.classList.add('hidden');
    } else {
      catchBtn.classList.remove('hidden');
    }
  }

  const bottomHud = document.querySelector('.arena-bottom-hud');
  if (bottomHud) {
    bottomHud.classList.remove('hidden');
    bottomHud.style.display = 'block';
  }

  resetRadarUI();
  showScreen('screen-battle');
  updateBattleUI();

  const warnBox = document.getElementById('battle-warning-box');
  if (warnBox) {
    if (inDrivingMode) {
      warnBox.innerText = `🚗 Fahrmodus (>15 km/h): Wildes ${currentEnemy.name} (KP: ${currentEnemy.maxHp}) – nur Kampf möglich!`;
    } else if (inHomeZone) {
      warnBox.innerText = `🏠 Zuhause-Zone (≤25m): Wildes ${currentEnemy.name} (KP: ${currentEnemy.maxHp}) – nur Kampf möglich!`;
    } else {
      warnBox.innerText = `Ein wildes ${currentEnemy.name} (KP: ${currentEnemy.maxHp}) greift an!`;
    }
  }
}

function startTrainerBattle() {
  ensureTrainerUIElements();

  const team = currentSaveData.pokemonTeam || [];
  team.forEach(p => { p.hp = p.maxHp; });

  const playerMaxStage = getPlayerMaxStage(team);
  const maxPlayerLevel = team.length > 0
    ? Math.max(...team.map(p => p.level || 1))
    : 1;

  const isBossTrainer = Math.random() < 0.30; // 30 % Boss-Trainer (1 Ass-Pokémon, +5 Level)

  const trainerPool = [
    { name: "Viktor", gender: "m", title: "Pokémon Trainer", bossTitle: "Ass-Trainer" },
    { name: "Benny",  gender: "m", title: "Pokémon Trainer", bossTitle: "Ass-Trainer" },
    { name: "Hannes", gender: "m", title: "Pokémon Trainer", bossTitle: "Ass-Trainer" },
    { name: "Ken",    gender: "m", title: "Pokémon Trainer", bossTitle: "Ass-Trainer" },
    { name: "Gideon", gender: "m", title: "Pokémon Trainer", bossTitle: "Ass-Trainer" },
    { name: "Maja",   gender: "f", title: "Pokémon Trainerin", bossTitle: "Ass-Trainerin" },
    { name: "Fiona",  gender: "f", title: "Pokémon Trainerin", bossTitle: "Ass-Trainerin" },
    { name: "Sarah",  gender: "f", title: "Pokémon Trainerin", bossTitle: "Ass-Trainerin" },
    { name: "Laura",  gender: "f", title: "Pokémon Trainerin", bossTitle: "Ass-Trainerin" }
  ];

  const trainer = trainerPool[Math.floor(Math.random() * trainerPool.length)];
  const fullTrainerName = isBossTrainer
    ? `${trainer.bossTitle} ${trainer.name}`
    : `${trainer.title} ${trainer.name}`;

  const randomSeed = `${trainer.name}_${Math.floor(Math.random() * 1000)}`;
  const hairList = trainer.gender === "m"
    ? "short01,short02,short03,short04,short05,short06,short07,short08,short12,short15"
    : "long01,long02,long04,long05,long06,long07,long09,long13,long16,long19";

  const avatarUrl = `https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(randomSeed)}&hair=${hairList}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;

  const trainerTeam = [];

  if (isBossTrainer) {
    // 1 starkes Boss-Pokémon auf höchster Team-Evolutionsstufe & +5 Level über stärkstem Team-Pokémon
    const bossTpl = pickTrainerPokemonTemplate(playerMaxStage);
    const bossInst = createPokemonInstance(bossTpl);
    const bossLevel = maxPlayerLevel + 5;
    trainerTeam.push(prepareSpawnPokemon(bossInst, playerMaxStage, bossLevel));
  } else {
    // 3 Pokémon mit Team-Stufenlogik (determineSpawnStage) und Level-Offsets -4 / -2 / +2
    const levelOffsets = [-4, -2, +2];
    for (let i = 0; i < 3; i++) {
      const slotStage = determineSpawnStage(team);
      const tpl = pickTrainerPokemonTemplate(slotStage);
      const inst = createPokemonInstance(tpl);
      const enemyLevel = Math.max(1, maxPlayerLevel + levelOffsets[i]);
      trainerTeam.push(prepareSpawnPokemon(inst, playerMaxStage, enemyLevel));
    }
  }

  isTrainerBattle = true;
  isTrainingMode = false;
  currentTrainer = {
    name: fullTrainerName,
    shortName: trainer.name,
    avatarUrl: avatarUrl,
    isBoss: isBossTrainer,
    team: trainerTeam,
    currentIndex: 0,
    totalExp: 0
  };

  currentEnemy = currentTrainer.team[0];
  playerBattlePokemon = team[0];
  battleParticipants = new Set();
  resetEnemySpecialState();
  playerEnergy = 0;
  isPlayerTurn = true;
  isEnemyAttacking = false;

  clearTimeout(dodgeTimer);
  isDodgeWindowActive = false;

  const dodgeBtn = document.getElementById('btn-dodge-action');
  if (dodgeBtn) dodgeBtn.classList.add('hidden');

  const catchBtn = document.getElementById('battle-ready-ball');
  if (catchBtn) catchBtn.classList.add('hidden');

  resetRadarUI();
  showScreen('screen-battle');

  const banner = document.getElementById('trainer-challenge-banner');
  if (banner) {
    if (isBossTrainer) {
      banner.innerHTML = `
        <div style="font-size:12px; color:#f87171; letter-spacing:2px; font-weight:bold; margin-bottom:6px;">👑 ASS-TRAINER BOSS-DUELL 👑</div>
        <img src="${avatarUrl}" alt="${trainer.name}" style="width:85px; height:85px; border-radius:50%; border:3px solid #ef4444; background:#1e293b; margin:6px auto; display:block; box-shadow:0 6px 15px rgba(239,68,68,0.6);">
        <div style="font-size:15px; font-weight:900; color:#fff; margin-top:6px;">Boss-Herausforderung von<br><span style="color:#ffcb05; font-size:18px;">${fullTrainerName}</span>!</div>
        <div style="font-size:12px; color:#fecaca; margin-top:6px;">1 übermächtiges Ass-Pokémon (Lv. ${currentEnemy.level}) 🔴 • 5× EXP &amp; Boss-Beute!</div>
      `;
      banner.classList.remove('hidden');
      banner.style.cssText = "position:absolute; top:38%; left:50%; transform:translate(-50%,-50%); width:85%; max-width:300px; background:rgba(15,23,42,0.97); border:3px solid #ef4444; border-radius:22px; padding:18px; text-align:center; z-index:10005; box-shadow:0 0 40px rgba(239,68,68,0.75), 0 15px 30px rgba(0,0,0,0.9); display:block;";
    } else {
      banner.innerHTML = `
        <div style="font-size:12px; color:#ffcb05; letter-spacing:2px; margin-bottom:6px;">⚔️ 3 GEGEN 3 TRAINER-DUELL ⚔️</div>
        <img src="${avatarUrl}" alt="${trainer.name}" style="width:85px; height:85px; border-radius:50%; border:3px solid #ffcb05; background:#1e293b; margin:6px auto; display:block; box-shadow:0 6px 15px rgba(0,0,0,0.6);">
        <div style="font-size:15px; font-weight:900; color:#fff; margin-top:6px;">Herausforderung von<br><span style="color:#ffcb05; font-size:18px;">${fullTrainerName}</span>!</div>
        <div style="font-size:12px; color:#cbd5e1; margin-top:6px;">Beide Seiten treten mit bis zu 3 Pokémon an 🔴🔴🔴</div>
      `;
      banner.classList.remove('hidden');
      banner.style.cssText = "position:absolute; top:38%; left:50%; transform:translate(-50%,-50%); width:85%; max-width:300px; background:rgba(15,23,42,0.97); border:3px solid #ffcb05; border-radius:22px; padding:18px; text-align:center; z-index:10005; box-shadow:0 0 40px rgba(255,203,5,0.7), 0 15px 30px rgba(0,0,0,0.9); display:block;";
    }
    setTimeout(() => {
      banner.classList.add('hidden');
      banner.style.display = 'none';
    }, 3000);
  }

  const badge = document.getElementById('battle-trainer-badge');
  if (badge) {
    const borderCol = isBossTrainer ? '#ef4444' : '#ffcb05';
    const labelText = isBossTrainer ? `👑 ${trainer.name}` : trainer.name;
    badge.innerHTML = `
      <img src="${avatarUrl}" alt="${trainer.name}" style="width:46px; height:46px; border-radius:50%; border:2px solid ${borderCol}; background:#1e293b; object-fit:cover;">
      <div style="font-size:10px; font-weight:900; color:${borderCol}; text-transform:uppercase; margin-top:3px; text-align:center;">${labelText}</div>
    `;
    badge.classList.remove('hidden');
    badge.style.cssText = `position:absolute; top:115px; left:14px; background:rgba(15,23,42,0.92); border:2px solid ${borderCol}; border-radius:14px; padding:8px; display:flex; flex-direction:column; align-items:center; z-index:80; box-shadow:0 6px 16px rgba(0,0,0,0.7);`;
  }

  updateBattleUI();

  const warnBox = document.getElementById('battle-warning-box');
  if (warnBox) {
    warnBox.innerText = isBossTrainer
      ? `👑 BOSS-HERAUSFORDERUNG von ${fullTrainerName}!`
      : `⚔️ Herausforderung von ${fullTrainerName}!`;
  }
}

function updateBattleUI() {
  if (!currentEnemy || !playerBattlePokemon) return;

  ensureTrainerUIElements();

  const trainerHud = document.getElementById('trainer-balls-hud');
  const playerBallsHud = document.getElementById('player-balls-hud');
  const badge = document.getElementById('battle-trainer-badge');

  if (isTrainerBattle && currentTrainer) {
    document.getElementById('enemy-title').innerText = `${currentTrainer.name.toUpperCase()}: ${currentEnemy.name.toUpperCase()} (LV. ${currentEnemy.level || 1})`;
    if (trainerHud) {
      trainerHud.classList.remove('hidden');
      trainerHud.style.cssText = "display:flex; justify-content:center; align-items:center; gap:6px; font-size:12px; margin-bottom:4px; background:rgba(0,0,0,0.35); padding:2px 8px; border-radius:10px;";
      const ballsStr = currentTrainer.team
        .map((_, idx) => (idx < currentTrainer.currentIndex ? "⚫" : "🔴"))
        .join(" ");
      trainerHud.innerHTML = currentTrainer.isBoss
        ? `<span>👑 ${ballsStr}</span>`
        : `<span>${ballsStr}</span>`;
    }
    if (playerBallsHud) {
      playerBallsHud.classList.remove('hidden');
      playerBallsHud.style.cssText = "display:flex; justify-content:center; align-items:center; gap:6px; font-size:11px; margin-bottom:3px;";
      const pBallsStr = (currentSaveData.pokemonTeam || [])
        .map(p => (p.hp > 0 ? "🔴" : "⚫"))
        .join(" ");
      playerBallsHud.innerHTML = `<span>Dein Team: ${pBallsStr}</span>`;
    }
    if (badge) {
      badge.classList.remove('hidden');
      badge.style.display = 'flex';
    }
  } else {
    const prefix = isTrainingMode ? "PARTNER " : "WILDES ";
    document.getElementById('enemy-title').innerText = `${prefix}${currentEnemy.name.toUpperCase()} (LV. ${currentEnemy.level || 1})`;
    if (trainerHud) {
      trainerHud.classList.add('hidden');
      trainerHud.style.display = 'none';
    }
    if (playerBallsHud) {
      playerBallsHud.classList.remove('hidden');
      playerBallsHud.style.cssText = "display:flex; justify-content:center; align-items:center; gap:6px; font-size:11px; margin-bottom:3px;";
      const pBallsStr = (currentSaveData.pokemonTeam || [])
        .map(p => (p.hp > 0 ? "🔴" : "⚫"))
        .join(" ");
      playerBallsHud.innerHTML = `<span>Dein Team: ${pBallsStr}</span>`;
    }
    if (badge) {
      badge.classList.add('hidden');
      badge.style.display = 'none';
    }
  }

  document.getElementById('enemy-card-img').src = currentEnemy.cardUrl;
  document.getElementById('enemy-hp-text').innerText = `${currentEnemy.hp} / ${currentEnemy.maxHp} KP`;
  document.getElementById('enemy-hp-bar').style.width = Math.max(0, (currentEnemy.hp / currentEnemy.maxHp) * 100) + "%";

  const matchupArrow = getMatchupArrowHtml(playerBattlePokemon, currentEnemy);
  document.getElementById('player-title').innerHTML = `${playerBattlePokemon.name.toUpperCase()} (LV. ${playerBattlePokemon.level || 1})${matchupArrow}`;
  document.getElementById('player-hp-text').innerText = `${playerBattlePokemon.hp}/${playerBattlePokemon.maxHp}`;
  document.getElementById('player-hp-bar').style.width = Math.max(0, (playerBattlePokemon.hp / playerBattlePokemon.maxHp) * 100) + "%";

  const playerHpBar = document.getElementById('player-hp-bar');
  const playerHpContainer = playerHpBar ? playerHpBar.parentElement : null;
  if (playerHpContainer && playerHpContainer.parentElement) {
    let expWrap = document.getElementById('battle-player-exp-hud');
    if (!expWrap) {
      expWrap = document.createElement('div');
      expWrap.id = 'battle-player-exp-hud';
      expWrap.style.cssText = "margin-top:4px; width:100%;";
      expWrap.innerHTML = `
        <div style="display:flex; justify-content:space-between; font-size:9px; color:#d8b4fe; margin-bottom:1px; line-height:1.1;">
          <span id="battle-player-exp-label">EXP</span>
          <span id="battle-player-exp-missing" style="color:#c084fc;"></span>
        </div>
        <div style="width:100%; height:4px; background:rgba(255,255,255,0.12); border-radius:999px; overflow:hidden;">
          <div id="battle-player-exp-bar" style="width:0%; height:100%; background:linear-gradient(90deg, #9333ea, #c084fc); border-radius:999px; transition:width 0.25s ease;"></div>
        </div>
      `;
      playerHpContainer.insertAdjacentElement('afterend', expWrap);
    }

    const level = playerBattlePokemon.level || 1;
    const exp = playerBattlePokemon.exp || 0;
    const maxExp = playerBattlePokemon.maxExp || getRequiredExpForLevel(level);
    const missingExp = Math.max(0, maxExp - exp);
    const expPct = Math.max(0, Math.min(100, (exp / Math.max(1, maxExp)) * 100));

    const expLabel = document.getElementById('battle-player-exp-label');
    const expMissing = document.getElementById('battle-player-exp-missing');
    const expBar = document.getElementById('battle-player-exp-bar');

    if (expLabel) expLabel.innerText = `EXP ${exp}/${maxExp}`;
    if (expMissing) expMissing.innerText = `noch ${missingExp}`;
    if (expBar) expBar.style.width = expPct + "%";
  }

  const ballsBadge = document.getElementById('battle-balls-badge') || document.getElementById('battle-balls-count');
  if (ballsBadge) ballsBadge.innerText = currentSaveData.pokeballs;

  const potionBtn = document.getElementById('battle-potion-btn');
  const potionsBadge = document.getElementById('battle-potions-badge');
  if (potionsBadge) potionsBadge.innerText = currentSaveData.potions || 0;
  if (potionBtn) {
    potionBtn.style.opacity = (currentSaveData.potions || 0) > 0 ? "1" : "0.4";

    let superBtn = document.getElementById('battle-super-potion-btn');
    if (!superBtn && potionBtn.parentElement) {
      superBtn = document.createElement('button');
      superBtn.id = 'battle-super-potion-btn';
      superBtn.type = 'button';
      superBtn.className = potionBtn.className;
      superBtn.style.cssText = "background:linear-gradient(135deg,#0284c7,#38bdf8); border:1px solid #bae6fd; color:#fff; margin-left:4px; position:relative;";
      superBtn.onclick = useBattleSuperPotion;
      superBtn.innerHTML = `🧪 Super <span id="battle-super-potions-badge" style="font-weight:bold;">0</span>`;
      potionBtn.insertAdjacentElement('afterend', superBtn);
    }

    if (superBtn) {
      const superCount = currentSaveData.superPotions || 0;
      const superBadge = document.getElementById('battle-super-potions-badge');
      if (superBadge) superBadge.innerText = superCount;
      if (superCount > 0) {
        superBtn.classList.remove('hidden');
        superBtn.style.display = '';
      } else {
        superBtn.classList.add('hidden');
        superBtn.style.display = 'none';
      }
    }
  }

  const playerCardImg = document.getElementById('player-card-img');
  if (playerCardImg) {
    playerCardImg.src = playerBattlePokemon.cardUrl;
  }

  let dots = "";
  for (let i = 0; i < 3; i++) dots += (i < playerEnergy) ? "🟡 " : "⚪ ";
  document.getElementById('player-energy-dots').innerText = dots;

  const specBtn = document.getElementById('btn-special-attack');
  if (specBtn) {
    specBtn.disabled = !(playerEnergy >= 3 && isPlayerTurn && !isEnemyAttacking);
    specBtn.style.opacity = specBtn.disabled ? "0.4" : "1";
  }

  if (!isDodgeWindowActive) {
    const dodgeBtn = document.getElementById('btn-dodge-action');
    if (dodgeBtn) dodgeBtn.classList.add('hidden');
  }
}

function useBattlePotion() {
  if (!isPlayerTurn || isEnemyAttacking) return;
  if ((currentSaveData.potions || 0) <= 0) {
    alert("Du hast keine Heiltränke mehr im Beutel!");
    return;
  }
  if (playerBattlePokemon.hp >= playerBattlePokemon.maxHp) {
    alert(`${playerBattlePokemon.name} hat bereits volle KP!`);
    return;
  }

  currentSaveData.potions--;
  const oldHp = playerBattlePokemon.hp;
  playerBattlePokemon.hp = Math.min(playerBattlePokemon.maxHp, playerBattlePokemon.hp + 20);
  const healedAmount = playerBattlePokemon.hp - oldHp;

  saveCurrentData();
  updateBattleUI();

  try {
    playBeep(587.33, 0.12);
    setTimeout(() => playBeep(880, 0.2), 120);
  } catch (e) {}

  document.getElementById('battle-warning-box').innerText = `🧪 Heiltrank genutzt! +${healedAmount} KP für ${playerBattlePokemon.name}!`;
}

function useBattleSuperPotion() {
  if (!isPlayerTurn || isEnemyAttacking) return;
  if ((currentSaveData.superPotions || 0) <= 0) {
    alert("Du hast keine Supertränke mehr im Beutel!");
    return;
  }
  if (playerBattlePokemon.hp >= playerBattlePokemon.maxHp) {
    alert(`${playerBattlePokemon.name} hat bereits volle KP!`);
    return;
  }

  currentSaveData.superPotions--;
  const oldHp = playerBattlePokemon.hp;
  playerBattlePokemon.hp = Math.min(playerBattlePokemon.maxHp, playerBattlePokemon.hp + 50);
  const healedAmount = playerBattlePokemon.hp - oldHp;

  saveCurrentData();
  updateBattleUI();

  try {
    playBeep(659.25, 0.12);
    setTimeout(() => playBeep(987.77, 0.22), 120);
  } catch (e) {}

  document.getElementById('battle-warning-box').innerText = `🧪 Supertrank genutzt! +${healedAmount} KP für ${playerBattlePokemon.name}!`;
}

function playPunchSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.15);
    gain.gain.setValueAtTime(0.8, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.15);
  } catch(e){}
}

function playElementalSound(type) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const t = type.toLowerCase();
    if (t === 'feuer') {
      playPunchSound();
      playBeep(220, 0.3); setTimeout(() => playBeep(110, 0.4), 100);
    } else if (t === 'wasser') {
      playBeep(600, 0.1); setTimeout(() => playBeep(800, 0.1), 80); setTimeout(() => playBeep(500, 0.2), 160);
    } else if (t === 'elektro') {
      playBeep(1200, 0.05); setTimeout(() => playBeep(400, 0.05), 50); setTimeout(() => playBeep(1500, 0.1), 100);
    } else {
      playPunchSound(); playBeep(440, 0.2);
    }
  } catch(e){}
}

function triggerElementalFX(elementType, direction = 'up') {
  const battleScreen = document.getElementById('screen-battle') || document.body;
  const rawType = elementType ? elementType.toLowerCase() : 'normal';

  let symbol = '⭐';
  let animName = (direction === 'down') ? 'flyToPlayerElektro' : 'flyToEnemyElektro';

  if (rawType === 'wasser' || rawType === 'schiggy') {
    symbol = '🫧'; animName = (direction === 'down') ? 'flyToPlayerWasser' : 'flyToEnemyWasser';
  } else if (rawType === 'pflanze' || rawType === 'bisasam') {
    symbol = '🍃'; animName = (direction === 'down') ? 'flyToPlayerPflanze' : 'flyToEnemyPflanze';
  } else if (rawType === 'elektro') {
    symbol = '⚡'; animName = (direction === 'down') ? 'flyToPlayerElektro' : 'flyToEnemyElektro';
  } else if (rawType === 'feuer' || rawType === 'glumanda') {
    symbol = '🔥'; animName = (direction === 'down') ? 'flyToPlayerFeuer' : 'flyToEnemyFeuer';
  } else if (rawType === 'käfer') {
    symbol = '🕸️'; animName = (direction === 'down') ? 'flyToPlayerPflanze' : 'flyToEnemyPflanze';
  } else if (rawType === 'gestein') {
    symbol = '🪨'; animName = (direction === 'down') ? 'flyToPlayerFeuer' : 'flyToEnemyFeuer';
  } else if (rawType === 'normal') {
    symbol = '⭐'; animName = (direction === 'down') ? 'flyToPlayerElektro' : 'flyToEnemyElektro';
  }

  playElementalSound(rawType);

  for (let i = 0; i < 4; i++) {
    setTimeout(() => {
      const proj = document.createElement('div');
      proj.className = 'elemental-projectile';
      proj.innerText = symbol;
      proj.style.marginLeft = (Math.random() * 80 - 40) + 'px';
      battleScreen.appendChild(proj);
      proj.style.animation = `${animName} 1.2s cubic-bezier(0.1, 0.8, 0.3, 1) forwards`;
      setTimeout(() => { proj.remove(); }, 1200);
    }, i * 250);
  }
}

function getDamageEffectTag(res) {
  if (res.multiplier === 2.0) return " • Steinhaut zerschmettert (2,0×)!";
  if (res.multiplier === 1.5) return " • Spezial bricht Steinhaut (1,5×)!";
  if (res.multiplier === 1.4) return " • Sehr effektiv (1,4×)!";
  if (res.multiplier === 0.7) return " • Steinhaut vs. Schwäche (0,7×)!";
  if (res.multiplier === 0.5) return " • Steinhaut dämpft (0,5×)!";
  return "";
}

function executePlayerAttack() {
  if (!isPlayerTurn || isEnemyAttacking || currentEnemy.hp <= 0) return;

  isPlayerTurn = false;
  isEnemyAttacking = true;
  battleParticipants.add(playerBattlePokemon);

  const playerImg = document.getElementById('player-card-img');
  const enemyImg = document.getElementById('enemy-card-img');
  const enemyDodges = Math.random() <= 0.20;

  if (playerImg) playerImg.classList.add('anim-player-tackle');
  playPunchSound();

  if (enemyDodges) {
    setTimeout(() => {
      if (enemyImg) enemyImg.classList.add('anim-dodge-right');
      if (typeof CatchEngine !== 'undefined') CatchEngine.showFeedback("DANEBEN!");
      try { playBeep(900, 0.15); } catch(e){}

      enemyEnergy++;
      updateBattleUI();
      document.getElementById('battle-warning-box').innerText = `💨 ${currentEnemy.name} weicht aus! (+1 Gegner-Energie)`;
    }, 150);

    setTimeout(() => {
      if (playerImg) playerImg.classList.remove('anim-player-tackle');
      if (enemyImg) enemyImg.classList.remove('anim-dodge-right');
      setTimeout(scheduleEnemyAttack, 500);
    }, 550);

  } else {
    const rawDmg = Math.round(playerBattlePokemon.maxHp * 0.30) + (playerBattlePokemon.bonusAttack || 0);
    const atkRes = calculateElementalDamage(playerBattlePokemon, currentEnemy, rawDmg, false);

    setTimeout(() => {
      currentEnemy.hp = Math.max(0, currentEnemy.hp - atkRes.damage);
      playerEnergy = Math.min(3, playerEnergy + 1);
      updateBattleUI();

      document.getElementById('battle-warning-box').innerText = `Du greifst an! (-${atkRes.damage} KP${getDamageEffectTag(atkRes)})`;
      if (enemyImg) enemyImg.classList.add('anim-hit-shake');
    }, 150);

    setTimeout(() => {
      if (playerImg) playerImg.classList.remove('anim-player-tackle');
      if (enemyImg) enemyImg.classList.remove('anim-hit-shake');

      if (currentEnemy.hp <= 0) {
        if (typeof winBattle === 'function') return winBattle();
      }
      setTimeout(scheduleEnemyAttack, 600);
    }, 500);
  }
}

function executePlayerSpecial() {
  if (!isPlayerTurn || playerEnergy < 3 || isEnemyAttacking || currentEnemy.hp <= 0) return;

  isPlayerTurn = false;
  isEnemyAttacking = true;
  battleParticipants.add(playerBattlePokemon);
  playerEnergy = 0;
  updateBattleUI();

  const enemyImg = document.getElementById('enemy-card-img');
  const type = playerBattlePokemon.type.toUpperCase();
  const enemyDodges = Math.random() <= 0.10;

  document.getElementById('battle-warning-box').innerText = `🔥 SPEZIALANGRIFF (${type}) WIRD AUFGELADEN!`;
  triggerElementalFX(playerBattlePokemon.type, 'up');

  setTimeout(() => {
    if (enemyDodges) {
      if (enemyImg) enemyImg.classList.add('anim-dodge-right');
      if (typeof CatchEngine !== 'undefined') CatchEngine.showFeedback("DANEBEN!");
      try { playBeep(900, 0.15); } catch(e){}

      enemyEnergy++;
      updateBattleUI();
      document.getElementById('battle-warning-box').innerText = `💨 ${currentEnemy.name} weicht dem Spezialangriff aus! (+1 Gegner-Energie)`;

      setTimeout(() => {
        if (enemyImg) enemyImg.classList.remove('anim-dodge-right');
        setTimeout(scheduleEnemyAttack, 700);
      }, 600);
      return;
    }

    const rawDmg = Math.round(playerBattlePokemon.maxHp * 0.20) + (playerBattlePokemon.specialAttack || 0);
    const specRes = calculateElementalDamage(playerBattlePokemon, currentEnemy, rawDmg, true);

    currentEnemy.hp = Math.max(0, currentEnemy.hp - specRes.damage);
    updateBattleUI();

    document.getElementById('battle-warning-box').innerText = `🔥 SPEZIALANGRIFF HIT! (-${specRes.damage} KP${getDamageEffectTag(specRes)})`;
    if (enemyImg) enemyImg.classList.add('anim-hit-shake');

    setTimeout(() => {
      if (enemyImg) enemyImg.classList.remove('anim-hit-shake');
      if (currentEnemy.hp <= 0) {
        if (typeof winBattle === 'function') return winBattle();
      }
      setTimeout(scheduleEnemyAttack, 800);
    }, 600);

  }, 2500);
}

function scheduleEnemyAttack() {
  if (!currentEnemy || !playerBattlePokemon || currentEnemy.hp <= 0 || playerBattlePokemon.hp <= 0) return;

  isEnemyAttacking = true;
  isPlayerTurn = false;

  const isEnemySpecial = enemyEnergy >= enemySpecialThreshold;
  pendingEnemyAttackIsSpecial = isEnemySpecial;

  const dodgeBtn = document.getElementById('btn-dodge-action');
  const dodgeChance = isEnemySpecial ? 0.50 : 0.30;
  const dodgeWindowMs = isEnemySpecial ? 750 : 1000;
  const shouldOfferDodge = Math.random() <= dodgeChance;

  if (shouldOfferDodge && dodgeBtn) {
    isDodgeWindowActive = true;
    dodgeBtn.classList.remove('hidden');

    if (isEnemySpecial) {
      document.getElementById('battle-warning-box').innerText = `🔥 ACHTUNG! ${currentEnemy.name} startet SPEZIALANGRIFF!`;
    } else {
      document.getElementById('battle-warning-box').innerText = `⚠️ ${currentEnemy.name} holt aus!`;
    }

    dodgeTimer = setTimeout(() => {
      if (isDodgeWindowActive) {
        isDodgeWindowActive = false;
        dodgeBtn.classList.add('hidden');
        executeEnemyDamage(isEnemySpecial);
      }
    }, dodgeWindowMs);

  } else {
    executeEnemyDamage(isEnemySpecial);
  }
}

function onPlayerDodgeClick() {
  if (!isDodgeWindowActive) return;
  clearTimeout(dodgeTimer);
  isDodgeWindowActive = false;

  const dodgedSpecial = pendingEnemyAttackIsSpecial;
  if (dodgedSpecial) {
    resetEnemySpecialState();
  } else {
    pendingEnemyAttackIsSpecial = false;
  }

  const dodgeBtn = document.getElementById('btn-dodge-action');
  if (dodgeBtn) dodgeBtn.classList.add('hidden');

  const playerImg = document.getElementById('player-card-img');
  if (playerImg) playerImg.classList.add('anim-dodge-left');

  try { playBeep(1200, 0.2); } catch(e){}
  if (typeof CatchEngine !== 'undefined') CatchEngine.showFeedback("DANEBEN!");

  playerEnergy = Math.min(3, playerEnergy + 1);
  updateBattleUI();

  const energyHint = (playerEnergy >= 3) ? "Spezial bereit!" : `Energie: ${playerEnergy}/3`;
  document.getElementById('battle-warning-box').innerText = dodgedSpecial
    ? `⚡ SPEZIALANGRIFF AUSGEWICHEN! (+1 Energie • ${energyHint})`
    : `⚡ AUSGEWICHEN! (+1 Energie • ${energyHint})`;

  setTimeout(() => {
    if (playerImg) playerImg.classList.remove('anim-dodge-left');
    isEnemyAttacking = false;
    isPlayerTurn = true;
    updateBattleUI();
  }, 600);
}

function executeEnemyDamage(isSpecial = false) {
  const enemyImg = document.getElementById('enemy-card-img');
  const playerImg = document.getElementById('player-card-img');
  pendingEnemyAttackIsSpecial = false;

  if (isSpecial) {
    resetEnemySpecialState();
    const enemyType = (currentEnemy.type || 'normal').toUpperCase();
    document.getElementById('battle-warning-box').innerText = `🔥 ${currentEnemy.name} setzt SPEZIALANGRIFF (${enemyType}) ein!`;
    triggerElementalFX(currentEnemy.type, 'down');

    setTimeout(() => {
      const enemySpecialStat = currentEnemy.specialAttack || Math.round(currentEnemy.maxHp * 0.30);
      const rawDmg = Math.round(currentEnemy.maxHp * 0.20) + enemySpecialStat;
      const enemyRes = calculateElementalDamage(currentEnemy, playerBattlePokemon, rawDmg, true);
      playerBattlePokemon.hp = Math.max(0, playerBattlePokemon.hp - enemyRes.damage);
      updateBattleUI();

      if (playerImg) {
        playerImg.classList.add('direct-hit-flash');
        try { playBeep(180, 0.25); } catch(e){}
      }

      document.getElementById('battle-warning-box').innerText = `🔥 ${currentEnemy.name} Spezial-Treffer! (-${enemyRes.damage} KP${getDamageEffectTag(enemyRes)})`;

      setTimeout(() => {
        if (playerImg) playerImg.classList.remove('direct-hit-flash');
      }, 400);

      isEnemyAttacking = false;

      setTimeout(() => {
        if (playerBattlePokemon.hp <= 0) {
          handlePokemonKnockout();
        } else {
          isPlayerTurn = true;
          updateBattleUI();
        }
      }, 800);
    }, 900);
    return;
  }

  enemyEnergy++;
  if (enemyImg) enemyImg.classList.add('anim-enemy-tackle');
  playPunchSound();

  document.getElementById('battle-warning-box').innerText = `⚠️ ${currentEnemy.name} greift an!`;

  setTimeout(() => {
    const rawDmg = Math.round(currentEnemy.maxHp * 0.25);
    const enemyRes = calculateElementalDamage(currentEnemy, playerBattlePokemon, rawDmg, false);
    playerBattlePokemon.hp = Math.max(0, playerBattlePokemon.hp - enemyRes.damage);
    updateBattleUI();

    if (playerImg) {
      playerImg.classList.add('direct-hit-flash');
      try { playBeep(200, 0.2); } catch(e){}
    }

    document.getElementById('battle-warning-box').innerText = `${currentEnemy.name} trifft! (-${enemyRes.damage} KP${getDamageEffectTag(enemyRes)})`;

    if (enemyImg) enemyImg.classList.remove('anim-enemy-tackle');

    setTimeout(() => {
      if (playerImg) playerImg.classList.remove('direct-hit-flash');
    }, 400);

    isEnemyAttacking = false;

    setTimeout(() => {
      if (playerBattlePokemon.hp <= 0) {
        handlePokemonKnockout();
      } else {
        isPlayerTurn = true;
        updateBattleUI();
      }
    }, 800);

  }, 400);
}

function openBattleTeamModal() {
  if (isEnemyAttacking || !isPlayerTurn) {
    alert("Du kannst jetzt nicht mitten im Zug wechseln!");
    return;
  }

  const container = document.getElementById('battle-team-list');
  if (!container) return;
  container.innerHTML = "";

  currentSaveData.pokemonTeam.forEach((p, idx) => {
    const isCurrent = (idx === 0);
    const matchupArrow = getMatchupArrowHtml(p, currentEnemy);
    const div = document.createElement('div');
    div.className = "pokemon-row";
    div.style.cssText = `display:flex; align-items:center; justify-content:space-between; background:${isCurrent ? 'rgba(56,189,248,0.2)' : 'rgba(255,255,255,0.05)'}; padding:8px 12px; border-radius:10px; margin-bottom:6px; border: ${isCurrent ? '1px solid #38bdf8' : 'none'};`;

    div.innerHTML = `
      <div style="display:flex; align-items:center; gap:10px;">
        <img src="${p.cardUrl}" alt="${p.name}" style="width:38px; height:38px; object-fit:contain;">
        <div style="text-align:left;">
          <strong>${p.name}</strong>${matchupArrow} <span style="font-size:11px; color:#aaa;">Lv. ${p.level}</span>
          <div style="font-size:11px; color:${p.hp > 0 ? '#4cd137' : '#e74c3c'};">KP: ${p.hp}/${p.maxHp} ${isCurrent ? '(Aktiv)' : ''}</div>
        </div>
      </div>
      ${!isCurrent && p.hp > 0 ? `<button type="button" class="btn-primary" style="font-size:10px; width:auto; padding:6px 10px;" onclick="switchBattlePokemon(${idx})">Einsetzen</button>` : ''}
    `;
    container.appendChild(div);
  });

  const modal = document.getElementById('modal-battle-team');
  if (modal) modal.classList.remove('hidden');
}

function closeBattleTeamModal() {
  const modal = document.getElementById('modal-battle-team');
  if (modal) modal.classList.add('hidden');
}

function switchBattlePokemon(newTeamIndex) {
  closeBattleTeamModal();
  const newActive = currentSaveData.pokemonTeam.splice(newTeamIndex, 1)[0];
  currentSaveData.pokemonTeam.unshift(newActive);
  saveCurrentData();

  isPlayerTurn = false;
  isEnemyAttacking = true;

  const playerImg = document.getElementById('player-card-img');
  const warnBox = document.getElementById('battle-warning-box');

  if (warnBox) warnBox.innerText = `🔄 ${playerBattlePokemon.name}, komm zurück!`;
  try { playBeep(400, 0.15); } catch(e){}

  if (playerImg) {
    playerImg.classList.add('anim-pokemon-retreat');
  }

  setTimeout(() => {
    playerBattlePokemon = currentSaveData.pokemonTeam[0];
    updateBattleUI();

    if (warnBox) warnBox.innerText = `✨ Los, ${playerBattlePokemon.name}!`;
    try { playBeep(650, 0.2); } catch(e){}

    if (playerImg) {
      playerImg.classList.remove('anim-pokemon-retreat');
      playerImg.classList.add('anim-pokemon-enter');
    }

    setTimeout(() => {
      if (playerImg) playerImg.classList.remove('anim-pokemon-enter');

      setTimeout(() => {
        isEnemyAttacking = false;
        scheduleEnemyAttack();
      }, 400);

    }, 500);
  }, 450);
}

function handlePokemonKnockout() {
  if (typeof CatchEngine !== 'undefined') CatchEngine.stopCatchSession();
  pendingEnemyAttackIsSpecial = false;

  const mon = playerBattlePokemon;
  mon.hp = 0;

  if (!isTrainingMode && currentSaveData.pokemonTeam) {
    const nextAliveIndex = currentSaveData.pokemonTeam.findIndex(p => p.hp > 0);
    if (nextAliveIndex !== -1) {
      const nextMon = currentSaveData.pokemonTeam.splice(nextAliveIndex, 1)[0];
      currentSaveData.pokemonTeam.unshift(nextMon);
      playerBattlePokemon = currentSaveData.pokemonTeam[0];
      playerEnergy = 0;

      const warnBox = document.getElementById('battle-warning-box');
      if (warnBox) warnBox.innerText = `💀 ${mon.name} ist K.O.! Los, ${playerBattlePokemon.name}!`;
      try { playBeep(300, 0.2); setTimeout(() => playBeep(600, 0.2), 200); } catch(e){}

      setTimeout(() => {
        isEnemyAttacking = false;
        isPlayerTurn = true;
        updateBattleUI();
      }, 900);
      return;
    }
  }

  const badge = document.getElementById('battle-trainer-badge');
  if (badge) { badge.classList.add('hidden'); badge.style.display = 'none'; }

  const oldExp = mon.exp || 0;
  const lostExp = Math.floor(oldExp / 2);
  mon.exp = oldExp - lostExp;

  (currentSaveData.pokemonTeam || []).forEach(p => { p.hp = p.maxHp; });

  let lossMsg = `-${lostExp} EXP verloren!`;

  if (isTrainerBattle) {
    const lostBalls = Math.floor((currentSaveData.pokeballs || 0) / 2);
    currentSaveData.pokeballs = Math.max(0, (currentSaveData.pokeballs || 0) - lostBalls);
    lossMsg = `Alle Team-Pokémon besiegt! -${lostExp} EXP & -${lostBalls} Pokébälle verloren!`;
    isTrainerBattle = false;
    currentTrainer = null;
  }

  saveCurrentData();

  pendingKoInfo = {
    name: mon.name,
    lostExp: lostExp,
    currentExp: mon.exp,
    maxExp: mon.maxExp
  };

  document.getElementById('ko-loss-text').innerText = lossMsg;
  document.getElementById('ko-remaining-text').innerText = `Verbleibende EXP: ${mon.exp} / ${mon.maxExp}`;
  document.getElementById('ko-screen').classList.remove('hidden');
  try { playBeep(150, 0.4); } catch(e){}
}

function closeKoOverlay() {
  document.getElementById('ko-screen').classList.add('hidden');
  pendingKoInfo = null;
  showScreen('screen-radar-hud');
}

function attemptEscape() {
  if (isTrainerBattle) {
    const confirmGiveUp = confirm("Willst du das Trainer-Duell wirklich aufgeben? Du verlierst dabei die Hälfte deiner Pokébälle!");
    if (!confirmGiveUp) return;

    const lostBalls = Math.floor((currentSaveData.pokeballs || 0) / 2);
    currentSaveData.pokeballs = Math.max(0, (currentSaveData.pokeballs || 0) - lostBalls);
    (currentSaveData.pokemonTeam || []).forEach(p => { p.hp = p.maxHp; });
    isTrainerBattle = false;
    currentTrainer = null;
    saveCurrentData();
  }
  const badge = document.getElementById('battle-trainer-badge');
  if (badge) { badge.classList.add('hidden'); badge.style.display = 'none'; }
  runFromBattle();
}

function runFromBattle() {
  clearTimeout(dodgeTimer);
  isDodgeWindowActive = false;
  pendingEnemyAttackIsSpecial = false;
  if (typeof CatchEngine !== 'undefined') CatchEngine.stopCatchSession();
  try { playBeep(300, 0.2); } catch(e){}
  showScreen('screen-radar-hud');
}

/* FANG-ENGINE LOGIK (INKL. GEGENANGRIFF BEI FEHLWURF & AUSBRUCH) */
const CatchEngine = {
  active: false,
  animId: null,
  eventsBound: false,

  handlers: {
    onStart: null,
    onMove: null,
    onEnd: null
  },

  ball: {
    x: 0, y: 0, z: 1.0,
    vx: 0, vy: 0, vz: 0,
    isDragging: false,
    isThrown: false,
    isSpinning: false,
    spinAngle: 0,
    spinSpeed: 0
  },

  touchHistory: [],
  ringScale: 1.0,
  ringShrinking: true,

  startCatchSession() {
    this.active = true;
    clearTimeout(dodgeTimer);
    isDodgeWindowActive = false;

    const ring = document.getElementById('target-ring-outer');
    if (ring) ring.classList.remove('hidden');

    const ballEl = document.getElementById('catch-throw-ball');
    if (ballEl) {
      ballEl.classList.remove('hidden');
      ballEl.style.display = 'block';
      ballEl.style.opacity = '1';
      ballEl.style.visibility = 'visible';
      this.bindEvents(ballEl);
    }

    this.resetBall();
    this.startLoop();
  },

  stopCatchSession() {
    this.active = false;
    cancelAnimationFrame(this.animId);
    this.unbindEvents();

    const ring = document.getElementById('target-ring-outer');
    if (ring) ring.classList.add('hidden');

    const ballEl = document.getElementById('catch-throw-ball');
    if (ballEl) {
      ballEl.classList.add('hidden');
      ballEl.style.display = 'none';
    }
  },

  bindEvents(el) {
    if (this.eventsBound) return;
    this.eventsBound = true;

    this.handlers.onStart = (e) => {
      if (!this.active || this.ball.isThrown) return;
      if (e.cancelable) e.preventDefault();

      const pt = e.touches ? e.touches[0] : e;
      this.ball.isDragging = true;
      this.ball.isSpinning = false;
      this.ball.spinSpeed = 0;
      this.touchHistory = [{ x: pt.clientX, y: pt.clientY, time: performance.now() }];
      this.updateBallElement();
    };

    this.handlers.onMove = (e) => {
      if (!this.active || !this.ball.isDragging) return;
      if (e.cancelable) e.preventDefault();

      const pt = e.touches ? e.touches[0] : e;
      const now = performance.now();
      this.ball.x = pt.clientX;
      this.ball.y = pt.clientY;

      this.touchHistory.push({ x: pt.clientX, y: pt.clientY, time: now });
      if (this.touchHistory.length > 8) this.touchHistory.shift();

      if (this.touchHistory.length >= 4) {
        const h = this.touchHistory;
        const len = h.length;
        const v1x = h[len - 2].x - h[len - 4].x;
        const v1y = h[len - 2].y - h[len - 4].y;
        const v2x = h[len - 1].x - h[len - 2].x;
        const v2y = h[len - 1].y - h[len - 2].y;
        const cp = (v1x * v2y) - (v1y * v2x);

        if (Math.abs(cp) > 8) {
          this.ball.isSpinning = true;
          const targetSpeed = cp > 0 ? 14 : -14;
          this.ball.spinSpeed = this.ball.spinSpeed * 0.6 + targetSpeed * 0.4;
        }
      }
      this.updateBallElement();
    };

    this.handlers.onEnd = (e) => {
      if (!this.active || !this.ball.isDragging) return;
      this.ball.isDragging = false;

      if (this.touchHistory.length >= 2) {
        const last = this.touchHistory[this.touchHistory.length - 1];
        const first = this.touchHistory[0];
        const dt = (last.time - first.time) / 1000;

        if (dt > 0.01) {
          const vx = (last.x - first.x) / dt * 0.45;
          const vy = (last.y - first.y) / dt * 0.55;

          if (vy < -120) {
            if ((currentSaveData.pokeballs || 0) <= 0) {
              this.stopCatchSession();
              alert("Keine Pokébälle mehr im Beutel!");
              return;
            }
            currentSaveData.pokeballs--;
            saveCurrentData();
            updateBattleUI();

            this.ball.isThrown = true;
            this.ball.vx = vx;
            this.ball.vy = vy;
            const swipeSpeed = Math.hypot(vx, vy);
            this.ball.vz = -(swipeSpeed * 0.0018);
          } else {
            this.resetBall();
          }
        }
      } else {
        this.resetBall();
      }
    };

    el.addEventListener('touchstart', this.handlers.onStart, { passive: false });
    window.addEventListener('touchmove', this.handlers.onMove, { passive: false });
    window.addEventListener('touchend', this.handlers.onEnd, { passive: false });
    el.addEventListener('mousedown', this.handlers.onStart);
    window.addEventListener('mousemove', this.handlers.onMove);
    window.addEventListener('mouseup', this.handlers.onEnd);
  },

  unbindEvents() {
    if (!this.eventsBound) return;

    const ballEl = document.getElementById('catch-throw-ball');
    if (ballEl && this.handlers.onStart) {
      ballEl.removeEventListener('touchstart', this.handlers.onStart);
      ballEl.removeEventListener('mousedown', this.handlers.onStart);
    }

    if (this.handlers.onMove) {
      window.removeEventListener('touchmove', this.handlers.onMove);
      window.removeEventListener('mousemove', this.handlers.onMove);
    }

    if (this.handlers.onEnd) {
      window.removeEventListener('touchend', this.handlers.onEnd);
      window.removeEventListener('mouseup', this.handlers.onEnd);
    }

    this.eventsBound = false;
  },

  resetBall() {
    const b = this.ball;
    b.x = window.innerWidth / 2;
    b.y = window.innerHeight - 140;
    b.z = 1.0;
    b.vx = 0; b.vy = 0; b.vz = 0;
    b.isDragging = false;
    b.isThrown = false;
    b.isSpinning = false;
    b.spinSpeed = 0;
    b.spinAngle = 0;

    const ballEl = document.getElementById('catch-throw-ball');
    if (ballEl) {
      ballEl.classList.remove('wobble');
      ballEl.style.opacity = '1';
      ballEl.style.display = 'block';
      ballEl.style.visibility = 'visible';
    }

    this.touchHistory = [];
    this.updateBallElement();
  },

  startLoop() {
    const loop = () => {
      if (!this.active) return;
      this.updatePhysics();
      this.updateRing();
      this.animId = requestAnimationFrame(loop);
    };
    this.animId = requestAnimationFrame(loop);
  },

  updatePhysics() {
    const b = this.ball;

    if (b.isThrown) {
      const enemyImg = document.getElementById('enemy-card-img');
      const enemyRect = enemyImg ? enemyImg.getBoundingClientRect() : { left: window.innerWidth / 2 - 60, top: 180, width: 120, height: 160 };

      const circleCenterX = enemyRect.left + (enemyRect.width / 2);
      const circleCenterY = enemyRect.top + (enemyRect.height / 2);
      const exactRadius = 55;

      b.x += b.vx * 0.016;
      b.y += b.vy * 0.016;
      b.vy += 580 * 0.016;
      b.z += b.vz * 0.016;
      b.z = Math.max(0.12, b.z);

      if (b.isSpinning) {
        b.vx += (b.spinSpeed * 4.2) * 0.016;
        b.spinAngle += b.spinSpeed * 1.5;
      }

      this.updateBallElement();

      const isAtTargetDepth = (b.z <= 0.52 && b.z >= 0.38);
      const distanceFromCircleCenter = Math.hypot(b.x - circleCenterX, b.y - circleCenterY);

      if (isAtTargetDepth && distanceFromCircleCenter <= exactRadius) {
        b.isThrown = false;
        this.evaluateHit(b.x, b.y, enemyRect);
        return;
      }

      if (b.z < 0.35 || b.y > window.innerHeight + 80 || b.x < -120 || b.x > window.innerWidth + 120) {
        b.isThrown = false;
        this.showFeedback("VORBEI!");
        setTimeout(() => {
          this.stopCatchSession();
          document.getElementById('battle-warning-box').innerText = `💨 Vorbei! ${currentEnemy.name} nutzt die Chance zum Angriff!`;
          isPlayerTurn = false;
          isEnemyAttacking = true;
          updateBattleUI();
          setTimeout(() => {
            scheduleEnemyAttack();
          }, 500);
        }, 600);
      }
    } else if (b.isSpinning) {
      b.spinAngle += b.spinSpeed;
      this.updateBallElement();
    }
  },

  updateRing() {
    if (this.ball.isThrown) return;
    const innerRing = document.getElementById('target-ring-inner');
    if (!innerRing) return;

    if (this.ringShrinking) {
      this.ringScale -= 0.015;
      if (this.ringScale <= 0.2) this.ringShrinking = false;
    } else {
      this.ringScale += 0.015;
      if (this.ringScale >= 1.0) this.ringShrinking = true;
    }

    innerRing.style.transform = `scale(${this.ringScale})`;
    innerRing.style.borderColor = this.ringScale < 0.4 ? '#ff2e55' : (this.ringScale < 0.7 ? '#ffcb05' : '#10b981');
  },

  updateBallElement() {
    const ballEl = document.getElementById('catch-throw-ball');
    if (!ballEl) return;
    const b = this.ball;
    ballEl.style.left = b.x + 'px';
    ballEl.style.top = b.y + 'px';

    const scale = b.z * (b.isDragging ? 1.3 : 1.2);
    const rotation = b.isSpinning ? `rotate(${b.spinAngle}deg)` : '';
    ballEl.style.transform = `translate(-50%, -50%) scale(${scale}) ${rotation}`;
  },

  evaluateHit(ballX, ballY, enemyRect) {
    let throwBonus = 0;
    let feedbackText = "TREFFER!";

    if (this.ringScale < 0.4) {
      throwBonus = 20;
      feedbackText = "FABELHAFT!";
    } else if (this.ringScale < 0.7) {
      throwBonus = 10;
      feedbackText = "GROSSARTIG!";
    } else {
      throwBonus = 0;
      feedbackText = "TREFFER!";
    }

    if (this.ball.isSpinning) {
      feedbackText += " (CURVE)";
    }

    this.showFeedback(feedbackText);
    this.triggerCatchSequence(throwBonus);
  },

  showFeedback(text) {
    const fb = document.getElementById('throw-feedback');
    if (!fb) return;
    fb.innerText = text;
    fb.classList.remove('hidden');
    setTimeout(() => fb.classList.add('hidden'), 1200);
  },

  playFanfareSound() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, now + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.1 + 0.25);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + idx * 0.1); osc.stop(now + idx * 0.1 + 0.25);
      });
    } catch(e){}
  },

  triggerCatchSequence(throwBonus) {
    const ballEl = document.getElementById('catch-throw-ball');
    const enemyImg = document.getElementById('enemy-card-img');
    const ring = document.getElementById('target-ring-outer');

    if (ring) ring.classList.add('hidden');
    if (enemyImg) enemyImg.classList.add('anim-suck-in');
    try { playBeep(800, 0.2); } catch(e){}

    setTimeout(() => {
      if (ballEl) ballEl.classList.add('wobble');

      let chance = 50;
      chance += throwBonus;

      const hpRatio = currentEnemy.hp / currentEnemy.maxHp;
      if (hpRatio > 0.50) {
        chance -= 30;
      } else if (hpRatio <= 0.10) {
        chance += 20;
      } else if (hpRatio <= 0.20) {
        chance += 10;
      }

      const maxHp = currentEnemy.maxHp;
      if (maxHp > 120) {
        chance -= 30;
      } else if (maxHp > 100) {
        chance -= 20;
      } else if (maxHp > 80) {
        chance -= 10;
      }

      if (currentEnemy.isLegendary) {
        chance -= 20;
      }

      const finalChance = Math.max(0.05, Math.min(0.95, chance / 100));
      let wobbles = 0;

      const wobbleInterval = setInterval(() => {
        wobbles++;
        try { playBeep(450 + (wobbles * 140), 0.15); } catch(e){}

        if (wobbles >= 3) {
          clearInterval(wobbleInterval);
          if (ballEl) ballEl.classList.remove('wobble');

          if (Math.random() <= finalChance) {
            this.playFanfareSound();

            const stars = document.createElement('div');
            stars.className = 'catch-stars-overlay';
            stars.innerText = '✨⭐✨';
            document.getElementById('screen-battle').appendChild(stars);
            setTimeout(() => stars.remove(), 1000);

            setTimeout(() => {
              this.stopCatchSession();
              if (enemyImg) {
                enemyImg.classList.remove('anim-suck-in');
                enemyImg.style.transform = '';
                enemyImg.style.opacity = '1';
              }

              if (currentEnemy.isLegendary) {
                if (!currentSaveData.caughtLegendaries) {
                  currentSaveData.caughtLegendaries = [];
                }
                if (!currentSaveData.caughtLegendaries.includes(currentEnemy.name)) {
                  currentSaveData.caughtLegendaries.push(currentEnemy.name);
                }
                alert(`🌟 LEGENDÄRER FANG! ${currentEnemy.name} wurde registriert und wird nie wieder wild erscheinen!`);
              }

              const caughtLevel = currentEnemy.level || 1;
              const newMon = {
                name: currentEnemy.name,
                type: currentEnemy.type,
                stage: currentEnemy.stage,
                isRare: currentEnemy.isRare,
                isSingleStage: currentEnemy.isSingleStage,
                level: caughtLevel,
                hp: currentEnemy.maxHp,
                maxHp: currentEnemy.maxHp,
                cardUrl: currentEnemy.cardUrl,
                weakness: currentEnemy.weakness,
                exp: 0,
                maxExp: getRequiredExpForLevel(caughtLevel),
                attack: currentEnemy.attack || Math.round(currentEnemy.maxHp * 0.20),
                specialAttack: currentEnemy.specialAttack || Math.round(currentEnemy.maxHp * 0.30),
                bonusAttack: 0
              };

              registerPokemonInPokedex(currentEnemy.name);

              if (currentSaveData.pokemonTeam.length < 3) {
                currentSaveData.pokemonTeam.push(newMon);
                alert(`🎉 Super! Du hast ${currentEnemy.name} (Lv. ${caughtLevel}) gefangen und ins Team aufgenommen!`);
              } else {
                if (!currentSaveData.pokemonBox) currentSaveData.pokemonBox = [];
                currentSaveData.pokemonBox.push(newMon);
                alert(`📦 Dein 3er-Team ist voll! ${currentEnemy.name} (Lv. ${caughtLevel}) wurde in deine Lagerbox geschickt.`);
              }

              if (currentSaveData.pokemonTeam.length > 0) {
                currentSaveData.pokemonTeam[0].hp = currentSaveData.pokemonTeam[0].maxHp;
              }

              addTrainerExp(35);
              saveCurrentData();
              showScreen('screen-radar-hud');
            }, 600);

          } else {
            try { playBeep(220, 0.4); } catch(e){}
            if (enemyImg) {
              enemyImg.classList.remove('anim-suck-in');
              enemyImg.classList.add('anim-puff-out');
            }

            setTimeout(() => {
              if (enemyImg) enemyImg.classList.remove('anim-puff-out');

              this.stopCatchSession();
              document.getElementById('battle-warning-box').innerText = `💥 ${currentEnemy.name} ist ausgebrochen und greift sofort an!`;
              isPlayerTurn = false;
              isEnemyAttacking = true;
              updateBattleUI();

              setTimeout(() => {
                scheduleEnemyAttack();
              }, 600);
            }, 700);
          }
        }
      }, 700);
    }, 450);
  }
};

function attemptCatch() {
  if (isTrainingMode || isTrainerBattle || isWithinHomeZone() || isDrivingMode()) return;
  if ((currentSaveData.pokeballs || 0) <= 0) return alert("Keine Pokébälle mehr im Beutel!");
  CatchEngine.startCatchSession();
}

/* =========================================================
   POKÉMON REAL-LIFE RPG - APP.JS (TEIL 4 VON 4)
   4. PROGRESSION (EXP-AUFTEILUNG/BOSS-BEUTE), EVOLUTION & BACKUP
   ========================================================= */

let pendingTrainerRewardData = null;
let pendingLevelUpQueue = [];
let pendingEvoQueue = [];

/* EXP des soeben besiegten Gegners nur an noch lebende Beteiligte (hp > 0) vergeben */
function recordCurrentEnemyExp(enemyExp, expMap) {
  const team = currentSaveData.pokemonTeam || [];
  let eligible = [];

  if (typeof battleParticipants !== 'undefined' && battleParticipants.size > 0) {
    eligible = team.filter(p => battleParticipants.has(p) && (p.hp || 0) > 0);
  }
  if (eligible.length === 0 && playerBattlePokemon && (playerBattlePokemon.hp || 0) > 0) {
    eligible = [playerBattlePokemon];
  }
  if (eligible.length === 0) return { share: 0, count: 0 };

  const share = Math.max(1, Math.round(enemyExp / eligible.length));
  eligible.forEach(mon => {
    expMap.set(mon, (expMap.get(mon) || 0) + share);
  });

  return { share: share, count: eligible.length };
}

/* Gesammelte EXP am Kampfende auszahlen & Level-Up-/Evo-Queues füllen */
function applyExpMapToTeam(expMap) {
  pendingLevelUpQueue = [];
  pendingEvoQueue = [];
  const breakdown = [];

  expMap.forEach((amount, mon) => {
    if (!mon || amount <= 0) return;
    pendingLevelUpData = null;
    const didLevel = addPokemonExp(mon, amount);
    if (didLevel && pendingLevelUpData) {
      pendingLevelUpQueue.push(pendingLevelUpData);
    }
    if (
      EVOLUTION_CHAINS[mon.name] &&
      mon.maxHp >= EVOLUTION_CHAINS[mon.name].requiredMaxHp &&
      !pendingEvoQueue.includes(mon)
    ) {
      pendingEvoQueue.push(mon);
    }
    breakdown.push({ name: mon.name, exp: amount });
  });

  return breakdown;
}

/* BOSS-BEUTE: 25% 20 Pokébälle | 25% Sonderbonbon | 25% Supertrank | 25% Rare Stage-0 Pokémon */
function grantBossTrainerReward() {
  const roll = Math.random();

  if (roll < 0.25) {
    currentSaveData.pokeballs = (currentSaveData.pokeballs || 0) + 20;
    return "🎁 +20 Pokébälle erhalten!";
  }
  if (roll < 0.50) {
    currentSaveData.rareCandies = (currentSaveData.rareCandies || 0) + 1;
    return "🍬 +1 Sonderbonbon erhalten!";
  }
  if (roll < 0.75) {
    currentSaveData.superPotions = (currentSaveData.superPotions || 0) + 1;
    return "🧪 +1 Supertrank erhalten!";
  }

  // 25 %: Eines der 12 echten Rare-Stage-0-Pokémon (ohne Single-Stage) auf Level des zweitstärksten Team-Pokémon
  const rareStage0Pool = POKEMON_DATABASE.filter(p =>
    !p.isLegendary &&
    p.isRare &&
    p.stage === 0 &&
    !p.isSingleStage
  );

  if (rareStage0Pool.length === 0) {
    currentSaveData.pokeballs = (currentSaveData.pokeballs || 0) + 20;
    return "🎁 +20 Pokébälle erhalten!";
  }

  const team = currentSaveData.pokemonTeam || [];
  const rewardLevel = (typeof getSecondStrongestLevel === 'function')
    ? getSecondStrongestLevel(team)
    : 1;
  const playerMaxStage = (typeof getPlayerMaxStage === 'function')
    ? getPlayerMaxStage(team)
    : 0;

  const tpl = rareStage0Pool[Math.floor(Math.random() * rareStage0Pool.length)];
  const baseInst = createPokemonInstance(tpl);
  const rewardMon = prepareSpawnPokemon(baseInst, playerMaxStage, rewardLevel);

  registerPokemonInPokedex(rewardMon.name);

  if (currentSaveData.pokemonTeam.length < 3) {
    currentSaveData.pokemonTeam.push(rewardMon);
    return `🌟 Rare-Pokémon erhalten: ${rewardMon.name} (Lv. ${rewardMon.level}) ist jetzt im Team!`;
  } else {
    if (!currentSaveData.pokemonBox) currentSaveData.pokemonBox = [];
    currentSaveData.pokemonBox.push(rewardMon);
    return `🌟 Rare-Pokémon erhalten: ${rewardMon.name} (Lv. ${rewardMon.level}) wurde in die Lagerbox geschickt!`;
  }
}

function winBattle() {
  clearTimeout(dodgeTimer);
  isDodgeWindowActive = false;
  CatchEngine.stopCatchSession();

  // Falls Trainerkampf (3v3 oder 1v1 Boss): EXP für diesen Gegner sofort nach aktuellem HP-Stand verbuchen
  if (isTrainerBattle && currentTrainer) {
    if (!currentTrainer.expMap) currentTrainer.expMap = new Map();
    const expFactor = currentTrainer.isBoss ? 3.75 : 0.75; // Boss = 5× Einzel-Trainer-EXP
    const monExp = Math.round(currentEnemy.maxHp * expFactor);
    currentTrainer.totalExp += monExp;
    recordCurrentEnemyExp(monExp, currentTrainer.expMap);

    if (currentTrainer.currentIndex + 1 < currentTrainer.team.length) {
      currentTrainer.currentIndex++;
      const nextMon = currentTrainer.team[currentTrainer.currentIndex];
      if (typeof battleParticipants !== 'undefined') battleParticipants.clear();

      document.getElementById('battle-warning-box').innerText = `💥 ${currentEnemy.name} besiegt! ${currentTrainer.name} schickt ${nextMon.name} (Lv. ${nextMon.level || 1})!`;
      try { playBeep(523.25, 0.15); } catch (e) {}

      setTimeout(() => {
        currentEnemy = nextMon;
        if (typeof resetEnemySpecialState === 'function') resetEnemySpecialState();
        isPlayerTurn = false;
        isEnemyAttacking = true;
        updateBattleUI();

        // Das neu eingewechselte Trainer-Pokémon startet sofort mit einem Angriff!
        setTimeout(() => {
          scheduleEnemyAttack();
        }, 600);
      }, 1100);
      return;
    }
  }

  document.getElementById('battle-warning-box').innerText = `💥 ${currentEnemy.name} besiegt!`;
  try {
    playBeep(523.25, 0.15);
    setTimeout(() => playBeep(659.25, 0.15), 150);
    setTimeout(() => playBeep(783.99, 0.4), 300);
  } catch(e){}

  setTimeout(() => {
    const badge = document.getElementById('battle-trainer-badge');
    if (badge) { badge.classList.add('hidden'); badge.style.display = 'none'; }
    const trainerHud = document.getElementById('trainer-balls-hud');
    if (trainerHud) { trainerHud.classList.add('hidden'); trainerHud.style.display = 'none'; }
    const playerBallsHud = document.getElementById('player-balls-hud');
    if (playerBallsHud) { playerBallsHud.classList.add('hidden'); playerBallsHud.style.display = 'none'; }

    if (isTrainingMode) {
      const earnedExp = Math.round(currentEnemy.maxHp * 0.5);
      pendingLevelUpQueue = [];
      pendingEvoQueue = [];

      pendingLevelUpData = null;
      if (addPokemonExp(playerBattlePokemon, earnedExp) && pendingLevelUpData) {
        pendingLevelUpQueue.push(pendingLevelUpData);
      }
      if (trainingPartnerMon) {
        pendingLevelUpData = null;
        if (addPokemonExp(trainingPartnerMon, earnedExp) && pendingLevelUpData) {
          pendingLevelUpQueue.push(pendingLevelUpData);
        }
      }

      (currentSaveData.pokemonTeam || []).forEach(p => { p.hp = p.maxHp; });
      saveCurrentData();

      document.getElementById('victory-exp-text').innerText = `+${earnedExp} EXP (Training)`;
      document.getElementById('victory-item-text').innerText = `Beide Pokémon sind gewachsen!`;
      window._pendingLevelUpInfo = null;
      window._launchEvolutionAfterVictory = false;
      document.getElementById('victory-screen').classList.remove('hidden');

    } else if (isTrainerBattle && currentTrainer) {
      // WICHTIG: Daten sichern BEVOR currentTrainer auf null gesetzt wird!
      const trainerName = currentTrainer.name;
      const trainerAvatar = currentTrainer.avatarUrl;
      const wasBoss = Boolean(currentTrainer.isBoss);
      const earnedExp = currentTrainer.totalExp;
      const expMap = currentTrainer.expMap || new Map();

      addTrainerExp(earnedExp);

      // EXP zuerst auf bestehendes Kampfteam auszahlen, danach ggf. Boss-Beute vergeben
      const breakdown = applyExpMapToTeam(expMap);

      let rewardText = "";
      if (wasBoss) {
        rewardText = grantBossTrainerReward();
      } else {
        // Reguläre Trainer-Belohnung: 50% 10 Pokébälle, 35% 1 Heiltrank, 15% 1 Sonderbonbon
        const roll = Math.random();
        if (roll < 0.50) {
          currentSaveData.pokeballs += 10;
          rewardText = "🎁 +10 Pokébälle erhalten!";
        } else if (roll < 0.85) {
          currentSaveData.potions = (currentSaveData.potions || 0) + 1;
          rewardText = "🧪 +1 Heiltrank erhalten!";
        } else {
          currentSaveData.rareCandies = (currentSaveData.rareCandies || 0) + 1;
          rewardText = "🍬 +1 Sonderbonbon erhalten!";
        }
      }

      // Gesamtes Team nach dem Trainer-Duell wieder auf 100% KP heilen
      (currentSaveData.pokemonTeam || []).forEach(p => { p.hp = p.maxHp; });

      isTrainerBattle = false;
      currentTrainer = null;
      saveCurrentData();

      pendingTrainerRewardData = {
        earnedExp: earnedExp,
        breakdown: breakdown,
        rewardText: rewardText,
        isBoss: wasBoss
      };

      ensureTrainerUIElements();

      const defeatScreen = document.getElementById('trainer-defeat-screen');
      const defeatTitle = defeatScreen ? defeatScreen.querySelector('h2') : null;
      if (defeatTitle) {
        defeatTitle.innerText = wasBoss ? "👑 SIEG GEGEN ASS-TRAINER! 👑" : "SIEG GEGEN TRAINER!";
      }

      // Große Trainer-Karte mit Avatar füllen und einblenden
      const bigNameEl = document.getElementById('big-trainer-name');
      if (bigNameEl) bigNameEl.innerText = trainerName;

      const bigCardAvatar = document.querySelector('.trainer-card-avatar');
      if (bigCardAvatar && trainerAvatar) {
        bigCardAvatar.innerHTML = `<img src="${trainerAvatar}" alt="${trainerName}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
      }

      const crossOverlay = document.getElementById('red-cross-overlay');
      const nextBtn = document.getElementById('trainer-defeat-next-btn');

      if (defeatScreen) defeatScreen.classList.remove('hidden');
      if (crossOverlay) crossOverlay.classList.add('hidden');
      if (nextBtn) nextBtn.classList.add('hidden');

      try {
        playBeep(440, 0.2);
        setTimeout(() => playBeep(880, 0.4), 200);
      } catch (e) {}

      // Rotes X nach 0,5s einzeichnen
      setTimeout(() => {
        if (crossOverlay) crossOverlay.classList.remove('hidden');
        try { playBeep(220, 0.3); } catch (e) {}
      }, 500);

      // Weiter-Button nach 1,3s freigeben
      setTimeout(() => {
        if (nextBtn) nextBtn.classList.remove('hidden');
      }, 1300);

    } else {
      const earnedExp = Math.round(currentEnemy.maxHp * 0.5);
      addTrainerExp(earnedExp);
      currentSaveData.pokeballs += 2;

      const wildExpMap = new Map();
      const dist = recordCurrentEnemyExp(earnedExp, wildExpMap);
      applyExpMapToTeam(wildExpMap);

      (currentSaveData.pokemonTeam || []).forEach(p => { p.hp = p.maxHp; });
      saveCurrentData();

      document.getElementById('victory-exp-text').innerText = (dist.count > 1)
        ? `+${dist.share} EXP pro Pokémon (${dist.count}× geteilt)`
        : `+${earnedExp} EXP`;
      document.getElementById('victory-item-text').innerText = `+2 Pokébälle`;

      window._pendingLevelUpInfo = null;
      window._launchEvolutionAfterVictory = false;
      document.getElementById('victory-screen').classList.remove('hidden');
    }
  }, 1000);
}

function closeTrainerDefeatOverlay() {
  const defeatScreen = document.getElementById('trainer-defeat-screen');
  if (defeatScreen) defeatScreen.classList.add('hidden');
  if (!pendingTrainerRewardData) return;

  const data = pendingTrainerRewardData;
  pendingTrainerRewardData = null;

  const bonusLabel = data.isBoss ? "(👑 5× Boss-EXP!)" : "(+50% Trainer-Bonus!)";

  if (data.breakdown && data.breakdown.length > 1) {
    const summary = data.breakdown.map(b => `${b.name} +${b.exp}`).join(' • ');
    document.getElementById('victory-exp-text').innerText = `${summary} EXP ${bonusLabel}`;
  } else if (data.breakdown && data.breakdown.length === 1) {
    document.getElementById('victory-exp-text').innerText = `+${data.breakdown[0].exp} EXP ${bonusLabel}`;
  } else {
    document.getElementById('victory-exp-text').innerText = `+${data.earnedExp} EXP ${bonusLabel}`;
  }
  document.getElementById('victory-item-text').innerText = data.rewardText;

  window._pendingLevelUpInfo = null;
  window._launchEvolutionAfterVictory = false;
  document.getElementById('victory-screen').classList.remove('hidden');
}

/* POKÉMON EXP & LEVEL-UP STAT-ZUWACHS
   - Single-Stage (ohne Evo): +4 Max-KP pro Level
   - Normale Pokémon: +3 Max-KP pro Level
   - Werte-Coach Angriffsbonus (bonusAttack) bleibt erhalten
*/
function addPokemonExp(pokemon, amount) {
  if (!pokemon.exp) pokemon.exp = 0;
  if (!pokemon.maxExp) pokemon.maxExp = getRequiredExpForLevel(pokemon.level);

  const oldLevel = pokemon.level;
  const oldMaxHp = pokemon.maxHp || pokemon.hp;
  const oldAttack = pokemon.attack || (Math.round(oldMaxHp * 0.20) + (pokemon.bonusAttack || 0));
  const oldSpecial = pokemon.specialAttack || Math.round(oldMaxHp * 0.30);

  pokemon.exp += amount;
  let didLevelUp = false;

  while (pokemon.exp >= pokemon.maxExp) {
    pokemon.exp -= pokemon.maxExp;
    pokemon.level++;

    pokemon.maxExp = getRequiredExpForLevel(pokemon.level);

        const hpGain = pokemon.isSingleStage
      ? (Math.floor(Math.random() * 5) + 2)  // Single-Stage: +2 bis +6 KP
      : (Math.floor(Math.random() * 5) + 1); // Normal: +1 bis +5 KP
    pokemon.maxHp += hpGain;
    pokemon.hp = pokemon.maxHp;

    pokemon.attack = Math.round(pokemon.maxHp * 0.20) + (pokemon.bonusAttack || 0);
    pokemon.specialAttack = (pokemon.specialAttack || Math.round(pokemon.maxHp * 0.30)) + 1;
    didLevelUp = true;
  }

  if (didLevelUp) {
    saveCurrentData();
    pendingLevelUpData = {
      pokemon: pokemon,
      oldLevel: oldLevel,
      newLevel: pokemon.level,
      oldHp: oldMaxHp,
      newHp: pokemon.maxHp,
      oldAtk: oldAttack,
      newAtk: pokemon.attack,
      oldSpc: oldSpecial,
      newSpc: pokemon.specialAttack
    };
  }
  return didLevelUp;
}

function showNextPostBattleStep() {
  // 1. Nächstes Level-Up aus Queue (oder Sonderbonbon-Fallback aus Teil 2)
  let nextLevelInfo = null;
  if (pendingLevelUpQueue.length > 0) {
    nextLevelInfo = pendingLevelUpQueue.shift();
  } else if (window._pendingLevelUpInfo) {
    nextLevelInfo = window._pendingLevelUpInfo;
    window._pendingLevelUpInfo = null;
  }

  if (nextLevelInfo) {
    document.getElementById('levelup-title').innerText = `${nextLevelInfo.pokemon.name} erreicht Level ${nextLevelInfo.newLevel}!`;
    const statsContainer = document.getElementById('levelup-stats-container');
    statsContainer.innerHTML = `
      <div class="stat-change-row"><span class="stat-label">❤️ KP:</span><div class="stat-values"><span class="stat-old">${nextLevelInfo.oldHp}</span><span class="stat-arrow">➔</span><span class="stat-new">${nextLevelInfo.newHp}</span></div></div>
      <div class="stat-change-row"><span class="stat-label">⚔️ Angriff:</span><div class="stat-values"><span class="stat-old">${nextLevelInfo.oldAtk}</span><span class="stat-arrow">➔</span><span class="stat-new">${nextLevelInfo.newAtk}</span></div></div>
      <div class="stat-change-row"><span class="stat-label">🔥 Spezialangriff:</span><div class="stat-values"><span class="stat-old">${nextLevelInfo.oldSpc}</span><span class="stat-arrow">➔</span><span class="stat-new">${nextLevelInfo.newSpc}</span></div></div>
    `;

    document.getElementById('levelup-screen').classList.remove('hidden');
    try { playBeep(880, 0.3); } catch(e){}
    return;
  }

  // 2. Nächste Evolution aus Queue (oder Sonderbonbon-Fallback aus Teil 2)
  if (pendingEvoQueue.length > 0) {
    const nextEvoMon = pendingEvoQueue.shift();
    pendingEvoPokemon = nextEvoMon;
    triggerBackgroundEvolution(nextEvoMon);
    return;
  }

  if (window._launchEvolutionAfterVictory && pendingEvoPokemon) {
    window._launchEvolutionAfterVictory = false;
    triggerBackgroundEvolution(pendingEvoPokemon);
    return;
  }

  // 3. Alles abgearbeitet -> Dashboard aktualisieren & zurück zum Radar
  loadDashboard();
  showScreen('screen-radar-hud');
}

function closeVictoryOverlay() {
  document.getElementById('victory-screen').classList.add('hidden');
  showNextPostBattleStep();
}

function closeLevelUpOverlay() {
  document.getElementById('levelup-screen').classList.add('hidden');
  showNextPostBattleStep();
}

/* EVOLUTION DURCHFÜHREN & BONI VERGEBEN
   - 3-Stufen-Ketten: +10 Spezialangriff
   - 2-Stufen-Ketten: +20 Spezialangriff & +10 KP
   - Bugfix: Übernimmt neuen Typ & Schwäche aus POKEMON_DATABASE (z. B. Evoli -> Aquana)
*/
function triggerBackgroundEvolution(pokemon) {
  const evoData = EVOLUTION_CHAINS[pokemon.name];
  if (!evoData) return;

  const evoImg = document.getElementById('evo-card-img');
  const modalCard = document.querySelector('#evo-screen .modal-card');
  const rollBtn = document.getElementById('evo-roll-btn');

  isEvolutionFinished = false;
  if (rollBtn) rollBtn.style.display = 'none';

  document.getElementById('evo-title').innerText = `Was? ${pokemon.name} entwickelt sich!`;
  document.getElementById('evo-subtitle').innerText = `Magische Energie bricht hervor...`;
  evoImg.src = pokemon.cardUrl;
  evoImg.classList.remove('evo-flash-bright');
  document.getElementById('evo-chance-info').innerText = `✨ EVOLUTION LÄUFT! ✨`;
  document.getElementById('evo-screen').classList.remove('hidden');

  setTimeout(() => {
    evoImg.classList.add('evo-flash-bright');
    try { playBeep(880, 0.4); } catch(e){}
  }, 200);

  setTimeout(() => {
    evoImg.src = evoData.cardUrl;
    pokemon.name = evoData.next;
    pokemon.cardUrl = evoData.cardUrl;

    const evolvedDbEntry = POKEMON_DATABASE.find(p => p.name === evoData.next);
    if (evolvedDbEntry) {
      pokemon.type = evolvedDbEntry.type;
      pokemon.weakness = evolvedDbEntry.weakness;
    }

    registerPokemonInPokedex(pokemon.name);

    if (evoData.isTwoStage) {
      pokemon.stage = 2;
      pokemon.specialAttack = (pokemon.specialAttack || 0) + 20;
      pokemon.maxHp += 10;
      pokemon.hp = pokemon.maxHp;
      pokemon.attack = Math.round(pokemon.maxHp * 0.20) + (pokemon.bonusAttack || 0);
    } else {
      pokemon.stage = (pokemon.stage || 0) + 1;
      pokemon.specialAttack = (pokemon.specialAttack || 0) + 10;
    }

    saveCurrentData();

    document.getElementById('evo-title').innerText = `✨ GLÜCKWUNSCH! ✨`;
    document.getElementById('evo-subtitle').innerText = `Dein Pokémon wurde zu ${pokemon.name}!`;
    document.getElementById('evo-chance-info').innerText = `Neue KP: ${pokemon.maxHp} | Spezial-Angriff: +${evoData.isTwoStage ? 20 : 10}`;

    if (modalCard && !document.getElementById('active-evo-stars')) {
      const starsContainer = document.createElement('div');
      starsContainer.id = 'active-evo-stars';
      starsContainer.className = 'evo-dancing-stars';
      starsContainer.innerHTML = `<span>⭐</span><span>✨</span><span>🌟</span><span>💫</span>`;
      modalCard.appendChild(starsContainer);
    }
  }, 1700);

  setTimeout(() => {
    isEvolutionFinished = true;
    if (rollBtn) {
      rollBtn.innerText = "✨ WEITER ✨";
      rollBtn.style.display = 'block';
    }
  }, 3200);
}

function rollEvolution() {
  if (isEvolutionFinished) {
    isEvolutionFinished = false;
    document.getElementById('evo-screen').classList.add('hidden');
    const stars = document.getElementById('active-evo-stars');
    if (stars) stars.remove();
    const evoImg = document.getElementById('evo-card-img');
    if (evoImg) evoImg.classList.remove('evo-flash-bright');

    pendingEvoPokemon = null;

    if (pendingEvoQueue.length > 0) {
      const nextEvoMon = pendingEvoQueue.shift();
      pendingEvoPokemon = nextEvoMon;
      triggerBackgroundEvolution(nextEvoMon);
    } else {
      loadDashboard();
      showScreen('screen-radar-hud');
    }
  }
}

function addTrainerExp(amount) {
  currentSaveData.exp += amount;
  while (currentSaveData.exp >= currentSaveData.maxExp) {
    currentSaveData.level++;
    currentSaveData.exp -= currentSaveData.maxExp;
    currentSaveData.maxExp = Math.round(currentSaveData.maxExp * 1.5);
    alert(`🎉 LEVEL UP! Du bist jetzt Trainer Level ${currentSaveData.level}!`);
  }
}

/* BACKUP-SYSTEM & INITIALISIERUNG */
function exportSaveGame() {
  const backup = {
    slot1: localStorage.getItem('pokemon_rl_slot_1'),
    slot2: localStorage.getItem('pokemon_rl_slot_2'),
    slot3: localStorage.getItem('pokemon_rl_slot_3')
  };
  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'pokemon_rpg_backup.json';
  a.click();
}

function triggerImport() {
  document.getElementById('import-file-input').click();
}

function importSaveGame(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const data = JSON.parse(event.target.result);
      if (data.slot1) localStorage.setItem('pokemon_rl_slot_1', data.slot1);
      if (data.slot2) localStorage.setItem('pokemon_rl_slot_2', data.slot2);
      if (data.slot3) localStorage.setItem('pokemon_rl_slot_3', data.slot3);
      alert("Spielstand erfolgreich wiederhergestellt!");
      location.reload();
    } catch (err) { alert("Fehlerhafte Datei."); }
  };
  reader.readAsText(file);
}

// App-Start nach Laden des DOM
const safeStartIntro = () => {
  requestAnimationFrame(() => {
    IntroManager.init();
  });
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', safeStartIntro);
} else {
  safeStartIntro();
}
