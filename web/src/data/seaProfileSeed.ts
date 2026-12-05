import type {
  SeaAcademicWing,
  SeaBoardResultYear,
  SeaDocumentBundle,
  SeaLeadershipMessage,
  SeaPatronProfile,
  SeaPillarItem,
  SeaPressClipping,
  SeaPrincipleItem,
  SeaSectionId,
  SeaSectionRecord,
  SeaValueAttribute,
} from '../types/seaCms';

export const SEA_SECTION_ORDER: SeaSectionId[] = [
  'sea_hero',
  'sea_pitrupurush',
  'sea_guru_ashirvachan',
  'sea_welcome_values',
  'sea_vision_mission',
  'sea_leadership',
  'sea_four_pillars',
  'sea_curriculum',
  'sea_distinctive',
  'sea_principles',
  'sea_academic_wings',
  'sea_facilities_features',
  'sea_sports_ncc_shooting',
  'sea_board_results',
  'sea_science_activities',
  'sea_media_coverage',
  'sea_notices_enquiry',
  'sea_contact',
];

export const SEA_PATRONS: SeaPatronProfile[] = [
  {
    id: 'shivkumar',
    roleTitleHi: 'आदर्श',
    roleTitleEn: 'Ideal',
    nameHi: 'स्व. शिवकुमार सिंह चौहान',
    nameEn: 'Late Shivkumar Singh Chouhan',
    sourcePageRef: 'पुस्तिका पृष्ठ 1–2',
  },
  {
    id: 'suryakant',
    roleTitleHi: 'प्रेरणास्त्रोत',
    roleTitleEn: 'Inspiration',
    nameHi: 'स्व. सूर्यकांत सिंह चौहान',
    nameEn: 'Late Suryakant Singh Chouhan',
    sourcePageRef: 'पुस्तिका पृष्ठ 1–2',
  },
  {
    id: 'nandkumar',
    roleTitleHi: 'मार्गदर्शक',
    roleTitleEn: 'Mentor',
    nameHi: 'स्व. नंदकुमार सिंह चौहान',
    nameEn: 'Late Nandkumar Singh Chouhan',
    sourcePageRef: 'पुस्तिका पृष्ठ 2',
  },
];

export const SEA_VALUES_ATTRIBUTES: SeaValueAttribute[] = [
  { id: 'cleanliness', labelEn: 'Cleanliness', labelHi: 'स्वच्छता' },
  { id: 'compassion', labelEn: 'Compassion', labelHi: 'करुणा' },
  { id: 'commitment', labelEn: 'Commitment', labelHi: 'प्रतिबद्धता' },
  { id: 'determination', labelEn: 'Determination', labelHi: 'दृढ़ संकल्प' },
  { id: 'honesty', labelEn: 'Honesty', labelHi: 'ईमानदारी' },
  { id: 'integrity', labelEn: 'Integrity', labelHi: 'सत्यनिष्ठा' },
  { id: 'perseverance', labelEn: 'Perseverance', labelHi: 'लगन एवं निरंतर प्रयास' },
  { id: 'respect', labelEn: 'Respect', labelHi: 'सम्मान' },
  { id: 'responsibility', labelEn: 'Responsibility', labelHi: 'उत्तरदायित्व' },
  { id: 'self_discipline', labelEn: 'Self-Discipline', labelHi: 'आत्म-अनुशासन' },
  { id: 'teamwork', labelEn: 'Teamwork', labelHi: 'टीम वर्क' },
  { id: 'trust', labelEn: 'Trust', labelHi: 'विश्वास' },
];

export const SEA_LEADERSHIP_MESSAGES: SeaLeadershipMessage[] = [
  {
    id: 'president',
    nameHi: 'श्री महेश सिंह सूर्यकांत सिंह चौहान',
    nameEn: 'Mr. Mahesh Singh Suryakant Singh Chouhan',
    designationHi: 'संस्थापक एवं अध्यक्ष',
    designationEn: 'Founder – President',
    messageEn:
      'The core purpose of education is to provide children with a learning environment which brings out the best in them. We believe that every child is endowed with a unique set of attributes and abilities, which need to be nurtured so that they blossom. Therefore, every child deserves an education that fosters academic excellence and all-round development, and ensures their well-being. We are inspired by these tenets in everything that we do at SURYA PUNJ EDUCATIONAL ACADEMY.\n\nAt SURYA PUNJ EDUCATIONAL ACADEMY, we provide a learning environment that inspires and motivates children, and encourages them to explore limitless possibilities in their quest for knowledge. Our goal is to nurture young minds with curiosity, confidence, skills, and moral values so they excel in life.\n\nWe are proud of our accomplishments over the past thirteen years and remain dedicated to shaping responsible global citizens.',
    messageHi:
      'शिक्षा का मूल उद्देश्य बच्चों को ऐसा शिक्षण वातावरण प्रदान करना है जो उनकी सर्वोत्तम क्षमताओं को निखारे। प्रत्येक बच्चा अद्वितीय प्रतिभा और गुणों से संपन्न होता है। सूर्यपुंज एजुकेशनल एकेडमी में हम जिज्ञासा, आत्मविश्वास, कौशल और नैतिक मूल्यों से परिपूर्ण ऐसा वातावरण देते हैं जो शैक्षणिक उत्कृष्टता के साथ-साथ विद्यार्थियों का सर्वांगीण विकास सुनिश्चित करता है।',
    sourcePageRef: 'पुस्तिका पृष्ठ 7',
  },
  {
    id: 'secretary',
    nameHi: 'श्रीमती विजया सिंह चौहान रघुवंशी',
    nameEn: 'Mrs. Vijaya Singh Chouhan Raghuvanshi',
    designationHi: 'सचिव',
    designationEn: 'Secretary',
    messageEn:
      'Never underestimate the importance of hard work. Success in education and life is built upon dedication, discipline, punctuality, and continuous effort. At Surya Punj Educational Academy, we strive to instill strong character, respect, and responsibility in every learner so that they grow into confident and compassionate individuals.',
    messageHi:
      'कठोर परिश्रम के महत्व को कभी कम नहीं आँकना चाहिए। शिक्षा और जीवन में सफलता समर्पण, अनुशासन, समय की पाबंदी और निरंतर प्रयास से निर्मित होती है। सूर्यपुंज एजुकेशनल एकेडमी में हम प्रत्येक विद्यार्थी में सुदृढ़ चरित्र, सम्मान और उत्तरदायित्व की भावना विकसित करने हेतु सतत प्रयासरत हैं।',
    sourcePageRef: 'पुस्तिका पृष्ठ 8',
  },
  {
    id: 'director',
    nameHi: 'श्रीमती गरिमा सिंह चौहान',
    nameEn: 'Mrs. Garima Singh Chouhan',
    designationHi: 'निदेशक',
    designationEn: 'Director',
    messageEn:
      'Our vision is to transform students from all backgrounds into educated people equipped with knowledge, modern skills, and enduring Indian values. Education should empower every child equally, nurturing both intellect and character so they contribute meaningfully to society and the nation.',
    messageHi:
      'हमारा दृष्टिकोण सभी पृष्ठभूमि के विद्यार्थियों को ज्ञान, आधुनिक कौशल और शाश्वत भारतीय संस्कारों से सुसज्जित सुशिक्षित नागरिक बनाना है। शिक्षा ऐसी होनी चाहिए जो हर बच्चे को समान रूप से सशक्त बनाए और समाज व राष्ट्र के प्रति सार्थक योगदान के लिए तैयार करे।',
    sourcePageRef: 'पुस्तिका पृष्ठ 8',
  },
  {
    id: 'principal',
    nameHi: 'श्री अभिजीत दिलीप गोरे',
    nameEn: 'Mr. Abhijeet Dilip Gore',
    designationHi: 'प्राचार्य',
    designationEn: 'Principal',
    quoteEn:
      'We want education by which character is formed, strength of mind is increased, the intellect is expanded and by which one can stand on one’s own feet. — Swami Vivekanand',
    quoteHi:
      'हमें ऐसी शिक्षा चाहिए जिससे चरित्र का निर्माण हो, मन की शक्ति बढ़े, बुद्धि का विकास हो और व्यक्ति अपने पैरों पर खड़ा हो सके। — स्वामी विवेकानंद',
    messageEn:
      'Education at Surya Punj Educational Academy balances academic rigor with co-curricular excellence, sports, discipline, and value-based learning. Together with our dedicated teachers and supportive parents, we prepare students to face modern challenges with confidence, integrity, and lifelong curiosity.',
    messageHi:
      'सूर्यपुंज एजुकेशनल एकेडमी में शिक्षा, शैक्षणिक गुणवत्ता के साथ-साथ सह-पाठ्यक्रम उत्कृष्टता, खेल, अनुशासन और संस्कारयुक्त शिक्षण का संतुलन है। समर्पित शिक्षकों और सहयोगी अभिभावकों के साथ हम विद्यार्थियों को आत्मविश्वास और सत्यनिष्ठा के साथ आधुनिक चुनौतियों का सामना करने के लिए तैयार करते हैं।',
    sourcePageRef: 'पुस्तिका पृष्ठ 9',
  },
];

export const SEA_FOUR_PILLARS: SeaPillarItem[] = [
  {
    id: 'teachers',
    titleEn: 'Excellent Teachers',
    titleHi: 'उत्कृष्ट शिक्षक',
    descriptionEn: 'Experienced, qualified, and dedicated educators mentoring every student.',
    descriptionHi: 'प्रत्येक विद्यार्थी का मार्गदर्शन करने वाले अनुभवी, उच्च शिक्षित एवं समर्पित शिक्षक।',
  },
  {
    id: 'teaching',
    titleEn: 'Innovative Teaching',
    titleHi: 'नवाचारपूर्ण शिक्षण',
    descriptionEn: 'Activity-based pedagogy, science labs, smart methods, and oratory learning.',
    descriptionHi: 'गतिविधि-आधारित शिक्षण, प्रयोगशालाएँ, आधुनिक पद्धति और वक्तृत्व कौशल।',
  },
  {
    id: 'infrastructure',
    titleEn: 'Advance Infrastructure',
    titleHi: 'आधुनिक बुनियादी ढाँचा',
    descriptionEn: 'Three-storey campus, computer & subject labs, rifle shooting range, and playground.',
    descriptionHi: '3-मंज़िला परिसर, आधुनिक कंप्यूटर व विषय लैब, राइफल शूटिंग रेंज और विशाल खेल मैदान।',
  },
  {
    id: 'parents',
    titleEn: 'Supportive Parents',
    titleHi: 'सहयोगी अभिभावक',
    descriptionEn: 'Active parent-school partnership ensuring consistent progress and values.',
    descriptionHi: 'विद्यार्थियों की निरंतर प्रगति और संस्कार निर्माण में अभिभावकों की सक्रिय सहभागिता।',
  },
];

export const SEA_CURRICULUM_ATTRIBUTES = [
  { id: 'creativity', labelEn: 'Creativity and Innovation', labelHi: 'सृजनात्मकता एवं नवाचार' },
  { id: 'collaboration', labelEn: 'Collaboration', labelHi: 'सहकार्य' },
  { id: 'leadership', labelEn: 'Leadership', labelHi: 'नेतृत्व क्षमता' },
  { id: 'global', labelEn: 'Global Citizenship', labelHi: 'वैश्विक नागरिकता' },
  { id: 'lifelong', labelEn: 'Life-Long Learning', labelHi: 'जीवनपर्यंत सीखने की प्रवृत्ति' },
];

export const SEA_DISTINCTIVE_POINTS = [
  {
    id: 'quality_plan',
    titleEn: 'Our quality Plan and Policy',
    titleHi: 'हमारी गुणवत्ता योजना एवं नीति',
    descHi: 'स्पष्ट शैक्षणिक लक्ष्य एवं सतत गुणवत्ता सुधार प्रणाली।',
  },
  {
    id: 'high_expectations',
    titleEn: 'High expectations and standards for every student',
    titleHi: 'प्रत्येक विद्यार्थी के लिए उच्च मानक व अपेक्षाएँ',
    descHi: 'हर बच्चे की क्षमता को पहचानकर उसे उत्कृष्टता की ओर प्रेरित करना।',
  },
  {
    id: 'support_staff',
    titleEn: 'Reliable support staff and well-organized service providers',
    titleHi: 'विश्वसनीय सहयोगी स्टाफ एवं सुव्यवस्थित सेवाएँ',
    descHi: 'सुचारू परिवहन, स्वच्छता और परिसर व्यवस्था के लिए प्रशिक्षित टीम।',
  },
  {
    id: 'clean_campus',
    titleEn: 'Clean and well-organized school premises that are conducive to learning',
    titleHi: 'स्वच्छ एवं सुव्यवस्थित विद्यालय परिसर',
    descHi: 'बुरहानपुर जिले के अग्रणी विद्यालयों में से एक, शांत व अध्ययन-अनुकूल वातावरण।',
  },
  {
    id: 'safe_environment',
    titleEn: 'A safe learning environment for students',
    titleHi: 'विद्यार्थियों के लिए पूर्णतः सुरक्षित शिक्षण वातावरण',
    descHi: 'सहयोगी प्रशासन एवं गुणवत्तापूर्ण शिक्षकों के संरक्षण में सुरक्षित परिसर।',
  },
  {
    id: 'frequent_monitoring',
    titleEn: 'Frequent monitoring of the teaching and learning process',
    titleHi: 'शिक्षण-अधिगम प्रक्रिया की नियमित निगरानी',
    descHi: 'निरंतर मूल्यांकन, फीडबैक एवं कमजोर विद्यार्थियों पर विशेष ध्यान।',
  },
];

export const SEA_EDUCATION_PRINCIPLES: SeaPrincipleItem[] = [
  {
    id: 'accessibility',
    titleEn: 'ACCESSIBILITY',
    titleHi: 'सुलभता (Accessibility)',
    descriptionEn:
      'Every child must have a school within the comfortable radius of their home with provision of a reliable transport network.',
    descriptionHi:
      'प्रत्येक बच्चे के घर से सहज दूरी पर विश्वसनीय परिवहन सुविधा के साथ गुणवत्तापूर्ण विद्यालय की उपलब्धता।',
  },
  {
    id: 'economy',
    titleEn: 'ECONOMY',
    titleHi: 'किफायती शिक्षा (Economy)',
    descriptionEn:
      'Every child has the right to affordable education. SURYA PUNJ EDUCATIONAL ACADEMY is known for its equitable policy on fee structuring.',
    descriptionHi:
      'प्रत्येक बच्चे को सुलभ व किफायती शिक्षा का अधिकार; न्यायसंगत शुल्क नीति हमारी पहचान है।',
  },
  {
    id: 'equality',
    titleEn: 'EQUALITY',
    titleHi: 'समानता (Equality)',
    descriptionEn:
      'Irrespective of gender or caste, economic status or religion - every child have the right to get education from good school. SURYA PUNJ EDUCATIONAL ACADEMY has set a benchmark in Fourteen years for others to follow and imbibe.',
    descriptionHi:
      'लिंग, जाति, धर्म या आर्थिक स्थिति से परे हर बच्चे को श्रेष्ठ विद्यालय में शिक्षा का समान अधिकार।',
  },
  {
    id: 'quality',
    titleEn: 'QUALITY',
    titleHi: 'गुणवत्ता (Quality)',
    descriptionEn:
      "Every child has the right to quality education on, as upheld by the Constitution of India and our Founder's Vision. The education, we impart at SURYA PUNJ EDUCATIONAL ACADEMY is a fine blend of child-centric pedagogy and the changing world requirements.",
    descriptionHi:
      'भारतीय संविधान एवं संस्थापक दृष्टिकोण के अनुरूप बाल-केंद्रित शिक्षण और आधुनिक आवश्यकताओं का उत्कृष्ट संगम।',
  },
  {
    id: 'safety',
    titleEn: 'SAFETY',
    titleHi: 'सुरक्षा (Safety)',
    descriptionEn:
      'We follow the strictest security protocol and safety drills to ensure that your child is nurtured in a safe school environment.',
    descriptionHi:
      'सख्त सुरक्षा प्रोटोकॉल और नियमित सेफ्टी ड्रिल्स के माध्यम से पूर्णतः सुरक्षित विद्यालयी वातावरण।',
  },
];

export const SEA_ACADEMIC_WINGS: SeaAcademicWing[] = [
  {
    id: 'pre_primary',
    badgeEn: 'Nursery, LSP, USP',
    badgeHi: 'नर्सरी, LSP, USP',
    titleEn: 'PRE-PRIMARY',
    titleHi: 'पूर्व-प्राथमिक (Pre-Primary)',
    taglineEn: 'FROM CRADLE TO CLASSROOM',
    taglineHi: 'बिना बोझ आनंदमय सीखने की शुरुआत',
    descriptionEn:
      "Following MPBSE guidelines and the National Curriculum Framework, our Pre-Primary wing follows 'LEARNING WITH FUN WITHOUT BURDEN' to nurture curiosity, motor skills, and joy.",
    descriptionHi:
      'MPBSE दिशानिर्देशों एवं राष्ट्रीय पाठ्यचर्या की रूपरेखा (NCF) के अनुरूप "बिना बोझ आनंदमय शिक्षण" पर आधारित खेल-खेल में प्रारंभिक विकास।',
    highlightsHi: ['Flowers Day व रचनात्मक उत्सव', 'खेल एवं संवादात्मक गतिविधियाँ', 'सुरक्षित व स्नेहिल कक्षा वातावरण'],
    highlightsEn: ['Flowers Day & creative celebrations', 'Play-based interactive learning', 'Safe, nurturing classrooms'],
    sourcePageRef: 'पुस्तिका पृष्ठ 16',
  },
  {
    id: 'primary',
    badgeEn: 'Classes I – V',
    badgeHi: 'कक्षा 1 से 5',
    titleEn: 'PRIMARY SCHOOL (I–V)',
    titleHi: 'प्राथमिक विद्यालय (कक्षा I–V)',
    taglineEn: 'THE FOUNDATION OF SUCCESS',
    taglineHi: 'सफलता की सुदृढ़ नींव',
    descriptionEn:
      'Strong academic fundamentals integrated with Rifle Shooting, Physical Education, Art & Craft, Music & Dance, Taekwondo, and all Indoor & Outdoor games.',
    descriptionHi:
      'मजबूत शैक्षणिक आधार के साथ राइफल शूटिंग, शारीरिक शिक्षा, आर्ट व क्राफ्ट, संगीत-नृत्य, ताइक्वांडो और इनडोर-आउटडोर खेलों का प्रशिक्षण।',
    highlightsHi: ['भाषा एवं गणित की सुदृढ़ नींव', 'ताइक्वांडो, संगीत, नृत्य व कला', 'खेलों में प्रारंभिक सहभागिता'],
    highlightsEn: ['Strong literacy & numeracy base', 'Taekwondo, Music, Dance & Art', 'Indoor & outdoor sports'],
    sourcePageRef: 'पुस्तिका पृष्ठ 18',
  },
  {
    id: 'middle',
    badgeEn: 'Classes VI – VIII',
    badgeHi: 'कक्षा 6 से 8',
    titleEn: 'MIDDLE SCHOOL (VI–VIII)',
    titleHi: 'माध्यमिक विद्यालय (कक्षा VI–VIII)',
    taglineEn: 'EXPLORATION & DISCOVERY',
    taglineHi: 'अन्वेषण एवं वैज्ञानिक दृष्टिकोण',
    descriptionEn:
      'Encouraging scientific temper, working science models, social awareness campaigns, and analytical thinking across all core subjects.',
    descriptionHi:
      'विज्ञान प्रदर्शनी मॉडल, सामाजिक जागरूकता अभियान, प्रयोगात्मक अध्ययन एवं तार्किक चिंतन का विकास।',
    highlightsHi: ['विज्ञान प्रदर्शनी (Dam & Eco Care मॉडल्स)', 'सामाजिक जागरूकता नुक्कड़ नाटक', 'पृथक विषय एवं कंप्यूटर लैब'],
    highlightsEn: ['Science Exhibitions (Working Models)', 'Social awareness skits', 'Dedicated subject & computer labs'],
    sourcePageRef: 'पुस्तिका पृष्ठ 20–21',
  },
  {
    id: 'senior',
    badgeEn: 'Classes IX – XII',
    badgeHi: 'कक्षा 9 से 12',
    titleEn: 'SENIOR SCHOOL (IX–XII)',
    titleHi: 'उच्चतर माध्यमिक विद्यालय (कक्षा IX–XII)',
    taglineEn: 'BRIDGE TO THE WORLD',
    taglineHi: 'उत्कृष्ट बोर्ड परिणाम एवं करियर निर्माण',
    descriptionEn:
      'Focused MP Board (MPBSE) preparation, remedial classes, specialized labs, ISRO/STEM projects, NCC, and holistic readiness for higher education and global citizenship.',
    descriptionHi:
      'बोर्ड कक्षाओं (10वीं व 12वीं) पर विशेष ध्यान, रेमेडियल कक्षाएँ, आधुनिक प्रयोगशालाएँ, NCC और प्रतियोगी व उच्च शिक्षा हेतु मार्गदर्शन।',
    highlightsHi: ['प्रतिवर्ष उत्कृष्ट एवं शत-प्रतिशत बोर्ड परिणाम', 'जिला व विद्यालय मेरिट प्रदर्शन', 'करियर व उच्च शिक्षा मार्गदर्शन'],
    highlightsEn: ['Consistent board excellence', 'District & school merit toppers', 'Higher-education & career readiness'],
    sourcePageRef: 'पुस्तिका पृष्ठ 22–23',
  },
];

export const SEA_SPECIAL_FACILITIES = [
  {
    id: 'rifle_range',
    titleHi: 'जिले का एकमात्र सर्वसुविधायुक्त रायफल शूटिंग रेंज',
    titleEn: 'Only fully equipped Rifle Shooting Range in the district',
    needsConfirmation: false,
  },
  {
    id: 'ncc_36',
    titleHi: 'NCC 36 बटालियन खंडवा से सम्बद्धता',
    titleEn: 'Affiliation with NCC 36 Battalion Khandwa',
    needsConfirmation: false,
  },
  {
    id: 'music_dance',
    titleHi: 'संगीत एवं डांस की विशेष नियमित कक्षाएँ',
    titleEn: 'Dedicated regular Music & Dance classes',
    needsConfirmation: false,
  },
  {
    id: 'sports_selection',
    titleHi:
      'विशाल खेल मैदान के साथ समस्त प्रकार के खेलों के विशेष प्रशिक्षण द्वारा जिला, संभाग, राज्य एवं राष्ट्रीय स्तर की प्रतियोगिताओं में सहभागिता/चयन',
    titleEn:
      'Expansive playground & specialized coaching leading to District, Division, State & National level participation/selection',
    needsConfirmation: true,
    note: 'मूल पुस्तिका पृष्ठ 29 में "चेंब" शब्द मुद्रित है — "चयन" होने की पुष्टि अपेक्षित।',
  },
  {
    id: 'art_craft',
    titleHi: 'आर्ट & क्राफ्ट की विशेष कक्षाएँ',
    titleEn: 'Specialized Art & Craft classes',
    needsConfirmation: false,
  },
];

export const SEA_ACADEMIC_FEATURES_HI: string[] = [
  'अनुभवी, उच्च शिक्षित व समर्पित स्टॉफ',
  'कमजोर विद्यार्थियों के लिए विशेष रेमेडियल कक्षाएँ',
  'अत्याधुनिक सर्वसुविधायुक्त कम्प्यूटर लैब',
  'सभी विषयों के पृथक लैब',
  'प्रतिवर्ष शैक्षणिक भ्रमण',
  'सांस्कृतिक गतिविधियाँ',
  'वार्षिक खेल महोत्सव का आयोजन',
  'बालिकाओं को आत्मरक्षा हेतु विशेष प्रशिक्षण',
  'शूटिंग, ताईक्वान्डो, गोला फेंक, भाला फेंक आदि खेलों का विशेष प्रशिक्षण',
  'शारीरिक व बौद्धिक खेलों का प्रशिक्षण',
  'खेल गतिविधियों में राज्य व राष्ट्रीय स्तर पर चयन',
  'प्रतिवर्ष 100% परीक्षा परिणाम',
  'बोर्ड कक्षाओं पर विशेष ध्यान',
  'नैतिक व व्यवहारिक शिक्षा का समावेश',
  'पूर्णतः सुरक्षित एवं प्राकृतिक वातावरण',
  'योग एवं मेडिटेशन के विशेष सत्र',
];

export const SEA_BOARD_RESULTS_2023: SeaBoardResultYear = {
  year: '2023',
  introHi:
    'सूर्यपुंज एजुकेशनल एकेडमी की बोर्ड कक्षाओं का परीक्षा परिणाम प्रतिवर्ष उत्कृष्ट रहता है। वर्ष 2023 के परिणाम में कक्षा 12वीं की छात्रा कु. पार्थिका विनोद महाजन ने 94.2% अंक प्राप्त कर सम्पूर्ण बुरहानपुर जिले में प्रथम स्थान प्राप्त किया।',
  introEn:
    'Surya Punj Educational Academy consistently achieves outstanding board results. In the 2023 board examinations, Class 12 student Ku. Parthika Vinod Mahajan secured 94.2% to rank 1st across Burhanpur district.',
  class12: [
    {
      id: 'c12_1',
      rank: 1,
      nameHi: 'पार्थिका विनोद महाजन',
      nameEn: 'Parthika Vinod Mahajan',
      percentage: '94.2%',
      distinctionHi: 'बुरहानपुर जिले में प्रथम (1st)',
      distinctionEn: '1st in Burhanpur District',
    },
    { id: 'c12_2', rank: 2, nameHi: 'प्रांजल महाजन', nameEn: 'Pranjal Mahajan', percentage: '88.6%' },
    { id: 'c12_3', rank: 3, nameHi: 'सौरव चौधरी', nameEn: 'Sourabh Choudhary', percentage: '84.0%' },
    { id: 'c12_4', rank: 4, nameHi: 'दुर्गेश पाटील', nameEn: 'Durgesh Patil', percentage: '81.4%' },
    { id: 'c12_5', rank: 5, nameHi: 'प्राची चौधरी', nameEn: 'Prachi Choudhary', percentage: '78.2%' },
    { id: 'c12_6', rank: 6, nameHi: 'तेजल पाटील', nameEn: 'Tejal Patil', percentage: '76.2%' },
  ],
  class10: [
    {
      id: 'c10_1',
      rank: 1,
      nameHi: 'ध्रुव प्रमोद हिसल',
      nameEn: 'Dhruv Pramod Hisal',
      percentage: '91.0%',
      distinctionHi: 'विद्यालय में प्रथम (1st)',
      distinctionEn: '1st in School',
    },
    { id: 'c10_2', rank: 2, nameHi: 'रुचिता बारी', nameEn: 'Ruchita Bari', percentage: '86.6%' },
    { id: 'c10_3', rank: 3, nameHi: 'तनुश्री मोतेकर', nameEn: 'Tanushree Motekar', percentage: '84.0%' },
    { id: 'c10_4', rank: 4, nameHi: 'आर्यन चांदोड़े', nameEn: 'Aryan Chandode', percentage: '82.4%' },
    { id: 'c10_5', rank: 5, nameHi: 'राजेश्वरी कोल्हे', nameEn: 'Rajeshwari Kolhe', percentage: '82.0%' },
    { id: 'c10_6', rank: 6, nameHi: 'सादीया शाह', nameEn: 'Sadiya Shah', percentage: '81.6%' },
    { id: 'c10_7', rank: 7, nameHi: 'चेतना महाजन', nameEn: 'Chetna Mahajan', percentage: '80.2%' },
    { id: 'c10_8', rank: 8, nameHi: 'पुजा शिंपी', nameEn: 'Pooja Shimpi', percentage: '79.6%' },
    { id: 'c10_9', rank: 9, nameHi: 'सिद्धेश जाधव', nameEn: 'Siddhesh Jadhav', percentage: '77.4%' },
    { id: 'c10_10', rank: 10, nameHi: 'वेदांत पाटील', nameEn: 'Vedant Patil', percentage: '76.6%' },
    { id: 'c10_11', rank: 11, nameHi: 'हेमंत महाजन', nameEn: 'Hemant Mahajan', percentage: '76.0%' },
  ],
};

export const SEA_PRESS_CLIPPINGS: SeaPressClipping[] = [
  {
    id: 'clip_polythene',
    outletHi: 'पत्रिका',
    dateText: '07 अक्टूबर 2019',
    headlineHi: 'सांस्कृतिक कार्यक्रम से बताए पॉलीथिन के दुष्प्रभाव',
    summaryHi:
      'नवरात्र दुर्गा पूजन व कन्या पूजन के साथ विद्यार्थियों द्वारा पॉलीथिन मुक्त पर्यावरण का संदेश।',
    sourcePageRef: 'पुस्तिका पृष्ठ 30',
  },
  {
    id: 'clip_mahapurush',
    outletHi: 'पत्रिका',
    dateText: '17 अक्टूबर 2019',
    headlineHi: 'बच्चों ने महापुरुष एवं वीर क्रांतिकारियों का धारण किया रूप',
    summaryHi:
      'सांस्कृतिक वेशभूषा एवं देशभक्ति प्रस्तुति में विद्यार्थियों की उत्साहपूर्ण सहभागिता; प्राचार्य अभिजीत गोरे उपस्थित।',
    sourcePageRef: 'पुस्तिका पृष्ठ 31',
  },
  {
    id: 'clip_annual_awards',
    outletHi: 'पत्रिका न्यूज़ नेटवर्क',
    dateText: 'दिनांक पुष्टि प्रतीक्षित',
    headlineHi: 'वार्षिक पुरस्कार वितरण समारोह — सांसद ने विद्यार्थियों को शील्ड और प्रमाण पत्र देकर किया सम्मानित',
    summaryHi:
      'मुख्य अतिथि सांसद स्व. नंदकुमारसिंह चौहान व विधायक ठा. सुरेंद्रसिंह की उपस्थिति में 286 ट्रॉफी, 65 स्वर्ण, 52 रजत व 62 कांस्य पदक प्रदान।',
    sourcePageRef: 'पुस्तिका पृष्ठ 31',
    needsConfirmation: true,
  },
  {
    id: 'clip_ganesh',
    outletHi: 'पत्रिका न्यूज़ नेटवर्क',
    dateText: 'दिनांक पुष्टि प्रतीक्षित',
    headlineHi: 'पर्यावरण संरक्षण संदेश के साथ की गणेश प्रतिमा का विसर्जन',
    summaryHi: 'अनंत चतुर्दशी पर गोबर व मिट्टी से निर्मित गणपति प्रतिमा का विद्यालय कुंड में विसर्जन।',
    sourcePageRef: 'पुस्तिका पृष्ठ 30',
    needsConfirmation: true,
  },
  {
    id: 'clip_science_day',
    outletHi: 'प्रकाशन पुष्टि प्रतीक्षित',
    dateText: 'दिनांक पुष्टि प्रतीक्षित',
    headlineHi: 'सूर्यपुंज एकेडमी में मनाया विज्ञान दिवस',
    summaryHi: 'राष्ट्रीय विज्ञान दिवस पर ISRO व कार्यशील विज्ञान मॉडलों की प्रदर्शनी।',
    sourcePageRef: 'पुस्तिका पृष्ठ 31',
    needsConfirmation: true,
  },
  {
    id: 'clip_diwali',
    outletHi: 'शाहपुर @ पत्रिका',
    dateText: 'दिनांक पुष्टि प्रतीक्षित',
    headlineHi: 'झांकियां बनाकर विद्यार्थियों को समझाया दीपावली का महत्व',
    summaryHi: 'प्रदूषण-मुक्त दीपावली मनाने का संकल्प एवं सांस्कृतिक झांकियों की प्रस्तुति।',
    sourcePageRef: 'पुस्तिका पृष्ठ 31',
    needsConfirmation: true,
  },
  {
    id: 'clip_food_carnival',
    outletHi: 'पब्लिक लुक',
    dateText: '2021 (सटीक तिथि प्रतीक्षित)',
    headlineHi: 'शाहपुर की सूर्य पुंज एजुकेशन एकेडमी में फूड कार्निवल 2021 का आयोजन',
    summaryHi: 'विद्यार्थियों की रचनात्मकता व पाक-कला कौशल का प्रदर्शन।',
    sourcePageRef: 'पुस्तिका पृष्ठ 30',
    needsConfirmation: true,
  },
  {
    id: 'clip_child_safety',
    outletHi: 'प्रकाशन पुष्टि प्रतीक्षित',
    dateText: 'दिनांक पुष्टि प्रतीक्षित',
    headlineHi: 'वीडियो दिखाकर बच्चों को किया जागरूक',
    summaryHi: 'बाल कल्याण व सुरक्षा सप्ताह के अंतर्गत कक्षा 6वीं से 8वीं के विद्यार्थियों हेतु जागरूकता सत्र।',
    sourcePageRef: 'पुस्तिका पृष्ठ 30',
    needsConfirmation: true,
  },
  {
    id: 'clip_shivaji',
    outletHi: 'प्रकाशन पुष्टि प्रतीक्षित',
    dateText: 'दिनांक पुष्टि प्रतीक्षित',
    headlineHi: 'महाराज के राज्याभिषेक की झांकी ने लुभाया',
    summaryHi: 'छत्रपति शिवाजी महाराज जयंती पर ऐतिहासिक राज्याभिषेक झांकी का मंचन।',
    sourcePageRef: 'पुस्तिका पृष्ठ 31',
    needsConfirmation: true,
  },
];

export const SEA_CONTACT_INFO = {
  sanskritMotto: 'सा विद्या या विमुक्तये',
  englishMotto: 'MODERN EDUCATION WITH CULTURE.',
  addressEn: 'SAWTAMALI WARD, WARD NO. 9, SHAHPUR, DIST.-BURHANPUR (M.P.)',
  addressHi: 'सावतामाली वार्ड, वार्ड क्र. 9, शाहपुर, जिला बुरहानपुर (म.प्र.)',
  email: 'suryapunj.official@gmail.com',
  phones: ['9300142171', '7225911313'],
  milestoneBadge: '15 Years of Excellence (2009–2023)',
};

export function createInitialSeaBundle(): SeaDocumentBundle {
  const sections: Record<SeaSectionId, SeaSectionRecord> = {
    sea_hero: {
      id: 'sea_hero',
      order: 1,
      visible: true,
      titleHi: 'सूर्यपुंज एजुकेशनल एकेडमी, शाहपुर',
      titleEn: 'SURYA PUNJ EDUCATIONAL ACADEMY, Shahpur',
      subtitleHi: '॥ अवधूत चिंतन गुरुदेव दत्त ॥ • सा विद्या या विमुक्तये',
      subtitleEn: 'MODERN EDUCATION WITH CULTURE • MP Board (Nursery to Class 12th)',
      bodyHi:
        'सावतामाली वार्ड, शाहपुर में स्थित संस्कारयुक्त आधुनिक विद्यालयी शिक्षा का अग्रणी केंद्र — जहाँ शैक्षणिक उत्कृष्टता, अनुशासन, राइफल शूटिंग, NCC और भारतीय जीवन मूल्यों का संगम है।',
      bodyEn:
        'A premier K-12 MP Board institution in Shahpur, Burhanpur blending academic excellence, discipline, Rifle Shooting, NCC, and timeless Indian cultural values.',
      sourcePageRef: 'पुस्तिका पृष्ठ 1, 13, 26, 32',
      media: [],
    },
    sea_pitrupurush: {
      id: 'sea_pitrupurush',
      order: 2,
      visible: true,
      titleHi: 'संस्था के पितृपुरुष, आदर्श एवं प्रेरणास्त्रोत',
      titleEn: 'Patrons, Ideal & Guiding Spirits',
      subtitleHi: 'जिनके आदर्शों एवं आशीर्वाद से विद्यालय निरंतर प्रगति पथ पर अग्रसर है',
      subtitleEn: 'Whose ideals and blessings guide our educational mission',
      bodyHi:
        'आदर्श स्व. शिवकुमार सिंह चौहान, प्रेरणास्त्रोत स्व. सूर्यकांत सिंह चौहान एवं मार्गदर्शक स्व. नंदकुमार सिंह चौहान के पावन स्मरण में समर्पित।',
      bodyEn:
        'Dedicated to the inspiring legacy of Late Shivkumar Singh Chouhan, Late Suryakant Singh Chouhan, and Late Nandkumar Singh Chouhan.',
      sourcePageRef: 'पुस्तिका पृष्ठ 1–2',
      media: [],
    },
    sea_guru_ashirvachan: {
      id: 'sea_guru_ashirvachan',
      order: 3,
      visible: true,
      titleHi: 'गुरु आशीर्वचन || श्रीराम प्रसन्न ||',
      titleEn: 'Guru Ashirvachan (Sacred Blessings)',
      subtitleHi:
        'उद्यमेन हि सिध्यन्ति कार्याणि न मनोरथैः। न हि सुप्तस्य सिंहस्य प्रविशन्ति मुखे मृगाः।।',
      subtitleEn: 'Shri Ajit Dada Tukdev — President, Ved Vasudev Pratishthan',
      bodyHi:
        'परमपूज्य श्रीमद् वासुदेवानंद सरस्वती स्वामी महाराजजी की प्रेरणा तथा वेद वासुदेव प्रतिष्ठान के अध्यक्ष श्री अजित दादा तुकदेव जी का पावन आशीर्वाद। ("शुभं भवतु")',
      bodyEn:
        'Sacred blessings from Shri Ajit Dada Tukdev (President, Ved Vasudev Pratishthan) celebrating dedication, perseverance, and service-driven education.',
      sourcePageRef: 'पुस्तिका पृष्ठ 3–4',
      needsConfirmation: true,
      confirmationNote: 'पृष्ठ 3 के तीन हस्तलिखित पत्रों का पूर्ण पाठ उच्च-रिज़ॉल्यूशन JPG के बाद जोड़ा जाएगा।',
      media: [],
    },
    sea_welcome_values: {
      id: 'sea_welcome_values',
      order: 4,
      visible: true,
      titleHi: 'स्वागत संदेश एवं मूलभूत जीवन मूल्य',
      titleEn: 'SEA Welcome Message & Our Values',
      subtitleHi: 'चरित्र निर्माण एवं सर्वांगीण विकास के 12 आधारभूत गुण',
      subtitleEn: '12 Core Values & Attributes',
      bodyHi:
        'शिक्षा प्रगति का आधार है। सूर्यपुंज एजुकेशनल एकेडमी, शाहपुर में हमारा उद्देश्य सीखने के प्रति उत्साह जगाना और चरित्र व बौद्धिक विकास करने वाली गुणवत्तापूर्ण शिक्षा प्रदान करना है। सुरक्षित, सुंदर एवं विद्यार्थी-अनुकूल वातावरण तथा आधुनिक शैक्षणिक व खेल सुविधाओं के साथ हम विद्यार्थियों के सर्वांगीण विकास के लिए प्रतिबद्ध हैं।',
      bodyEn:
        'Education is the promise of progress, in every society, in every family, naturally all human beings desire to know and also know that only educated people are free. In the educational environment of Surya Punj Educational Academy, Shahpur we aim to inculcate a passion for learning. Nestled amidst a student friendly, beautiful and safe environment and equipped with state-of-the-art educational and sports facilities, our excellent school provides a conducive environment for the holistic development of the students.',
      sourcePageRef: 'पुस्तिका पृष्ठ 5',
      media: [],
    },
    sea_vision_mission: {
      id: 'sea_vision_mission',
      order: 5,
      visible: true,
      titleHi: 'हमारा विज़न, मिशन एवं ध्येय वाक्य',
      titleEn: 'Our Vision, Mission & Motto',
      subtitleHi: 'ध्येय वाक्य: MODERN EDUCATION WITH CULTURE.',
      subtitleEn: 'Motto: MODERN EDUCATION WITH CULTURE.',
      bodyHi:
        'विज़न: भारतीय मन, भारतीय हृदय और भारतीय आत्मा के साथ विश्व-स्तरीय शैक्षणिक अनुभव प्रदान करना, जो बच्चों को 21वीं सदी की चुनौतियों के लिए आत्मविश्वास व चरित्र बल से तैयार करे।\n\nमिशन: ऐसा शिक्षण वातावरण देना जो बच्चों को अपनी सर्वश्रेष्ठ क्षमता प्रकट करने के लिए प्रेरित करे और आनंदमय शिक्षण, शाश्वत मूल्यों व विविधता के उत्सव द्वारा उनका सर्वांगीण विकास करे।',
      bodyEn:
        "Our Vision: At SURYA PUNJ EDUCATIONAL ACADEMY, we recognize the imperative of imparting an educational experience that is world-class in every aspect and which prepares children for global citizenship. We are a school with an Indian mind, an Indian heart and an Indian soul, a school that celebrates the culture of excellence and is an embodiment of values.\n\nOur Mission: The School's mission is to provide a learning environment that encourages children to bring out the best in themselves and enables their all-round development through the joy of learning, enduring values and the celebration of diversity.",
      sourcePageRef: 'पुस्तिका पृष्ठ 6',
      media: [],
    },
    sea_leadership: {
      id: 'sea_leadership',
      order: 6,
      visible: true,
      titleHi: 'नेतृत्व संदेश (Leadership Messages)',
      titleEn: 'Messages from School Leadership',
      subtitleHi: 'संस्थापक-अध्यक्ष, सचिव, निदेशक एवं प्राचार्य के विचार',
      subtitleEn: 'Founder-President, Secretary, Director & Principal',
      bodyHi:
        'अनुभवी एवं दूरदर्शी नेतृत्व के मार्गदर्शन में सूर्यपुंज एजुकेशनल एकेडमी शैक्षणिक, सांस्कृतिक और खेल जगत में निरंतर नए कीर्तिमान स्थापित कर रही है।',
      bodyEn:
        'Guided by visionary leadership committed to holistic student growth, discipline, and academic excellence.',
      sourcePageRef: 'पुस्तिका पृष्ठ 7–9',
      media: [],
    },
    sea_four_pillars: {
      id: 'sea_four_pillars',
      order: 7,
      visible: true,
      titleHi: 'सफलता के चार स्तंभ',
      titleEn: 'Our Four Pillars of Success',
      subtitleHi: 'उत्कृष्ट शिक्षक • नवाचारपूर्ण शिक्षण • आधुनिक बुनियादी ढाँचा • सहयोगी अभिभावक',
      subtitleEn: 'Excellent Teachers • Innovative Teaching • Advance Infrastructure • Supportive Parents',
      bodyHi:
        'इन चार मजबूत स्तंभों के समन्वय से प्रत्येक विद्यार्थी को सुरक्षित, प्रेरक और परिणामोन्मुख शिक्षा प्राप्त होती है।',
      bodyEn:
        'Four foundational pillars driving consistent student growth and academic excellence.',
      sourcePageRef: 'पुस्तिका पृष्ठ 9',
      media: [],
    },
    sea_curriculum: {
      id: 'sea_curriculum',
      order: 8,
      visible: true,
      titleHi: 'पाठ्यक्रम मॉडल एवं समग्र विकास',
      titleEn: 'Curriculum Model & Holistic Development',
      subtitleHi: 'सृजनात्मकता, सहकार्य, नेतृत्व, वैश्विक नागरिकता और जीवनपर्यंत सीखना',
      subtitleEn: 'Creativity, Collaboration, Leadership, Global Citizenship & Life-Long Learning',
      bodyHi:
        'हमारा पाठ्यक्रम मॉडल विद्यार्थियों के शारीरिक, भावनात्मक, बौद्धिक, रचनात्मक, आध्यात्मिक और सामाजिक कल्याण के साथ-साथ वक्तृत्व (Oratory) एवं प्रयोगात्मक कौशल पर केंद्रित है।',
      bodyEn:
        'The SURYA PUNJ EDUCATIONAL ACADEMY Curriculum Model integrates creativity and innovation, collaboration, leadership, global citizenship, and life-long learning alongside physical, emotional, intellectual, spiritual, and social well-being.',
      sourcePageRef: 'पुस्तिका पृष्ठ 10',
      media: [],
    },
    sea_distinctive: {
      id: 'sea_distinctive',
      order: 9,
      visible: true,
      titleHi: 'विद्यालय की विशिष्ट पहचान',
      titleEn: 'What Makes Surya Punj Truly Distinctive?',
      subtitleHi: 'गुणवत्ता नीति, स्वच्छ परिसर और सतत निगरानी',
      subtitleEn: 'Quality Policy, Clean Campus & Frequent Monitoring',
      bodyHi:
        'बुरहानपुर क्षेत्र के अग्रणी विद्यालयों में से एक — जहाँ स्वच्छ व सुरक्षित परिसर, उच्च शैक्षणिक मानक और शिक्षण प्रक्रिया की नियमित निगरानी सुनिश्चित की जाती है।',
      bodyEn:
        'Recognized among leading schools in Burhanpur for quality planning, high standards, clean & safe campus, and continuous academic monitoring.',
      sourcePageRef: 'पुस्तिका पृष्ठ 11–12',
      media: [],
    },
    sea_principles: {
      id: 'sea_principles',
      order: 10,
      visible: true,
      titleHi: 'पाँच आधारभूत शिक्षा सिद्धांत',
      titleEn: 'Five Guiding Educational Principles',
      subtitleHi: 'Accessibility • Economy • Equality • Quality • Safety',
      subtitleEn: 'Accessibility • Economy • Equality • Quality • Safety',
      bodyHi:
        'सुलभ परिवहन, न्यायसंगत शुल्क नीति, भेदभाव-रहित समान अवसर, बाल-केंद्रित गुणवत्ता और कठोर सुरक्षा प्रोटोकॉल हमारे विद्यालय की आधारशिला हैं।',
      bodyEn:
        'Five core commitments upholding accessible, affordable, equal, high-quality, and safe education for every child.',
      sourcePageRef: 'पुस्तिका पृष्ठ 14–15',
      media: [],
    },
    sea_academic_wings: {
      id: 'sea_academic_wings',
      order: 11,
      visible: true,
      titleHi: 'शैक्षणिक प्रभाग (Pre-Primary से कक्षा 12वीं तक)',
      titleEn: 'Academic Wings (Pre-Primary to Senior School)',
      subtitleHi: 'MPBSE एवं राष्ट्रीय पाठ्यचर्या दिशानिर्देशों पर आधारित चरणबद्ध शिक्षा',
      subtitleEn: 'Structured K–12 Learning aligned with MPBSE & NCF',
      bodyHi:
        'नर्सरी, LSP, USP से लेकर कक्षा 12वीं तक प्रत्येक आयु वर्ग के अनुकूल शिक्षण पद्धति, प्रयोगशालाएँ और बोर्ड परीक्षा तैयारी।',
      bodyEn:
        'Age-appropriate learning journeys from Nursery (LSP, USP) through Primary, Middle, and Senior Secondary (IX–XII).',
      sourcePageRef: 'पुस्तिका पृष्ठ 16, 18, 20, 22',
      media: [],
    },
    sea_facilities_features: {
      id: 'sea_facilities_features',
      order: 12,
      visible: true,
      titleHi: 'विशेष सुविधाएँ एवं एकेडमिक विशेषताएँ',
      titleEn: 'Special Facilities & Academic Highlights',
      subtitleHi: '5 विशेष सुविधाएँ एवं 16 प्रमुख शैक्षणिक विशेषताएँ',
      subtitleEn: '5 Special Facilities & 16 Academic Highlights',
      bodyHi:
        'सर्वसुविधायुक्त राइफल शूटिंग रेंज, NCC 36 बटालियन खंडवा संबद्धता, संगीत-नृत्य, कंप्यूटर व पृथक विषय लैब, रेमेडियल कक्षाएँ और योग-मेडिटेशन सत्र।',
      bodyEn:
        'Equipped with district-leading Rifle Shooting Range, NCC 36 Battalion Khandwa affiliation, labs, remedial support, and holistic sports coaching.',
      sourcePageRef: 'पुस्तिका पृष्ठ 29',
      media: [],
    },
    sea_sports_ncc_shooting: {
      id: 'sea_sports_ncc_shooting',
      order: 13,
      visible: true,
      titleHi: 'राइफल शूटिंग रेंज, NCC एवं खेल अकादमी',
      titleEn: 'Rifle Shooting Range, NCC & Sports Academy',
      subtitleHi: 'स्वतंत्रता सेनानी स्व. उमरावसिंह पटेल रायफल शूटिंग क्लब एवं NCC 36 बटालियन खंडवा',
      subtitleEn: 'District Rifle Shooting Range, NCC 36 Battalion Khandwa & State/National Sports',
      bodyHi:
        'जिले के एकमात्र सर्वसुविधायुक्त राइफल शूटिंग रेंज, तीरंदाजी, ताइक्वांडो, कबड्डी, खो-खो, गोला-भाला फेंक और NCC कैडेट प्रशिक्षण के माध्यम से विद्यार्थियों को अनुशासन और राष्ट्रीय स्तर की प्रतियोगिताओं के लिए तैयार किया जाता है।',
      bodyEn:
        'Dedicated indoor/outdoor Rifle Shooting coaching, NCC 36 Battalion Khandwa cadets, Taekwondo, Archery, Kabaddi, Kho-Kho, and athletics.',
      sourcePageRef: 'पुस्तिका पृष्ठ 25–26, 29',
      media: [],
    },
    sea_board_results: {
      id: 'sea_board_results',
      order: 14,
      visible: true,
      titleHi: 'उत्कृष्ट बोर्ड परीक्षा परिणाम (वर्ष 2023)',
      titleEn: 'Outstanding Board Results (2023)',
      subtitleHi: 'कक्षा 12वीं जिला प्रथम (94.2%) एवं कक्षा 10वीं विद्यालय प्रथम (91.0%)',
      subtitleEn: 'Class 12th District Topper (94.2%) & Class 10th School Topper (91.0%)',
      bodyHi: SEA_BOARD_RESULTS_2023.introHi,
      bodyEn: SEA_BOARD_RESULTS_2023.introEn,
      sourcePageRef: 'पुस्तिका पृष्ठ 28',
      media: [],
    },
    sea_science_activities: {
      id: 'sea_science_activities',
      order: 15,
      visible: true,
      titleHi: 'विज्ञान प्रदर्शनी एवं सह-शैक्षणिक गतिविधियाँ',
      titleEn: 'Science Exhibitions & Co-Curricular Activities',
      subtitleHi: 'राष्ट्रीय विज्ञान दिवस, ISRO/डैम मॉडल्स, वृक्षारोपण व सांस्कृतिक उत्सव',
      subtitleEn: 'National Science Day, Working STEM Models, Plantation & Cultural Fest',
      bodyHi:
        'विद्यार्थियों में वैज्ञानिक नवाचार एवं सामाजिक चेतना विकसित करने हेतु विज्ञान प्रदर्शनी, आज़ादी का अमृत महोत्सव, तिरंगा रैली, वृक्षारोपण और जागरूकता कार्यक्रम नियमित रूप से आयोजित होते हैं।',
      bodyEn:
        'Hands-on STEM models, National Science Day celebrations, plantation drives, and cultural/patriotic programmes.',
      sourcePageRef: 'पुस्तिका पृष्ठ 17, 19, 21, 23, 24, 27',
      media: [],
    },
    sea_media_coverage: {
      id: 'sea_media_coverage',
      order: 16,
      visible: true,
      titleHi: 'मीडिया कवरेज एवं समाचार',
      titleEn: 'Media Coverage & Press Clippings',
      subtitleHi: 'प्रमुख समाचार पत्रों में प्रकाशित विद्यालय की उपलब्धियाँ व कार्यक्रम',
      subtitleEn: 'Press Highlights of School Achievements & Events',
      bodyHi:
        'पुरस्कार वितरण समारोह, विज्ञान दिवस, पर्यावरण-अनुकूल गणेश विसर्जन और सांस्कृतिक अभियानों का मीडिया कवरेज।',
      bodyEn:
        'Featured press coverage of annual awards, science day, eco-friendly initiatives, and cultural events.',
      sourcePageRef: 'पुस्तिका पृष्ठ 30–31',
      needsConfirmation: true,
      confirmationNote: 'कुछ समाचार कतरनों की दिनांक व प्रकाशन नाम उच्च-रिज़ॉल्यूशन JPG के बाद अद्यतन किए जाएंगे।',
      media: [],
    },
    sea_notices_enquiry: {
      id: 'sea_notices_enquiry',
      order: 17,
      visible: true,
      titleHi: 'सूचना पट्ट एवं प्रवेश पूछताछ',
      titleEn: 'Notices & Admission Enquiry',
      subtitleHi: 'सूर्यपुंज एजुकेशनल एकेडमी की आधिकारिक सूचनाएँ एवं संपर्क पोर्टल',
      subtitleEn: 'Official SEA Notices & Admission Enquiry Desk',
      bodyHi:
        'विद्यालय की नवीनतम सूचनाओं, प्रवेश पूछताछ और स्टाफ/अभिभावक कार्यक्षेत्र के लिए नीचे दिए गए मॉड्यूल का उपयोग करें।',
      bodyEn:
        'Access official SEA notices and admission enquiry details below.',
      sourcePageRef: 'मौजूदा seaNotices / seaEnquiries मॉड्यूल',
      media: [],
    },
    sea_contact: {
      id: 'sea_contact',
      order: 18,
      visible: true,
      titleHi: 'संपर्क, पता एवं सोशल मीडिया',
      titleEn: 'Contact, Address & Social Connect',
      subtitleHi: 'सावतामाली वार्ड, वार्ड क्र. 9, शाहपुर, जिला बुरहानपुर (म.प्र.)',
      subtitleEn: 'Sawtamali Ward, Ward No. 9, Shahpur, Dist. Burhanpur (M.P.)',
      bodyHi:
        'प्रवेश व सामान्य जानकारी हेतु विद्यालय कार्यालय समय में संपर्क करें। ईमेल: suryapunj.official@gmail.com | फोन: 9300142171, 7225911313',
      bodyEn:
        'Reach out to our school office for admissions and general enquiries. Email: suryapunj.official@gmail.com | Phone: 9300142171, 7225911313',
      sourcePageRef: 'पुस्तिका पृष्ठ 32',
      needsConfirmation: true,
      confirmationNote: 'Facebook, YouTube व WhatsApp के आधिकारिक लिंक/हैंडल पुष्टि के उपरांत सक्रिय किए जाएंगे।',
      media: [],
    },
  };

  return {
    meta: {
      projectId: 'sea',
      version: 1,
      hasUnpublishedChanges: false,
    },
    sections,
  };
}
