import type { KarmaSubmission, ModerationStatus } from '../types/models.ts';

export type HonourCategory = 'medhavi_12' | 'medhavi_10' | 'samaj_gaurav';

export const HONOUR_DEFAULT_YEARS = [2026, 2027, 2028] as const;

export interface MedhaviStudentEntry {
  id: string;
  year: number;
  bookletOrder: number;
  className: '12th' | '10th';
  studentNameHi: string;
  studentNameEn: string;
  percentage: number;
  schoolName?: string;
  district?: string;
  photoUrl: string;
  galleryUrls?: string[];
  sourcePage: 11;
}

export interface SamajGauravEntry {
  id: string;
  year: number;
  bookletOrder: number;
  honoureeNameHi: string;
  honoureeNameEn: string;
  designationHi?: string;
  designationEn?: string;
  district?: string;
  isCouple?: boolean;
  photoUrl: string;
  galleryUrls?: string[];
  sourcePage: 9 | 10;
}

export function resolveHonourPhotoUrl(photoUrl?: string): string | undefined {
  if (!photoUrl) return undefined;
  if (/^(https?:|data:|blob:|\/)/i.test(photoUrl)) return photoUrl;
  const base =
    typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  return `${base.endsWith('/') ? base : `${base}/`}${photoUrl}`;
}

type RawMedhavi2026 = Omit<MedhaviStudentEntry, 'year' | 'galleryUrls'>;
type RawSamajGaurav2026 = Omit<SamajGauravEntry, 'year' | 'galleryUrls'>;

/**
 * PDF Page 11 — कक्षा 12वीं में सम्मानित होने वाले मेधावी छात्र-छात्राएं (12 Students)
 * तथा कक्षा 10वीं में सम्मानित होने वाले मेधावी छात्र-छात्राएं (9 Students)
 */
const RAW_MEDHAVI_STUDENTS_2026: RawMedhavi2026[] = [
  // --- Class 12th (12 Students) ---
  {
    id: 'medhavi-12-01',
    bookletOrder: 1,
    className: '12th',
    studentNameHi: 'कु. भूमि श्याम सिंह चौहान',
    studentNameEn: 'Ku. Bhumi Shyam Singh Chauhan',
    percentage: 88,
    photoUrl: 'honours-photos/medhavi-12/m12-01.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-12-02',
    bookletOrder: 2,
    className: '12th',
    studentNameHi: 'विश्वजीत सिंह विक्रम सिंह चौहान',
    studentNameEn: 'Vishwajeet Singh Vikram Singh Chauhan',
    percentage: 85.2,
    photoUrl: 'honours-photos/medhavi-12/m12-02.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-12-03',
    bookletOrder: 3,
    className: '12th',
    studentNameHi: 'कु. अभिज्ञा सिंह महेश सिंह चौहान',
    studentNameEn: 'Ku. Abhigya Singh Mahesh Singh Chauhan',
    percentage: 75.2,
    photoUrl: 'honours-photos/medhavi-12/m12-03.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-12-04',
    bookletOrder: 4,
    className: '12th',
    studentNameHi: 'कु. श्रृंखला चेतन सिंह सेंगर',
    studentNameEn: 'Ku. Shrinkhala Chetan Singh Sengar',
    percentage: 75.5,
    photoUrl: 'honours-photos/medhavi-12/m12-04.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-12-05',
    bookletOrder: 5,
    className: '12th',
    studentNameHi: 'प्रत्यूष सिंह हेमंत सिंह बैस',
    studentNameEn: 'Pratyush Singh Hemant Singh Bais',
    percentage: 83.6,
    photoUrl: 'honours-photos/medhavi-12/m12-05.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-12-06',
    bookletOrder: 6,
    className: '12th',
    studentNameHi: 'कु. शारदा विनोद सिंह बैस',
    studentNameEn: 'Ku. Sharda Vinod Singh Bais',
    percentage: 83,
    photoUrl: 'honours-photos/medhavi-12/m12-06.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-12-07',
    bookletOrder: 7,
    className: '12th',
    studentNameHi: 'दिगम्बर दिनेश कुशवाह',
    studentNameEn: 'Digambar Dinesh Kushwah',
    percentage: 80,
    photoUrl: 'honours-photos/medhavi-12/m12-07.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-12-08',
    bookletOrder: 8,
    className: '12th',
    studentNameHi: 'कु. खुशी उदय सिंह परिहार',
    studentNameEn: 'Ku. Khushi Uday Singh Parihar',
    percentage: 82,
    photoUrl: 'honours-photos/medhavi-12/m12-08.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-12-09',
    bookletOrder: 9,
    className: '12th',
    studentNameHi: 'कु. निशा नितेश कुशवाह',
    studentNameEn: 'Ku. Nisha Nitesh Kushwah',
    percentage: 76.8,
    photoUrl: 'honours-photos/medhavi-12/m12-09.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-12-10',
    bookletOrder: 10,
    className: '12th',
    studentNameHi: 'कु. नंदिनी जयराज सिंह चौहान',
    studentNameEn: 'Ku. Nandini Jayraj Singh Chauhan',
    percentage: 78.4,
    photoUrl: 'honours-photos/medhavi-12/m12-10.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-12-11',
    bookletOrder: 11,
    className: '12th',
    studentNameHi: 'कु. दिशा संजय सिंह',
    studentNameEn: 'Ku. Disha Sanjay Singh',
    percentage: 85,
    photoUrl: 'honours-photos/medhavi-12/m12-11.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-12-12',
    bookletOrder: 12,
    className: '12th',
    studentNameHi: 'कु. वैष्णवी श्याम सिंह वर्मा',
    studentNameEn: 'Ku. Vaishnavi Shyam Singh Verma',
    percentage: 79.4,
    photoUrl: 'honours-photos/medhavi-12/m12-12.jpg',
    sourcePage: 11,
  },

  // --- Class 10th (9 Students) ---
  {
    id: 'medhavi-10-01',
    bookletOrder: 13,
    className: '10th',
    studentNameHi: 'प्राणंजय सिंह नरेंद्र सिंह सिकरवार',
    studentNameEn: 'Prananjay Singh Narendra Singh Sikarwar',
    percentage: 95.9,
    photoUrl: 'honours-photos/medhavi-10/m10-01.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-10-02',
    bookletOrder: 14,
    className: '10th',
    studentNameHi: 'प्रियांश दीपक सिंह सोढ़ा',
    studentNameEn: 'Priyansh Deepak Singh Sodha',
    percentage: 93.2,
    photoUrl: 'honours-photos/medhavi-10/m10-02.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-10-03',
    bookletOrder: 15,
    className: '10th',
    studentNameHi: 'कु. पूजा संतोष जाधव',
    studentNameEn: 'Ku. Pooja Santosh Jadhav',
    percentage: 89,
    photoUrl: 'honours-photos/medhavi-10/m10-03.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-10-04',
    bookletOrder: 16,
    className: '10th',
    studentNameHi: 'कु. श्रेया रामकुमार तोमर',
    studentNameEn: 'Ku. Shreya Ramkumar Tomar',
    percentage: 83,
    photoUrl: 'honours-photos/medhavi-10/m10-04.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-10-05',
    bookletOrder: 17,
    className: '10th',
    studentNameHi: 'कु. दिव्या विनोद सिंह बैस',
    studentNameEn: 'Ku. Divya Vinod Singh Bais',
    percentage: 89.4,
    photoUrl: 'honours-photos/medhavi-10/m10-05.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-10-06',
    bookletOrder: 18,
    className: '10th',
    studentNameHi: 'सानिध्य सिंह शैलेन्द्र सिंह हजारी',
    studentNameEn: 'Sanidhya Singh Shailendra Singh Hazari',
    percentage: 89.2,
    photoUrl: 'honours-photos/medhavi-10/m10-06.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-10-07',
    bookletOrder: 19,
    className: '10th',
    studentNameHi: 'कु. अदिति सुमेर सिंह राजपूत',
    studentNameEn: 'Ku. Aditi Sumer Singh Rajput',
    percentage: 87.8,
    photoUrl: 'honours-photos/medhavi-10/m10-07.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-10-08',
    bookletOrder: 20,
    className: '10th',
    studentNameHi: 'शाश्वत सिंह कार्तिकेय सिंह',
    studentNameEn: 'Shashwat Singh Kartikeya Singh',
    percentage: 85.1,
    photoUrl: 'honours-photos/medhavi-10/m10-08.jpg',
    sourcePage: 11,
  },
  {
    id: 'medhavi-10-09',
    bookletOrder: 21,
    className: '10th',
    studentNameHi: 'देवेश जीवन कुशवाह',
    studentNameEn: 'Devesh Jeevan Kushwah',
    percentage: 78.2,
    photoUrl: 'honours-photos/medhavi-10/m10-09.jpg',
    sourcePage: 11,
  },
];

export const MEDHAVI_STUDENTS_2026: MedhaviStudentEntry[] = RAW_MEDHAVI_STUDENTS_2026.map((s) => ({
  ...s,
  year: 2026,
  galleryUrls: [],
}));

/**
 * PDF Pages 9 & 10 — समाज गौरव सम्मान (38 Honourees: 20 on Page 9 + 18 on Page 10)
 */
const RAW_SAMAJ_GAURAV_2026: RawSamajGaurav2026[] = [
  // --- Page 9 (20 Entries) ---
  {
    id: 'samaj-gaurav-01',
    bookletOrder: 1,
    honoureeNameHi: 'श्रीमती किशोरी देवी शिवकुमार सिंह ठाकुर जी',
    honoureeNameEn: 'Smt. Kishori Devi Shivkumar Singh Thakur Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-01.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-02',
    bookletOrder: 2,
    honoureeNameHi: 'प्रो. श्री वीरेंद्र सिंह जी (हजारी सर)',
    honoureeNameEn: 'Prof. Shri Virendra Singh Ji (Hazari Sir)',
    designationHi: 'शिक्षाविद (प्रोफेसर)',
    designationEn: 'Academician (Professor)',
    photoUrl: 'honours-photos/samaj-gaurav/sg-02.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-03',
    bookletOrder: 3,
    honoureeNameHi: 'श्रीमती दुर्गेश्री नंदकुमार सिंह चौहान जी',
    honoureeNameEn: 'Smt. Durgeshri Nandkumar Singh Chauhan Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-03.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-04',
    bookletOrder: 4,
    honoureeNameHi: 'श्रीमती छाया देवी महेंद्र कुमार सिंह जी',
    honoureeNameEn: 'Smt. Chhaya Devi Mahendra Kumar Singh Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-04.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-05',
    bookletOrder: 5,
    honoureeNameHi: 'श्रीमती तारिका वीरेंद्र सिंह ठाकुर जी',
    honoureeNameEn: 'Smt. Tarika Virendra Singh Thakur Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-05.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-06',
    bookletOrder: 6,
    honoureeNameHi: 'श्री सुरेन्द्र सिंह ठाकुर जी (पूर्व विधायक)',
    honoureeNameEn: 'Shri Surendra Singh Thakur Ji (Former MLA)',
    designationHi: 'पूर्व विधायक',
    designationEn: 'Former MLA',
    photoUrl: 'honours-photos/samaj-gaurav/sg-06.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-07',
    bookletOrder: 7,
    honoureeNameHi: 'श्रीमती कुसुम सिंह परिहार जी',
    honoureeNameEn: 'Smt. Kusum Singh Parihar Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-07.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-08',
    bookletOrder: 8,
    honoureeNameHi: 'श्री सुरेंद्र सिंह चौहान जी एवं श्रीमती मीना सिंह चौहान जी',
    honoureeNameEn: 'Shri Surendra Singh Chauhan Ji & Smt. Meena Singh Chauhan Ji',
    designationHi: 'युगल सम्मान',
    designationEn: 'Couple Honour',
    isCouple: true,
    photoUrl: 'honours-photos/samaj-gaurav/sg-08.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-09',
    bookletOrder: 9,
    honoureeNameHi: 'श्री संजय सिंह चौहान जी एवं श्रीमती सरोज सिंह चौहान जी',
    honoureeNameEn: 'Shri Sanjay Singh Chauhan Ji & Smt. Saroj Singh Chauhan Ji',
    designationHi: 'युगल सम्मान',
    designationEn: 'Couple Honour',
    isCouple: true,
    photoUrl: 'honours-photos/samaj-gaurav/sg-09.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-10',
    bookletOrder: 10,
    honoureeNameHi: 'श्री जगदीश सिंह मेहताब सिंह सेंगर जी',
    honoureeNameEn: 'Shri Jagdish Singh Mehtab Singh Sengar Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-10.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-11',
    bookletOrder: 11,
    honoureeNameHi: 'श्री अजय सिंह दीक्षित जी',
    honoureeNameEn: 'Shri Ajay Singh Dixit Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-11.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-12',
    bookletOrder: 12,
    honoureeNameHi: 'ठा. श्री चंद्र कुमार सिंह बैस जी',
    honoureeNameEn: 'Th. Shri Chandra Kumar Singh Bais Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-12.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-13',
    bookletOrder: 13,
    honoureeNameHi: 'श्री राज सिंह लक्षमण सिंह परिहार जी',
    honoureeNameEn: 'Shri Raj Singh Laxman Singh Parihar Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-13.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-14',
    bookletOrder: 14,
    honoureeNameHi: 'श्री राजेंद्र सिंह दीक्षित जी',
    honoureeNameEn: 'Shri Rajendra Singh Dixit Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-14.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-15',
    bookletOrder: 15,
    honoureeNameHi: 'श्री वीरेंद्र सिंह चौहान जी (चित्रकार)',
    honoureeNameEn: 'Shri Virendra Singh Chauhan Ji (Chitrakar)',
    designationHi: 'चित्रकार',
    designationEn: 'Artist (Chitrakar)',
    photoUrl: 'honours-photos/samaj-gaurav/sg-15.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-16',
    bookletOrder: 16,
    honoureeNameHi: 'श्री इंदल सिंह बैस जी',
    honoureeNameEn: 'Shri Indal Singh Bais Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-16.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-17',
    bookletOrder: 17,
    honoureeNameHi: 'श्री प्रदीप कुमार सिंह चौहान जी',
    honoureeNameEn: 'Shri Pradeep Kumar Singh Chauhan Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-17.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-18',
    bookletOrder: 18,
    honoureeNameHi: 'श्री ओमप्रकाश सिंह चौहान जी',
    honoureeNameEn: 'Shri Omprakash Singh Chauhan Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-18.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-19',
    bookletOrder: 19,
    honoureeNameHi: 'श्री शिवकुमार सिंह कुशवाह जी',
    honoureeNameEn: 'Shri Shivkumar Singh Kushwah Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-19.jpg',
    sourcePage: 9,
  },
  {
    id: 'samaj-gaurav-20',
    bookletOrder: 20,
    honoureeNameHi: 'श्री वीरेंद्र सिंह गौतम जी',
    honoureeNameEn: 'Shri Virendra Singh Gautam Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-20.jpg',
    sourcePage: 9,
  },

  // --- Page 10 (18 Entries) ---
  {
    id: 'samaj-gaurav-21',
    bookletOrder: 21,
    honoureeNameHi: 'श्री जगदीश सिंह हजारी जी',
    honoureeNameEn: 'Shri Jagdish Singh Hazari Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-21.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-22',
    bookletOrder: 22,
    honoureeNameHi: 'पंडित श्री अवधेश अरुण पाण्डेय जी',
    honoureeNameEn: 'Pandit Shri Awadhesh Arun Pandey Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-22.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-23',
    bookletOrder: 23,
    honoureeNameHi: 'श्री संतोष सिंह जगन्नाथ सिंह दीक्षित जी',
    honoureeNameEn: 'Shri Santosh Singh Jagannath Singh Dixit Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-23.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-24',
    bookletOrder: 24,
    honoureeNameHi: 'श्री संजय सिंह दीक्षित जी (पत्रकार)',
    honoureeNameEn: 'Shri Sanjay Singh Dixit Ji (Journalist)',
    designationHi: 'पत्रकार',
    designationEn: 'Journalist',
    photoUrl: 'honours-photos/samaj-gaurav/sg-24.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-25',
    bookletOrder: 25,
    honoureeNameHi: 'श्रीमती प्रीति सिंह राठौर जी',
    honoureeNameEn: 'Smt. Preeti Singh Rathore Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-25.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-26',
    bookletOrder: 26,
    honoureeNameHi: 'डॉ. श्रीमती आरती सिंह ठाकुर जी.',
    honoureeNameEn: 'Dr. Smt. Aarti Singh Thakur Ji',
    designationHi: 'चिकित्सक / डॉ.',
    designationEn: 'Doctor',
    photoUrl: 'honours-photos/samaj-gaurav/sg-26.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-27',
    bookletOrder: 27,
    honoureeNameHi: 'श्रीमती विजया सिंह चौहान रघुवंशी जी',
    honoureeNameEn: 'Smt. Vijaya Singh Chauhan Raghuvanshi Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-27.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-28',
    bookletOrder: 28,
    honoureeNameHi: 'श्री विक्रम सिंह चौहान जी एवं श्रीमती अंजलि सिंह चौहान जी',
    honoureeNameEn: 'Shri Vikram Singh Chauhan Ji & Smt. Anjali Singh Chauhan Ji',
    designationHi: 'युगल सम्मान',
    designationEn: 'Couple Honour',
    isCouple: true,
    photoUrl: 'honours-photos/samaj-gaurav/sg-28.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-29',
    bookletOrder: 29,
    honoureeNameHi: 'श्री संजय सिंह गहलोद जी',
    honoureeNameEn: 'Shri Sanjay Singh Gahlod Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-29.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-30',
    bookletOrder: 30,
    honoureeNameHi: 'श्री सुशांत सिंह दीक्षित जी',
    honoureeNameEn: 'Shri Sushant Singh Dixit Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-30.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-31',
    bookletOrder: 31,
    honoureeNameHi: 'श्री गुलचंद सिंह बालचंद सिंह बर्ने जी',
    honoureeNameEn: 'Shri Gulchand Singh Balchand Singh Barne Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-31.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-32',
    bookletOrder: 32,
    honoureeNameHi: 'श्री उत्तम सिंह ठान सिंह राजपूत जी',
    honoureeNameEn: 'Shri Uttam Singh Than Singh Rajput Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-32.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-33',
    bookletOrder: 33,
    honoureeNameHi: 'श्री लहु सिंह फुल सिंह राजपूत जी',
    honoureeNameEn: 'Shri Lahu Singh Phul Singh Rajput Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-33.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-34',
    bookletOrder: 34,
    honoureeNameHi: 'श्री भारत सिंह श्याम राव पाटिल जी',
    honoureeNameEn: 'Shri Bharat Singh Shyam Rao Patil Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-34.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-35',
    bookletOrder: 35,
    honoureeNameHi: 'श्री बलवंत सिंह लक्ष्मण सिंह पाटिल जी',
    honoureeNameEn: 'Shri Balwant Singh Laxman Singh Patil Ji',
    photoUrl: 'honours-photos/samaj-gaurav/sg-35.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-36',
    bookletOrder: 36,
    honoureeNameHi: 'CA श्री सुमित सिंह चौहान जी',
    honoureeNameEn: 'CA Shri Sumit Singh Chauhan Ji',
    designationHi: 'चार्टर्ड अकाउंटेंट (CA)',
    designationEn: 'Chartered Accountant (CA)',
    photoUrl: 'honours-photos/samaj-gaurav/sg-36.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-37',
    bookletOrder: 37,
    honoureeNameHi: 'डॉ. प्रज्ञा सिंह रविन्द्र सिंह राजपूत जी',
    honoureeNameEn: 'Dr. Pragya Singh Ravindra Singh Rajput Ji',
    designationHi: 'चिकित्सक / डॉ.',
    designationEn: 'Doctor',
    photoUrl: 'honours-photos/samaj-gaurav/sg-37.jpg',
    sourcePage: 10,
  },
  {
    id: 'samaj-gaurav-38',
    bookletOrder: 38,
    honoureeNameHi: 'श्री गणेश सिंह गहलोद जी (पत्रकार)',
    honoureeNameEn: 'Shri Ganesh Singh Gahlod Ji (Journalist)',
    designationHi: 'पत्रकार',
    designationEn: 'Journalist',
    photoUrl: 'honours-photos/samaj-gaurav/sg-38.jpg',
    sourcePage: 10,
  },
];

export const SAMAJ_GAURAV_2026: SamajGauravEntry[] = RAW_SAMAJ_GAURAV_2026.map((g) => ({
  ...g,
  year: 2026,
  galleryUrls: [],
}));

export const MEDHAVI_SEED_SUBMISSIONS: KarmaSubmission[] = MEDHAVI_STUDENTS_2026.map((s) => ({
  id: s.id,
  refCode: `JSP-EDU-${String(s.bookletOrder).padStart(3, '0')}`,
  formType: 'meritorious_student',
  submittedByUid: 'official-sammelan-2026',
  submittedByEmail: 'sammelan@suryapunj.org',
  submittedByName: 'क्षत्रिय राजपूत एकता सम्मेलन 2026',
  status: 'approved' as ModerationStatus,
  createdAt: `2026-12-10T09:${String(s.bookletOrder).padStart(2, '0')}:00+05:30`,
  studentAward: {
    studentName: s.studentNameHi,
    className: s.className,
    percentage: s.percentage,
    schoolName: 'क्षत्रिय राजपूत एकता सम्मेलन सम्मान सूची 2026',
    district: 'बुरहानपुर (म.प्र.)',
    parentName: s.studentNameHi,
    contactPhone: '',
    photoUrl: s.photoUrl,
  },
}));

export const SAMAJ_GAURAV_SEED_SUBMISSIONS: KarmaSubmission[] = SAMAJ_GAURAV_2026.map((g) => ({
  id: g.id,
  refCode: `JSP-GRV-${String(g.bookletOrder).padStart(3, '0')}`,
  formType: 'samaj_gaurav',
  submittedByUid: 'official-sammelan-2026',
  submittedByEmail: 'sammelan@suryapunj.org',
  submittedByName: 'क्षत्रिय राजपूत एकता सम्मेलन 2026',
  status: 'approved' as ModerationStatus,
  createdAt: `2026-12-10T10:${String(g.bookletOrder).padStart(2, '0')}:00+05:30`,
  samajGaurav: {
    nomineeName: g.honoureeNameHi,
    field: g.designationHi || 'समाज गौरव सम्मान 2026',
    district: 'बुरहानपुर (म.प्र.)',
    achievements: g.designationHi
      ? `क्षत्रिय राजपूत एकता सम्मेलन 2026 — ${g.designationHi}`
      : 'क्षत्रिय राजपूत एकता सम्मेलन 2026 — समाज गौरव सम्मान',
    contactPhone: '',
    photoUrl: g.photoUrl,
  },
}));

export function getMedhaviCounts() {
  const class12 = MEDHAVI_STUDENTS_2026.filter((s) => s.className === '12th').length;
  const class10 = MEDHAVI_STUDENTS_2026.filter((s) => s.className === '10th').length;
  return {
    total: MEDHAVI_STUDENTS_2026.length,
    class12,
    class10,
    samajGaurav: SAMAJ_GAURAV_2026.length,
  };
}
