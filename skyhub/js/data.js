// Sky Hub data: text, airports, aircraft, shop, trophies
const STR = {
  en: {
    title: 'Sky Hub', sub: 'Ground Operations', captain: 'Captain Allen', created: 'Created by Akhila Sushanth',
    managers: 'Your Airport Managers', newMgr: 'New Manager', cont: 'Continue', del: 'Delete', noMgr: 'No managers yet. Tap New Manager to start!',
    enterName: 'Manager name', diff: 'Difficulty', easy: 'Easy', easyD: 'Kid mode: slower timers, no bumps, big hints', normal: 'Normal', normalD: 'Real ramp pressure',
    start: 'Start', back: 'Back', close: 'Close', settings: 'Settings', music: 'Music', sfx: 'Sound effects', mute: 'Mute all', lang: 'Language',
    credits: 'Credits', about: 'About', album: "Allen's Photo Album", trophies: 'Trophies', shop: 'Shop', hq: 'Allen Air HQ',
    day: 'Day', pause: 'Paused', resume: 'Resume', quit: 'Save & Quit', mgr: 'Airport Manager',
    fuel: 'FUEL', bags: 'BAGS', catering: 'CATERING', clean: 'CLEANING', tug: 'TUG', chocks: 'CHOCKS', power: 'POWER', bridge: 'JET BRIDGE', stairs: 'STAIRS',
    deboard: 'DEBOARD', board: 'BOARD', unload: 'UNLOAD BAGS', load: 'LOAD BAGS', doors: 'DOORS', push: 'PUSHBACK TUG', tower: 'HAND TO TOWER', inspect: 'INSPECT', cargoU: 'UNLOAD CARGO', cargoL: 'LOAD CARGO',
    ph0: 'Arrive', ph1: 'Unload', ph2: 'Service', ph3: 'Load', ph4: 'Depart',
    tapPlane: 'Tap a plane to manage it', flights: 'Flights', ontime: 'On time', earned: 'Earned', stars: 'Stars', reviews: 'Reviews',
    report: 'Day Report', nextDay: 'Next Day', wellDone: 'Captain Allen says: Well done!', tryAgain: 'Retry Day',
    gameOver: 'Game Over', playAgain: 'Play Again', startOver: 'Start Over', crew: 'Crew', tired: 'Tired', onBreak: 'On break',
    rain: 'Rain', fog: 'Fog', xmas: 'Christmas Rush', diwali: 'Diwali Rush', sankranti: 'Sankranti Rush',
    fleet: 'Fleet', routes: 'Routes', finance: 'Finance', livery: 'Livery', buy: 'Buy', lease: 'Lease', hire: 'Hire', owned: 'Owned', startDay: 'Start Day',
    challenge: 'Challenge', goal: 'Goal', loading: 'Loading', locked: 'Locked', unlocked: 'New photo unlocked!', newAirport: 'New airport unlocked!',
    queued: 'Waiting', busy: 'busy', done: 'Done', speed: 'Speed', tutorial: 'Tutorial',
    signIn: 'Sign In', signedAs: 'Signed in as', signOut: 'Sign out', switchMgr: 'Switch manager', pw: 'Password', pw2: 'Confirm password',
    showPw: 'Show password', forgot: 'Forgot password?', forgotTxt: "Passwords can't be recovered – create a new manager.",
    nameHint: '3–16 English letters, numbers, spaces or _. Names are unique worldwide.', pwHint: 'Password: at least 6 characters.',
    errNameEmpty: 'Type a manager name.', errNameChars: 'Use only English letters, numbers, spaces or _.', errNameLen: 'Name must be 3 to 16 characters.',
    errPwShort: 'Password needs at least 6 characters.', errPwMatch: "Passwords don't match.", errTaken: 'That name is already taken. Try another.',
    errCred: 'Wrong manager name or password.', errWrongPw: 'Wrong password. Try again.', errNoUser: 'No manager with that name.',
    errTooMany: 'Too many tries. Wait a few minutes, then try again.', errOffline: "You're offline. Connect to the internet and try again.",
    errDisabled: 'This manager is blocked.', errUnknown: 'Something went wrong. Please try again.', errPwEmpty: 'Type your password.',
    oldSaves: 'Old saves on this phone', claim: 'Claim old save', claimTxt: 'Pick an online name and password for this save. It moves into your account and is removed from this phone.',
    delMgr: 'Delete Manager', delTxt: 'This deletes the manager and all progress forever, and frees the name. Type your password to confirm.', delDone: 'Manager deleted',
    working: 'Please wait…', offline: 'Offline – progress will sync later', synced: 'Saved online', privateTxt: 'Managers are private: only you can see yours.',
    unsynced: 'Some progress has not reached the cloud yet (you are offline). Sign out anyway and lose it?', mgrName: 'Manager name', noOld: 'No old saves left on this phone.',
    signOutQ: 'Sign out?', create: 'Create Manager'
  },
  te: {
    title: 'స్కై హబ్', sub: 'గ్రౌండ్ ఆపరేషన్స్', captain: 'కెప్టెన్ అలెన్', created: 'Created by Akhila Sushanth',
    managers: 'మీ ఎయిర్‌పోర్ట్ మేనేజర్లు', newMgr: 'కొత్త మేనేజర్', cont: 'కొనసాగించు', del: 'తొలగించు', noMgr: 'ఇంకా మేనేజర్లు లేరు. కొత్త మేనేజర్ నొక్కండి!',
    enterName: 'మేనేజర్ పేరు', diff: 'కష్టతరం', easy: 'సులభం', easyD: 'పిల్లల మోడ్: నెమ్మదిగా టైమర్లు, పెద్ద సూచనలు', normal: 'సాధారణం', normalD: 'నిజమైన ర్యాంప్ ఒత్తిడి',
    start: 'ప్రారంభించు', back: 'వెనక్కి', close: 'మూసివేయి', settings: 'సెట్టింగ్స్', music: 'సంగీతం', sfx: 'శబ్దాలు', mute: 'అన్నీ ఆపు', lang: 'భాష',
    credits: 'క్రెడిట్స్', about: 'గురించి', album: 'అలెన్ ఫోటో ఆల్బమ్', trophies: 'ట్రోఫీలు', shop: 'షాప్', hq: 'అలెన్ ఎయిర్ HQ',
    day: 'రోజు', pause: 'విరామం', resume: 'కొనసాగించు', quit: 'సేవ్ చేసి బయటకు', mgr: 'ఎయిర్‌పోర్ట్ మేనేజర్',
    fuel: 'ఇంధనం', bags: 'బ్యాగులు', catering: 'క్యాటరింగ్', clean: 'శుభ్రత', tug: 'టగ్', chocks: 'చాక్స్', power: 'పవర్', bridge: 'జెట్ బ్రిడ్జ్', stairs: 'మెట్లు',
    deboard: 'దిగడం', board: 'ఎక్కడం', unload: 'బ్యాగులు దించు', load: 'బ్యాగులు ఎక్కించు', doors: 'తలుపులు', push: 'పుష్‌బ్యాక్', tower: 'టవర్‌కు అప్పగించు', inspect: 'తనిఖీ', cargoU: 'కార్గో దించు', cargoL: 'కార్గో ఎక్కించు',
    ph0: 'రాక', ph1: 'దించడం', ph2: 'సర్వీస్', ph3: 'ఎక్కించడం', ph4: 'బయలుదేరడం',
    tapPlane: 'విమానాన్ని నొక్కండి', flights: 'విమానాలు', ontime: 'సమయానికి', earned: 'సంపాదన', stars: 'నక్షత్రాలు', reviews: 'సమీక్షలు',
    report: 'రోజు నివేదిక', nextDay: 'తదుపరి రోజు', wellDone: 'కెప్టెన్ అలెన్: శభాష్!', tryAgain: 'మళ్ళీ ప్రయత్నించు',
    gameOver: 'ఆట ముగిసింది', playAgain: 'మళ్ళీ ఆడండి', startOver: 'మొదటి నుండి', crew: 'సిబ్బంది', tired: 'అలసట', onBreak: 'విశ్రాంతి',
    rain: 'వర్షం', fog: 'పొగమంచు', xmas: 'క్రిస్మస్ రద్దీ', diwali: 'దీపావళి రద్దీ', sankranti: 'సంక్రాంతి రద్దీ',
    fleet: 'ఫ్లీట్', routes: 'మార్గాలు', finance: 'ఆర్థికం', livery: 'లివరీ', buy: 'కొనండి', lease: 'లీజు', hire: 'నియమించు', owned: 'సొంతం', startDay: 'రోజు ప్రారంభించు',
    challenge: 'సవాలు', goal: 'లక్ష్యం', loading: 'లోడ్ అవుతోంది', locked: 'లాక్', unlocked: 'కొత్త ఫోటో వచ్చింది!', newAirport: 'కొత్త ఎయిర్‌పోర్ట్ తెరుచుకుంది!',
    queued: 'వేచి ఉంది', busy: 'బిజీ', done: 'పూర్తి', speed: 'వేగం', tutorial: 'శిక్షణ',
    signIn: 'సైన్ ఇన్', signedAs: 'సైన్ ఇన్ అయ్యారు:', signOut: 'సైన్ అవుట్', switchMgr: 'మేనేజర్ మార్చు', pw: 'పాస్‌వర్డ్', pw2: 'పాస్‌వర్డ్ మళ్ళీ',
    showPw: 'పాస్‌వర్డ్ చూపించు', forgot: 'పాస్‌వర్డ్ మర్చిపోయారా?', forgotTxt: 'పాస్‌వర్డ్‌ను తిరిగి పొందలేము – కొత్త మేనేజర్‌ను సృష్టించండి.',
    nameHint: '3–16 ఇంగ్లీష్ అక్షరాలు, అంకెలు, ఖాళీ లేదా _. పేరు ప్రపంచంలో ఒక్కరికే.', pwHint: 'పాస్‌వర్డ్: కనీసం 6 అక్షరాలు.',
    errNameEmpty: 'మేనేజర్ పేరు టైప్ చేయండి.', errNameChars: 'ఇంగ్లీష్ అక్షరాలు, అంకెలు, ఖాళీ లేదా _ మాత్రమే.', errNameLen: 'పేరు 3 నుండి 16 అక్షరాలు ఉండాలి.',
    errPwShort: 'పాస్‌వర్డ్‌కు కనీసం 6 అక్షరాలు కావాలి.', errPwMatch: 'పాస్‌వర్డ్‌లు సరిపోలలేదు.', errTaken: 'ఆ పేరు ఇప్పటికే తీసుకున్నారు. వేరే పేరు ప్రయత్నించండి.',
    errCred: 'మేనేజర్ పేరు లేదా పాస్‌వర్డ్ తప్పు.', errWrongPw: 'పాస్‌వర్డ్ తప్పు. మళ్ళీ ప్రయత్నించండి.', errNoUser: 'ఆ పేరుతో మేనేజర్ లేరు.',
    errTooMany: 'చాలా ప్రయత్నాలు. కొన్ని నిమిషాలు ఆగి మళ్ళీ ప్రయత్నించండి.', errOffline: 'ఇంటర్నెట్ లేదు. కనెక్ట్ అయ్యి మళ్ళీ ప్రయత్నించండి.',
    errDisabled: 'ఈ మేనేజర్ బ్లాక్ అయ్యారు.', errUnknown: 'ఏదో తప్పు జరిగింది. మళ్ళీ ప్రయత్నించండి.', errPwEmpty: 'మీ పాస్‌వర్డ్ టైప్ చేయండి.',
    oldSaves: 'ఈ ఫోన్‌లో పాత సేవ్‌లు', claim: 'పాత సేవ్ తీసుకోండి', claimTxt: 'ఈ సేవ్ కోసం ఆన్‌లైన్ పేరు, పాస్‌వర్డ్ ఎంచుకోండి. ఇది మీ ఖాతాలోకి వెళ్తుంది, ఈ ఫోన్ నుండి తీసివేయబడుతుంది.',
    delMgr: 'మేనేజర్ తొలగించు', delTxt: 'ఇది మేనేజర్‌ను, మొత్తం ప్రోగ్రెస్‌ను శాశ్వతంగా తొలగిస్తుంది. పేరు ఇతరులకు ఖాళీ అవుతుంది. నిర్ధారించడానికి పాస్‌వర్డ్ టైప్ చేయండి.', delDone: 'మేనేజర్ తొలగించబడ్డారు',
    working: 'దయచేసి ఆగండి…', offline: 'ఆఫ్‌లైన్ – తర్వాత సింక్ అవుతుంది', synced: 'ఆన్‌లైన్‌లో సేవ్ అయింది', privateTxt: 'మేనేజర్లు ప్రైవేట్: మీది మీకు మాత్రమే కనిపిస్తుంది.',
    unsynced: 'కొంత ప్రోగ్రెస్ ఇంకా క్లౌడ్‌కు చేరలేదు (ఆఫ్‌లైన్). అయినా సైన్ అవుట్ చేసి దాన్ని కోల్పోతారా?', mgrName: 'మేనేజర్ పేరు', noOld: 'ఈ ఫోన్‌లో పాత సేవ్‌లు లేవు.',
    signOutQ: 'సైన్ అవుట్ చేయాలా?', create: 'మేనేజర్‌ను సృష్టించు'
  }
};
let LANG = 'en';
const T = k => (STR[LANG] && STR[LANG][k]) || STR.en[k] || k;

const AIRPORTS = [
  { code: 'HYD', en: 'Hyderabad', te: 'హైదరాబాద్', bg: 'hyd', fest: { 3: 'sankranti', 6: 'xmas' }, rain: 0.2, fog: 0.1, need: 0 },
  { code: 'COK', en: 'Kochi', te: 'కొచ్చి', bg: 'cok', fest: { 5: 'xmas' }, rain: 0.45, fog: 0.05, need: 9 },
  { code: 'BLR', en: 'Bengaluru', te: 'బెంగళూరు', bg: 'blr', fest: { 4: 'diwali', 7: 'xmas' }, rain: 0.3, fog: 0.1, need: 10 },
  { code: 'GOI', en: 'Goa', te: 'గోవా', bg: 'goi', fest: { 6: 'xmas' }, rain: 0.35, fog: 0.05, need: 11 },
  { code: 'BOM', en: 'Mumbai', te: 'ముంబై', bg: 'bom', fest: { 3: 'diwali', 7: 'xmas' }, rain: 0.35, fog: 0.08, need: 12 },
  { code: 'DEL', en: 'Delhi', te: 'ఢిల్లీ', bg: 'del', fest: { 2: 'sankranti', 5: 'diwali' }, rain: 0.1, fog: 0.4, need: 12 },
  { code: 'DXB', en: 'Dubai', te: 'దుబాయ్', bg: 'dxb', fest: { 6: 'xmas' }, rain: 0.03, fog: 0.15, need: 13 },
  { code: 'SIN', en: 'Singapore', te: 'సింగపూర్', bg: 'sin', fest: { 4: 'diwali', 6: 'xmas' }, rain: 0.4, fog: 0.05, need: 13 }
];
const apName = a => LANG === 'te' ? a.te : a.en;
// cities for routes (lat, lon)
const CITIES = {
  HYD: [17.24, 78.43, 'Hyderabad'], COK: [10.15, 76.40, 'Kochi'], BLR: [13.20, 77.71, 'Bengaluru'], GOI: [15.38, 73.83, 'Goa'],
  BOM: [19.09, 72.87, 'Mumbai'], DEL: [28.56, 77.10, 'Delhi'], DXB: [25.25, 55.36, 'Dubai'], SIN: [1.36, 103.99, 'Singapore'],
  MAA: [12.99, 80.17, 'Chennai'], VTZ: [17.72, 83.22, 'Visakhapatnam'], TIR: [13.63, 79.54, 'Tirupati'], CCU: [22.65, 88.45, 'Kolkata'],
  PNQ: [18.58, 73.92, 'Pune'], JAI: [26.82, 75.81, 'Jaipur'], IXM: [9.83, 78.09, 'Madurai'], VGA: [16.53, 80.80, 'Vijayawada']
};
const REGIONAL = ['VTZ', 'TIR', 'MAA', 'VGA'];
function distKm(a, b) {
  const [la1, lo1] = CITIES[a], [la2, lo2] = CITIES[b], R = 6371, r = Math.PI / 180;
  const dl = (la2 - la1) * r, dn = (lo2 - lo1) * r;
  const x = Math.sin(dl / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(dn / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(x)));
}

const PLANES = {
  atr: { name: 'ATR 72', seats: 70, img: 'atr', scale: 0.46, perDay: 8, leaseDay: 400000, buy: 6e7, fuelKm: 150, crewDay: 120000, fee: 40000, dur: 0.8, pay: 0.8, range: 1500 },
  a320: { name: 'A320neo', seats: 180, img: 'a320', scale: 0.5, perDay: 6, leaseDay: 1166000, buy: 1.75e8, fuelKm: 330, crewDay: 200000, fee: 60000, dur: 1, pay: 1, range: 6000 },
  a321: { name: 'A321neo', seats: 220, img: 'a321', scale: 0.5, perDay: 5, leaseDay: 1400000, buy: 2.1e8, fuelKm: 380, crewDay: 230000, fee: 70000, dur: 1.15, pay: 1.25, range: 6500 },
  wide: { name: 'Widebody 787', seats: 290, img: 'wide', scale: 0.5, perDay: 2, leaseDay: 3300000, buy: 5e8, fuelKm: 900, crewDay: 450000, fee: 150000, dur: 1.45, pay: 2.2, range: 14000 }
};

// task definitions; ph = phase, res = resources, d = base seconds
const TASKS = {
  chocks: { ph: 0, res: ['crew'], d: 2.5, ic: '🛞' },
  bridge: { ph: 0, res: [], d: 3, ic: '🚪' },
  power: { ph: 0, res: ['gpu', 'crew'], d: 2.5, ic: '⚡' },
  deboard: { ph: 1, res: [], d: 5, ic: '🚶', need: 'bridge' },
  unload: { ph: 1, res: ['belt', 'crew'], d: 5, ic: '🧳' },
  fuel: { ph: 2, res: ['fuel'], d: 6, ic: '⛽' },
  catering: { ph: 2, res: ['catering'], d: 5, ic: '🍱' },
  clean: { ph: 2, res: ['van', 'crew'], d: 5, ic: '🧽' },
  inspect: { ph: 2, res: ['crew'], d: 4, ic: '🔍' },
  load: { ph: 3, res: ['belt', 'crew'], d: 5, ic: '🧳' },
  board: { ph: 3, res: [], d: 6, ic: '🎟️' },
  doors: { ph: 4, res: [], d: 1.5, ic: '🔒' },
  push: { ph: 4, res: ['tug', 'crew'], d: 4, ic: '🚜', after: 'doors' },
  tower: { ph: 4, res: [], d: 1, ic: '📡', after: 'push' }
};
const VEH = { // vehicle types (sprite, home slot, service offset relative to plane centre, as fraction of plane w/h)
  fuel: { img: 'fuel', s: 0.42, off: [0.18, 0.32] },
  catering: { img: 'catering', s: 0.42, off: [0.34, -0.05] },
  belt: { img: 'belt', s: 0.45, off: [-0.2, 0.3] },
  van: { img: 'van', s: 0.36, off: [-0.32, 0.08] },
  stairs: { img: 'stairs', s: 0.4, off: [0.26, -0.28] },
  tug: { img: 'tug', s: 0.36, off: [0.44, -0.32] },
  gpu: { img: null, s: 1, off: [0.34, -0.42] }
};
const SHOP = [
  { id: 'crew', ic: '👷', en: 'Hire ramp crew', te: 'ర్యాంప్ సిబ్బందిని నియమించు', cost: 200000, max: 12 },
  { id: 'tug', ic: '🚜', en: 'Pushback tug', te: 'పుష్‌బ్యాక్ టగ్', cost: 600000, max: 4 },
  { id: 'fuel', ic: '⛽', en: 'Fuel truck', te: 'ఇంధనం ట్రక్', cost: 800000, max: 4 },
  { id: 'belt', ic: '🧳', en: 'Belt loader', te: 'బెల్ట్ లోడర్', cost: 500000, max: 4 },
  { id: 'catering', ic: '🍱', en: 'Catering truck', te: 'క్యాటరింగ్ ట్రక్', cost: 600000, max: 4 },
  { id: 'van', ic: '🧽', en: 'Cleaning van', te: 'శుభ్రత వ్యాన్', cost: 400000, max: 4 },
  { id: 'stairs', ic: '🪜', en: 'Stairs truck', te: 'మెట్ల ట్రక్', cost: 300000, max: 3 },
  { id: 'gpu', ic: '⚡', en: 'Ground power unit', te: 'గ్రౌండ్ పవర్ యూనిట్', cost: 300000, max: 4 },
  { id: 'stand', ic: '🅿️', en: 'Open a new gate', te: 'కొత్త గేట్ తెరువు', cost: 1500000, max: 4 },
  { id: 'wide', ic: '✈️', en: 'Widebody gate upgrade', te: 'వైడ్‌బాడీ గేట్', cost: 4000000, max: 1 },
  { id: 'lounge', ic: '🛋️', en: 'Passenger lounge (+reviews)', te: 'ప్రయాణికుల లాంజ్', cost: 2500000, max: 1 }
];
const RANKS = [[0, 'Ramp Trainee', 'ర్యాంప్ ట్రైనీ'], [12, 'Ramp Supervisor', 'ర్యాంప్ సూపర్‌వైజర్'], [32, 'Duty Manager', 'డ్యూటీ మేనేజర్'],
  [60, 'Terminal Manager', 'టెర్మినల్ మేనేజర్'], [95, 'Ops Head', 'ఆప్స్ హెడ్'], [135, 'Airport Director', 'ఎయిర్‌పోర్ట్ డైరెక్టర్']];
const TROPHIES = [
  { id: 'first', ic: '🛫', en: 'First Flight', d: 'Send off your first flight' },
  { id: 'streak10', ic: '⏱️', en: 'On-Time Ace', d: '10 on-time flights in a row' },
  { id: 'perfect', ic: '🌟', en: 'Perfect Day', d: 'Earn 3 stars in a day' },
  { id: 'xmas', ic: '🎄', en: 'Christmas Star', d: 'Finish a Christmas Rush with 2+ stars' },
  { id: 'fest', ic: '🪔', en: 'Festival Hero', d: 'Finish any festival rush day' },
  { id: 'vip', ic: '👑', en: 'VIP Handler', d: 'Send a VIP flight on time' },
  { id: 'cargo', ic: '📦', en: 'Cargo King', d: 'Handle 10 cargo flights' },
  { id: 'medic', ic: '🚑', en: 'Lifesaver', d: 'Handle a medical priority flight on time' },
  { id: 'bags', ic: '🧳', en: 'Bag Detective', d: 'Find 5 lost bags' },
  { id: 'fleet5', ic: '🛩️', en: 'Fleet Builder', d: 'Have 5 aircraft in Allen Air' },
  { id: 'routes5', ic: '🗺️', en: 'Route Master', d: 'Open 5 routes' },
  { id: 'crore', ic: '💰', en: 'Crorepati', d: 'Hold ₹1 crore cash' },
  { id: 'safe', ic: '🦺', en: 'Safe Driver', d: 'A Normal day with no vehicle bumps' },
  { id: 'care', ic: '☕', en: 'Caring Boss', d: 'Send crew on 10 breaks' },
  { id: 'dubai', ic: '🌍', en: 'Globetrotter', d: 'Unlock Dubai' },
  { id: 'director', ic: '🏆', en: 'Airport Director', d: 'Reach the top rank' }
];
// Allen photo album: id -> unlock rule text
const ALBUM = [
  { id: 'a00', en: 'Captain Allen', how: 'Start the game' },
  { id: 'a01', en: 'Elephant friend', how: 'First on-time flight' },
  { id: 'a03', en: 'Big smile selfie', how: 'Earn a 3-star day' },
  { id: 'a02', en: 'Hello from the lake', how: 'Finish Hyderabad week' },
  { id: 'a12', en: 'Christmas with family', how: 'Finish a Christmas Rush' },
  { id: 'a04', en: 'Bird watching', how: 'Finish Kochi week' },
  { id: 'a05', en: 'Marine World', how: 'Finish Bengaluru week' },
  { id: 'a08', en: 'Road trip', how: 'Open a new Allen Air route' },
  { id: 'a06', en: 'Waterfall walk', how: 'Finish Goa week' },
  { id: 'a13', en: 'Duty Manager smile', how: 'Reach Duty Manager rank' },
  { id: 'a07', en: 'Waterfall splash', how: 'Finish Mumbai week' },
  { id: 'a09', en: 'Tea gardens', how: 'Finish Delhi week' },
  { id: 'a10', en: 'Aquarium explorer', how: 'Finish Dubai week' },
  { id: 'a11', en: 'Elephant hug', how: 'Finish Singapore week' }
];
const WEEK_PHOTO = ['a02', 'a04', 'a05', 'a06', 'a07', 'a09', 'a10', 'a11'];
const CHALLENGES = [
  { id: 'ontime', en: 'All flights on time', te: 'అన్ని విమానాలు సమయానికి', bonus: 150000 },
  { id: 'fast', en: 'A turnaround under 45s', te: '45 సెకన్లలో ఒక టర్న్‌అరౌండ్', bonus: 100000 },
  { id: 'five', en: 'Get 3 five-star reviews', te: '3 ఐదు నక్షత్రాల సమీక్షలు', bonus: 120000 },
  { id: 'nobump', en: 'No vehicle bumps', te: 'వాహనాలు ఢీకొనకూడదు', bonus: 100000 },
  { id: 'rest', en: 'Rest a tired crew member', te: 'అలసిన సిబ్బందికి విశ్రాంతి', bonus: 80000 },
  { id: 'bags', en: 'Find a lost bag', te: 'పోయిన బ్యాగ్ కనుగొను', bonus: 80000 }
];
const NAMES = ['Priya', 'Ravi', 'Lakshmi', 'Arjun', 'Fatima', 'John', 'Meera', 'Kiran', 'Sana', 'Vikram', 'Anil', 'Divya', 'Rahul', 'Grace', 'Imran', 'Sneha'];
const REV_GOOD = ['Super quick turnaround!', 'Bags came out fast. Love it!', 'Friendly crew, smooth boarding.', 'Left right on time!', 'Best ground team in India!', 'Clean cabin, happy kids.'];
const REV_OK = ['A little slow, but fine.', 'Okay experience.', 'Boarding took some time.'];
const REV_BAD = ['We were late again!', 'Waited too long on the apron.', 'Missed my connection. Not happy.'];
const REV_FEST = { xmas: ['Merry Christmas, Allen Air! 🎄', 'Home for Christmas on time! 🎁', 'Loved the Christmas lights! ✨'], diwali: ['Happy Diwali! Reached home on time 🪔', 'The diyas looked lovely!'], sankranti: ['Home for Sankranti, thank you! 🪁', 'Kites everywhere, so pretty!'] };
const ALLEN_LINES = {
  en: {
    hello: 'Hi! I\'m Captain Allen. Let\'s run the best airport!', tapPlane: 'Tap the plane to look after it!', good: ['Super!', 'Wow, on time!', 'You are a star!', 'Great job, boss!', 'Smooth like butter!'],
    late: ['Oops, that one was late. We can do better!', 'Hurry a little next time!'], hold: 'A plane is waiting in the sky! Finish a turnaround to free a gate.',
    xmas: 'Ho ho ho! Christmas Rush! Lots of families flying home!', diwali: 'Happy Diwali! Extra flights today!', sankranti: 'Sankranti rush! Everyone is going home!',
    rain: 'It\'s raining! Vehicles drive slower.', fog: 'Foggy! Planes taxi slowly.', spill: 'Fuel spill! Tap it to send the cleaning van!', bag: 'A lost bag! Tap it quickly!',
    tired: 'Your crew looks tired. Tap a crew member to give a break!', bump: 'Careful! Two vehicles bumped.', medic: 'Medical emergency landing! Give it a gate fast!',
    bird: 'Bird strike! Inspect the plane before it flies.', vip: 'A VIP flight! Extra money if it\'s on time!', idle: 'Psst! A plane needs your help!', queue: 'All busy! The job will start when a vehicle is free.',
    late_pax: 'A passenger is running late!', end: 'What a day! Let\'s see the report.'
  },
  te: {
    hello: 'హాయ్! నేను కెప్టెన్ అలెన్. బెస్ట్ ఎయిర్‌పోర్ట్ నడుపుదాం!', tapPlane: 'విమానాన్ని నొక్కండి!', good: ['సూపర్!', 'వావ్, సమయానికి!', 'మీరు స్టార్!', 'శభాష్!'],
    late: ['అయ్యో, ఆలస్యమైంది. మళ్ళీ బాగా చేద్దాం!'], hold: 'ఒక విమానం ఆకాశంలో వేచి ఉంది!', xmas: 'క్రిస్మస్ రద్దీ! చాలా కుటుంబాలు ఇంటికి వెళ్తున్నాయి!',
    diwali: 'దీపావళి శుభాకాంక్షలు! ఈరోజు ఎక్కువ విమానాలు!', sankranti: 'సంక్రాంతి రద్దీ! అందరూ ఇంటికి వెళ్తున్నారు!', rain: 'వర్షం పడుతోంది! వాహనాలు నెమ్మదిగా వెళ్తాయి.',
    fog: 'పొగమంచు! విమానాలు నెమ్మదిగా కదులుతాయి.', spill: 'ఇంధనం ఒలికింది! దాన్ని నొక్కండి!', bag: 'పోయిన బ్యాగ్! త్వరగా నొక్కండి!', tired: 'సిబ్బంది అలసిపోయారు. విశ్రాంతి ఇవ్వండి!',
    bump: 'జాగ్రత్త! వాహనాలు ఢీకొన్నాయి.', medic: 'వైద్య అత్యవసర ల్యాండింగ్!', bird: 'పక్షి ఢీకొంది! తనిఖీ చేయండి.', vip: 'VIP విమానం! సమయానికి పంపితే ఎక్కువ డబ్బు!',
    idle: 'ఒక విమానానికి మీ సహాయం కావాలి!', queue: 'అన్నీ బిజీ! వాహనం ఖాళీ అయినప్పుడు పని మొదలవుతుంది.', late_pax: 'ఒక ప్రయాణికుడు ఆలస్యంగా వస్తున్నారు!', end: 'ఎంత మంచి రోజు! నివేదిక చూద్దాం.'
  }
};
function allenLine(k) { const L = ALLEN_LINES[LANG] || ALLEN_LINES.en; let v = L[k] !== undefined ? L[k] : ALLEN_LINES.en[k]; if (Array.isArray(v)) v = v[Math.floor(Math.random() * v.length)]; return v || ''; }

function inr(n, short) {
  const neg = n < 0; n = Math.abs(Math.round(n)); let s;
  if (n >= 1e7) s = '₹' + (n / 1e7).toFixed(n >= 1e9 ? 0 : 2).replace(/\.00$/, '') + ' Cr';
  else if (n >= 1e5) s = '₹' + (n / 1e5).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1') + ' L';
  else s = '₹' + n.toLocaleString('en-IN');
  return (neg ? '−' : '') + s;
}

function dayChallenge(a, d, diff) { if (a === 0 && d <= 2) return CHALLENGES[0]; const ch = CHALLENGES[(a * 7 + d * 3) % CHALLENGES.length]; return (ch.id === 'nobump' && diff === 'easy') ? CHALLENGES[4] : ch; }
