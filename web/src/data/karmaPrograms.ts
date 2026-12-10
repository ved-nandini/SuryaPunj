import type { AppKarmaConfig } from '../types/models';

export interface KarmaProgramOption {
  id: string;
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  eventDateIso: string;
  venueHi: string;
  venueEn: string;
  defaultCaptionHi: string;
  isPrimary?: boolean;
}

const DEFAULT_EVENT_DATE_ISO = '2026-12-13T08:00:00+05:30';
const DEFAULT_VENUE_HI =
  'स्वास्तिक मंगल परिसर, महात्मा ज्योतिबा फुले चौक, शाहपुर, जिला- बुरहानपुर (म.प्र.) 450445';
const DEFAULT_VENUE_EN =
  'Swastik Mangal Parisar, Mahatma Jyotiba Phule Chowk, Shahpur, Dist. Burhanpur (M.P.) 450445';

export function buildKarmaPrograms(config?: AppKarmaConfig | null): KarmaProgramOption[] {
  const eventDateIso = config?.eventDateIso || DEFAULT_EVENT_DATE_ISO;
  const venueHi = config?.venueHi || DEFAULT_VENUE_HI;
  const venueEn = config?.venueEn || DEFAULT_VENUE_EN;

  return [
    {
      id: 'sammelan-2026',
      titleHi: 'क्षत्रिय राजपूत एकता सम्मेलन 2026',
      titleEn: 'Kshatriya Rajput Ekta Sammelan 2026',
      subtitleHi: '13 दिसंबर 2026 • विवाह परिचय, मेधावी छात्र एवं समाज गौरव सम्मान',
      subtitleEn: '13 Dec 2026 • Matrimonial, Student Awards & Samaj Gaurav',
      eventDateIso,
      venueHi,
      venueEn,
      defaultCaptionHi: 'क्षत्रिय राजपूत एकता सम्मेलन 2026 — विशेष कार्यक्रम अपडेट',
      isPrimary: true,
    },
    {
      id: 'vivah-parichay-2026',
      titleHi: 'विवाह परिचय सम्मेलन 2026',
      titleEn: 'Vivah Parichay Sammelan 2026',
      subtitleHi: 'युवक-युवती परिचय पुस्तिका व लाइव डायरेक्टरी मंच',
      subtitleEn: 'Matrimonial Introduction & Live Directory Stage',
      eventDateIso,
      venueHi,
      venueEn,
      defaultCaptionHi: 'विवाह परिचय सम्मेलन 2026 — युवक-युवती परिचय अपडेट',
    },
    {
      id: 'medhavi-chhatra-2026',
      titleHi: 'मेधावी छात्र सम्मान समारोह 2026',
      titleEn: 'Meritorious Student Felicitation 2026',
      subtitleHi: 'कक्षा 10वीं एवं 12वीं में 75%+ अंक प्राप्त विद्यार्थियों का सम्मान',
      subtitleEn: 'Honouring 10th & 12th Board Achievers (75%+)',
      eventDateIso,
      venueHi,
      venueEn,
      defaultCaptionHi: 'मेधावी छात्र सम्मान समारोह 2026 — सम्मान सूचना',
    },
    {
      id: 'samaj-gaurav-2026',
      titleHi: 'समाज गौरव सम्मान समारोह 2026',
      titleEn: 'Samaj Gaurav Honour Awards 2026',
      subtitleHi: 'शिक्षा, प्रशासन, समाज सेवा, उद्यम व कृषि विभूतियों का अभिनंदन',
      subtitleEn: 'Celebrating Community Leaders & Achievers',
      eventDateIso,
      venueHi,
      venueEn,
      defaultCaptionHi: 'समाज गौरव सम्मान समारोह 2026 — विशेष सूचना',
    },
  ];
}
