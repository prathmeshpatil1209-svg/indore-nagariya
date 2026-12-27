export const CHARACTERS = [
  {
    id: 'bhiya',
    name: 'Bhiya',
    fullName: 'Rohan "Bhiya"',
    role: 'Rajwada Legend',
    tagline: 'Double sev, full speed',
    shirtColor: 0xf59e0b,
    accentColor: 0x1e293b,
    pantsColor: 0x1e3a5f,
    skinColor: 0xcf9463,
    hairColor: 0x1c1412,
    accessory: 'shades',
    boostBonus: 1.0,
    speedBonus: 1.05
  },
  {
    id: 'didi',
    name: 'Didi',
    fullName: 'Ananya "Didi"',
    role: 'Chappan Queen',
    tagline: 'Smooth drift specialist',
    shirtColor: 0x0d9488,
    accentColor: 0xfbbf24,
    pantsColor: 0x334155,
    skinColor: 0xd9a174,
    hairColor: 0x18110f,
    accessory: 'scarf',
    boostBonus: 1.15,
    speedBonus: 1.0
  },
  {
    id: 'chacha',
    name: 'Chacha',
    fullName: 'Mamu "Chacha"',
    role: 'Sarafa Guru',
    tagline: 'Pure Indori swagger',
    shirtColor: 0xea580c,
    accentColor: 0xfff7ed,
    pantsColor: 0x451a03,
    skinColor: 0xc28552,
    hairColor: 0x3b3532,
    accessory: 'mustache',
    boostBonus: 1.05,
    speedBonus: 1.0
  },
  {
    id: 'pappu',
    name: 'Pappu',
    fullName: 'Pappu Rider',
    role: 'Vijay Nagar Racer',
    tagline: 'Activa nitro king',
    shirtColor: 0xef4444,
    accentColor: 0xfef3c7,
    pantsColor: 0x171717,
    skinColor: 0xd29768,
    hairColor: 0x141110,
    accessory: 'cap',
    boostBonus: 1.2,
    speedBonus: 1.08
  }
];

export const LANDMARKS = [
  { id: 'rajwada', name: 'Rajwada Palace', short: 'Rajwada', x: 0, z: 0, spawnX: 0, spawnZ: -21, color: '#f59e0b', desc: '7-story Maratha heart of Indore' },
  { id: 'chappan', name: 'Chappan Dukan', short: '56 Dukan', x: 74, z: -56, spawnX: 58, spawnZ: -56, color: '#ef4444', desc: '56 legendary street food shops' },
  { id: 'sarafa', name: 'Sarafa Bazaar', short: 'Sarafa', x: -74, z: 48, spawnX: -59, spawnZ: 48, color: '#fb923c', desc: 'Jewelry by day, midnight food heaven' },
  { id: 'vijaynagar', name: 'Vijay Nagar / C21', short: 'Vijay Nagar', x: 82, z: 68, spawnX: 60, spawnZ: 58, color: '#38bdf8', desc: 'Modern hub & BRTS iBus boulevard' },
  { id: 'khajrana', name: 'Khajrana Mandir', short: 'Khajrana', x: -74, z: -66, spawnX: -54, spawnZ: -54, color: '#fbbf24', desc: 'Beloved golden shrine of Indore' },
  { id: 'patalpani', name: 'Patalpani Falls', short: 'Patalpani', x: 0, z: 112, spawnX: 0, spawnZ: 92, color: '#10b981', desc: 'Scenic misty cliff waterfall' }
];

export const MEME_DIALOGUES = {
  general: [
    'Arre bhiya! Aaj poha khaya ki nahi?',
    'Sev dalo upar se, warna zindagi adhuri hai!',
    'Kya bolti public? Indore No.1!',
    'Ye Indore hai meri jaan, yahaan log traffic me bhi poha kha lete hain!',
    'Oye setting! Aaj shaam Chappan milte hain.',
    'Kachra sadak pe mat phenkna bhiya, trophy apni hai!',
    'Ek plate poha, double sev, nimbu jyada bhiya!',
    'Bhaiyaji smile! You are in cleanest city of India!',
    'Indore me har problem ka ek hi solution: Garam Poha!'
  ],
  rajwada: [
    'Rajwada dekha kya? Pure Hindustan me aisi shaan nahi!',
    'Arre bhiya, photo kheench lo, background me Rajwada aa raha!',
    'Subah 6 baje Rajwada ke saamne jalebi ka alag hi swaad hai!',
    'Ahilya Bai ki nagri me swagat hai bhiya!'
  ],
  chappan: [
    'Johny Hot Dog band ho raha hai kya? Itni tez kyun bhag raha hai!',
    '56 Dukan pe aaye aur Young Tarang nahi khaya? Paap lagega!',
    'Momos, Dahi Puri, Benjo — sab milega idhar bhiya!',
    'Chappan ki bheed dekh ke Dil khush ho gaya!'
  ],
  sarafa: [
    'Raat 10 baje ke baad asli Indore yahaan jaagta hai!',
    'Garadu aur Bhutte ka Kees kha ke dekho, swarg yahin hai!',
    'Shikanji ekdum thandi hai bhiya, extra rabdi dalwa lo!',
    'Chandi ki dukaan pe raat ko Malpua — sirf Indore me!'
  ],
  vijaynagar: [
    'BRTS lane me Activa mat ghusana bhiya, chalān pakka!',
    'C21 Mall me AC ki hawa khane chal rahe ho kya?',
    'IT crowd idhar se subah-shaam iBus pakadta hai!',
    'Vijay Nagar ka traffic bhi ek number cool hai!'
  ],
  khajrana: [
    'Jai Shri Ganesh! Dil ki har mannat poori hoti hai.',
    'Prasad leke jaana bhiya, ghar sabko dena!',
    'Shaanti aur shakti — Khajrana Mandir aake mann khush hua!'
  ],
  patalpani: [
    'Waah bhiya! Kya waterfall view hai, reel bana le!',
    'Baarish me idhar bhutta khane ka maza hi alag hai!',
    'Edge ke zyada paas mat jao bhai, mummy maaregi!'
  ],
  horn: [
    'Oye bhiya! Activa udana band karo, Rajwada hai airport nahi!',
    'Aaram se chala re! Poha bhaag nahi raha!',
    'Arre side de raha hoon, itna pee-pee kyun kar raha!',
    'Oye hero! Horn baja ke cool ban raha kya?',
    'Helmet kahan hai tera? Traffic Mama dekh rahe hain!'
  ],
  speed: [
    'Arre O Dhoom Machale! Dheere chala re!',
    'Bhaiyaji ne nitro laga liya Activa me!',
    'Johnny Hot Dog khatam ho raha hai kya re?!',
    'Itni speed se jayega to sev gir jayegi!'
  ],
  kachra: [
    'Gaadi wala aaya ghar se kachra nikal... Swachh Indore No.1!',
    'Gila kachra hara dabba, sookha kachra neela dabba!',
    'Jiyo bhiya! Sadak saaf rakhne me apni izzat hai!'
  ]
};

export const SHOUT_OPTIONS = [
  'Bhiya! Poha khaya kya? 🍲',
  'Sev dalo upar se! 🔥',
  'Chappan pe milte hain! 😎',
  'Gaadi wala aaya! 🚛',
  'Indore No.1 baby! 🏆',
  'Garadu khane chalenge! 🌙',
  'Side de re bhiya! 🛵',
  'Oye kya bolti public! 🎉'
];

export const RACE_CHECKPOINTS = [
  { x: 0, z: -26, label: 'Rajwada Start' },
  { x: 64, z: -26, label: 'MG Road East' },
  { x: 76, z: -58, label: 'Chappan Dukan' },
  { x: 96, z: 10, label: 'BRTS Corridor' },
  { x: 78, z: 68, label: 'Vijay Nagar C21' },
  { x: 0, z: 86, label: 'Patalpani Link' },
  { x: -72, z: 54, label: 'Sarafa Bazaar' },
  { x: -72, z: -24, label: 'Khajrana Turn' },
  { x: 0, z: -26, label: 'Rajwada Finish' }
];

export const STORY_MISSIONS = [
  {
    id: 1,
    chapter: 'Chapter 1',
    title: 'Subah Ka Poha',
    desc: 'Ride your Activa to Chappan Dukan, grab legendary Double-Sev Poha, and deliver it hot to Chacha at Rajwada!',
    rewardCash: 500,
    rewardXP: 150,
    timeOfDay: 'morning',
    introLine: 'Bhiya jaldi! Chacha bhookhe baithe hain, Chappan se double-sev Poha le aa!',
    completeLine: 'Waah bhai! Garam poha aur ekdum kadak sev — tu toh asli Indori hai!',
    objectives: [
      { type: 'goto', x: 72, z: -52, radius: 7, label: 'Pick up Double-Sev Poha at Chappan Dukan', pickupText: 'Poha picked up! Double sev packed!' },
      { type: 'goto', x: 78, z: -60, radius: 6, label: 'Grab Crispy Jalebi from Jalebi Corner', pickupText: 'Hot Jalebi secured! Rush to Rajwada!' },
      { type: 'goto', x: 0, z: -18, radius: 8, label: 'Deliver breakfast to Chacha at Rajwada', pickupText: 'Breakfast delivered!' }
    ]
  },
  {
    id: 2,
    chapter: 'Chapter 2',
    title: 'Swachh Indore Patrol',
    desc: 'Someone dropped litter across MG Road! Collect all 5 stray bags before the Kachra Gaadi passes and keep Indore No.1!',
    rewardCash: 750,
    rewardXP: 220,
    timeOfDay: 'morning',
    introLine: 'Gaadi wala aaya! 5 litter bags utha ke Kachra Gaadi me daal — izzat ka sawaal hai!',
    completeLine: 'Shabaash bhiya! Phir se Indore Number 1! Mayor sahab proud honge!',
    objectives: [
      { type: 'collect', x: 32, z: -26, radius: 5.5, label: 'Collect litter bag near MG Road (1/5)', prop: 'litter' },
      { type: 'collect', x: 56, z: -10, radius: 5.5, label: 'Collect litter bag near Chappan Lane (2/5)', prop: 'litter' },
      { type: 'collect', x: 56, z: 38, radius: 5.5, label: 'Collect litter bag on BRTS Road (3/5)', prop: 'litter' },
      { type: 'collect', x: -30, z: 32, radius: 5.5, label: 'Collect litter bag near Sarafa Entry (4/5)', prop: 'litter' },
      { type: 'collect', x: -42, z: -26, radius: 5.5, label: 'Collect litter bag near Khajrana Turn (5/5)', prop: 'litter' }
    ]
  },
  {
    id: 3,
    chapter: 'Chapter 3',
    title: 'Chappan Rush Hour',
    desc: 'Evening crowd is starving! Deliver 4 express food orders across Indore before they cool down.',
    rewardCash: 950,
    rewardXP: 300,
    timeOfDay: 'sunset',
    introLine: 'Evening rush shuru bhiya! 4 orders delivery karni hai — Activa nitro full rakh!',
    completeLine: 'Uff kya speed thi! Johny Hot Dog ne tujhe VIP pass de diya!',
    timerSec: 120,
    objectives: [
      { type: 'goto', x: 80, z: 62, radius: 7, label: 'Deliver Hot Dog to C21 Mall crowd', pickupText: 'Order 1/4 delivered! +Tip' },
      { type: 'goto', x: 0, z: 100, radius: 8, label: 'Deliver Momos to Patalpani tourists', pickupText: 'Order 2/4 delivered! +Tip' },
      { type: 'goto', x: -72, z: -58, radius: 8, label: 'Deliver Prasad Snacks near Khajrana', pickupText: 'Order 3/4 delivered! +Tip' },
      { type: 'goto', x: -70, z: 44, radius: 8, label: 'Deliver final Benjo pack at Sarafa', pickupText: 'All 4 orders delivered!' }
    ]
  },
  {
    id: 4,
    chapter: 'Chapter 4',
    title: 'Sarafa Raat Hangout',
    desc: 'Night falls over Indore! Explore the glowing Sarafa Bazaar, taste 3 legendary midnight treats & end at Patalpani overlook.',
    rewardCash: 1200,
    rewardXP: 360,
    timeOfDay: 'night',
    introLine: 'Asli Indore raat 10 baje jaagta hai! Sarafa ki lights on hain — Garadu, Shikanji, Malpua dhoondh!',
    completeLine: 'Kya baat hai! Raat bhar ki food safari complete — full Indori mood!',
    objectives: [
      { type: 'collect', x: -76, z: 42, radius: 5.5, label: 'Taste sizzling Garadu at Sarafa Cart', prop: 'food' },
      { type: 'collect', x: -64, z: 54, radius: 5.5, label: 'Drink chilled Shikanji with Rabdi', prop: 'food' },
      { type: 'collect', x: -80, z: 58, radius: 5.5, label: 'Grab glowing Malpua at Midnight Lane', prop: 'food' },
      { type: 'goto', x: 0, z: 98, radius: 9, label: 'Cruise to Patalpani Night Viewpoint', pickupText: 'Midnight hangout complete!' }
    ]
  },
  {
    id: 5,
    chapter: 'Chapter 5 — Finale',
    title: 'Indore Drift Championship',
    desc: 'The grand finale! Race 3 rival Indori Activa legends around the full city ring road to win the Golden Sev Trophy!',
    rewardCash: 2500,
    rewardXP: 750,
    timeOfDay: 'sunset',
    isRace: true,
    laps: 2,
    introLine: 'Taiyaar ho bhiya? 2 Laps around Indore! Rajwada se start, Golden Sev Trophy jeet ke aana!',
    completeLine: 'CHAMPION! Golden Sev Trophy ab teri hai — Indore ka Naya Badshah!'
  }
];
