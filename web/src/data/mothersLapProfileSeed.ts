import type {
  MothersLapActivityCategory,
  MothersLapCurriculumAttribute,
  MothersLapDocumentBundle,
  MothersLapKindergartenPillar,
  MothersLapLeadershipMessage,
  MothersLapSectionId,
  MothersLapSectionRecord,
} from '../types/mothersLapCms';

export const MOTHERS_LAP_SECTION_ORDER: MothersLapSectionId[] = [
  'ml_hero',
  'ml_welcome',
  'ml_heritage_strip',
  'ml_leadership',
  'ml_vision_mission',
  'ml_distinctive',
  'ml_curriculum_model',
  'ml_kindergarten_policy',
  'ml_holistic_development',
  'ml_infrastructure',
  'ml_activities_gallery',
  'ml_notices_enquiry',
  'ml_contact',
];

export const MOTHERS_LAP_VALUES = [
  { id: 'cleanliness', labelEn: 'Cleanliness', labelHi: 'स्वच्छता' },
  { id: 'compassion', labelEn: 'Compassion', labelHi: 'करुणा' },
  { id: 'commitment', labelEn: 'Commitment', labelHi: 'प्रतिबद्धता' },
  { id: 'determination', labelEn: 'Determination', labelHi: 'दृढ़ संकल्प' },
  { id: 'teamwork', labelEn: 'Teamwork', labelHi: 'टीम वर्क' },
  { id: 'trust', labelEn: 'Trust', labelHi: 'विश्वास' },
  { id: 'honesty', labelEn: 'Honesty', labelHi: 'ईमानदारी' },
  { id: 'integrity', labelEn: 'Integrity', labelHi: 'सत्यनिष्ठा' },
  { id: 'perseverance', labelEn: 'Perseverance', labelHi: 'लगन' },
  { id: 'respect', labelEn: 'Respect', labelHi: 'सम्मान' },
  { id: 'responsibility', labelEn: 'Responsibility', labelHi: 'उत्तरदायित्व' },
  { id: 'self_discipline', labelEn: 'Self-Discipline', labelHi: 'आत्म-अनुशासन' },
];

export const MOTHERS_LAP_LEADERSHIP: MothersLapLeadershipMessage[] = [
  {
    id: 'founder',
    nameHi: 'श्री महेश सिंह सूर्यकांत सिंह चौहान',
    nameEn: 'Mr. Mahesh Singh Suryakant Singh Chouhan',
    designationHi: 'संस्थापक एवं अध्यक्ष',
    designationEn: 'Founder – President',
    accentColor: 'from-amber-500 to-orange-500',
    messageEn:
      "Mother's Lap International School, living up to its name since 6 years in the field of education, always aims at providing the best quality education with more excellence along with an environment. We are committed to create benchmarks of excellence and provide a progressive education system. We want to develop a future generation that takes pride in our heritage and culture, and also becomes outstanding professionals and achievers. With the objective of providing talent to our students we have established Mother's Lap International School by Jayatu Surya Punj Jan Kalyan Bahu Ayami Sanstha which provides a free environment to young children in which they can grow according to their potential, learn and can practice, imbibe cultural altruism in them.",
    messageHi:
      'जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था द्वारा स्थापित मदर्स लैप इंटरनेशनल स्कूल का उद्देश्य नन्हे बच्चों को ऐसा स्वतंत्र, सुरक्षित और संस्कारयुक्त वातावरण देना है जहाँ वे अपनी अंतर्निहित प्रतिभा के अनुसार आगे बढ़ सकें और भारतीय संस्कृति व मूल्यों पर गर्व करने वाले श्रेष्ठ नागरिक बनें।',
    sourcePageRef: 'पुस्तिका पृष्ठ 7',
  },
  {
    id: 'secretary',
    nameHi: 'श्रीमती विजया सिंह चौहान रघुवंशी',
    nameEn: 'Mrs. Vijaya Singh Chouhan Raghuvanshi',
    designationHi: 'सचिव',
    designationEn: 'Secretary',
    accentColor: 'from-rose-500 to-pink-600',
    messageEn:
      "Education is the promise of progress, in every society, in every family. All men by nature desire to know and only the educated are free. At Mother's Lap International School we intend to develop a passion for learning. We are committed to impart quality education which builds character plus intelligence. Set amidst the equipped with the state-of-the-art educational and best facilities, the school provides an environment conducive to the holistic development of students.",
    messageHi:
      'शिक्षा प्रत्येक समाज और परिवार की प्रगति का आधार है। मदर्स लैप इंटरनेशनल स्कूल में हम सीखने के प्रति उत्साह जगाने तथा चरित्र और बौद्धिक क्षमता दोनों को सशक्त बनाने वाली गुणवत्तापूर्ण शिक्षा प्रदान करने के लिए प्रतिबद्ध हैं।',
    sourcePageRef: 'पुस्तिका पृष्ठ 8',
  },
  {
    id: 'director',
    nameHi: 'श्रीमती गरिमा सिंह चौहान',
    nameEn: 'Mrs. Garima Singh Chouhan',
    designationHi: 'निदेशक',
    designationEn: 'Director',
    accentColor: 'from-purple-600 to-indigo-600',
    messageEn:
      "Most Schools believe that early childhood education should be based on theories of child development. My own belief is that while knowledge of child development is necessary, for practising teachers, it is not sufficient. At a delicate nurturing age, in addition to a child's biological, intellectual, and emotional development, one should also pay close attention to sociological and cultural factors. At Mother's Lap International School, we have taken utmost care to provide a healthy environment for not only sociological and cultural interactions, but also for psychological and intellectual interactions.",
    messageHi:
      'बाल्यावस्था की कोमल उम्र में बच्चे के शारीरिक, बौद्धिक और भावनात्मक विकास के साथ-साथ सामाजिक और सांस्कृतिक परिवेश पर भी विशेष ध्यान आवश्यक है। हमारे प्रशिक्षित शिक्षक और केयर-गिवर्स इन मूल्यों के साथ बच्चों का स्नेहिल मार्गदर्शन करते हैं।',
    sourcePageRef: 'पुस्तिका पृष्ठ 8',
  },
  {
    id: 'principal',
    nameHi: 'श्रीमती रेणु खुराना',
    nameEn: 'Mrs. Renu Khurana',
    designationHi: 'प्राचार्या',
    designationEn: 'Principal',
    accentColor: 'from-sky-500 to-blue-600',
    messageEn:
      "A school is a place entangling learning and joy, combining knowledge and lessons of life for an enriched tomorrow. Ever since its inception in 2016, Mother's Lap International School, has been consistently scaling coveted heights of glory. Imparting education for us is not just a technique or a way; but we believe in collaborative learning, strong relationship and building capacity among our children to allow them to carve their own niche in the world of future. Our motto is to provide a genre by giving the environment where the children can blossom with their utmost potential, knowledge and inquisition in the most magnificent & creative way.",
    messageHi:
      'विद्यालय आनंद और ज्ञान के संगम का स्थान है। 2016 में स्थापना के बाद से मदर्स लैप इंटरनेशनल स्कूल सहयोगात्मक शिक्षण, मजबूत संबंधों और रचनात्मक जिज्ञासा के माध्यम से प्रत्येक बच्चे को अपनी पूर्ण क्षमता के साथ खिलने का अवसर दे रहा है।',
    sourcePageRef: 'पुस्तिका पृष्ठ 9',
  },
];

export const MOTHERS_LAP_CURRICULUM_ATTRIBUTES: MothersLapCurriculumAttribute[] = [
  {
    id: 'wellbeing',
    titleEn: 'Student Well-Being & Values',
    titleHi: 'विद्यार्थी कल्याण एवं संस्कार',
    ring: 'inner',
    descHi: 'अपनी संस्कृति से प्रेम, दूसरों का सम्मान और सुरक्षित व आनंदमय मानसिक विकास।',
    descEn: 'Cherishing one’s own culture, respecting others, and nurturing joyful well-being.',
    colorClass: 'bg-sky-100 text-sky-900 border-sky-300',
  },
  {
    id: 'creativity',
    titleEn: 'Creativity & Innovation',
    titleHi: 'सृजनात्मकता एवं नवाचार',
    ring: 'outer',
    descHi: 'कला, कहानी, रोल-प्ले और रचनात्मक प्रोजेक्ट्स के माध्यम से नई सोच का विकास।',
    descEn: 'Sparking imagination through art, storytelling, role-play, and hands-on exploration.',
    colorClass: 'bg-pink-100 text-pink-900 border-pink-300',
  },
  {
    id: 'collaboration',
    titleEn: 'Collaboration',
    titleHi: 'सहकार्य एवं मित्रता',
    ring: 'outer',
    descHi: 'समूह खेल, साझा गतिविधियाँ और टीम के साथ मिलकर सीखने की आदत।',
    descEn: 'Learning together through group games, sharing, and collaborative classroom projects.',
    colorClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  {
    id: 'leadership',
    titleEn: 'Leadership',
    titleHi: 'आत्मविश्वास एवं नेतृत्व',
    ring: 'outer',
    descHi: 'मंच प्रस्तुति, कविता वाचन और वाद-विवाद से आत्मविश्वास निर्माण।',
    descEn: 'Building early confidence via stage presentations, recitation, and small skits.',
    colorClass: 'bg-purple-100 text-purple-900 border-purple-300',
  },
  {
    id: 'global',
    titleEn: 'Global Citizenship',
    titleHi: 'वैश्विक नागरिकता',
    ring: 'outer',
    descHi: 'पर्यावरण संरक्षण, विविधता का सम्मान और संवेदनशील विश्व दृष्टिकोण।',
    descEn: 'Respecting diversity, celebrating festivals, and caring for community and nature.',
    colorClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  {
    id: 'lifelong',
    titleEn: 'Life-Long Learning',
    titleHi: 'निरंतर सीखने की जिज्ञासा',
    ring: 'outer',
    descHi: 'पूछने, खोजने और प्रयोग करने की स्वाभाविक आदत जो जीवनभर साथ रहे।',
    descEn: 'Nurturing curiosity, discovery, and a lifelong love for learning.',
    colorClass: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  },
];

export const MOTHERS_LAP_KINDERGARTEN_PILLARS: MothersLapKindergartenPillar[] = [
  {
    id: 'curiosity_play',
    tabLabelHi: 'जिज्ञासा एवं खेल',
    tabLabelEn: 'Play & Discovery',
    titleHi: 'खेल-खेल में अन्वेषण और आनंदमय सीखना',
    titleEn: 'Learning Through Play, Curiosity & Exploration',
    descHi:
      'सुरक्षित और खुशहाल वातावरण में व्यक्तिगत ध्यान देकर बच्चों में सीखने का प्रेम, आत्मविश्वास और सामाजिक गुण विकसित किए जाते हैं।',
    descEn:
      'An individualised, fun-filled, safe, and happy learning environment nurturing curiosity, exploration, and discovery.',
    activitiesHi: ['Active & Interactive Learning', 'Theme-based Instruction', 'Picnics & Field Trips'],
    activitiesEn: ['Active & Interactive Learning', 'Theme-based Instruction', 'Picnics & Field Trips'],
  },
  {
    id: 'language_phonics',
    tabLabelHi: 'भाषा एवं फ़ोनिक्स',
    tabLabelEn: 'Language & Phonics',
    titleHi: 'अंग्रेजी और मातृभाषा में सहज संवाद कौशल',
    titleEn: 'Language Arts, Storytelling & Phonics Programme',
    descHi:
      'गायन, कविता वाचन (Rhymes), कहानी सुनाना और फ़ोनिक्स प्रोग्राम के माध्यम से बच्चों को खुलकर अभिव्यक्ति के लिए प्रोत्साहित किया जाता है।',
    descEn:
      'Developing self-confidence to communicate in English and mother tongue through singing, rhyming, reciting, storytelling, and Phonics.',
    activitiesHi: ['Phonics Programme', 'Storytelling & Role-Playing', 'Rhymes, Songs & Recitation'],
    activitiesEn: ['Phonics Programme', 'Storytelling & Role-Playing', 'Rhymes, Songs & Recitation'],
  },
  {
    id: 'numeracy_manipulatives',
    tabLabelHi: 'गणित एवं संसाधन',
    tabLabelEn: 'Numeracy & Logic',
    titleHi: 'आकृतियों, गिनती और मैनिपुलेटिव्स से समझ',
    titleEn: 'Foundational Numeracy with Manipulatives',
    descHi:
      'रंगीन वस्तुओं (Manipulatives), चित्रों और प्रतीकों की सहायता से बच्चे क्रमबद्ध करना, गिनना, साझा करना और संबंध समझना सीखते हैं।',
    descEn:
      'Using manipulatives, pictures, and symbols to sort, count, share, represent, and identify relationships.',
    activitiesHi: ['Sorting & Counting Sets', 'Visual Symbols & Flashcards', 'Smart Class Concepts'],
    activitiesEn: ['Sorting & Counting Sets', 'Visual Symbols & Flashcards', 'Smart Class Concepts'],
  },
  {
    id: 'creative_social',
    tabLabelHi: 'कला, नृत्य एवं संस्कार',
    tabLabelEn: 'Creative & Social',
    titleHi: 'सौंदर्यबोध, आत्म-जागरूकता और सांस्कृतिक उत्सव',
    titleEn: 'Aesthetics, Creative Expression & Social Awareness',
    descHi:
      'चित्रकला, पेंटिंग, नृत्य, संगीत, खेल और त्योहारों के उत्सव से बच्चों में रचनात्मकता, मोटर स्किल्स और सांस्कृतिक संवेदनशीलता विकसित होती है।',
    descEn:
      'Encouraging dance, music, drawing, painting, art & craft, sports coordination, and festival celebrations.',
    activitiesHi: ['Drawing, Painting & Craft', 'Dance, Music & Taekwondo', 'Festival & Cultural Celebrations'],
    activitiesEn: ['Drawing, Painting & Craft', 'Dance, Music & Taekwondo', 'Festival & Cultural Celebrations'],
  },
];

export const MOTHERS_LAP_DISTINCTIVE_POINTS = [
  {
    id: 'quality_policy',
    titleEn: 'A Quality Plan & Policy',
    titleHi: 'सुस्पष्ट गुणवत्ता योजना व नीति',
    descHi: 'साझा लक्ष्य और प्रत्येक विद्यार्थी के सर्वांगीण विकास हेतु प्रतिबद्ध प्रणाली।',
  },
  {
    id: 'high_expectations',
    titleEn: 'High Expectations for Every Child',
    titleHi: 'प्रत्येक बच्चे की क्षमता पर विश्वास',
    descHi: 'बच्चों को उनकी योग्यता के अनुसार प्रोत्साहित कर श्रेष्ठ प्रदर्शन के लिए प्रेरित करना।',
  },
  {
    id: 'support_staff',
    titleEn: 'Reliable Support Staff',
    titleHi: 'विश्वसनीय एवं संवेदनशील सहायक स्टाफ',
    descHi: 'परिसर में बच्चों की हर आवश्यकता की समय पर देखभाल करने वाली प्रशिक्षित टीम।',
  },
  {
    id: 'safe_environment',
    titleEn: 'Safe & Respectful Environment',
    titleHi: 'पूर्णतः सुरक्षित एवं सम्मानजनक वातावरण',
    descHi: 'बुलिंग/उत्पीड़न के प्रति शून्य सहनशीलता, अनुशासन और स्नेहपूर्ण शिक्षक-विद्यार्थी संवाद।',
  },
  {
    id: 'clean_premises',
    titleEn: 'Clean & Spacious Premises',
    titleHi: 'स्वच्छ, सुंदर एवं सुव्यवस्थित परिसर',
    descHi: 'बुरहानपुर के अग्रणी विद्यालयों में से एक — स्वच्छता और सुरक्षित खेल-अध्ययन कक्ष।',
  },
];

export const MOTHERS_LAP_ACTIVITIES: MothersLapActivityCategory[] = [
  {
    id: 'christmas',
    titleEn: 'Christmas Celebration',
    titleHi: 'क्रिसमस उत्सव',
    descHi: 'सांता क्लॉज़ वेशभूषा, क्रिसमस ट्री सजावट और आनंदमय नृत्य।',
    descEn: 'Santa Claus dress-up, Christmas tree decoration, and joyful group dance.',
    colorClass: 'bg-red-50 border-red-200 text-red-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 19',
  },
  {
    id: 'rainy_days',
    titleEn: 'Rainy Days Activity',
    titleHi: 'रेनी डे गतिविधि',
    descHi: 'रंगीन छतरियों, इंद्रधनुष व बादल कटआउट के साथ मानसून उत्सव।',
    descEn: 'Celebrating monsoon with colourful umbrellas, clouds, and rainbow props.',
    colorClass: 'bg-sky-50 border-sky-200 text-sky-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 20',
  },
  {
    id: 'smart_class',
    titleEn: 'Smart Class',
    titleHi: 'स्मार्ट क्लास',
    descHi: 'दृश्य-श्रव्य इंटरैक्टिव कक्षाओं में रोचक और सहज शिक्षण।',
    descEn: 'Interactive audio-visual classroom sessions for joyful concept learning.',
    colorClass: 'bg-indigo-50 border-indigo-200 text-indigo-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 20',
  },
  {
    id: 'navrang',
    titleEn: 'Navrang Mahotsav',
    titleHi: 'नवरंग महोत्सव (नवरात्रि)',
    descHi: 'नवरात्रि पर नौ देवियों की वेशभूषा, पारंपरिक नृत्य एवं गरबा।',
    descEn: 'Navratri cultural presentations celebrating nine goddesses and traditional dance.',
    colorClass: 'bg-orange-50 border-orange-200 text-orange-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 21',
  },
  {
    id: 'main_bhi_ram',
    titleEn: 'Main Bhi Ram',
    titleHi: 'मैं भी राम (रामनवमी)',
    descHi: 'रामनवमी पर श्रीराम, सीता, लक्ष्मण व हनुमान वेशभूषा द्वारा मर्यादा संस्कार।',
    descEn: 'Ramnavmi celebration with children dressed as Shri Ram, Sita, Laxman & Hanuman.',
    colorClass: 'bg-amber-50 border-amber-200 text-amber-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 21',
  },
  {
    id: 'ganeshotsav',
    titleEn: 'Theme Based Ganeshotsav',
    titleHi: 'थीम आधारित गणेशोत्सव',
    descHi: 'रचनात्मक सजावट, पूजा-आरती एवं पर्यावरण-अनुकूल विसर्जन।',
    descEn: 'Creative theme decor, prayers, and eco-friendly Ganeshotsav celebrations.',
    colorClass: 'bg-yellow-50 border-yellow-200 text-yellow-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 22',
  },
  {
    id: 'yoga',
    titleEn: 'Yoga & Meditation',
    titleHi: 'योग एवं ध्यान',
    descHi: 'नियमित प्राणायाम, भुजंगासन व एकाग्रता बढ़ाने वाले योग सत्र।',
    descEn: 'Guided yoga postures, breathing exercises, and mindfulness sessions.',
    colorClass: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 22',
  },
  {
    id: 'annual_function',
    titleEn: 'Annual Function',
    titleHi: 'वार्षिक उत्सव',
    descHi: 'मंच प्रदर्शन, नृत्य, पिरामिड और बच्चों की रचनात्मक प्रस्तुतियाँ।',
    descEn: 'Grand stage performances, thematic dances, and student showcases.',
    colorClass: 'bg-purple-50 border-purple-200 text-purple-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 23',
  },
  {
    id: 'first_day',
    titleEn: 'First Day of School',
    titleHi: 'स्कूल का पहला दिन',
    descHi: 'अभिभावकों और बच्चों का तिलक, सैश व फोटो फ्रेम के साथ स्नेहिल स्वागत।',
    descEn: 'Warm welcome frames, sashes, and joyful first-day memories with parents.',
    colorClass: 'bg-pink-50 border-pink-200 text-pink-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 24',
  },
  {
    id: 'birthday',
    titleEn: 'Special Birthday Celebrations',
    titleHi: 'विशेष जन्मदिन उत्सव',
    descHi: 'तिलक, केक व मित्रों के साथ प्रत्येक बच्चे के जन्मदिन का स्नेहपूर्ण उत्सव।',
    descEn: 'Making every child feel special with birthday caps, blessings, and celebrations.',
    colorClass: 'bg-rose-50 border-rose-200 text-rose-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 25',
  },
  {
    id: 'childrens_day',
    titleEn: "Special Children's Day",
    titleHi: 'विशेष बाल दिवस',
    descHi: 'पारंपरिक वेशभूषा, स्वस्थ भोजन जागरूकता एवं आनंदमयी कार्यक्रम।',
    descEn: 'Cultural dress-up, nutrition awareness charts, and Children’s Day fun.',
    colorClass: 'bg-teal-50 border-teal-200 text-teal-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 26',
  },
  {
    id: 'holi',
    titleEn: 'Indradhanush Holi Celebration',
    titleHi: 'इन्द्रधनुष होली उत्सव',
    descHi: 'सुरक्षित गुलाल और मित्रता के रंगों के साथ उल्लासपूर्ण होली।',
    descEn: 'Safe, joyful gulal colours celebrating friendship and spring.',
    colorClass: 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 27',
  },
  {
    id: 'janmashtami',
    titleEn: 'Janmashtami Celebration',
    titleHi: 'जन्माष्टमी उत्सव',
    descHi: 'राधा-कृष्ण, सुदामा मिलन व मटकी सज्जा द्वारा सांस्कृतिक झाँकियाँ।',
    descEn: 'Adorable Radha-Krishna, Sudama Milan, and Matki decoration showcases.',
    colorClass: 'bg-blue-50 border-blue-200 text-blue-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 27',
  },
  {
    id: 'ptm',
    titleEn: 'Parent-Teacher Meeting (PTM)',
    titleHi: 'अभिभावक-शिक्षक संवाद (PTM)',
    descHi: 'प्रत्येक बच्चे की प्रगति पर अभिभावकों के साथ नियमित व्यक्तिगत चर्चा।',
    descEn: 'Regular one-on-one progress discussions and parent-school partnership.',
    colorClass: 'bg-cyan-50 border-cyan-200 text-cyan-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 28',
  },
  {
    id: 'plantation',
    titleEn: 'Plantation Drive',
    titleHi: 'पौधारोपण कार्यक्रम',
    descHi: 'प्रकृति प्रेम व पर्यावरण संरक्षण हेतु नन्हे हाथों से पौधारोपण।',
    descEn: 'Hands-on sapling plantation nurturing love and care for nature.',
    colorClass: 'bg-lime-50 border-lime-200 text-lime-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 29',
  },
  {
    id: 'art_craft',
    titleEn: 'Art & Craft',
    titleHi: 'आर्ट एवं क्राफ्ट',
    descHi: 'पेपर क्राफ्ट, रंग भरना और रचनात्मक हस्तकला कार्यशालाएँ।',
    descEn: 'Paper cutting, colouring, and creative craft workshops.',
    colorClass: 'bg-violet-50 border-violet-200 text-violet-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 29',
  },
  {
    id: 'playgroup',
    titleEn: 'Playgroup Special Activities',
    titleHi: 'प्लेग्रुप विशेष गतिविधियाँ',
    descHi: 'पैराशूट गेम, थंब/सर्कल पेंटिंग, संवेदी खेल और स्माइली उत्सव।',
    descEn: 'Parachute play, thumb & circle painting, sensory games, and smiley day.',
    colorClass: 'bg-amber-50 border-amber-200 text-amber-900',
    sourcePageRef: 'पुस्तिका पृष्ठ 30',
  },
];

export const MOTHERS_LAP_CONTACT = {
  mottoEn: 'MODERN EDUCATION WITH CULTURE.',
  addressEn: 'Near Nimar Hospital, Balaji Nagar, Burhanpur (450331)',
  addressHi: 'निमाड़ हॉस्पिटल के पास, बालाजी नगर, बुरहानपुर (450331)',
  email: 'motherslapsc@gmail.com',
  phones: ['9300142171', '6267276400'],
  establishedYear: '2016',
};

export function createInitialMothersLapBundle(): MothersLapDocumentBundle {
  const sections: Record<MothersLapSectionId, MothersLapSectionRecord> = {
    ml_hero: {
      id: 'ml_hero',
      order: 1,
      visible: true,
      titleHi: 'मदर्स लैप इंटरनेशनल स्कूल, बुरहानपुर',
      titleEn: "Mother's Lap International School, Burhanpur",
      subtitleHi: 'माँ की गोद जैसा सुरक्षित स्नेह • संस्कारयुक्त आनंदमय प्रारंभिक शिक्षा (स्थापना: 2016)',
      subtitleEn: 'MODERN EDUCATION WITH CULTURE • Joyful Early Childhood Learning Since 2016',
      bodyHi:
        'बालाजी नगर, बुरहानपुर स्थित प्ले स्कूल एवं प्रारंभिक शिक्षा का स्नेहिल केंद्र — जहाँ खेल, जिज्ञासा, फ़ोनिक्स, स्मार्ट क्लास और भारतीय संस्कारों के साथ प्रत्येक बच्चे की उज्ज्वल शुरुआत होती है।',
      bodyEn:
        'A joyful, safe, and nurturing early-learning campus in Balaji Nagar, Burhanpur where curiosity, play-based discovery, Phonics, Smart Class, and cultural values shape confident young learners.',
      sourcePageRef: 'पुस्तिका पृष्ठ 1, 9, 32',
      media: [],
    },
    ml_welcome: {
      id: 'ml_welcome',
      order: 2,
      visible: true,
      titleHi: 'स्वागत संदेश (Welcome to Mother’s Lap)',
      titleEn: "Welcome to Mother's Lap International School",
      subtitleHi: 'शिक्षक, अभिभावक एवं विद्यार्थियों का एक स्नेहिल संयुक्त परिवार',
      subtitleEn: 'Building Strong Partnerships Between School, Children and Home',
      bodyHi:
        'मदर्स लैप इंटरनेशनल स्कूल में आपका स्वागत है। हमारा उद्देश्य अपने बच्चों को स्कूल में जीवन के लिए सर्वोत्तम संभव शुरुआत देना है और उन्हें आनंदप्रद, समर्पित, स्वतंत्र और जिम्मेदार नागरिक के रूप में प्रगति करते हुए देखना है। हमने अपने नवांकुरित कोमल मस्तिष्कों के सर्वांगीण विकास के लिए शिक्षक, अभिभावक व विद्यार्थियों के बीच एक मजबूत समन्वय स्थापित किया है।',
      bodyEn:
        "Welcome to Mother's Lap International School, we are proud of our school. Our aim is to give your child the best possible start to life in school and to see them progress to be happy, independent and responsible people. To ensure the best outcomes for the children, we need to build good partnerships between school, children and home.",
      sourcePageRef: 'पुस्तिका पृष्ठ 3',
      media: [],
    },
    ml_heritage_strip: {
      id: 'ml_heritage_strip',
      order: 3,
      visible: true,
      titleHi: 'मातृ संस्था एवं प्रेरणा विरासत',
      titleEn: 'Parent Institution & Guiding Legacy',
      subtitleHi: 'जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर द्वारा संचालित',
      subtitleEn: 'An Educational Initiative of Jayatu Surya Punj Jan Kalyan Bahu Aayami Sanstha',
      bodyHi:
        'आदर्श स्व. शिवकुमार सिंह चौहान, प्रेरणास्त्रोत स्व. सूर्यकांत सिंह चौहान एवं मार्गदर्शक स्व. नंदकुमार सिंह चौहान के आदर्शों तथा गुरुदेव श्री अजित दादा तुकदेव (अध्यक्ष, वेद वासुदेव प्रतिष्ठान) के पावन आशीर्वाद से प्रेरित।',
      bodyEn:
        'Inspired by the ideals of Late Shivkumar Singh Chouhan, Late Suryakant Singh Chouhan, and Late Nandkumar Singh Chouhan, with sacred blessings of Shri Ajit Dada Tukdev.',
      sourcePageRef: 'पुस्तिका पृष्ठ 1, 4–6',
      media: [],
    },
    ml_leadership: {
      id: 'ml_leadership',
      order: 4,
      visible: true,
      titleHi: 'नेतृत्व संदेश (Leadership Messages)',
      titleEn: 'Messages from School Leadership',
      subtitleHi: 'संस्थापक-अध्यक्ष, सचिव, निदेशक एवं प्राचार्या श्रीमती रेणु खुराना के विचार',
      subtitleEn: 'Founder-President, Secretary, Director & Principal Mrs. Renu Khurana',
      bodyHi:
        'अनुभवी प्रबंधन एवं स्नेहिल प्राचार्या के मार्गदर्शन में प्रत्येक बच्चे के शारीरिक, बौद्धिक, भावनात्मक और सांस्कृतिक विकास का ध्यान रखा जाता है।',
      bodyEn:
        'Guided by caring leadership focused on every child’s emotional, intellectual, and cultural growth.',
      sourcePageRef: 'पुस्तिका पृष्ठ 7–9',
      media: [],
    },
    ml_vision_mission: {
      id: 'ml_vision_mission',
      order: 5,
      visible: true,
      titleHi: 'हमारा विज़न, मिशन, ध्येय एवं 12 मूल्य',
      titleEn: 'Vision, Mission, Motto & 12 Core Values',
      subtitleHi: 'ध्येय वाक्य: MODERN EDUCATION WITH CULTURE.',
      subtitleEn: 'Motto: MODERN EDUCATION WITH CULTURE.',
      bodyHi:
        'विज़न: भारतीय मन, भारतीय हृदय और भारतीय आत्मा के साथ उच्च स्तरीय शिक्षा द्वारा बच्चों को वैश्विक नागरिकता और 21वीं सदी के लिए आत्मविश्वास से तैयार करना।\n\nमिशन: ऐसा आनंदमय शिक्षण वातावरण प्रदान करना जो बच्चों को अपनी सर्वश्रेष्ठ क्षमता प्रकट करने के लिए प्रेरित करे।',
      bodyEn:
        "Our Vision: To impart an educational experience that is high class in every respect with an Indian mind, an Indian heart and an Indian soul.\n\nOur Mission: To provide a learning environment that encourages children to bring out the best in themselves through the joy of learning, enduring values and the celebration of diversity.",
      sourcePageRef: 'पुस्तिका पृष्ठ 10',
      media: [],
    },
    ml_distinctive: {
      id: 'ml_distinctive',
      order: 6,
      visible: true,
      titleHi: 'मदर्स लैप क्यों विशेष है?',
      titleEn: "What Makes Mother's Lap Truly Distinctive?",
      subtitleHi: 'सुरक्षित, स्वच्छ और बाल-केंद्रित शिक्षण वातावरण',
      subtitleEn: 'Quality Policy, Safe Campus & Caring Mentors',
      bodyHi:
        'स्पष्ट गुणवत्ता नीति, उच्च अपेक्षाएँ, विश्वसनीय सहायक स्टाफ, बुलिंग-मुक्त सुरक्षित परिसर और बुरहानपुर के अग्रणी स्वच्छ विद्यालयों में से एक।',
      bodyEn:
        'Clear quality policy, high expectations, caring support staff, zero tolerance for bullying, and clean child-friendly premises.',
      sourcePageRef: 'पुस्तिका पृष्ठ 11–12',
      media: [],
    },
    ml_curriculum_model: {
      id: 'ml_curriculum_model',
      order: 7,
      visible: true,
      titleHi: 'मदर्स लैप इंटरैक्टिव पाठ्यक्रम मॉडल',
      titleEn: "The Mother's Lap School Curriculum Model",
      subtitleHi: 'केंद्र में विद्यार्थी (THE LEARNER) — किसी भी चक्र पर क्लिक कर विस्तार देखें',
      subtitleEn: 'Learner-Centred Concentric Model — Tap any ring or attribute to explore',
      bodyHi:
        'हमारा पाठ्यक्रम मॉडल विद्यार्थी के समग्र कल्याण, संस्कृति एवं 5 प्रमुख जीवन कौशलों (Creativity & Innovation, Collaboration, Leadership, Global Citizenship, Life-Long Learning) के समन्वय पर आधारित है।',
      bodyEn:
        "The Mother's Lap School Curriculum Model optimises teaching and learning while cultivating creativity and innovation, collaboration, leadership, global citizenship, and life-long learning.",
      sourcePageRef: 'पुस्तिका पृष्ठ 13',
      media: [],
    },
    ml_kindergarten_policy: {
      id: 'ml_kindergarten_policy',
      order: 8,
      visible: true,
      titleHi: 'किंडरगार्टन विशेष नीति (Kindergarten Programme)',
      titleEn: "MOTHER'S LAP Special Policy for Kindergarten Programme",
      subtitleHi: 'जिज्ञासा, खोज, फ़ोनिक्स, संख्या-ज्ञान और खेल आधारित शिक्षण',
      subtitleEn: 'Curiosity, Discovery, Phonics, Numeracy & Learning Through Play',
      bodyHi:
        'प्लेग्रुप, नर्सरी, LKG एवं UKG के नन्हे विद्यार्थियों में खेल-खेल में सीखने, अंग्रेजी व मातृभाषा संवाद, कहानी वाचन, पेंटिंग, संगीत-नृत्य और फील्ड ट्रिप्स के माध्यम से औपचारिक प्राथमिक शिक्षा की सुदृढ़ नींव तैयार की जाती है।',
      bodyEn:
        'Our Kindergarten Programme inculcates curiosity, exploration, and discovery through Integrated, Active, Supportive, Interactive Learning and Learning through Play.',
      sourcePageRef: 'पुस्तिका पृष्ठ 15–16',
      media: [],
    },
    ml_holistic_development: {
      id: 'ml_holistic_development',
      order: 9,
      visible: true,
      titleHi: 'समग्र विकास (Holistic Development)',
      titleEn: 'Holistic Development Beyond the Classroom',
      subtitleHi: 'नृत्य, नाटक, ताइक्वांडो, वाद-विवाद एवं सामुदायिक संवेदनशीलता',
      subtitleEn: 'Experiential Learning, Dance, Drama, Taekwondo & Compassion',
      bodyHi:
        'कक्षा में प्रेज़ेंटेशन, रोल-प्ले, स्किट्स और इम्प्रॉम्प्टू डिबेट के साथ-साथ कक्षा के बाहर नृत्य, ड्रामा, ताइक्वांडो और सामुदायिक सेवा गतिविधियों द्वारा बच्चों को संवेदनशील एवं आत्मविश्वासी बनाया जाता है।',
      bodyEn:
        'Experiential and exploratory methods including presentations, role plays, skits, Dance, Drama, Taekwondo, and community service.',
      sourcePageRef: 'पुस्तिका पृष्ठ 17',
      media: [],
    },
    ml_infrastructure: {
      id: 'ml_infrastructure',
      order: 10,
      visible: true,
      titleHi: 'आधुनिक बाल-अनुकूल बुनियादी ढाँचा',
      titleEn: 'Advanced Child-Friendly Infrastructure',
      subtitleHi: 'चित्रित गलियारे, रंगीन कक्षाएँ, स्मार्ट क्लास एवं सुरक्षित इंडोर प्ले क्षेत्र',
      subtitleEn: 'Themed Corridors, Colourful Classrooms, Smart Class & Play Zones',
      bodyHi:
        'वर्णमाला व आकृतियों से सजे स्वच्छ गलियारे, बच्चों की आयु के अनुरूप रंगीन डेस्क-बेंच, संख्या चार्ट वाली कक्षाएँ, स्मार्ट क्लास कक्ष और सुरक्षित मुख्य प्रवेश द्वार।',
      bodyEn:
        'Alphabet-themed corridors, ergonomic colourful furniture, visual numeracy walls, Smart Classrooms, and safe indoor play spaces.',
      sourcePageRef: 'पुस्तिका पृष्ठ 18, 20, 31',
      media: [],
    },
    ml_activities_gallery: {
      id: 'ml_activities_gallery',
      order: 11,
      visible: true,
      titleHi: 'रोचक गतिविधियाँ एवं उत्सव (17 श्रेणियाँ)',
      titleEn: 'Joyful Activities & Celebrations (17 Categories)',
      subtitleHi: 'किसी भी गतिविधि पर क्लिक करें और उसका विवरण देखें',
      subtitleEn: 'Interactive Activity Explorer — Tap any celebration to explore',
      bodyHi:
        'क्रिसमस, रेनी डे, स्मार्ट क्लास, नवरंग महोत्सव, मैं भी राम, गणेशोत्सव, योग, वार्षिक उत्सव, स्कूल का पहला दिन, जन्मदिन, बाल दिवस, होली, जन्माष्टमी, PTM, पौधारोपण, आर्ट-क्राफ्ट और प्लेग्रुप गतिविधियाँ।',
      bodyEn:
        'Year-round joyful celebrations, cultural festivals, PTM, Yoga, Smart Class, and Playgroup special activities.',
      sourcePageRef: 'पुस्तिका पृष्ठ 19–31',
      media: [],
    },
    ml_notices_enquiry: {
      id: 'ml_notices_enquiry',
      order: 12,
      visible: true,
      titleHi: 'सूचना पट्ट एवं प्रवेश पूछताछ',
      titleEn: 'Notices & Admission Enquiry',
      subtitleHi: 'मदर्स लैप इंटरनेशनल स्कूल की आधिकारिक सूचनाएँ एवं अभिभावक लॉगिन',
      subtitleEn: 'Official School Notices & Parent Portal',
      bodyHi:
        'विद्यालय की सूचनाओं और अभिभावक कार्यक्षेत्र के लिए नीचे दिए गए मॉड्यूल का उपयोग करें।',
      bodyEn: 'Access official Mother’s Lap notices and parent portal options below.',
      sourcePageRef: 'मौजूदा mothersLapNotices / mothersLapEnquiries मॉड्यूल',
      media: [],
    },
    ml_contact: {
      id: 'ml_contact',
      order: 13,
      visible: true,
      titleHi: 'संपर्क एवं पता (बुरहानपुर)',
      titleEn: 'Contact & Campus Address (Burhanpur)',
      subtitleHi: 'Near Nimar Hospital, Balaji Nagar, Burhanpur (450331)',
      subtitleEn: 'Near Nimar Hospital, Balaji Nagar, Burhanpur (450331)',
      bodyHi:
        'प्रवेश व प्री-प्राइमरी जानकारी हेतु कार्यालय समय में संपर्क करें। फोन: 9300142171, 6267276400 | ईमेल: motherslapsc@gmail.com',
      bodyEn:
        'Contact us during school hours for Playgroup, Nursery, LKG, UKG & Primary admissions. Phone: 9300142171, 6267276400 | Email: motherslapsc@gmail.com',
      sourcePageRef: 'पुस्तिका पृष्ठ 32',
      needsConfirmation: true,
      confirmationNote: 'पृष्ठ 32 पर मुद्रित ईमेल motherslapsc@gmail.com की पुष्टि अपेक्षित।',
      media: [],
    },
  };

  return {
    meta: {
      projectId: 'mothers-lap',
      version: 1,
      hasUnpublishedChanges: false,
    },
    sections,
  };
}
