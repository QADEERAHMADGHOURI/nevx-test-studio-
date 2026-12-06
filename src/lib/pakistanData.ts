export const BOOK_CATEGORIES = [
  'School Books',
  'College Books',
  'University Books',
  'Entry Test Books',
  'Notes',
  'Novels',
  'Past Papers',
] as const;

export type BookCategory = (typeof BOOK_CATEGORIES)[number];

export const BOOK_CONDITIONS = ['New', 'Like New', 'Good', 'Used'] as const;
export type BookCondition = (typeof BOOK_CONDITIONS)[number];

export const LISTING_TYPES = ['For Sale', 'Free/Donate', 'Exchange'] as const;
export type ListingType = (typeof LISTING_TYPES)[number];

export interface CityLocation {
  city: string;
  areas: string[];
}

export interface ProvinceLocation {
  province: string;
  cities: CityLocation[];
}

export const PAKISTAN_LOCATIONS: ProvinceLocation[] = [
  {
    province: 'Punjab',
    cities: [
      {
        city: 'Faisalabad',
        areas: [
          'Peoples Colony',
          'D Ground',
          'Madina Town',
          'Jinnah Colony',
          'Kohinoor City',
          'Samanabad',
          'Gulberg',
          'GCUF Main Campus Gate',
        ],
      },
      {
        city: 'Lahore',
        areas: [
          'Gulberg III',
          'DHA Phase 5',
          'Johar Town',
          'Model Town',
          'Iqbal Town',
          'Garden Town',
          'UET GT Road',
          'PU New Campus',
        ],
      },
      {
        city: 'Multan',
        areas: [
          'Bosan Road',
          'Model Town',
          'Gulgasht Colony',
          'Cantt',
          'Shah Rukn-e-Alam',
          'BZU Campus Gate',
        ],
      },
      {
        city: 'Rawalpindi',
        areas: ['Satellite Town', 'Chaklala Scheme 3', 'Saddar', 'Bahria Town', 'Shamsabad'],
      },
      {
        city: 'Gujranwala',
        areas: ['Model Town', 'Satellite Town', 'Peoples Colony', 'DC Colony'],
      },
      {
        city: 'Bahawalpur',
        areas: ['Model Town A', 'Satellite Town', 'Baghdad-ul-Jadid Campus'],
      },
    ],
  },
  {
    province: 'Islamabad Capital Territory',
    cities: [
      {
        city: 'Islamabad',
        areas: [
          'H-12 NUST Gate',
          'G-10 Markaz',
          'F-10 Markaz',
          'F-8',
          'I-8',
          'G-11',
          'IIU H-10 Campus',
          'QAU University Road',
        ],
      },
    ],
  },
  {
    province: 'Sindh',
    cities: [
      {
        city: 'Karachi',
        areas: [
          'Gulshan-e-Iqbal',
          'North Nazimabad',
          'Clifton',
          'DHA Phase 6',
          'PECHS',
          'KU University Road',
          'Saddar Urdu Bazaar',
        ],
      },
      {
        city: 'Hyderabad',
        areas: ['Latifabad', 'Qasimabad', 'Jamshoro University Town'],
      },
    ],
  },
  {
    province: 'Khyber Pakhtunkhwa',
    cities: [
      {
        city: 'Peshawar',
        areas: ['University Town', 'Hayatabad', 'Saddar', 'Gulbahar'],
      },
      {
        city: 'Abbottabad',
        areas: ['Supply', 'Mandian', 'COMSATS Road'],
      },
    ],
  },
  {
    province: 'Balochistan',
    cities: [
      {
        city: 'Quetta',
        areas: ['Sariab Road', 'Jinnah Town', 'Model Town', 'Cantt'],
      },
    ],
  },
];

export const POPULAR_CITIES = ['Faisalabad', 'Lahore', 'Islamabad', 'Karachi', 'Multan'] as const;

export interface ApprovedInstitutionDomain {
  domain: string;
  institutionName: string;
  city: string;
  province: string;
}

export const APPROVED_INSTITUTION_DOMAINS: ApprovedInstitutionDomain[] = [
  { domain: 'gcuf.edu.pk', institutionName: 'Government College University Faisalabad (GCUF)', city: 'Faisalabad', province: 'Punjab' },
  { domain: 'uaf.edu.pk', institutionName: 'University of Agriculture Faisalabad (UAF)', city: 'Faisalabad', province: 'Punjab' },
  { domain: 'uet.edu.pk', institutionName: 'University of Engineering & Technology (UET Lahore)', city: 'Lahore', province: 'Punjab' },
  { domain: 'pu.edu.pk', institutionName: 'University of the Punjab (PU)', city: 'Lahore', province: 'Punjab' },
  { domain: 'lums.edu.pk', institutionName: 'Lahore University of Management Sciences (LUMS)', city: 'Lahore', province: 'Punjab' },
  { domain: 'nust.edu.pk', institutionName: 'National University of Sciences & Technology (NUST)', city: 'Islamabad', province: 'Islamabad Capital Territory' },
  { domain: 'comsats.edu.pk', institutionName: 'COMSATS University Islamabad', city: 'Islamabad', province: 'Islamabad Capital Territory' },
  { domain: 'iiu.edu.pk', institutionName: 'International Islamic University Islamabad', city: 'Islamabad', province: 'Islamabad Capital Territory' },
  { domain: 'qau.edu.pk', institutionName: 'Quaid-i-Azam University', city: 'Islamabad', province: 'Islamabad Capital Territory' },
  { domain: 'nu.edu.pk', institutionName: 'FAST NUCES', city: 'Karachi', province: 'Sindh' },
  { domain: 'iba.edu.pk', institutionName: 'Institute of Business Administration (IBA Karachi)', city: 'Karachi', province: 'Sindh' },
  { domain: 'uok.edu.pk', institutionName: 'University of Karachi', city: 'Karachi', province: 'Sindh' },
  { domain: 'bzu.edu.pk', institutionName: 'Bahauddin Zakariya University (BZU)', city: 'Multan', province: 'Punjab' },
  { domain: 'kemu.edu.pk', institutionName: 'King Edward Medical University', city: 'Lahore', province: 'Punjab' },
  { domain: 'giki.edu.pk', institutionName: 'GIK Institute of Engineering Sciences', city: 'Peshawar', province: 'Khyber Pakhtunkhwa' },
];

export type LanguageCode = 'en' | 'ur';

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    brand: string;
    tagline: string;
    heroHeadline: string;
    heroSubhead: string;
    trustLine: string;
    browseBooks: string;
    sellABook: string;
    searchPlaceholder: string;
    searchButton: string;
    navHome: string;
    navBuy: string;
    navSell: string;
    navFree: string;
    navGroups: string;
    navRequests: string;
    navMessages: string;
    navSaved: string;
    navProfile: string;
    safetyMessage: string;
    categoriesTitle: string;
    latestListingsTitle: string;
    featuredGroupsTitle: string;
    freeBooksTitle: string;
    bookRequestsTitle: string;
    popularCitiesTitle: string;
    trustTitle: string;
    freeBadge: string;
    contactSeller: string;
    chatWithSeller: string;
    saveBook: string;
    savedBook: string;
    reportListing: string;
    reserveFreeBook: string;
    signIn: string;
    signOut: string;
  }
> = {
  en: {
    brand: 'nevx store',
    tagline: 'Buy & Sell Books, Student to Student',
    heroHeadline: 'Your next book is already nearby.',
    heroSubhead:
      'Buy, sell, exchange, or donate textbooks across Pakistan directly student to student — or trade inside verified Campus Groups.',
    trustLine: 'Verified students. Safer campus exchange.',
    browseBooks: 'Explore books',
    sellABook: 'Sell a book',
    searchPlaceholder: 'Search by title, course, author, or campus',
    searchButton: 'Search',
    navHome: 'Home',
    navBuy: 'Browse',
    navSell: 'Sell a book',
    navFree: 'Free Books',
    navGroups: 'Campus Groups',
    navRequests: 'Requests',
    navMessages: 'Messages',
    navSaved: 'Saved Books',
    navProfile: 'Profile',
    safetyMessage:
      'Meet in a public place. Never share OTP, password, bank PIN, or unnecessary personal information.',
    categoriesTitle: 'Browse by Academic Track',
    latestListingsTitle: 'Latest Student Listings',
    featuredGroupsTitle: 'Verified Campus Groups',
    freeBooksTitle: 'Free Books & Donations',
    bookRequestsTitle: 'Active Book Requests',
    popularCitiesTitle: 'Popular Student Cities',
    trustTitle: 'Built for Safe Campus Exchanges',
    freeBadge: 'FREE',
    contactSeller: 'Contact Seller',
    chatWithSeller: 'Chat with Seller',
    saveBook: 'Save Book',
    savedBook: 'Saved',
    reportListing: 'Report Listing',
    reserveFreeBook: 'Reserve Free Book',
    signIn: 'Sign In',
    signOut: 'Sign Out',
  },
  ur: {
    brand: 'nevx store',
    tagline: 'طلبہ سے طلبہ تک کتابوں کی خرید و فروخت',
    heroHeadline: 'آپ کی اگلی کتاب آپ کے بالکل قریب ہے۔',
    heroSubhead:
      'پاکستان بھر میں درسی کتابیں، نوٹس اور ماضی کے پرچے براہِ راست طلبہ کے درمیان خریدیں، بیچیں، تبدیل کریں یا مفت عطیہ کریں۔',
    trustLine: 'تصدیق شدہ طلبہ۔ محفوظ کیمپس تبادلہ۔',
    browseBooks: 'کتابیں دیکھیں',
    sellABook: 'کتاب بیچیں',
    searchPlaceholder: 'کتاب کا نام، کورس، مصنف یا کیمپس تلاش کریں',
    searchButton: 'تلاش کریں',
    navHome: 'ہوم',
    navBuy: 'کتابیں دیکھیں',
    navSell: 'کتاب بیچیں',
    navFree: 'مفت کتابیں',
    navGroups: 'کیمپس گروپس',
    navRequests: 'درخواستیں',
    navMessages: 'پیغامات',
    navSaved: 'محفوظ کتابیں',
    navProfile: 'پروفائل',
    safetyMessage:
      'ہمیشہ عوامی جگہ پر ملاقات کریں۔ کبھی بھی او ٹی پی، پاس ورڈ، بینک پن یا غیر ضروری ذاتی معلومات شیئر نہ کریں۔',
    categoriesTitle: 'تعلیمی زمرہ جات',
    latestListingsTitle: 'تازہ ترین کتابیں',
    featuredGroupsTitle: 'تصدیق شدہ کیمپس گروپس',
    freeBooksTitle: 'مفت کتابیں اور عطیات',
    bookRequestsTitle: 'طلبہ کی درخواستیں',
    popularCitiesTitle: 'مشہور تعلیمی شہر',
    trustTitle: 'محفوظ کیمپس تبادلے کے لیے تیار کردہ',
    freeBadge: 'مفت',
    contactSeller: 'فروخت کنندہ سے رابطہ',
    chatWithSeller: 'فروخت کنندہ سے چیٹ',
    saveBook: 'محفوظ کریں',
    savedBook: 'محفوظ شدہ',
    reportListing: 'رپورٹ کریں',
    reserveFreeBook: 'مفت کتاب محفوظ کریں',
    signIn: 'سائن ان',
    signOut: 'سائن آؤٹ',
  },
};

export const GENERATED_IMAGES = {
  heroCampus: '/src/assets/images/hero_campus_books_1796541509909.jpg',
  bookAlgorithms: '/src/assets/images/book_cs_algorithms_1796541509051.jpg',
  bookPhysics: '/src/assets/images/book_fsc_physics_1796541510198.jpg',
  bookMdcat: '/src/assets/images/book_mdcat_prep_1796541510536.jpg',
  bookLiterature: '/src/assets/images/book_urdu_literature_1796541510923.jpg',
  campusGcuf: '/src/assets/images/campus_gcuf_banner_1796541511265.jpg',
} as const;
