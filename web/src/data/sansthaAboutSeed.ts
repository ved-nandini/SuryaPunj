import type {
  ElderProfile,
  OfficerMessage,
  PressClippingItem,
  SankalpNode,
  SansthaCmsMeta,
  SansthaDocumentBundle,
  SansthaOfficeInfo,
  SansthaSectionId,
  SansthaSectionRecord,
  TimelineEventItem,
  WelfareActivityItem,
} from '../types/sansthaCms';

export const SANSTHA_SECTION_ORDER: SansthaSectionId[] = [
  'hero',
  'prastavana',
  'pitrupurush',
  'sankalp',
  'vision_mission',
  'guru_ashirvachan',
  'leadership_messages',
  'projects_overview',
  'activities',
  'media_coverage',
  'timeline',
  'contact',
];

export const DEFAULT_SANSTHA_META: SansthaCmsMeta = {
  orgNameHi: 'जयतु सूर्य पुंज जन कल्याण बहु आयामी संस्था',
  orgNameEn: 'Jayatu Surya Punj Jan Kalyan Bahu Aayami Sanstha',
  invocationHi: '॥ अवधूत चिंतन गुरुदेव दत्त ॥',
  regNumber: '03/47/02/11469/09',
  estDateHi: '20 फरवरी 2009',
  estYear: '2009',
  mottoHi: 'सद्कर्म कुरु',
  mottoEn: 'Sadkarma Kuru (Do Noble Deeds)',
  pillars: [
    { id: 'seva', labelHi: 'सेवा', labelEn: 'Seva (Service)' },
    { id: 'sankalp', labelHi: 'संकल्प', labelEn: 'Sankalp (Resolve)' },
    { id: 'sahyog', labelHi: 'सहयोग', labelEn: 'Sahyog (Cooperation)' },
    { id: 'samarpan', labelHi: 'समर्पण', labelEn: 'Samarpan (Dedication)' },
  ],
  version: 1,
  hasUnpublishedChanges: false,
};

export const VERIFIED_ELDERS: ElderProfile[] = [
  {
    id: 'elder-adarsh',
    roleTitleHi: 'आदर्श',
    roleTitleEn: 'Ideal (Adarsh)',
    nameHi: 'स्व. शिवकुमार सिंह चौहान',
    nameEn: 'Late Shivkumar Singh Chauhan',
    photoSlotLabelHi: 'आदर्श — स्व. शिवकुमार सिंह चौहान (मास्टर एडमिन द्वारा फोटो अपलोड हेतु)',
    sourcePageRef: 'पुस्तिका पृष्ठ 2',
  },
  {
    id: 'elder-prernasrot',
    roleTitleHi: 'प्रेरणास्त्रोत',
    roleTitleEn: 'Source of Inspiration (Prernasrot)',
    nameHi: 'स्व. सूर्यकांत सिंह चौहान',
    nameEn: 'Late Suryakant Singh Chauhan',
    photoSlotLabelHi: 'प्रेरणास्त्रोत — स्व. सूर्यकांत सिंह चौहान (मास्टर एडमिन द्वारा फोटो अपलोड हेतु)',
    sourcePageRef: 'पुस्तिका पृष्ठ 2',
  },
  {
    id: 'elder-margdarshak',
    roleTitleHi: 'मार्गदर्शक',
    roleTitleEn: 'Guide (Margdarshak)',
    nameHi: 'स्व. नंदकुमार सिंह चौहान',
    nameEn: 'Late Nandkumar Singh Chauhan',
    photoSlotLabelHi: 'मार्गदर्शक — स्व. नंदकुमार सिंह चौहान (मास्टर एडमिन द्वारा फोटो अपलोड हेतु)',
    sourcePageRef: 'पुस्तिका पृष्ठ 2',
  },
];

export const VERIFIED_SANKALP_NODES: SankalpNode[] = [
  { id: 'matrubhumi', labelHi: 'मातृ भूमि की रक्षा', labelEn: 'Protection of Motherland', level: 'foundation' },
  { id: 'sanskriti', labelHi: 'भारतीय संस्कृति की रक्षा', labelEn: 'Protection of Indian Culture', level: 'culture' },
  { id: 'manavta', labelHi: 'मानवता की रक्षा', labelEn: 'Protection of Humanity', level: 'humanity' },
  { id: 'prakriti', labelHi: 'प्रकृति की रक्षा', labelEn: 'Protection of Nature', level: 'branch' },
  { id: 'dharm', labelHi: 'धर्म की रक्षा', labelEn: 'Protection of Dharma', level: 'branch' },
  { id: 'gauraksha', labelHi: 'गौरक्षा', labelEn: 'Cow Protection (Gauraksha)', level: 'apex' },
];

export const VERIFIED_OFFICER_MESSAGES: OfficerMessage[] = [
  {
    id: 'president',
    nameHi: 'महेश सिंह सूर्यकांत सिंह चौहान',
    nameEn: 'Mahesh Singh Suryakant Singh Chauhan',
    designationHi: 'समाजसेवी, गौ-सेवक, शिक्षाविद व संस्थापक-अध्यक्ष',
    designationEn: 'Social Worker, Cow Sevak, Educationist & Founder-President',
    sanskritVerseHi: 'उत्तिष्ठत जाग्रत प्राप्य वरान्निबोधत । क्षुरस्य धारा निशिता दुरत्यया दुर्गं पथस्तत्कवयो वदन्ति ।।',
    messageHi:
      'सेवा व सद्कर्म ही हमारा एकमात्र ध्येय है... सेवा, गौ-माता की, परमात्मा स्वरूप प्रकृति की, धर्म की, मानवता की, संस्कृति की, मातृभूमि की। समाज व राष्ट्र की आवश्यकताओं का मूल्यांकन करते हुए विभिन्न जनकल्याणकारी योजनाओं की रूपरेखा तैयार कर उन्हें जमीनी स्तर पर मूर्त रूप देना संस्था का मूल उद्देश्य है। संस्था के ध्येय वाक्य "सद्कर्म कुरु" के प्रति समर्पित रहते हुए गुणवत्तापूर्ण शिक्षा, प्रकृति व पर्यावरण संरक्षण, गौ-सेवा, जैविक कृषि, स्वच्छता अभियान, शव पेटी लोकार्पण तथा जरूरतमंद लोगों के बीच कपड़े व पुस्तक वितरण जैसे कार्यों से समाज के हर वर्ग तक सेवा पहुँचाई जा रही है।',
    sourcePageRef: 'पुस्तिका पृष्ठ 8 (अध्यक्ष संदेश)',
    photoSlotLabelHi: 'अध्यक्ष — महेश सिंह सूर्यकांत सिंह चौहान (फोटो अपलोड हेतु)',
  },
  {
    id: 'vice-president',
    nameHi: 'प्रेमलता देवी सूर्यकांत सिंह चौहान',
    nameEn: 'Premlata Devi Suryakant Singh Chauhan',
    designationHi: 'उपाध्यक्ष, जयतु सूर्य पुंज जन कल्याण बहु आयामी संस्था',
    designationEn: 'Vice-President',
    sanskritVerseHi: 'यथा हि एकेन चक्रेण न रथस्य गतिर्भवेत्। एवं पुरूषकारेण विना दैवं न सिध्यति ।।',
    messageHi:
      'किसी भी संस्था या परिवार की सफलता में सामूहिक सहयोग, संस्कार और सकारात्मक सोच की महत्वपूर्ण भूमिका होती है। "जयतु सूर्य पुंज जन कल्याण बहु आयामी संस्था" के प्रत्येक प्रकल्प में समाज के हर वर्ग तक शिक्षा, सेवा और संवेदनशीलता पहुँचाने का प्रयास निरंतर जारी है। आप सभी के स्नेह, विश्वास और सहभागिता से यह सेवा यात्रा निरंतर प्रगति के पथ पर अग्रसर है।',
    sourcePageRef: 'पुस्तिका पृष्ठ 9 (उपाध्यक्ष संदेश)',
    photoSlotLabelHi: 'उपाध्यक्ष — प्रेमलता देवी सूर्यकांत सिंह चौहान (फोटो अपलोड हेतु)',
  },
  {
    id: 'secretary',
    nameHi: 'विजया सिंह चौहान रघुवंशी',
    nameEn: 'Vijaya Singh Chauhan Raghuvanshi',
    designationHi: 'समाज सेविका व सचिव',
    designationEn: 'Social Worker & Secretary',
    sanskritVerseHi: 'अभिवादनशीलस्य नित्यं वृद्धोपसेविनः । चत्वारि तस्य वर्धन्ते आयुर्विद्या यशो बलम् ।।',
    messageHi:
      'संस्था की स्थापना से ही हमारा प्रयास रहा है कि शिक्षा, पर्यावरण संरक्षण, गौ-सेवा और निर्धन सहायता के कार्यों को केवल औपचारिकता न मानकर, समाज के अंतिम व्यक्ति तक वास्तविक लाभ पहुँचाने का माध्यम बनाया जाए। संस्था से जुड़े सभी कार्यकर्ताओं, शिक्षकों और सहयोगियों के समर्पण से हम निरंतर नए जन-कल्याणकारी आयाम स्थापित कर रहे हैं।',
    sourcePageRef: 'पुस्तिका पृष्ठ 9 (सचिव संदेश)',
    photoSlotLabelHi: 'सचिव — विजया सिंह चौहान रघुवंशी (फोटो अपलोड हेतु)',
  },
  {
    id: 'treasurer',
    nameHi: 'गरिमा सिंह महेश सिंह चौहान',
    nameEn: 'Garima Singh Mahesh Singh Chauhan',
    designationHi: 'समाज सेविका, शिक्षाविद व कोषाध्यक्ष',
    designationEn: 'Social Worker, Educationist & Treasurer',
    sanskritVerseHi: 'नास्ति विद्या समं चक्षु नास्ति सत्य समं तपः।',
    messageHi:
      'विद्या के समान कोई नेत्र नहीं और सत्य के समान कोई तप नहीं। संस्था के अंतर्गत संचालित शिक्षण संस्थानों में विद्यार्थियों को केवल पुस्तकीय ज्ञान ही नहीं, बल्कि जीवन के नैतिक मूल्यों, योग-प्राणायाम, खेलकूद, पर्यावरण संवेदनशीलता और भारतीय संस्कृति की शिक्षा भी दी जाती है। पारदर्शिता और समर्पण के साथ संस्था अपने सभी जनकल्याणकारी प्रकल्पों का संचालन कर रही है।',
    sourcePageRef: 'पुस्तिका पृष्ठ 10 (कोषाध्यक्ष संदेश)',
    photoSlotLabelHi: 'कोषाध्यक्ष — गरिमा सिंह महेश सिंह चौहान (फोटो अपलोड हेतु)',
  },
];

export const VERIFIED_ACTIVITIES: WelfareActivityItem[] = [
  {
    id: 'education-sea',
    titleHi: 'सूर्य पुंज एज्युकेशनल एकेडमी (शिक्षा पहल)',
    titleEn: 'Surya Punj Educational Academy',
    categoryHi: 'शिक्षा व संस्कार',
    descriptionHi:
      '26 फरवरी 2009 को स्थापित यह शाहपुर का प्रथम अंग्रेजी माध्यम विद्यालय है। शहरी व ग्रामीण विद्यार्थियों को न्यूनतम शुल्क पर गुणवत्तापूर्ण शिक्षा, योग-प्राणायाम, संस्कार तथा राष्ट्रीय स्तर तक खेलकूद के अवसर प्रदान करना इसका मुख्य उद्देश्य है।',
    highlightsHi: ['स्थापना: 26 फरवरी 2009 (शाहपुर)', 'योग-प्राणायाम एवं राष्ट्रीय स्तर तक खेलकूद'],
    sourcePageRef: 'पुस्तिका पृष्ठ 5, 11',
  },
  {
    id: 'education-mothers-lap',
    titleHi: 'मदर्स लैप इंटरनेशनल स्कूल',
    titleEn: "Mother's Lap International School",
    categoryHi: 'प्रारंभिक शिक्षा',
    descriptionHi:
      '8 अप्रैल 2016 को बुरहानपुर में प्रारंभ यह प्रकल्प बच्चों की प्रारंभिक शिक्षा को खेल-खेल में सीखने, रचनात्मकता और संस्कारों से जोड़ने के लिए समर्पित है।',
    highlightsHi: ['स्थापना: 8 अप्रैल 2016', 'बालाजी नगर, बुरहानपुर'],
    sourcePageRef: 'पुस्तिका पृष्ठ 11',
  },
  {
    id: 'gomedh-gaushala',
    titleHi: 'गो-मेध परिषद एवं गौसेवा',
    titleEn: 'Go-Medh Parishad & Gaushala',
    categoryHi: 'गौ-सेवा व अनुसंधान',
    descriptionHi:
      'वेद वासुदेव प्रतिष्ठान (पुणे) एवं श्रीमद् वासुदेव गौसेवा एवं अनुसंधान केंद्र (शाहपुर) के समन्वय से 09/09/2017 (शाहपुर) व 29/10/2017 (परतवाड़ा) को गो-मेध परिषद का आयोजन। "घर-घर गाय, गाँव-गाँव गौशाला, गो संवर्धन, गो रक्षण, गो वंश आधारित खेती एवं पंच गव्य से स्वास्थ्य समृद्धि" के संकल्प के साथ गौशालाओं को स्वावलंबी बनाने का अभियान।',
    highlightsHi: ['09/09/2017 शाहपुर एवं 29/10/2017 परतवाड़ा', 'पंचगव्य चिकित्सा व जैविक खाद उत्पादन'],
    sourcePageRef: 'पुस्तिका पृष्ठ 15, 24',
  },
  {
    id: 'vriksharopan',
    titleHi: 'वृक्षारोपण एवं पर्यावरण संरक्षण',
    titleEn: 'Tree Plantation & Environment',
    categoryHi: 'प्रकृति संरक्षण',
    descriptionHi:
      'संस्था द्वारा प्रतिवर्ष 1000 पौधों के रोपण का लक्ष्य तथा कार्यक्रमों में अतिथियों को गुलदस्ते या स्मृति चिन्ह के स्थान पर फलदार वृक्ष भेंट करने की अनूठी परंपरा।',
    highlightsHi: ['प्रतिवर्ष 1000 पौधों का रोपण', 'अतिथियों को फलदार वृक्ष भेंट करने की परंपरा'],
    sourcePageRef: 'पुस्तिका पृष्ठ 16–17',
  },
  {
    id: 'swachhata',
    titleHi: 'स्वच्छता अभियान',
    titleEn: 'Cleanliness Drive',
    categoryHi: 'स्वच्छ भारत',
    descriptionHi:
      'सार्वजनिक स्थलों, विद्यालय परिसरों और ग्रामीण क्षेत्रों में स्वच्छता अभियान चलाकर पॉलीथिन के दुष्प्रभावों से अवगत कराना और स्वच्छ समाज का निर्माण करना।',
    highlightsHi: ['सार्वजनिक स्वच्छता व पॉलीथिन मुक्ति जागरूकता'],
    sourcePageRef: 'पुस्तिका पृष्ठ 18',
  },
  {
    id: 'annapurna-rasoi',
    titleHi: 'अन्नपूर्णा रसोई एवं लॉकडाउन राशन वितरण',
    titleEn: 'Annapurna Rasoi & Ration Relief',
    categoryHi: 'आपदा व मानव सेवा',
    descriptionHi:
      'कोरोना की विकट परिस्थिति में पैदल लौट रहे प्रवासी मजदूरों हेतु प्रतिदिन 2000 से अधिक भोजन पैकेट तैयार कर वितरित किए गए तथा सुदूर गरीब बस्तियों व पुलिस प्रशासन के माध्यम से राशन सामग्री पहुँचाई गई।',
    highlightsHi: ['प्रतिदिन 2000+ भोजन पैकेट', 'लॉकडाउन में सुदूर बस्तियों तक राशन वितरण'],
    sourcePageRef: 'पुस्तिका पृष्ठ 12',
  },
  {
    id: 'kambal-vitran',
    titleHi: 'कम्बल वितरण एवं दीपावली सेवा कार्य',
    titleEn: 'Blanket & Diwali Distribution',
    categoryHi: 'निर्धन सहायता',
    descriptionHi:
      'शीत ऋतु में जरूरतमंदों व श्रमिक परिवारों को कम्बल वितरण तथा दीपावली पर्व पर ग्रामीण व आदिवासी बस्तियों में नए कपड़े, मिठाई, पूजन सामग्री और पटाखे वितरित कर खुशियाँ बाँटना।',
    highlightsHi: ['शीतकालीन कम्बल वितरण', 'दीपावली पर वस्त्र, मिठाई व पूजन सामग्री'],
    sourcePageRef: 'पुस्तिका पृष्ठ 13–14',
  },
  {
    id: 'shavpeti',
    titleHi: 'निःशुल्क इलेक्ट्रॉनिक शवपेटी लोकार्पण',
    titleEn: 'Free Electronic Hearse / Freezer Box',
    categoryHi: 'अंतिम संस्कार सेवा',
    descriptionHi:
      'दिसंबर 2019 में समाज के सभी वर्गों के लिए स्व. शिवकुमार सिंह चौहान एवं स्व. सूर्यकांत सिंह चौहान की स्मृति में 3 निःशुल्क इलेक्ट्रॉनिक शवपेटियों का लोकार्पण किया गया ताकि संकट की घड़ी में परिवारों को संबल मिल सके।',
    highlightsHi: ['दिसंबर 2019', '3 निःशुल्क इलेक्ट्रॉनिक शवपेटी'],
    sourcePageRef: 'पुस्तिका पृष्ठ 19',
  },
  {
    id: 'neki-ki-deewar',
    titleHi: 'नेकी की दीवार',
    titleEn: 'Neki Ki Deewar (Wall of Kindness)',
    categoryHi: 'जन सहभागिता',
    descriptionHi:
      '15 सितंबर 2018 से प्रारंभ इस अनूठे प्रकल्प के अंतर्गत संपन्न परिवारों से उपयोगी वस्त्र व सामग्री एकत्र कर जरूरतमंद गरीब परिवारों तक सम्मानपूर्वक पहुँचाया जाता है।',
    highlightsHi: ['दिनांक 15 सितम्बर 2018 से संचालित', 'बुरहानपुर व शाहपुर क्षेत्र'],
    sourcePageRef: 'पुस्तिका पृष्ठ 22',
  },
  {
    id: 'cultural-spiritual',
    titleHi: 'सांस्कृतिक, आध्यात्मिक व धार्मिक आयोजन',
    titleEn: 'Cultural, Spiritual & Religious Events',
    categoryHi: 'संस्कृति व अध्यात्म',
    descriptionHi:
      'गो-मेध परिषद, गायत्री यज्ञ, युवक चेतना शिविर, कन्या कौशल शिविर, किसान कल्याण शिविर एवं कन्या आत्मरक्षा प्रशिक्षण सत्र जैसे वर्ष भर चलने वाले आयोजन।',
    highlightsHi: ['गायत्री यज्ञ व युवक चेतना शिविर', 'कन्या कौशल एवं आत्मरक्षा प्रशिक्षण'],
    sourcePageRef: 'पुस्तिका पृष्ठ 20',
  },
  {
    id: 'hiv-aids',
    titleHi: 'HIV / AIDS जागरूकता शिविर',
    titleEn: 'HIV / AIDS Awareness Camp',
    categoryHi: 'स्वास्थ्य जागरूकता',
    descriptionHi:
      'विश्व भर में लगभग 3.6 करोड़ से अधिक लोग (जिनमें 26 लाख से ज्यादा बच्चे शामिल हैं) AIDS से प्रभावित हैं। जनसामान्य में जागरूकता लाने के प्रण के साथ संस्था द्वारा साप्ताहिक अभियान एवं 1 दिसंबर एड्स दिवस पर शिविरों का आयोजन किया जाता है।',
    highlightsHi: ['साप्ताहिक जागरूकता अभियान व 1 दिसंबर एड्स दिवस'],
    sourcePageRef: 'पुस्तिका पृष्ठ 21',
  },
  {
    id: 'road-safety',
    titleHi: 'सड़क सुरक्षा एवं जागरूकता अभियान',
    titleEn: 'Road Safety & Awareness',
    categoryHi: 'यातायात सुरक्षा',
    descriptionHi:
      'केवल भारत में प्रतिवर्ष सड़क दुर्घटनाओं में 1,50,000 से अधिक लोग जान गंवाते हैं व लगभग 5,00,000 लोग घायल होते हैं। इसे दृष्टिगत रखते हुए संस्था द्वारा प्रतिवर्ष विद्यार्थियों के साथ रैली, यातायात पुलिस सम्मान एवं जागरूकता पम्पलेट वितरण किया जाता है।',
    highlightsHi: ['"वाहन धीमा चलायें, अपना कीमती जीवन बचायें"', 'यातायात पुलिस सम्मान'],
    sourcePageRef: 'पुस्तिका पृष्ठ 23',
  },
];

export const VERIFIED_PRESS_CLIPPINGS: PressClippingItem[] = [
  {
    id: 'press-1',
    outletHi: 'पत्रिका न्यूज़ नेटवर्क',
    dateText: '28 फरवरी 2020',
    headlineHi: 'सांसद ने विद्यार्थियों को शील्ड और प्रमाण पत्र देकर किया सम्मानित',
    summaryHi:
      'वार्षिक पुरस्कार वितरण समारोह में सांसद नंदकुमारसिंह चौहान व विधायक ठा. सुरेन्द्रसिंह ने 286 ट्रॉफियां, 65 स्वर्ण, 52 रजत व 62 कांस्य पदक प्रदान किए।',
    sourcePageRef: 'पुस्तिका पृष्ठ 25',
  },
  {
    id: 'press-2',
    outletHi: 'दैनिक भास्कर, बुरहानपुर',
    dateText: '25 दिसंबर 2019',
    headlineHi: 'दो शवपेटियां, शव वाहिनी का लोकार्पण किया, गरीबों को बांटे कंबल',
    summaryHi: 'शव वाहिनी व निःशुल्क शवपेटी लोकार्पण के साथ जरूरतमंदों को कम्बल वितरण का समाचार।',
    sourcePageRef: 'पुस्तिका पृष्ठ 27',
  },
  {
    id: 'press-3',
    outletHi: 'पत्रिका, शाहपुर',
    dateText: '22 अक्टूबर 2019',
    headlineHi: 'विद्यार्थियों को गाय के गोबर से दीपक बनाना सिखाया',
    summaryHi: 'श्रीमद् वासुदेव गौसेवा एवं अनुसंधान केंद्र शाहपुर की ओर से इको-फ्रेंडली दीपावली कार्यशाला।',
    sourcePageRef: 'पुस्तिका पृष्ठ 25',
  },
  {
    id: 'press-4',
    outletHi: 'पत्रिका, शाहपुर',
    dateText: '28 अप्रैल 2022',
    headlineHi: 'गोसेवा आयोग प्रमुख ने किया शाहपुर गोशाला का भ्रमण',
    summaryHi:
      'अवधूत नंदिनी इको केयर की जैविक खाद उत्पादन इकाई का अवलोकन एवं किसानों को प्राकृतिक खेती हेतु मार्गदर्शन।',
    sourcePageRef: 'पुस्तिका पृष्ठ 27',
  },
  {
    id: 'press-5',
    outletHi: 'दैनिक भास्कर, बुरहानपुर',
    dateText: '07 मार्च 2022',
    headlineHi: 'आंगनवाड़ी में बच्चों को बांटी सामग्री व पोषण आहार',
    summaryHi: 'वार्ड क्रमांक 9 स्थित आंगनवाड़ी में स्कूल बैग, स्लेट व पोषण आहार का वितरण।',
    sourcePageRef: 'पुस्तिका पृष्ठ 25',
  },
  {
    id: 'press-6',
    outletHi: 'पत्रिका न्यूज़ नेटवर्क',
    dateText: 'रोजगार मेला',
    headlineHi: 'रोजगार मेले में 20 युवाओं का विभिन्न पदों पर चयन',
    summaryHi: 'सांसद स्व. नंदकुमारसिंह चौहान की पुण्यतिथि पर आयोजित रोजगार मेले में युवाओं को रोजगार अवसर।',
    sourcePageRef: 'पुस्तिका पृष्ठ 27',
  },
];

export const VERIFIED_TIMELINE: TimelineEventItem[] = [
  {
    id: 'tl-2009-feb20',
    dateLabelHi: '20 फरवरी 2009',
    titleHi: 'मुख्य संस्था की स्थापना',
    descriptionHi:
      'जयतु सूर्य पुंज जन कल्याण बहु आयामी संस्था की स्थापना (पंजीयन क्र. 03/47/02/11469/09) एवं ध्येय वाक्य "सद्कर्म कुरु" का संकल्प।',
    sourcePageRef: 'पुस्तिका पृष्ठ 1, 5',
  },
  {
    id: 'tl-2009-feb26',
    dateLabelHi: '26 फरवरी 2009',
    titleHi: 'सूर्य पुंज एज्युकेशनल एकेडमी की स्थापना',
    descriptionHi: 'शाहपुर में शिक्षा व संस्कार के प्रथम औपचारिक प्रकल्प का शुभारंभ।',
    sourcePageRef: 'पुस्तिका पृष्ठ 5, 14',
  },
  {
    id: 'tl-2016-apr08',
    dateLabelHi: '8 अप्रैल 2016',
    titleHi: 'मदर्स लैप इंटरनेशनल स्कूल का शुभारंभ',
    descriptionHi: 'बुरहानपुर में प्रारंभिक एवं मूल्य-आधारित शिक्षा प्रकल्प का विस्तार।',
    sourcePageRef: 'पुस्तिका पृष्ठ 15',
  },
  {
    id: 'tl-2017-gomedh',
    dateLabelHi: 'सितम्बर – अक्टूबर 2017',
    titleHi: 'गो-मेध परिषद (शाहपुर व परतवाड़ा)',
    descriptionHi: 'वेद वासुदेव प्रतिष्ठान एवं श्रीमद वासुदेव गौसेवा एवं अनुसंधान केंद्र के समन्वय से आयोजन।',
    sourcePageRef: 'पुस्तिका पृष्ठ 16',
  },
  {
    id: 'tl-2018-neki',
    dateLabelHi: '15 सितम्बर 2018',
    titleHi: 'नेकी की दीवार प्रकल्प',
    descriptionHi: 'समाज के सहयोग से जरूरतमंदों तक वस्त्र एवं उपयोगी सामग्री पहुँचाने की पहल।',
    sourcePageRef: 'पुस्तिका पृष्ठ 20',
  },
  {
    id: 'tl-2019-dec',
    dateLabelHi: 'दिसम्बर 2019',
    titleHi: 'निःशुल्क इलेक्ट्रॉनिक शवपेटी लोकार्पण',
    descriptionHi: '3 निःशुल्क इलेक्ट्रॉनिक शवपेटियों एवं शव वाहिनी का जनहित में लोकार्पण।',
    sourcePageRef: 'पुस्तिका पृष्ठ 19, 27',
  },
  {
    id: 'tl-2020-covid',
    dateLabelHi: '2020 – 2021 (कोविड काल)',
    titleHi: 'अन्नपूर्णा रसोई एवं राशन वितरण',
    descriptionHi: 'प्रतिदिन 2000+ भोजन पैकेट एवं सुदूर बस्तियों में आवश्यक राशन सामग्री का वितरण।',
    sourcePageRef: 'पुस्तिका पृष्ठ 18',
  },
];

export const VERIFIED_OFFICES: SansthaOfficeInfo[] = [
  {
    id: 'head-office',
    labelHi: 'प्रधान कार्यालय',
    labelEn: 'Head Office',
    addressHi: 'सूर्य निकेतन, सावितामाली वार्ड, वार्ड नं. 9, शाहपुर, जिला - बुरहानपुर, म.प्र., 450445',
  },
  {
    id: 'branch-office',
    labelHi: 'सह कार्यालय',
    labelEn: 'Associate Office',
    addressHi: 'गौ संपदा, निमाड़ हॉस्पिटल के पास, बालाजी नगर, बुरहानपुर, 450331',
  },
];

export function createInitialSansthaBundle(): SansthaDocumentBundle {
  const sections: Record<SansthaSectionId, SansthaSectionRecord> = {
    hero: {
      id: 'hero',
      order: 1,
      visible: true,
      titleHi: 'जयतु सूर्य पुंज जन कल्याण बहु आयामी संस्था',
      titleEn: 'Jayatu Surya Punj Jan Kalyan Bahu Aayami Sanstha',
      subtitleHi: '॥ अवधूत चिंतन गुरुदेव दत्त ॥ • ध्येय वाक्य: "सद्कर्म कुरु"',
      subtitleEn: 'Est. 20 February 2009 • Reg. No. 03/47/02/11469/09',
      bodyHi:
        'शिक्षा, संस्कार, गौ-सेवा, प्रकृति संरक्षण, स्वास्थ्य जागरूकता और जन-कल्याण के बहुआयामी प्रकल्पों के माध्यम से समाज के सर्वांगीण उत्थान हेतु समर्पित मातृ संस्था।',
      bodyEn:
        'Parent organization dedicated to holistic upliftment through education, values, cow welfare, environment protection, health awareness, and social service.',
      sourcePageRef: 'पुस्तिका पृष्ठ 1 (आवरण)',
      media: [],
      structuredData: {
        invocationHi: DEFAULT_SANSTHA_META.invocationHi,
        regNumber: DEFAULT_SANSTHA_META.regNumber,
        estYear: DEFAULT_SANSTHA_META.estYear,
        estDateHi: DEFAULT_SANSTHA_META.estDateHi,
        mottoHi: DEFAULT_SANSTHA_META.mottoHi,
        pillars: DEFAULT_SANSTHA_META.pillars,
      },
    },
    prastavana: {
      id: 'prastavana',
      order: 2,
      visible: true,
      titleHi: 'प्रस्तावना एवं संस्था परिचय',
      titleEn: 'Introduction & Foundation History',
      subtitleHi: 'स्थापना: 20 फरवरी 2009 • 26 विशेष उद्देश्य',
      bodyHi:
        'जयतु सूर्य पुंज जन कल्याण बहु आयामी संस्था की स्थापना 20 फरवरी 2009 को 26 विशेष उद्देश्यों को लेकर "सद्कर्म कुरु" इस ध्येय वाक्य को आत्मसात करते हुए की गई। अपनी स्थापना के साथ ही संस्था पिछले लगभग एक दशक से अधिक समय से अनवरत सेवा कार्यों से जुड़कर अपनी सेवाएँ जन-जन तक पहुँचाने हेतु समर्पित भाव से कार्य कर रही है।\n\n20 फरवरी 2009 को स्थापना के साथ ही हमारी यह यात्रा शिक्षा के क्षेत्र में 26 फरवरी 2009 को सूर्य पुंज एज्युकेशनल एकेडमी की स्थापना के साथ आरम्भ होती है। शिक्षा में नवाचार, गौ-सेवा, प्रकृति संरक्षण, स्वच्छता अभियान, निर्धन सहायता व रोजगारोन्मुखी कार्यक्रमों में संस्था ने अपने समर्पित भाव को सिद्ध किया है।',
      sourcePageRef: 'पुस्तिका पृष्ठ 5 (प्रस्तावना)',
      media: [],
    },
    pitrupurush: {
      id: 'pitrupurush',
      order: 3,
      visible: true,
      titleHi: 'संस्था के पितृपुरुष, आदर्श एवं प्रेरणास्त्रोत',
      titleEn: 'Founding Elders, Ideals & Guiding Lights',
      subtitleHi: 'जिनके आदर्शों और आशीर्वाद से संस्था की नींव सशक्त हुई',
      bodyHi:
        'संस्था के प्रत्येक सेवा कार्य के मूल में हमारे पितृपुरुषों का त्याग, मार्गदर्शन और समाज के प्रति संवेदनशील दृष्टिकोण निहित है।',
      sourcePageRef: 'पुस्तिका पृष्ठ 2',
      media: [],
      structuredData: {
        elders: VERIFIED_ELDERS,
      },
    },
    sankalp: {
      id: 'sankalp',
      order: 4,
      visible: true,
      titleHi: 'संस्था के संकल्प',
      titleEn: 'Six Core Resolutions (Sankalp)',
      subtitleHi: 'मातृभूमि से गौरक्षा तक का जीवन-दर्शन एवं सेवा-क्रम',
      bodyHi:
        'मातृ भूमि की रक्षा के आधार से भारतीय संस्कृति की रक्षा, मानवता की रक्षा, प्रकृति व धर्म की रक्षा से होते हुए गौरक्षा का सर्वोच्च संकल्प संस्था के सभी कार्यों की आधारशिला है।',
      sourcePageRef: 'पुस्तिका पृष्ठ 4',
      media: [],
      structuredData: {
        nodes: VERIFIED_SANKALP_NODES,
      },
    },
    vision_mission: {
      id: 'vision_mission',
      order: 5,
      visible: true,
      titleHi: 'विजन, मिशन एवं 26 विशेष उद्देश्य',
      titleEn: 'Vision, Mission & 26 Special Objectives',
      subtitleHi: 'उत्तम से सर्वोत्तम की ओर समर्पित विकास यात्रा',
      bodyHi:
        'विजन: समाज के हर वर्ग तक शिक्षा, संस्कार, स्वास्थ्य, पर्यावरण संरक्षण और स्वावलंबन की ज्योति पहुँचाकर एक संवेदनशील एवं सशक्त राष्ट्र का निर्माण करना।\n\nमिशन: सेवा, संकल्प, सहयोग और समर्पण के चार स्तंभों पर आधारित जमीनी प्रकल्पों का संचालन करना।',
      sourcePageRef: 'पुस्तिका पृष्ठ 5, 8',
      needsConfirmation: true,
      confirmationNote:
        '[पुष्टि आवश्यक]: पुस्तिका पृष्ठ 5 में "26 विशेष उद्देश्यों" का उल्लेख है, किंतु 26 बिंदुओं की पृथक सूची संलग्न पृष्ठों में उपलब्ध नहीं है। मास्टर एडमिन एडिटर मोड से इन्हें जोड़ सकते हैं।',
      media: [],
      structuredData: {
        objectivesCount: 26,
        objectivesStatus: '[पुष्टि आवश्यक] — 26 विशेष उद्देश्यों की पूर्ण सूची पुस्तिका के पृथक पृष्ठ से सत्यापित कर जोड़ी जाएगी।',
        verifiedFocusAreas: [
          'गुणवत्तापूर्ण एवं संस्कारयुक्त शिक्षा (SEA व मदर्स लैप)',
          'गौ-सेवा, गो-मेध परिषद व गौ-आधारित प्राकृतिक कृषि',
          'पर्यावरण संरक्षण एवं प्रतिवर्ष 1000 वृक्षारोपण',
          'अन्नपूर्णा रसोई, कम्बल वितरण व नेकी की दीवार',
          'स्वास्थ्य (HIV/AIDS) एवं सड़क सुरक्षा जागरूकता',
          'युवा रोजगार मेला एवं कन्या कौशल/आत्मरक्षा प्रशिक्षण',
        ],
      },
    },
    guru_ashirvachan: {
      id: 'guru_ashirvachan',
      order: 6,
      visible: true,
      titleHi: 'गुरु आशीर्वचन',
      titleEn: 'Guru Ashirvachan',
      subtitleHi: 'अजित दादा तुकदेव (अध्यक्ष, वेद वासुदेव प्रतिष्ठान • प्रेरणास्त्रोत)',
      bodyHi:
        'वेद वासुदेव प्रतिष्ठान और जयतु सूर्य पुंज अलग अस्तित्व से नहीं है - दो किनारे नहीं है - मगर एक ही ज्ञान का - सूर्य का पुंज है, किरणों का विस्तार है - ज्ञान - भक्ति - कर्म - योग के ही धरोहर है - श्वास है - प्राण है। अखंड शाश्वत संपूर्ण विजय की ओर सबका प्रवास - यही प्रार्थना है।\n\nज्ञानावतारी महापुरुष श्रीमद् वासुदेवानंद सरस्वती स्वामी महाराजजी की असीम कृपा से श्री महेशसिंह, सौ. गरिमासिंह, सौ. विजयासिंह और आदरणीय श्रीमती दीदी इस संस्था का रूपान्तर ज्ञान वटवृक्ष में करेंगे।',
      sourcePageRef: 'पुस्तिका पृष्ठ 6–7 (॥ श्रीराम प्रसन्न ॥)',
      media: [],
      structuredData: {
        authorNameHi: 'अजित दादा तुकदेव',
        authorRoleHi: 'अध्यक्ष, वेद वासुदेव प्रतिष्ठान • प्रेरणास्त्रोत',
        invocationHi: '॥ श्रीराम प्रसन्न ॥',
        sanskritVerseHi:
          'उद्यमेन हि सिध्यन्ति कार्याणि न मनोरथैः। न हि सुप्तस्य सिंहस्य प्रविशन्ति मुखे मृगाः।।',
        closingBlessingHi: 'शुभं भवतु — अजित दादा तुकदेव',
      },
    },
    leadership_messages: {
      id: 'leadership_messages',
      order: 7,
      visible: true,
      titleHi: 'पदाधिकारियों के संदेश',
      titleEn: 'Leadership Messages',
      subtitleHi: 'संस्थापक-अध्यक्ष, उपाध्यक्ष, सचिव एवं कोषाध्यक्ष के प्रेरक विचार',
      bodyHi: 'संस्था का नेतृत्व करने वाले पदाधिकारियों के संकल्प, ध्येय और समाज के प्रति संदेश।',
      sourcePageRef: 'पुस्तिका पृष्ठ 8, 11, 13',
      media: [],
      structuredData: {
        officers: VERIFIED_OFFICER_MESSAGES,
      },
    },
    projects_overview: {
      id: 'projects_overview',
      order: 8,
      visible: true,
      titleHi: 'संस्था के प्रमुख प्रकल्प एवं संबद्ध इकाइयाँ',
      titleEn: 'Institutional Projects & Initiatives Overview',
      subtitleHi: 'शिक्षा, गौ-सेवा, जैविक कृषि व सामाजिक एकता के प्रकल्प',
      bodyHi:
        'जयतु सूर्य पुंज जन कल्याण बहु आयामी संस्था एक छत्र मातृ संस्था के रूप में 11+ सक्रिय प्रकल्पों और सामाजिक अभियानों का संचालन व समन्वय करती है।',
      sourcePageRef: 'पुस्तिका पृष्ठ 14–16 एवं संस्था पोर्टल',
      media: [],
    },
    activities: {
      id: 'activities',
      order: 9,
      visible: true,
      titleHi: 'जन-कल्याणकारी एवं सामाजिक गतिविधियां',
      titleEn: 'Social & Welfare Activities',
      subtitleHi: 'शिक्षा, स्वास्थ्य, गौ-सेवा, आपदा राहत और जनजागरण के 12 प्रमुख आयाम',
      bodyHi:
        'संस्था द्वारा जमीनी स्तर पर संचालित विभिन्न जनकल्याणकारी अभियानों का प्रमाणिक विवरण। वास्तविक कार्यक्रम फोटो मास्टर एडमिन द्वारा एडिटर मोड से जोड़े जा सकते हैं।',
      sourcePageRef: 'पुस्तिका पृष्ठ 14–24',
      media: [],
      structuredData: {
        activities: VERIFIED_ACTIVITIES,
      },
    },
    media_coverage: {
      id: 'media_coverage',
      order: 10,
      visible: true,
      titleHi: 'समाचार-पत्र कवरेज एवं मीडिया झलकियाँ',
      titleEn: 'Press & Media Coverage',
      subtitleHi: 'दैनिक भास्कर, पत्रिका व स्थानीय समाचार-पत्रों में प्रकाशित प्रमुख उपलब्धियाँ',
      bodyHi:
        'संस्था के सेवा कार्यों, विद्यालय उपलब्धियों, गोशाला अनुसंधान एवं समाज कल्याण अभियानों का प्रमुख समाचार-पत्रों द्वारा किया गया प्रकाशन।',
      sourcePageRef: 'पुस्तिका पृष्ठ 24–27',
      media: [],
      structuredData: {
        clippings: VERIFIED_PRESS_CLIPPINGS,
      },
    },
    timeline: {
      id: 'timeline',
      order: 11,
      visible: true,
      titleHi: 'संस्थागत विकास यात्रा (2009 से अब तक)',
      titleEn: 'Institutional Journey Timeline',
      subtitleHi: 'स्थापना से लेकर निरंतर विस्तार के प्रमुख पड़ाव',
      bodyHi: 'संस्था के प्रमुख ऐतिहासिक मील के पत्थर।',
      sourcePageRef: 'पुस्तिका पृष्ठ 5–27',
      media: [],
      structuredData: {
        events: VERIFIED_TIMELINE,
      },
    },
    contact: {
      id: 'contact',
      order: 12,
      visible: true,
      titleHi: 'संपर्क एवं कार्यालय विवरण',
      titleEn: 'Contact & Office Locations',
      subtitleHi: '--: धन्यवाद :-- जयतु प्रणाम',
      bodyHi: 'संस्था के प्रधान एवं सह कार्यालय के आधिकारिक पते व संपर्क सूत्र।',
      sourcePageRef: 'पुस्तिका पृष्ठ 28 (अंतिम आवरण)',
      media: [],
      structuredData: {
        offices: VERIFIED_OFFICES,
        email: 'jayatusuryapunj171@gmail.com',
        phones: ['+91 94250 85379', '+91 93001 42171', '+91 98273 91061'],
        primaryPhone: '9425085379',
      },
    },
  };

  return {
    meta: { ...DEFAULT_SANSTHA_META },
    sections,
  };
}
