export interface TriviaQuestion {
  id: string;
  category: 'Old Testament' | 'New Testament' | 'Parables & Miracles' | 'Heroes of Faith';
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  reference: string;
  funFact: string;
}

export interface RiddleQuestion {
  id: string;
  category: 'Who Am I?' | 'Place / Object' | 'Bible Event' | 'Character Edition';
  clues: string[]; // progressive clues
  answer: string;
  aliases: string[]; // accepted answers (case-insensitive)
  reference: string;
  revealNote: string;
}

export interface WhoSaidItQuestion {
  id: string;
  quote: string;
  answer: string;
  aliases: string[];
  reference: string;
}

export interface EmojiPictionaryQuestion {
  id: string;
  emojis: string;
  prompt: string;
  answer: string;
  aliases: string[];
  reference: string;
  revealNote: string;
}

export interface SkribblWord {
  word: string;
  category: 'Bible Story' | 'Person' | 'Symbol & Faith' | 'Object';
  reference: string;
}

export const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  {
    id: 'tr-1',
    category: 'Old Testament',
    question: 'Which prophet was fed by ravens beside the brook Cherith during a severe drought?',
    options: ['Elisha', 'Elijah', 'Isaiah', 'Jeremiah'],
    correctIndex: 1,
    reference: '1 Kings 17:4-6',
    funFact: 'The ravens brought Elijah bread and meat both morning and evening!',
  },
  {
    id: 'tr-2',
    category: 'New Testament',
    question: 'In which city were followers of Jesus first called "Christians"?',
    options: ['Jerusalem', 'Corinth', 'Antioch', 'Ephesus'],
    correctIndex: 2,
    reference: 'Acts 11:26',
    funFact: 'Barnabas and Saul taught in Antioch for a whole year.',
  },
  {
    id: 'tr-3',
    category: 'Parables & Miracles',
    question: 'How many loaves and fish did Jesus use to feed the crowd of 5,000 men?',
    options: ['5 loaves & 2 fish', '7 loaves & 3 fish', '3 loaves & 5 fish', '2 loaves & 5 fish'],
    correctIndex: 0,
    reference: 'John 6:9-11',
    funFact: 'After everyone ate, the disciples gathered 12 baskets of leftovers!',
  },
  {
    id: 'tr-4',
    category: 'Heroes of Faith',
    question: 'Which judge of Israel defeated the Midianites with just 300 men holding trumpets and torches in jars?',
    options: ['Samson', 'Barak', 'Gideon', 'Jephthah'],
    correctIndex: 2,
    reference: 'Judges 7:16-21',
    funFact: 'God reduced Gideon’s army from 32,000 down to 300 so Israel would know God won the battle.',
  },
  {
    id: 'tr-5',
    category: 'New Testament',
    question: 'Who climbed a sycamore-fig tree just to catch a glimpse of Jesus passing through Jericho?',
    options: ['Bartimaeus', 'Zacchaeus', 'Nicodemus', 'Matthew'],
    correctIndex: 1,
    reference: 'Luke 19:1-5',
    funFact: 'Jesus looked up and invited Himself to Zacchaeus’s house that very day!',
  },
  {
    id: 'tr-6',
    category: 'Old Testament',
    question: 'What was the name of Ruth’s devoted mother-in-law who traveled back to Bethlehem with her?',
    options: ['Hannah', 'Naomi', 'Orpah', 'Abigail'],
    correctIndex: 1,
    reference: 'Ruth 1:16-19',
    funFact: 'Ruth’s loyalty led her to become the great-grandmother of King David.',
  },
  {
    id: 'tr-7',
    category: 'Parables & Miracles',
    question: 'In the Parable of the Good Samaritan, who were the two people who passed by the injured man before the Samaritan stopped?',
    options: ['A Pharisee and a Scribe', 'A Priest and a Levite', 'A Soldier and a Merchant', 'A Tax Collector and a Shepherd'],
    correctIndex: 1,
    reference: 'Luke 10:30-33',
    funFact: 'The Samaritan even paid the innkeeper two denarii and promised to cover extra costs.',
  },
  {
    id: 'tr-8',
    category: 'Heroes of Faith',
    question: 'Which queen risked her life by approaching King Xerxes uninvited to save her people?',
    options: ['Vashti', 'Esther', 'Jezebel', 'Sheba'],
    correctIndex: 1,
    reference: 'Esther 4:14-16',
    funFact: 'Her cousin Mordecai famously asked: "Who knows but that you have come to your royal position for such a time as this?"',
  },
  {
    id: 'tr-9',
    category: 'New Testament',
    question: 'Which disciple walked on water toward Jesus before beginning to sink when he saw the wind?',
    options: ['John', 'Andrew', 'Peter', 'Thomas'],
    correctIndex: 2,
    reference: 'Matthew 14:28-31',
    funFact: 'Jesus immediately reached out His hand and caught Peter.',
  },
  {
    id: 'tr-10',
    category: 'Old Testament',
    question: 'How many days and nights did Jonah spend inside the belly of the great fish?',
    options: ['1 day and 1 night', '3 days and 3 nights', '7 days and 7 nights', '40 days and 40 nights'],
    correctIndex: 1,
    reference: 'Jonah 1:17',
    funFact: 'Jesus later referenced Jonah’s three days as a sign of His own resurrection.',
  },
  {
    id: 'tr-11',
    category: 'New Testament',
    question: 'Who was the seller of purple cloth in Philippi whose heart the Lord opened to Paul’s message?',
    options: ['Priscilla', 'Phoebe', 'Lydia', 'Dorcas'],
    correctIndex: 2,
    reference: 'Acts 16:14-15',
    funFact: 'Lydia and her whole household were baptized and hosted Paul’s team.',
  },
  {
    id: 'tr-12',
    category: 'Parables & Miracles',
    question: 'What was Jesus’s very first recorded miracle, performed at a wedding in Cana?',
    options: ['Healing a blind man', 'Turning water into wine', 'Calming a storm', 'Raising Lazarus'],
    correctIndex: 1,
    reference: 'John 2:1-11',
    funFact: 'The master of the banquet remarked that the best wine had been saved for last!',
  },
];

export const RIDDLE_QUESTIONS: RiddleQuestion[] = [
  {
    id: 'rd-1',
    category: 'Who Am I?',
    clues: [
      'I was once a shepherd, yet I became a king who wrote many songs.',
      'My best friend was the son of the very king who tried to hunt me down.',
      'I refused a giant’s armor and brought only five smooth stones to the valley.',
      'I defeated Goliath with a sling and a single stone.',
    ],
    answer: 'David',
    aliases: ['david', 'king david'],
    reference: '1 Samuel 17',
    revealNote: 'David trusted God’s strength over Saul’s heavy armor.',
  },
  {
    id: 'rd-2',
    category: 'Who Am I?',
    clues: [
      'My name means "drawn out of the water."',
      'I spent forty years in Midian before seeing a fire that never burned up its bush.',
      'I had a brother named Aaron who spoke for me before Pharaoh.',
      'I parted the Red Sea and received the Ten Commandments on Mount Sinai.',
    ],
    answer: 'Moses',
    aliases: ['moses'],
    reference: 'Exodus 2–20',
    revealNote: 'Moses led Israel out of Egypt and across the Red Sea.',
  },
  {
    id: 'rd-3',
    category: 'Who Am I?',
    clues: [
      'I was sold by my own family for twenty pieces of silver.',
      'I interpreted dreams while locked away in an Egyptian prison.',
      'My father gave me a richly ornamented coat that made my brothers jealous.',
      'I became second-in-command of Egypt and forgave my brothers during a famine.',
    ],
    answer: 'Joseph',
    aliases: ['joseph'],
    reference: 'Genesis 37–45',
    revealNote: 'Joseph told his brothers: "You intended to harm me, but God intended it for good."',
  },
  {
    id: 'rd-4',
    category: 'Who Am I?',
    clues: [
      'I refused to eat the royal food and wine in Babylon.',
      'I prayed three times a day toward Jerusalem even when a law forbade it.',
      'I interpreted mysterious handwriting on a palace wall.',
      'I survived a night in a den of lions because God shut their mouths.',
    ],
    answer: 'Daniel',
    aliases: ['daniel'],
    reference: 'Daniel 1–6',
    revealNote: 'Daniel’s faithfulness shone across multiple Babylonian and Persian kings.',
  },
  {
    id: 'rd-5',
    category: 'Who Am I?',
    clues: [
      'I was a Roman citizen born in Tarsus who once persecuted the early church.',
      'I was blinded by a bright light on the road to Damascus.',
      'I survived shipwrecks, prison, and even a viper bite on Malta.',
      'I wrote many letters to churches like Rome, Corinth, and Philippi.',
    ],
    answer: 'Paul',
    aliases: ['paul', 'apostle paul', 'saul', 'saul of tarsus'],
    reference: 'Acts 9 & Epistles',
    revealNote: 'Formerly Saul of Tarsus, Paul became the apostle to the Gentiles.',
  },
  {
    id: 'rd-6',
    category: 'Who Am I?',
    clues: [
      'I was a prophetess and the only female judge mentioned in the Book of Judges.',
      'People came to me for judgment under a palm tree in Ephraim.',
      'I called Barak to lead Israel’s army against Sisera.',
      'I sang a famous victory song in Judges chapter 5.',
    ],
    answer: 'Deborah',
    aliases: ['deborah'],
    reference: 'Judges 4–5',
    revealNote: 'Deborah was a courageous leader and "a mother in Israel."',
  },
  {
    id: 'rd-7',
    category: 'Place / Object',
    clues: [
      'I was built without a single hammer or chisel heard on-site during assembly—wait, no, I was built of gopher wood!',
      'I had three decks, one door, and a window near the roof.',
      'A dove returned to me carrying a fresh olive leaf.',
      'Noah and his family stayed safe inside me during the great flood.',
    ],
    answer: 'Noah\'s Ark',
    aliases: ['ark', 'noahs ark', "noah's ark", 'the ark'],
    reference: 'Genesis 6–8',
    revealNote: 'The ark was 300 cubits long and rested on the mountains of Ararat.',
  },
  {
    id: 'rd-8',
    category: 'Who Am I?',
    clues: [
      'I lived in the wilderness eating locusts and wild honey.',
      'My father Zechariah lost his speech until the day I was named.',
      'I wore clothes made of camel’s hair with a leather belt.',
      'I baptized Jesus in the Jordan River.',
    ],
    answer: 'John the Baptist',
    aliases: ['john the baptist', 'john'],
    reference: 'Matthew 3 / Luke 1',
    revealNote: 'John prepared the way for the Lord and declared, "Behold, the Lamb of God!"',
  },
  // Extracted from Truth Tribe WhatsApp Chat (06/11/2026) — Scripture 10-Questions (Character Edition)
  {
    id: 'rd-9',
    category: 'Character Edition',
    clues: [
      'My name ironically means "useful," though my master found me entirely useless and even believed I had stolen from him and fled.',
    ],
    answer: 'Onesimus',
    aliases: ['onesimus'],
    reference: 'Philemon 1:11',
    revealNote: 'Paul wrote to Philemon asking him to welcome Onesimus back as a dear brother.',
  },
  {
    id: 'rd-10',
    category: 'Character Edition',
    clues: [
      'I held a deeply despised, highly corrupt government job that made me rich off taxes while making me an outcast in my own town.',
    ],
    answer: 'Zacchaeus',
    aliases: ['zacchaeus'],
    reference: 'Luke 19:1-10',
    revealNote: 'Zacchaeus climbed a sycamore tree to see Jesus and repaid fourfold anyone he had cheated.',
  },
  {
    id: 'rd-11',
    category: 'Character Edition',
    clues: [
      'I welcomed a famous traveling teacher into my family home, but I quickly grew frustrated because I was stuck doing all the kitchen work alone.',
    ],
    answer: 'Martha',
    aliases: ['martha'],
    reference: 'Luke 10:38-42',
    revealNote: 'Jesus gently reminded Martha that Mary had chosen what is better.',
  },
  {
    id: 'rd-12',
    category: 'Character Edition',
    clues: [
      'On the night everything fell apart, I loudly swore I would never abandon my leader, only to deny I even knew Him three times before sunrise.',
    ],
    answer: 'Peter',
    aliases: ['peter', 'simon peter'],
    reference: 'Matthew 26:69-75',
    revealNote: 'Peter wept bitterly after the rooster crowed, and Jesus later restored him.',
  },
  {
    id: 'rd-13',
    category: 'Character Edition',
    clues: [
      'I once walked away victorious after fighting off a thousand armed enemy soldiers using only the fresh jawbone of an animal.',
    ],
    answer: 'Samson',
    aliases: ['samson'],
    reference: 'Judges 15:14-16',
    revealNote: 'The Spirit of the Lord came powerfully upon Samson at Lehi.',
  },
  {
    id: 'rd-14',
    category: 'Character Edition',
    clues: [
      'When an angel first found me, I was hiding out at the bottom of a winepress trying to beat wheat in secret out of fear.',
    ],
    answer: 'Gideon',
    aliases: ['gideon'],
    reference: 'Judges 6:11',
    revealNote: 'The angel greeted Gideon as a "mighty warrior" while he was threshing wheat in a winepress.',
  },
  {
    id: 'rd-15',
    category: 'Character Edition',
    clues: [
      'I became famous across multiple shifting dynasties for successfully reading cryptic messages and interpreting royal dreams.',
    ],
    answer: 'Daniel',
    aliases: ['daniel'],
    reference: 'Daniel 2, 4, 5',
    revealNote: 'Daniel served faithfully under Nebuchadnezzar, Belshazzar, Darius, and Cyrus.',
  },
  {
    id: 'rd-16',
    category: 'Character Edition',
    clues: [
      'I was tasked with hosting a very specific, two-by-two guest list of loud, wild roommates for over a year.',
    ],
    answer: 'Noah',
    aliases: ['noah'],
    reference: 'Genesis 6-8',
    revealNote: 'Noah obeyed God in building the ark and caring for every creature aboard.',
  },
  {
    id: 'rd-17',
    category: 'Character Edition',
    clues: [
      'My occupational title struck terror into the hearts of an entire captive nation because of a wicked demographic decree issued by a foreign pharaoh.',
      'Along with my colleague P***, I deliberately disobeyed a direct royal command to commit infanticide against newborn Hebrew boys.',
      'When questioned by the king, we bravely used a clever excuse about our patients, and God rewarded our fearlessness by establishing households of our own.',
    ],
    answer: 'Shiphrah and Puah',
    aliases: ['shiphrah and puah', 'shiphrah & puah', 'puah and shiphrah', 'shiphrah', 'puah', 'the midwives', 'hebrew midwives'],
    reference: 'Exodus 1:15-21',
    revealNote: 'Shiphrah and Puah feared God rather than Pharaoh, and God was kind to the midwives.',
  },
  {
    id: 'rd-18',
    category: 'Character Edition',
    clues: [
      'I was filled with the Spirit of God, possessing great skill, ability, and artistic expertise in all kinds of crafts.',
    ],
    answer: 'Bezalel',
    aliases: ['bezalel', 'bezaleel'],
    reference: 'Exodus 31:1-5',
    revealNote: 'Bezalel was chosen by God to craft the Tabernacle and the Ark of the Covenant.',
  },
  {
    id: 'rd-19',
    category: 'Character Edition',
    clues: [
      'When a notorious former persecutor of the church tried to join the believers in Jerusalem and everyone else was terrified of him, I was the one who vouched for him.',
      'I later had a sharp, passionate disagreement with the Apostle Paul over whether to take John Mark on a missionary journey, leading us to part ways.',
    ],
    answer: 'Barnabas',
    aliases: ['barnabas'],
    reference: 'Acts 4:36-37, 9:27, 15:36-39',
    revealNote: 'Barnabas—whose name means "Son of Encouragement"—stood up for Saul when others were afraid.',
  },
];

// Extracted from Truth Tribe WhatsApp Chat (16/10/2026) — "Who Said It?"
export const WHO_SAID_IT_QUESTIONS: WhoSaidItQuestion[] = [
  {
    id: 'wsi-1',
    quote: 'As for me and my house, we will serve the Lord.',
    answer: 'Joshua',
    aliases: ['joshua'],
    reference: 'Joshua 24:15',
  },
  {
    id: 'wsi-2',
    quote: "Am I my brother's keeper?",
    answer: 'Cain',
    aliases: ['cain'],
    reference: 'Genesis 4:9',
  },
  {
    id: 'wsi-3',
    quote: 'If I perish, I perish.',
    answer: 'Esther',
    aliases: ['esther', 'queen esther'],
    reference: 'Esther 4:16',
  },
  {
    id: 'wsi-4',
    quote: 'I can do all things through Christ who strengthens me.',
    answer: 'Paul',
    aliases: ['paul', 'apostle paul'],
    reference: 'Philippians 4:13',
  },
  {
    id: 'wsi-5',
    quote: 'I am the way, the truth, and the life. No one comes to the Father except through me.',
    answer: 'Jesus',
    aliases: ['jesus', 'jesus christ'],
    reference: 'John 14:6',
  },
  {
    id: 'wsi-6',
    quote: 'The Lord is my shepherd; I shall not want.',
    answer: 'David',
    aliases: ['david', 'king david'],
    reference: 'Psalm 23:1',
  },
  {
    id: 'wsi-7',
    quote: 'Love is patient, love is kind. It does not envy, it does not boast...',
    answer: 'Paul',
    aliases: ['paul', 'apostle paul'],
    reference: '1 Corinthians 13:4',
  },
  {
    id: 'wsi-8',
    quote: 'Trust in the Lord with all your heart, and lean not on your own understanding.',
    answer: 'Solomon',
    aliases: ['solomon', 'king solomon'],
    reference: 'Proverbs 3:5',
  },
  {
    id: 'wsi-9',
    quote: 'Set me as a seal upon your heart, as a seal upon your arm; for love is as strong as death.',
    answer: 'Solomon',
    aliases: ['solomon', 'king solomon'],
    reference: 'Song of Solomon 8:6',
  },
  {
    id: 'wsi-10',
    quote: 'Here am I! Send me.',
    answer: 'Isaiah',
    aliases: ['isaiah'],
    reference: 'Isaiah 6:8',
  },
  {
    id: 'wsi-11',
    quote: 'Lord, if it is You, command me to come to You on the water.',
    answer: 'Peter',
    aliases: ['peter', 'simon peter'],
    reference: 'Matthew 14:28',
  },
  {
    id: 'wsi-12',
    quote: 'Though He slay me, yet will I trust Him.',
    answer: 'Job',
    aliases: ['job'],
    reference: 'Job 13:15',
  },
  {
    id: 'wsi-13',
    quote: 'Could anything good ever come out of Nazareth?',
    answer: 'Nathaniel',
    aliases: ['nathaniel', 'nathanael'],
    reference: 'John 1:46',
  },
  {
    id: 'wsi-14',
    quote: 'Where you travel, I will travel, and where you stay, I will stay. Your people will be my people, and your God my God.',
    answer: 'Ruth',
    aliases: ['ruth'],
    reference: 'Ruth 1:16',
  },
  {
    id: 'wsi-15',
    quote: 'Return to your home and share the great things the Almighty has performed for you.',
    answer: 'Jesus',
    aliases: ['jesus', 'jesus christ'],
    reference: 'Luke 8:39',
  },
];

// Extracted from Truth Tribe WhatsApp Chat (16/10/2026) — "Bible Emoji Pictionary"
export const EMOJI_PICTIONARY_QUESTIONS: EmojiPictionaryQuestion[] = [
  {
    id: 'ep-1',
    emojis: '🪜 ☁️ 😇 👼 🛌 🪨 🛢️',
    prompt: 'Who?',
    answer: 'Jacob',
    aliases: ['jacob'],
    reference: 'Genesis 28:10-19',
    revealNote: 'This dream he had at Bethel when he was running from his brother.',
  },
  {
    id: 'ep-2',
    emojis: '🧥 🎨 🌈 🌾 ⭐ 🕳️ 🇪🇬',
    prompt: 'Who?',
    answer: 'Joseph',
    aliases: ['joseph'],
    reference: 'Genesis 37',
    revealNote: "Joseph's coat of many colors, dreams of sheaves & stars, thrown into a pit, and sold to Egypt.",
  },
  {
    id: 'ep-3',
    emojis: '🌪️ 🔥 🐎 🛷 ☁️ 👨‍🦳',
    prompt: 'Who?',
    answer: 'Elijah',
    aliases: ['elijah'],
    reference: '2 Kings 2:11',
    revealNote: 'Elijah taken up to heaven in a whirlwind with a chariot and horses of fire.',
  },
  {
    id: 'ep-4',
    emojis: '🍞 🍷 🧑‍🤝‍🧑 🛋️ ✝️',
    prompt: 'Who?',
    answer: 'Jesus & His Disciples',
    aliases: ['jesus', 'jesus & his disciples', 'jesus and his disciples', 'last supper', 'the last supper'],
    reference: 'Matthew 26:26-29',
    revealNote: 'The Last Supper with Jesus and His disciples.',
  },
  {
    id: 'ep-5',
    emojis: '🌈 🚢 🌧️ 🕊️ 🌿 👨‍👩‍👧‍👦 🦁 🐘',
    prompt: 'Who?',
    answer: 'Noah',
    aliases: ['noah', 'noahs ark', "noah's ark"],
    reference: 'Genesis 6-9',
    revealNote: "Noah's Ark, the flood, the dove with an olive leaf, and the rainbow.",
  },
  {
    id: 'ep-6',
    emojis: '🎺 🏰 🧱 💥 🚶‍♂️ 🚶‍♀️ 7️⃣ 💥',
    prompt: 'Who and what happened here?',
    answer: 'Joshua & Walls of Jericho',
    aliases: ['joshua', 'walls of jericho', 'walls of jericho fell', 'jericho', 'jericho fall', 'joshua and the walls of jericho'],
    reference: 'Joshua 6',
    revealNote: 'Joshua led the people of Israel around Jericho for 7 days until the walls fell.',
  },
  {
    id: 'ep-7',
    emojis: '👑 🪞 🪨 🩸 👸 🐕 🐕',
    prompt: 'Who?',
    answer: 'Jezebel',
    aliases: ['jezebel', 'ahab & jezebel', 'ahab and jezebel'],
    reference: '2 Kings 9:30-37',
    revealNote: 'The downfall and death of Queen Jezebel.',
  },
  {
    id: 'ep-8',
    emojis: '🌳 🪜 🏠 💰 🪙 ✝️',
    prompt: 'Who?',
    answer: 'Zacchaeus',
    aliases: ['zacchaeus', 'zacheus'],
    reference: 'Luke 19:1-10',
    revealNote: 'Zacchaeus climbed a sycamore tree to see Jesus and hosted Him at his house.',
  },
];

export function pickRandomTrivia(count: number): TriviaQuestion[] {
  const shuffled = [...TRIVIA_QUESTIONS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export function pickRandomRiddles(count: number): RiddleQuestion[] {
  const shuffled = [...RIDDLE_QUESTIONS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export function pickRandomWhoSaidIt(count: number): WhoSaidItQuestion[] {
  const shuffled = [...WHO_SAID_IT_QUESTIONS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export function pickRandomEmojiPictionary(count: number): EmojiPictionaryQuestion[] {
  const shuffled = [...EMOJI_PICTIONARY_QUESTIONS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export const SKRIBBL_WORDS: SkribblWord[] = [
  { word: "Noah's Ark", category: 'Bible Story', reference: 'Genesis 6–8' },
  { word: 'David and Goliath', category: 'Bible Story', reference: '1 Samuel 17' },
  { word: 'Burning Bush', category: 'Bible Story', reference: 'Exodus 3:2' },
  { word: 'Crown of Thorns', category: 'Symbol & Faith', reference: 'Matthew 27:29' },
  { word: 'Parting the Red Sea', category: 'Bible Story', reference: 'Exodus 14:21' },
  { word: "Daniel in the Lions' Den", category: 'Bible Story', reference: 'Daniel 6' },
  { word: 'Jonah and the Whale', category: 'Bible Story', reference: 'Jonah 1:17' },
  { word: 'Empty Tomb', category: 'Bible Story', reference: 'Matthew 28:6' },
  { word: 'Manger', category: 'Object', reference: 'Luke 2:7' },
  { word: 'Star of Bethlehem', category: 'Symbol & Faith', reference: 'Matthew 2:2' },
  { word: 'Peace Dove', category: 'Symbol & Faith', reference: 'Genesis 8:11' },
  { word: 'Rainbow', category: 'Symbol & Faith', reference: 'Genesis 9:13' },
  { word: 'Ten Commandments', category: 'Object', reference: 'Exodus 20' },
  { word: 'Shepherd', category: 'Person', reference: 'Psalm 23:1' },
  { word: 'Lost Sheep', category: 'Bible Story', reference: 'Luke 15:4-7' },
  { word: 'Water into Wine', category: 'Bible Story', reference: 'John 2:1-11' },
  { word: 'Walking on Water', category: 'Bible Story', reference: 'Matthew 14:25' },
  { word: 'Five Loaves and Two Fish', category: 'Bible Story', reference: 'John 6:9' },
  { word: 'Sycamore Tree', category: 'Object', reference: 'Luke 19:4' },
  { word: "Jacob's Ladder", category: 'Bible Story', reference: 'Genesis 28:12' },
  { word: 'Coat of Many Colors', category: 'Object', reference: 'Genesis 37:3' },
  { word: 'Wall of Jericho', category: 'Bible Story', reference: 'Joshua 6:20' },
  { word: 'Chariot of Fire', category: 'Bible Story', reference: '2 Kings 2:11' },
  { word: 'Tower of Babel', category: 'Bible Story', reference: 'Genesis 11:4' },
  { word: 'Garden of Eden', category: 'Bible Story', reference: 'Genesis 2:8' },
  { word: 'Armor of God', category: 'Symbol & Faith', reference: 'Ephesians 6:11' },
  { word: 'Good Samaritan', category: 'Bible Story', reference: 'Luke 10:33' },
  { word: 'Fishers of Men', category: 'Symbol & Faith', reference: 'Matthew 4:19' },
  { word: 'Mustard Seed', category: 'Symbol & Faith', reference: 'Matthew 17:20' },
  { word: 'Oil Lamp', category: 'Object', reference: 'Psalm 119:105' },
  { word: 'Golden Calf', category: 'Object', reference: 'Exodus 32:4' },
  { word: 'Sling and Stone', category: 'Object', reference: '1 Samuel 17:49' },
  { word: 'Pillar of Fire', category: 'Bible Story', reference: 'Exodus 13:21' },
  { word: 'Baptism', category: 'Symbol & Faith', reference: 'Matthew 3:16' },
  { word: 'Bread and Cup', category: 'Symbol & Faith', reference: '1 Corinthians 11:23-26' },
  { word: 'Samson', category: 'Person', reference: 'Judges 16' },
  { word: 'Moses', category: 'Person', reference: 'Exodus 3' },
  { word: 'Goliath', category: 'Person', reference: '1 Samuel 17:4' },
  { word: 'Zacchaeus', category: 'Person', reference: 'Luke 19:5' },
  { word: 'Three Wise Men', category: 'Person', reference: 'Matthew 2:1' },
];

export function pickSkribblWordChoices(usedWords: Set<string>, count = 3): SkribblWord[] {
  const available = SKRIBBL_WORDS.filter((w) => !usedWords.has(w.word));
  const pool = available.length >= count ? available : SKRIBBL_WORDS;
  return [...pool].sort(() => Math.random() - 0.5).slice(0, count);
}
