// Kahani Express story, part 1: intro and stations 1-3.
// Node formats:
//   ['n', en, te]                       narration
//   [who, en, te]                       a character speaks (who = key in WHO, or '@English|Telugu' for a one-off name)
//   ['?', opt, opt, ...]                a choice; opt = [en, te, kindness, flag, replyWho, replyEn, replyTe]
//   {if:'flag', d:node} / {not:'flag', d:node}   shown only when a flag is (not) set
// {name} is replaced by the player's name.
export const INTRO = [
  ['n', 'Secunderabad, a cold December night. The kitchen smells of filter coffee and Thatha\'s old tiger balm.', 'సికింద్రాబాద్, డిసెంబర్ చలి రాత్రి. వంటింట్లో ఫిల్టర్ కాఫీ, తాతయ్య పాత టైగర్ బామ్ వాసన.'],
  ['thatha', '{name}, come sit. For thirty years I was a guard on the Secunderabad to Cochin line. I knew every station by its smell.', '{name}, ఇలా వచ్చి కూర్చో. ముప్పై ఏళ్లు నేను సికింద్రాబాద్ - కొచ్చిన్ లైన్‌లో గార్డుగా పనిచేశాను. ప్రతి స్టేషన్‌ను దాని వాసనతో గుర్తుపట్టేవాడిని.'],
  ['thatha', 'My oldest friend, Joseph Mash, turns eighty the day after tomorrow in Kochi. The doctor says I cannot travel.', 'నా ప్రాణ స్నేహితుడు జోసెఫ్ మాష్‌కి ఎల్లుండి కొచ్చిలో ఎనభై ఏళ్లు నిండుతాయి. డాక్టర్ నన్ను ప్రయాణం చేయొద్దన్నారు.'],
  ['thatha', 'So you will go for me. Take this letter and my brass watch. Put the letter in his hand yourself, not by post.', 'అందుకే నా బదులు నువ్వు వెళ్లాలి. ఈ ఉత్తరం, నా ఇత్తడి గడియారం తీసుకో. ఉత్తరం పోస్ట్‌లో కాదు, నువ్వే స్వయంగా అతని చేతిలో పెట్టాలి.'],
  ['thatha', 'And one more thing. Do not stare at your phone the whole way. Look out of the window, talk to people. Every station has a kahani.', 'ఇంకో మాట. దారంతా ఫోన్ చూస్తూ కూర్చోకు. కిటికీలోంచి చూడు, మనుషులతో మాట్లాడు. ప్రతి స్టేషన్‌కీ ఒక కహానీ ఉంటుంది.'],
  ['?', ['I promise, Thatha. I will bring back every story.', 'మాటిస్తున్నా తాతయ్యా. ప్రతి కథనీ తీసుకొస్తా.', 1, 'promise', 'thatha', 'That is my {name}. Collect a postcard at every station and show me when you return.', 'అదీ నా {name}. ప్రతి స్టేషన్‌లో ఒక పోస్ట్‌కార్డ్ తీసుకో, తిరిగొచ్చాక నాకు చూపించు.'],
       ['Only if the Wi-Fi is bad, Thatha.', 'వై-ఫై బాగోకపోతేనే తాతయ్యా.', 0, 'joke', 'thatha', 'Ha! On this line the Wi-Fi is always bad. Collect a postcard at every station for me.', 'హహ! ఈ లైన్‌లో వై-ఫై ఎప్పుడూ బాగోదు. నాకోసం ప్రతి స్టేషన్‌లో ఒక పోస్ట్‌కార్డ్ తీసుకో.']],
  ['n', 'Your ticket: Kahani Express, Coach S7, Berth 23. Departure 06:10 from Secunderabad Junction.', 'మీ టికెట్: కహానీ ఎక్స్‌ప్రెస్, కోచ్ S7, బెర్త్ 23. సికింద్రాబాద్ జంక్షన్ నుండి ఉదయం 06:10కి బయలుదేరుతుంది.'],
];

export const ST1 = [
  {
    id: 'secunderabad', img: 'st01_secunderabad', tod: 'dawn', time: '05:50', km: 0, icon: '🚉',
    name: ['Secunderabad', 'సికింద్రాబాద్'], board: ['సికింద్రాబాద్', 'सिकंदराबाद', 'SECUNDERABAD JN.'],
    travel: [],
    scene: [
      ['n', 'Platform 1 is already awake. Porters in red shirts, the hiss of a kettle, an announcement echoing off the old arches.', 'ప్లాట్‌ఫాం 1 అప్పటికే మేల్కొంది. ఎర్ర చొక్కాల కూలీలు, కెటిల్ బుసబుస, పాత ఆర్చ్‌ల మీద ప్రతిధ్వనించే అనౌన్స్‌మెంట్.'],
      ['@Announcement|అనౌన్స్‌మెంట్', 'Kahani Express to Ernakulam is standing on platform number one.', 'ఎర్నాకుళం వెళ్లే కహానీ ఎక్స్‌ప్రెస్ ఒకటో నంబర్ ప్లాట్‌ఫాం మీద ఉంది.'],
      ['n', 'Near the coach, an old lady in a cream saree is fighting with a huge steel trunk. It does not want to move.', 'కోచ్ దగ్గర, క్రీమ్ చీరలో ఉన్న ఒక పెద్దావిడ పెద్ద స్టీల్ ట్రంకు పెట్టెతో కుస్తీ పడుతోంది. అది కదలనంటోంది.'],
      ['ammamma', 'Ayyo, this trunk! My daughter packed half of Hyderabad in it. Pickles, sweets, even a grinding stone, I think.', 'అయ్యో, ఈ పెట్టె! మా అమ్మాయి సగం హైదరాబాద్ ఇందులో పెట్టేసింది. పచ్చళ్లు, స్వీట్లు, రుబ్బురోలు కూడా పెట్టిందేమో.'],
      ['?', ['Help her lift the trunk into the coach.', 'పెట్టెను కోచ్‌లోకి ఎక్కించడంలో సాయం చేయండి.', 2, 'helpedAmmamma', 'ammamma', 'Bless you, kanna! I am Lakshmi. Everyone calls me Ammamma. Which berth are you? ...23? I am 21. We are neighbours!', 'చల్లగా ఉండు కన్నా! నా పేరు లక్ష్మి. అందరూ అమ్మమ్మ అంటారు. నీ బెర్త్ ఎంత? ...23? నాది 21. మనం పక్కపక్కనే!'],
           ['Call a porter for her.', 'ఆమె కోసం కూలీని పిలవండి.', 1, 'porter', 'ammamma', 'Thank you, kanna. That porter wants eighty rupees, but fine. I am Lakshmi, call me Ammamma.', 'థ్యాంక్స్ కన్నా. ఆ కూలీ ఎనభై రూపాయలు అడుగుతున్నాడు, సరేలే. నా పేరు లక్ష్మి, అమ్మమ్మ అని పిలువు.'],
           ['Hurry past. The train leaves soon.', 'త్వరగా ముందుకు వెళ్లండి. రైలు ఇంకాసేపట్లో బయలుదేరుతుంది.', 0, 'rushed', 'n', 'You squeeze past. Behind you, the trunk scrapes along the platform.', 'మీరు పక్కనుంచి దూసుకెళ్లారు. వెనక ఆ పెట్టె ప్లాట్‌ఫాం మీద ఈడ్చుకుంటూ వెళ్తున్న చప్పుడు.']],
      ['n', 'At the chai cart, a boy of about twelve pours tea from a height, a long golden ribbon into the paper cup.', 'చాయ్ బండి దగ్గర, పన్నెండేళ్ల అబ్బాయి ఎత్తు నుండి టీ పోస్తున్నాడు, పేపర్ కప్పులోకి పొడవైన బంగారు రిబ్బన్‌లా.'],
      ['@Chai boy|చాయ్ అబ్బాయి', 'Chai, ten rupees! ...Sorry anna, I have no change for fifty. Wait, I will run and get it.', 'చాయ్, పది రూపాయలు! ...సారీ అన్నా, యాభైకి చిల్లర లేదు. ఆగండి, పరిగెత్తి తెస్తాను.'],
      ['?', ['Keep the change. Buy yourself breakfast.', 'చిల్లర ఉంచుకో. టిఫిన్ తిను.', 2, 'chaiTip', '@Chai boy|చాయ్ అబ్బాయి', 'Really? Thank you, anna! Here, take a biscuit packet for the journey. Free!', 'నిజంగానా? థ్యాంక్యూ అన్నా! ఇదిగో, దారిలో తినడానికి బిస్కెట్ ప్యాకెట్. ఫ్రీ!'],
           ['Pay with exact change from your pocket.', 'జేబులోంచి సరిగ్గా చిల్లర ఇవ్వండి.', 1, 'chaiExact', '@Chai boy|చాయ్ అబ్బాయి', 'Perfect, anna. Happy journey!', 'సూపర్ అన్నా. హ్యాపీ జర్నీ!']],
      ['n', 'Inside Coach S7 the berths are numbered in small black letters. Time to find berth 23.', 'S7 కోచ్ లోపల బెర్త్‌ల మీద చిన్న నల్ల అక్షరాలతో నంబర్లు. బెర్త్ 23 వెతకాలి.'],
    ],
    game: { type: 'berth', target: 23, title: ['Find your berth', 'మీ బెర్త్ వెతకండి'], sub: ['Your ticket says S7, berth 23. In sleeper class, each bay has 8 berths: 6 inside and 2 on the side.', 'మీ టికెట్ మీద S7, బెర్త్ 23 అని ఉంది. స్లీపర్ క్లాస్‌లో ప్రతి బేలో 8 బెర్త్‌లు: లోపల 6, పక్కన 2.'] },
    postcard: { title: ['Secunderabad Junction', 'సికింద్రాబాద్ జంక్షన్'], fact: ['Opened in 1874 by the Nizam\'s Guaranteed State Railway, its arched heritage building is still one of the busiest stations in South India.', '1874లో నిజాం గ్యారంటీడ్ స్టేట్ రైల్వే ప్రారంభించింది. దీని ఆర్చ్‌ల వారసత్వ భవనం ఇప్పటికీ దక్షిణ భారతదేశంలో అత్యంత రద్దీ స్టేషన్లలో ఒకటి.'], stamp: '🏛️' },
  },
  {
    id: 'kazipet', img: 'st02_kazipet', tod: 'morning', time: '08:25', km: 132, icon: '🏯',
    name: ['Kazipet', 'కాజీపేట'], board: ['కాజీపేట', 'काजीपेट', 'KAZIPET JN.'],
    travel: [
      ['n', 'The train shudders, the platform slides away, and Secunderabad melts into the morning haze.', 'రైలు ఒక్కసారి కుదుపుతో కదిలింది, ప్లాట్‌ఫాం వెనక్కి జారిపోయింది, సికింద్రాబాద్ ఉదయపు పొగమంచులో కరిగిపోయింది.'],
      {if: 'helpedAmmamma', d: ['ammamma', 'Here, kanna, a little pulihora. My daughter made it at four in the morning. You helped an old woman, you must eat.', 'ఇదిగో కన్నా, కొంచెం పులిహోర. మా అమ్మాయి తెల్లవారుజామున నాలుగింటికి చేసింది. ముసలిదానికి సాయం చేశావు, తినాల్సిందే.']},
      {not: 'helpedAmmamma', d: ['ammamma', 'So you are going all the way to Kochi too? Long journey. Good that you have a window seat.', 'నువ్వు కూడా కొచ్చి వరకేనా? పెద్ద ప్రయాణం. కిటికీ సీటు దొరకడం మంచిదైంది.']},
      ['n', 'A small boy in a striped t-shirt appears from the next bay, holding a cricket ball like treasure.', 'పక్క బే నుండి గీతల టీ-షర్టులో ఒక చిన్న అబ్బాయి వచ్చాడు, క్రికెట్ బంతిని నిధిలా పట్టుకుని.'],
      ['chintu', 'Hi! I am Chintu. I am nine. My father is sleeping already. Do you play cricket? I am a fast bowler.', 'హాయ్! నేను చింటూ. నాకు తొమ్మిదేళ్లు. మా నాన్న అప్పుడే నిద్రపోయాడు. మీరు క్రికెట్ ఆడతారా? నేను ఫాస్ట్ బౌలర్.'],
      ['ammamma', 'Fast bowler, slow eater I think. Sit, sit. Next station is Kazipet.', 'ఫాస్ట్ బౌలరా, తిండిలో స్లో అనుకుంటా. కూర్చో, కూర్చో. తర్వాత స్టేషన్ కాజీపేట.'],
    ],
    scene: [
      ['n', 'Kazipet Junction. Beyond the yard, the dry Deccan rocks and, far away, the stone gateway of the Kakatiya kings.', 'కాజీపేట జంక్షన్. యార్డు అవతల ఎండిన దక్కన్ రాళ్లు, దూరంగా కాకతీయ రాజుల రాతి తోరణం.'],
      ['ammamma', 'Warangal is just there. My husband took me to the Thousand Pillar Temple on our first anniversary. He counted the pillars. He got 1,003.', 'వరంగల్ ఇక్కడే. మా ఆయన మా మొదటి పెళ్లిరోజుకు వేయి స్తంభాల గుడికి తీసుకెళ్లారు. స్తంభాలు లెక్కపెట్టారు. 1,003 వచ్చాయి.'],
      ['n', 'Chintu leans out at the door to show you his bowling action. The ball slips. It bounces onto the platform and rolls under a vendor\'s basket.', 'చింటూ తన బౌలింగ్ యాక్షన్ చూపించడానికి తలుపు దగ్గర వంగాడు. బంతి జారింది. ప్లాట్‌ఫాం మీద ఎగిరి ఒక వ్యాపారి బుట్ట కిందకి దొర్లింది.'],
      ['chintu', 'My ball! My uncle gave it to me! It has his signature!', 'నా బాల్! మా మావయ్య ఇచ్చాడు! దాని మీద ఆయన సంతకం ఉంది!'],
      ['@Announcement|అనౌన్స్‌మెంట్', 'Kahani Express will leave in two minutes.', 'కహానీ ఎక్స్‌ప్రెస్ రెండు నిమిషాల్లో బయలుదేరుతుంది.'],
      ['?', ['Jump down, grab the ball and run back.', 'కిందకి దిగి, బాల్ తీసుకుని పరిగెత్తుకుంటూ రండి.', 2, 'gotBall', 'chintu', 'You got it! You are faster than Bumrah! I am never letting go of this again.', 'తెచ్చేశారు! మీరు బుమ్రా కంటే ఫాస్ట్! ఇక దీన్ని ఎప్పుడూ వదలను.'],
           ['Shout to the vendor to throw it up.', 'బాల్ పైకి విసరమని వ్యాపారికి అరవండి.', 1, 'vendorBall', '@Vendor|వ్యాపారి', 'Catch! ...Arre, good catch, babu!', 'పట్టుకో! ...అరె, మంచి క్యాచ్ బాబూ!'],
           ['Tell Chintu it is too risky. You will buy him a new one.', 'చాలా రిస్క్ అని చింటూకి చెప్పండి. కొత్తది కొనిస్తానని.', 0, 'lostBall', 'chintu', 'But... it had his signature. ...Okay.', 'కానీ... దాని మీద ఆయన సంతకం ఉంది. ...సరే.']],
      ['n', 'The train jerks forward. Chintu, still breathing fast, pulls out a pack of picture cards. "Let\'s play memory," he says. "Telangana special edition."', 'రైలు కుదుపుతో కదిలింది. ఇంకా ఆయాసపడుతూనే చింటూ బొమ్మల కార్డుల ప్యాకెట్ తీశాడు. "మెమరీ ఆడదాం, తెలంగాణ స్పెషల్ ఎడిషన్" అన్నాడు.'],
    ],
    game: { type: 'memory', title: ['Telangana memory cards', 'తెలంగాణ మెమరీ కార్డులు'], sub: ['Flip two cards at a time. Find all 8 pairs in as few moves as you can.', 'ఒకేసారి రెండు కార్డులు తిప్పండి. వీలైనన్ని తక్కువ ప్రయత్నాల్లో 8 జతలు కనిపెట్టండి.'],
      cards: [['🕌', 'Charminar', 'చార్మినార్'], ['🍛', 'Biryani', 'బిర్యానీ'], ['🌼', 'Bathukamma', 'బతుకమ్మ'], ['🛕', 'Ramappa', 'రామప్ప'], ['🏯', 'Kakatiya Arch', 'కాకతీయ తోరణం'], ['🦜', 'Palapitta', 'పాలపిట్ట'], ['🏰', 'Golconda', 'గోల్కొండ'], ['🐅', 'Kawal Tigers', 'కవ్వాల్ పులులు']] },
    postcard: { title: ['Kakatiya Kala Thoranam, Warangal', 'కాకతీయ కళా తోరణం, వరంగల్'], fact: ['The stone gateways of Warangal Fort were built by the Kakatiya kings in the 12th-13th century. The arch is on Telangana\'s state emblem, and nearby Ramappa Temple became a UNESCO World Heritage Site in 2021.', 'వరంగల్ కోట రాతి తోరణాలను 12-13 శతాబ్దాల్లో కాకతీయ రాజులు నిర్మించారు. ఈ తోరణం తెలంగాణ రాష్ట్ర చిహ్నంలో ఉంది. దగ్గర్లోని రామప్ప గుడి 2021లో యునెస్కో ప్రపంచ వారసత్వ ప్రదేశం అయింది.'], stamp: '🏯' },
  },
  {
    id: 'vijayawada', img: 'st03_vijayawada', tod: 'noon', time: '12:10', km: 351, icon: '🌊',
    name: ['Vijayawada', 'విజయవాడ'], board: ['విజయవాడ', 'विजयवाड़ा', 'VIJAYAWADA JN.'],
    travel: [
      ['n', 'Green fields of chilli and cotton race past. The coach fills with the smell of somebody\'s lemon rice.', 'మిరప, పత్తి పొలాలు వేగంగా వెనక్కి పరిగెడుతున్నాయి. ఎవరిదో నిమ్మకాయ పులిహోర వాసన కోచ్ అంతా.'],
      ['n', 'A man in a black coat with a clipboard walks down the aisle. His moustache is magnificent.', 'నల్ల కోటులో, చేతిలో క్లిప్‌బోర్డుతో ఒకాయన నడిచొస్తున్నారు. ఆయన మీసం అద్భుతం.'],
      ['ravi', 'Tickets please! ...S7, 23, very good. Going to Ernakulam? I am Ravi, your TTE all the way to Ernakulam. Any problem, you call me.', 'టికెట్లు ప్లీజ్! ...S7, 23, బాగుంది. ఎర్నాకుళమా? నేను రవి, ఎర్నాకుళం వరకు మీ టీటీఈని. ఏ సమస్య ఉన్నా నన్ను పిలవండి.'],
      ['ravi', 'This watch... a railway guard\'s watch? My first boss had one exactly like this. Venkat Rao sir. Strict man, but a heart of gold.', 'ఈ గడియారం... రైల్వే గార్డు గడియారమా? నా మొదటి బాస్ దగ్గర అచ్చం ఇలాంటిదే ఉండేది. వెంకట్ రావు సార్. కఠినమైన మనిషి, కానీ బంగారం లాంటి మనసు.'],
      ['?', ['"Venkat Rao is my grandfather!"', '"వెంకట్ రావు మా తాతయ్య!"', 1, 'toldRavi', 'ravi', 'No! Really? Then you are family. Tell him Ravi still remembers the 1998 cyclone night. He will understand.', 'అవునా! నిజంగానా? అయితే మీరు మా మనిషే. 1998 తుఫాను రాత్రిని రవి ఇంకా గుర్తుపెట్టుకున్నాడని ఆయనకి చెప్పండి. ఆయనకి అర్థమవుతుంది.'],
           ['Just smile and nod.', 'చిరునవ్వుతో తల ఊపండి.', 0, 'quietRavi', 'ravi', 'Good watch. Keep it safe, these old ones never lie about time.', 'మంచి గడియారం. జాగ్రత్తగా ఉంచుకోండి, ఈ పాతవి ఎప్పుడూ టైం గురించి అబద్ధం చెప్పవు.']],
    ],
    scene: [
      ['n', 'Vijayawada Junction, one of the busiest in India. Behind the platforms, the great Krishna river shines, and Kanaka Durga\'s temple sits on Indrakeeladri hill.', 'విజయవాడ జంక్షన్, దేశంలో అత్యంత రద్దీ స్టేషన్లలో ఒకటి. ప్లాట్‌ఫాంల వెనక విశాలమైన కృష్ణా నది మెరుస్తోంది, ఇంద్రకీలాద్రి కొండ మీద కనకదుర్గమ్మ గుడి.'],
      ['n', 'The train halts for fifteen minutes. A young woman with a camera is arguing politely with Ravi garu.', 'రైలు పదిహేను నిమిషాలు ఆగుతుంది. కెమెరా పట్టుకున్న ఒక యువతి రవి గారితో మర్యాదగా వాదిస్తోంది.'],
      ['fathima', 'Sir, my ticket is on my phone, I promise! But the phone died. Berth 24, S7. I am Fathima, going home to Kochi.', 'సార్, నా టికెట్ ఫోన్‌లో ఉంది, ప్రామిస్! కానీ ఫోన్ ఆగిపోయింది. బెర్త్ 24, S7. నా పేరు ఫాతిమా, ఇంటికి కొచ్చి వెళ్తున్నాను.'],
      ['ravi', 'Madam, rules are rules. No ticket, no berth. Show me something, anything.', 'మేడం, రూల్స్ అంటే రూల్స్. టికెట్ లేకపోతే బెర్త్ లేదు. ఏదైనా చూపించండి.'],
      ['?', ['Lend her your power bank so she can show the ticket.', 'టికెట్ చూపించడానికి ఆమెకు మీ పవర్ బ్యాంక్ ఇవ్వండి.', 2, 'powerbank', 'fathima', 'You are a lifesaver! ...There, PNR confirmed. Thank you! Coffee is on me at the next big station.', 'మీరు నా ప్రాణం కాపాడారు! ...ఇదిగో, PNR కన్ఫర్మ్. థ్యాంక్యూ! తర్వాతి పెద్ద స్టేషన్‌లో కాఫీ నా తరఫున.'],
           ['Tell Ravi garu you saw her board with a ticket.', 'ఆమె టికెట్‌తో ఎక్కడం చూశానని రవి గారికి చెప్పండి.', 1, 'vouched', 'ravi', 'Hmm. Okay, I trust you. But charge that phone, madam!', 'హ్మ్. సరే, మిమ్మల్ని నమ్ముతాను. కానీ ఆ ఫోన్ ఛార్జ్ చేయండి మేడం!'],
           ['Stay out of it.', 'మీకెందుకని ఊరుకోండి.', 0, 'stayedOut', 'n', 'After ten long minutes, someone else lends her a charger. She sits down, tired, and does not look your way.', 'పది నిమిషాల తర్వాత ఇంకెవరో ఆమెకి ఛార్జర్ ఇచ్చారు. ఆమె అలసటగా కూర్చుంది, మీ వైపు చూడలేదు.']],
      ['@Mango seller|మామిడి అమ్మే ఆవిడ', 'Banganapalli mangoes! Sweet like honey! Three for fifty, sir!', 'బంగినపల్లి మామిడి పండ్లు! తేనె లాంటి తీపి! యాభైకి మూడు సార్!'],
      ['chintu', 'Fathima akka has a quiz book! Let\'s do the Andhra round. Whoever loses buys the mangoes.', 'ఫాతిమా అక్క దగ్గర క్విజ్ బుక్ ఉంది! ఆంధ్ర రౌండ్ ఆడదాం. ఓడిపోయినవాళ్లు మామిడి పండ్లు కొనాలి.'],
    ],
    game: { type: 'quiz', title: ['Krishna river quiz', 'కృష్ణా నది క్విజ్'], sub: ['Answer four questions about Vijayawada.', 'విజయవాడ గురించి నాలుగు ప్రశ్నలకు జవాబు చెప్పండి.'],
      qs: [
        { q: ['Which river flows past Vijayawada?', 'విజయవాడ పక్కన ఏ నది ప్రవహిస్తుంది?'], a: [['Krishna', 'కృష్ణ'], ['Godavari', 'గోదావరి'], ['Penna', 'పెన్నా'], ['Kaveri', 'కావేరి']], f: ['The Krishna is one of India\'s longest rivers, about 1,400 km; it rises near Mahabaleshwar in Maharashtra.', 'కృష్ణ భారతదేశంలోని పొడవైన నదుల్లో ఒకటి, సుమారు 1,400 కి.మీ.; మహారాష్ట్రలోని మహాబలేశ్వర్ దగ్గర పుడుతుంది.'] },
        { q: ['The goddess on Indrakeeladri hill is...', 'ఇంద్రకీలాద్రి కొండ మీద ఉన్న దేవత...'], a: [['Kanaka Durga', 'కనకదుర్గ'], ['Meenakshi', 'మీనాక్షి'], ['Padmavathi', 'పద్మావతి'], ['Bhadrakali', 'భద్రకాళి']], f: ['Dasara at the Kanaka Durga temple draws lakhs of devotees every year.', 'కనకదుర్గ గుడిలో దసరాకు ప్రతి ఏటా లక్షల మంది భక్తులు వస్తారు.'] },
        { q: ['Vijayawada\'s Prakasam Barrage is named after which freedom fighter, the first Chief Minister of Andhra State?', 'విజయవాడ ప్రకాశం బ్యారేజీకి ఏ స్వాతంత్ర్య సమరయోధుడు, ఆంధ్ర రాష్ట్ర తొలి ముఖ్యమంత్రి పేరు పెట్టారు?'], a: [['Tanguturi Prakasam', 'టంగుటూరి ప్రకాశం'], ['Potti Sriramulu', 'పొట్టి శ్రీరాములు'], ['Alluri Sitarama Raju', 'అల్లూరి సీతారామరాజు'], ['Pingali Venkayya', 'పింగళి వెంకయ్య']], f: ['Tanguturi Prakasam Pantulu, the "Andhra Kesari", became the first Chief Minister of Andhra State in 1953.', '"ఆంధ్ర కేసరి" టంగుటూరి ప్రకాశం పంతులు 1953లో ఆంధ్ర రాష్ట్ర తొలి ముఖ్యమంత్రి అయ్యారు.'] },
        { q: ['Three mangoes cost ₹50. You buy six and pay with ₹200. How much change?', 'మూడు మామిడి పండ్లు ₹50. ఆరు కొని ₹200 ఇచ్చారు. చిల్లర ఎంత?'], a: [['₹100', '₹100'], ['₹150', '₹150'], ['₹50', '₹50'], ['₹120', '₹120']], f: ['Six mangoes = ₹100, so ₹100 comes back. Banganapalli mangoes even have a GI tag.', 'ఆరు పండ్లు = ₹100, కాబట్టి ₹100 చిల్లర. బంగినపల్లి మామిడికి జీఐ ట్యాగ్ కూడా ఉంది.'] },
      ] },
    postcard: { title: ['Prakasam Barrage, Krishna River', 'ప్రకాశం బ్యారేజీ, కృష్ణా నది'], fact: ['Completed in 1957 and named after Tanguturi Prakasam Pantulu, the barrage stretches over a kilometre across the Krishna and waters lakhs of acres in the delta.', '1957లో పూర్తయి, టంగుటూరి ప్రకాశం పంతులు గారి పేరు పెట్టిన ఈ బ్యారేజీ కృష్ణా నది మీద కిలోమీటరుకు పైగా విస్తరించి, డెల్టాలో లక్షల ఎకరాలకు నీరు ఇస్తుంది.'], stamp: '🌊' },
  },
];
