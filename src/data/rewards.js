// Surahs and verses with special rewards, the places of sajdah in the Quran,
// and the sunnahs of Friday. Shown by pages/Guide.jsx.
import { getSurahByNumber } from './quranData'

const open = (surah, verse) => ({
  to: `/surah/${surah}${verse ? `?verse=${verse}` : ''}`,
  label: 'Read now',
  labelTelugu: 'ఇప్పుడు చదవండి',
})

const surahRewards = [
  {
    title: 'Every letter of the Quran',
    titleTelugu: 'ఖురాన్‌లోని ప్రతి అక్షరం',
    english: 'Whoever reads one letter from the Book of Allah gets one good deed, and each good deed is multiplied by ten. "Alif Laam Meem" is not one letter: Alif is a letter, Laam is a letter and Meem is a letter.',
    telugu: 'అల్లాహ్ గ్రంథం నుండి ఒక్క అక్షరం చదివిన వారికి ఒక పుణ్యం లభిస్తుంది, ప్రతి పుణ్యం పది రెట్లు అవుతుంది. "అలిఫ్ లామ్ మీమ్" ఒక్క అక్షరం కాదు: అలిఫ్ ఒక అక్షరం, లామ్ ఒక అక్షరం, మీమ్ ఒక అక్షరం.',
    reference: 'Tirmidhi 2910',
    link: { to: '/surahs', label: 'Open the Quran', labelTelugu: 'ఖురాన్ తెరవండి' },
  },
  {
    title: 'Al-Fatiha — the greatest surah',
    titleTelugu: 'అల్-ఫాతిహా — అత్యంత గొప్ప సూరా',
    english: 'The Prophet ﷺ called it the greatest surah in the Quran: the seven oft-repeated verses and the Mighty Quran that he was given.',
    telugu: 'ప్రవక్త ﷺ దీనిని ఖురాన్‌లోని అత్యంత గొప్ప సూరా అని చెప్పారు: మళ్ళీ మళ్ళీ పఠించబడే ఏడు ఆయతులు మరియు ఆయనకు ప్రసాదించబడిన మహత్తర ఖురాన్.',
    reference: 'Sahih Al-Bukhari 4474',
    link: open(1),
  },
  {
    title: 'Al-Baqarah — keeps Satan away from the home',
    titleTelugu: 'అల్-బఖరా — ఇంటి నుండి షైతాన్‌ను దూరం చేస్తుంది',
    english: 'Do not turn your houses into graves. Satan flees from the house in which Surah Al-Baqarah is recited.',
    telugu: 'మీ ఇళ్ళను సమాధులుగా చేయకండి. సూరా అల్-బఖరా చదవబడే ఇంటి నుండి షైతాన్ పారిపోతాడు.',
    reference: 'Sahih Muslim 780',
    link: open(2),
  },
  {
    title: "Al-Baqarah and Ali 'Imran — intercessors",
    titleTelugu: 'అల్-బఖరా, ఆలి ఇమ్రాన్ — సిఫారసు చేసేవి',
    english: 'Read the Quran, for it will come on the Day of Resurrection as an intercessor for its people. Read the two bright ones, Al-Baqarah and Ali \'Imran: they will come like two clouds, pleading for those who recited them.',
    telugu: 'ఖురాన్ చదవండి, అది ప్రళయ దినాన తనను చదివిన వారి కోసం సిఫారసు చేసేదిగా వస్తుంది. ప్రకాశవంతమైన రెండు సూరాలు, అల్-బఖరా మరియు ఆలి ఇమ్రాన్ చదవండి: అవి రెండు మేఘాల వలె వచ్చి, తమను చదివిన వారి తరఫున వాదిస్తాయి.',
    reference: 'Sahih Muslim 804',
    link: open(3),
  },
  {
    title: 'Ayat al-Kursi (2:255) — before sleep',
    titleTelugu: 'ఆయతుల్ కుర్సీ (2:255) — నిద్రకు ముందు',
    english: 'Whoever recites it when going to bed has a guardian from Allah, and no devil comes near him until morning.',
    telugu: 'పడుకునేటప్పుడు దీనిని చదివిన వారికి అల్లాహ్ తరఫు నుండి ఒక రక్షకుడు ఉంటాడు, ఉదయం వరకు ఏ షైతానూ దగ్గరకు రాడు.',
    reference: 'Sahih Al-Bukhari 2311',
    link: open(2, 255),
  },
  {
    title: 'Last two verses of Al-Baqarah — every night',
    titleTelugu: 'అల్-బఖరా చివరి రెండు ఆయతులు — ప్రతి రాత్రి',
    english: 'Whoever recites the last two verses of Surah Al-Baqarah at night, they will suffice him.',
    telugu: 'రాత్రి వేళ సూరా అల్-బఖరా చివరి రెండు ఆయతులు చదివిన వారికి అవి సరిపోతాయి.',
    reference: 'Sahih Al-Bukhari 5009, Sahih Muslim 808',
    link: open(2, 285),
  },
  {
    title: 'Al-Kahf — its first ten verses',
    titleTelugu: 'అల్-కహఫ్ — మొదటి పది ఆయతులు',
    english: 'Whoever memorises the first ten verses of Surah Al-Kahf will be protected from the Dajjal.',
    telugu: 'సూరా అల్-కహఫ్ మొదటి పది ఆయతులను కంఠస్థం చేసిన వారు దజ్జాల్ నుండి రక్షించబడతారు.',
    reference: 'Sahih Muslim 809',
    link: open(18),
  },
  {
    title: 'Al-Mulk — the surah that intercedes',
    titleTelugu: 'అల్-ముల్క్ — సిఫారసు చేసే సూరా',
    english: 'There is a surah of thirty verses in the Quran that intercedes for its reciter until he is forgiven: "Blessed is He in Whose hand is the dominion."',
    telugu: 'ఖురాన్‌లో ముప్పై ఆయతుల ఒక సూరా ఉంది, అది తనను చదివే వ్యక్తి క్షమించబడే వరకు అతని కోసం సిఫారసు చేస్తుంది: "ఎవరి చేతిలో రాజ్యాధికారం ఉందో ఆయన శుభప్రదుడు."',
    reference: 'Abu Dawud 1400, Tirmidhi 2891',
    link: open(67),
  },
  {
    title: 'Al-Kafirun — before sleep',
    titleTelugu: 'అల్-కాఫిరూన్ — నిద్రకు ముందు',
    english: 'Recite "Say, O disbelievers" and then sleep at its end, for it is a declaration of freedom from associating partners with Allah.',
    telugu: '"ఖుల్ యా అయ్యుహల్ కాఫిరూన్" చదివి, దాని ముగింపుతో నిద్రించు; ఎందుకంటే అది షిర్క్ నుండి విముక్తి ప్రకటన.',
    reference: 'Abu Dawud 5055',
    link: open(109),
  },
  {
    title: 'Al-Ikhlas — equal to a third of the Quran',
    titleTelugu: 'అల్-ఇఖ్లాస్ — ఖురాన్‌లో మూడవ వంతుకు సమానం',
    english: 'By Him in Whose hand is my soul, "Say, He is Allah, the One" is equal to a third of the Quran.',
    telugu: 'నా ప్రాణం ఎవరి చేతిలో ఉందో ఆయన సాక్షిగా, "ఖుల్ హువల్లాహు అహద్" ఖురాన్‌లో మూడవ వంతుకు సమానం.',
    reference: 'Sahih Al-Bukhari 5013',
    link: open(112),
  },
  {
    title: 'Al-Falaq and An-Nas — the two surahs of refuge',
    titleTelugu: 'అల్-ఫలఖ్, అన్-నాస్ — శరణు కోరే రెండు సూరాలు',
    english: 'Have you not seen the verses revealed tonight, the like of which has never been seen? "Say, I seek refuge in the Lord of daybreak" and "Say, I seek refuge in the Lord of mankind."',
    telugu: 'ఈ రాత్రి అవతరించిన ఆయతులను చూశావా? వాటి వంటివి ఇంతకు ముందెన్నడూ కనిపించలేదు: "ఖుల్ అఊజు బిరబ్బిల్ ఫలఖ్" మరియు "ఖుల్ అఊజు బిరబ్బిన్నాస్."',
    reference: 'Sahih Muslim 814',
    link: open(113),
  },
]

// The fifteen places of sajdah (prostration of recitation)
const SAJDAH = [
  [7, 206], [13, 15], [16, 50], [17, 109], [19, 58], [22, 18], [22, 77], [25, 60],
  [27, 26], [32, 15], [38, 24], [41, 38], [53, 62], [84, 21], [96, 19],
]
const SAJDAH_NOTES = {
  '22:77': ['Counted by the Shafi\'i and Hanbali schools.', 'షాఫియీ, హంబలీ పండితులు దీనిని లెక్కిస్తారు.'],
  '38:24': ['A sajdah of thanks according to the Shafi\'i school.', 'షాఫియీ పండితుల ప్రకారం ఇది కృతజ్ఞతా సజ్దా.'],
}

const sajdahItems = [
  {
    title: 'What to say in the sajdah',
    titleTelugu: 'సజ్దాలో ఏమి చదవాలి',
    arabic: 'سَجَدَ وَجْهِي لِلَّذِي خَلَقَهُ، وَشَقَّ سَمْعَهُ وَبَصَرَهُ، بِحَوْلِهِ وَقُوَّتِهِ',
    roman: "Sajada wajhee lilladhee khalaqahu, wa shaqqa sam'ahu wa basarahu, bihawlihi wa quwwatih",
    english: 'When you read or hear one of these verses, say "Allahu Akbar" and make one sajdah. In it you may say "Subhaana Rabbiyal-A\'laa" and this dua: My face has prostrated to the One Who created it and brought forth its hearing and its sight, by His might and His power.',
    telugu: 'ఈ ఆయతులలో ఒకదానిని చదివినప్పుడు లేదా విన్నప్పుడు "అల్లాహు అక్బర్" అని ఒక సజ్దా చేయాలి. అందులో "సుబ్‌హాన రబ్బియల్ ఆలా" మరియు ఈ దుఆ చదవవచ్చు: నా ముఖం దానిని సృష్టించి, తన శక్తితో, బలంతో దానికి వినికిడిని, చూపును ప్రసాదించిన ఆయనకు సాష్టాంగపడింది.',
    reference: 'Abu Dawud 1414',
  },
  ...SAJDAH.map(([s, v]) => {
    const surah = getSurahByNumber(s)
    const note = SAJDAH_NOTES[`${s}:${v}`]
    return {
      title: `${surah.name} ${s}:${v}`,
      titleTelugu: `${surah.nameTelugu || surah.name} ${s}:${v}`,
      english: note ? note[0] : '',
      telugu: note ? note[1] : '',
      link: { to: `/surah/${s}?verse=${v}`, label: 'Open the verse', labelTelugu: 'ఆయత్ తెరవండి' },
    }
  }),
]

const fridayItems = [
  {
    title: 'Take a full bath (ghusl)',
    titleTelugu: 'గుస్ల్ (సంపూర్ణ స్నానం) చేయండి',
    english: 'When any of you comes to the Friday prayer, let him take a bath.',
    telugu: 'మీలో ఎవరైనా జుమా నమాజ్‌కు వచ్చేటప్పుడు స్నానం చేయాలి.',
    reference: 'Sahih Al-Bukhari 877',
  },
  {
    title: 'Use the miswak, perfume and your best clothes',
    titleTelugu: 'మిస్వాక్, సుగంధం, మంచి దుస్తులు',
    english: 'Whoever bathes on Friday, cleans himself as well as he can, uses oil or perfume, goes out, does not push between two people, prays what is written for him and stays silent while the imam speaks, his sins between that Friday and the next are forgiven.',
    telugu: 'శుక్రవారం నాడు స్నానం చేసి, వీలైనంత శుభ్రంగా ఉండి, నూనె లేదా సుగంధం రాసుకుని, బయలుదేరి, ఇద్దరి మధ్య దూరకుండా, తనకు వ్రాయబడినంత నమాజ్ చేసి, ఇమామ్ ప్రసంగిస్తున్నప్పుడు మౌనంగా ఉన్న వ్యక్తికి ఆ శుక్రవారం నుండి మరుసటి శుక్రవారం వరకు ఉన్న పాపాలు క్షమించబడతాయి.',
    reference: 'Sahih Al-Bukhari 883',
  },
  {
    title: 'Go to the masjid early',
    titleTelugu: 'మస్జిద్‌కు ముందుగా వెళ్ళండి',
    english: 'Whoever goes in the first hour is like one who offers a camel, in the second hour a cow, in the third a horned ram, in the fourth a hen, and in the fifth an egg. When the imam comes out, the angels come in to listen to the reminder.',
    telugu: 'మొదటి ఘడియలో వెళ్ళినవాడు ఒంటెను, రెండవ ఘడియలో ఆవును, మూడవ ఘడియలో కొమ్ములున్న పొట్టేలును, నాల్గవ ఘడియలో కోడిని, ఐదవ ఘడియలో గుడ్డును సమర్పించిన వానితో సమానం. ఇమామ్ బయటకు వచ్చినప్పుడు దూతలు ప్రసంగం వినడానికి లోపలికి వస్తారు.',
    reference: 'Sahih Al-Bukhari 881',
  },
  {
    title: 'Walk to the prayer if you can',
    titleTelugu: 'వీలైతే నడిచి వెళ్ళండి',
    english: 'Whoever bathes on Friday, goes early, walks and does not ride, sits near the imam, listens and does not speak idly, gets for every step the reward of a year of fasting and night prayer.',
    telugu: 'శుక్రవారం నాడు స్నానం చేసి, ముందుగా బయలుదేరి, వాహనం ఎక్కకుండా నడిచి వెళ్ళి, ఇమామ్‌కు దగ్గరగా కూర్చుని, శ్రద్ధగా విని, వ్యర్థంగా మాట్లాడని వ్యక్తికి ప్రతి అడుగుకు ఒక సంవత్సరం ఉపవాసాల, రాత్రి నమాజుల పుణ్యం లభిస్తుంది.',
    reference: 'Abu Dawud 345',
  },
  {
    title: 'Send many blessings on the Prophet ﷺ',
    titleTelugu: 'ప్రవక్త ﷺ పై ఎక్కువగా దరూద్ పంపండి',
    english: 'Among the best of your days is Friday, so send many blessings upon me on it, for your blessings are presented to me.',
    telugu: 'మీ రోజులలో శ్రేష్ఠమైనది శుక్రవారం. కనుక ఆ రోజు నాపై ఎక్కువగా దరూద్ పంపండి, మీ దరూద్ నాకు సమర్పించబడుతుంది.',
    reference: 'Abu Dawud 1047',
  },
  {
    title: 'Listen to the khutbah in silence',
    titleTelugu: 'ఖుత్బాను మౌనంగా వినండి',
    english: 'If you say to your companion "Be quiet" on Friday while the imam is giving the khutbah, you have engaged in idle talk.',
    telugu: 'శుక్రవారం నాడు ఇమామ్ ఖుత్బా ఇస్తున్నప్పుడు నీ పక్కవానితో "మౌనంగా ఉండు" అని అన్నా, నీవు వ్యర్థమైన మాట మాట్లాడినట్లే.',
    reference: 'Sahih Al-Bukhari 934',
  },
  {
    title: 'Make dua in the hour of acceptance',
    titleTelugu: 'దుఆ స్వీకరించబడే ఘడియలో దుఆ చేయండి',
    english: 'On Friday there is an hour in which no Muslim stands in prayer asking Allah for something but He gives it to him. Seek it in the last hour after Asr.',
    telugu: 'శుక్రవారం నాడు ఒక ఘడియ ఉంది; ఆ సమయంలో ఒక ముస్లిం నిలబడి నమాజ్ చేస్తూ అల్లాహ్‌ను ఏది అడిగినా ఆయన దానిని ప్రసాదిస్తాడు. అస్ర్ తరువాత చివరి ఘడియలో దానిని వెతకండి.',
    reference: 'Sahih Al-Bukhari 935 · Abu Dawud 1048',
  },
  {
    title: 'Fajr on Friday: As-Sajdah and Al-Insan',
    titleTelugu: 'శుక్రవారం ఫజ్ర్‌లో: అస్-సజ్దా, అల్-ఇన్సాన్',
    english: 'In the Fajr prayer on Friday the Prophet ﷺ used to recite Surah As-Sajdah and Surah Al-Insan.',
    telugu: 'శుక్రవారం ఫజ్ర్ నమాజ్‌లో ప్రవక్త ﷺ సూరా అస్-సజ్దా మరియు సూరా అల్-ఇన్సాన్ చదివేవారు.',
    reference: 'Sahih Al-Bukhari 891',
    link: open(32),
  },
]

export const rewardsGuide = {
  pageClass: 'rewards-page',
  title: 'Rewards and Sunnahs',
  titleTelugu: 'పుణ్యాలు మరియు సున్నత్‌లు',
  subtitle: 'فضائل',
  sets: [
    {
      title: 'Surahs with special rewards',
      titleTelugu: 'ప్రత్యేక పుణ్యం గల సూరాలు',
      note: 'What the Prophet ﷺ said about them',
      noteTelugu: 'వీటి గురించి ప్రవక్త ﷺ చెప్పినది',
      unit: 'surahs', unitTelugu: 'అంశాలు',
      items: surahRewards,
    },
    {
      title: 'Sajdah verses',
      titleTelugu: 'సజ్దా ఆయతులు',
      note: 'The 15 places of prostration in the Quran',
      noteTelugu: 'ఖురాన్‌లో సజ్దా చేసే 15 స్థానాలు',
      items: sajdahItems,
    },
    {
      title: 'Friday sunnahs',
      titleTelugu: 'శుక్రవారం సున్నత్‌లు',
      note: 'What to do on the day of Jumu\'ah',
      noteTelugu: 'జుమా రోజున చేయవలసినవి',
      unit: 'sunnahs', unitTelugu: 'సున్నత్‌లు',
      items: fridayItems,
    },
  ],
}

export const REWARDS_COUNT = surahRewards.length + sajdahItems.length + fridayItems.length
