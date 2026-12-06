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

export interface TranslationDictionary {
  brand: string;
  tagline: string;
  heroHeadline: string;
  heroSubhead: string;
  trustLine: string;
  browseBooks: string;
  sellABook: string;
  searchPlaceholder: string;
  searchButton: string;
  nearbyLabel: string;
  viewAllBooks: string;
  browseAll: string;
  allCampusGroups: string;
  exploreFreeBooks: string;
  postARequest: string;
  viewAndRespondRequests: string;
  navHome: string;
  navBuy: string;
  navSell: string;
  navFree: string;
  navGroups: string;
  navRequests: string;
  navMessages: string;
  navSaved: string;
  navProfile: string;
  homeAria: string;
  menuTitle: string;
  openMenu: string;
  closeMenu: string;
  moreLabel: string;
  switchToUrdu: string;
  switchToEnglish: string;
  adminConsole: string;
  adminSetup: string;
  privacyAndSafety: string;
  safetyMessage: string;
  categoriesTitle: string;
  latestListingsTitle: string;
  featuredGroupsTitle: string;
  freeBooksTitle: string;
  bookRequestsTitle: string;
  popularCitiesTitle: string;
  trustTitle: string;
  trustCard1Title: string;
  trustCard1BodyPre: string;
  trustCard1BodyPost: string;
  trustCard2Title: string;
  trustCard2Body: string;
  trustCard3Title: string;
  freeBadge: string;
  exchangeBadge: string;
  membersWord: string;
  privateLabel: string;
  donationLabel: string;
  budgetPrefix: string;
  campusGroupTag: string;
  verifiedPeers: string;
  directHandoverNote: string;
  movePointerToReveal: string;
  deskAriaLabel: string;
  tryAgain: string;
  loadErrorBanner: string;
  emptyLatest: string;
  emptyGroups: string;
  emptyFree: string;
  emptyRequests: string;
  browseTitle: string;
  browseSub: string;
  freeTitle: string;
  freeSub: string;
  filtersTitle: string;
  hideFilters: string;
  resetFilters: string;
  sortLatest: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  categoryLabel: string;
  allCategories: string;
  listingTypeLabel: string;
  allTypes: string;
  conditionLabel: string;
  anyCondition: string;
  minPkr: string;
  maxPkr: string;
  provinceLabel: string;
  allPakistan: string;
  cityLabel: string;
  allCities: string;
  areaLabel: string;
  allAreas: string;
  campusGroupFilterLabel: string;
  allInstitutions: string;
  showingPrefix: string;
  bookSingular: string;
  bookPlural: string;
  noBooksTitle: string;
  noBooksSub: string;
  clearFilters: string;
  searchBooksAria: string;
  sortListingsAria: string;
  campusPrefix: string;
  verifiedStudent: string;
  verifiedTeacher: string;
  contactSeller: string;
  chatWithSeller: string;
  saveBook: string;
  savedBook: string;
  reportListing: string;
  reserveFreeBook: string;
  signIn: string;
  signOut: string;
  backToBooks: string;
  byAuthor: string;
  postedLabel: string;
  postedBy: string;
  campusGroupPrefix: string;
  sellerPhoneNumber: string;
  reservationMinePrefix: string;
  reservationBusy: string;
  meetupLocationLabel: string;
  reserveNoteLabel: string;
  reserveNotePlaceholder: string;
  confirmFreeReservation: string;
  submittingReservation: string;
  checking: string;
  blockUser: string;
  reasonForReport: string;
  reportReason1: string;
  reportReason2: string;
  reportReason3: string;
  reportReason4: string;
  reportDetailsPlaceholder: string;
  submitReport: string;
  sending: string;
  relatedBooksTitle: string;
  listingUnavailable: string;
  goBack: string;
  campusGroupsTitle: string;
  campusGroupsSub: string;
  createCampusGroup: string;
  allCampusGroupsBtn: string;
  verifiedAccessRequired: string;
  verifyEduTitle: string;
  verifyAndJoinBtn: string;
  encryptedIdTitle: string;
  institutionNamePlaceholder: string;
  uploadEncryptedIdBtn: string;
  signInToVerifyBtn: string;
  submitNewGroupTitle: string;
  groupNameLabel: string;
  groupNamePlaceholder: string;
  institutionLabel: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  makePrivateGroupLabel: string;
  cancel: string;
  submitForAdminApproval: string;
  submitting: string;
  pendingApprovalBadge: string;
  openGroup: string;
  memberBadge: string;
  approvalPendingBtn: string;
  joinCampusGroupBtn: string;
  tabBuy: string;
  tabSellInGroup: string;
  tabFree: string;
  tabRequests: string;
  tabMembers: string;
  postToGroupPrefix: string;
  postToGroupSub: string;
  sellOrDonateHere: string;
  noGroupBuyBooks: string;
  noGroupFreeBooks: string;
  noGroupRequests: string;
  requestedByPrefix: string;
  joinToViewMembers: string;
  approve: string;
  makeModerator: string;
  mute: string;
  remove: string;
  noGroupsYet: string;
  unableLoadGroups: string;
  requestsTitle: string;
  requestsSub: string;
  postBookRequest: string;
  requestABookTitle: string;
  bookNameLabel: string;
  bookNamePlaceholder: string;
  subjectLabel: string;
  subjectPlaceholder: string;
  courseInfoLabel: string;
  courseInfoPlaceholder: string;
  preferredConditionLabel: string;
  budgetLabel: string;
  optionalCampusGroupLabel: string;
  allStudentsInPrefix: string;
  postRequestBtn: string;
  posting: string;
  noRequestsYet: string;
  preferredPrefix: string;
  cityPrefix: string;
  seekingDonation: string;
  offerBook: string;
  statusOpen: string;
  statusFound: string;
  statusClosed: string;
  unableLoadRequests: string;
  sellSignInTitle: string;
  sellSignInSub: string;
  sellSignInCta: string;
  sellPageTitle: string;
  sellPageSub: string;
  freeZeroBadge: string;
  step1Label: string;
  step2Label: string;
  step3Label: string;
  step4Label: string;
  bookTitleLabel: string;
  bookTitlePlaceholder: string;
  authorPublisherLabel: string;
  authorPublisherPlaceholder: string;
  pricePkrLabel: string;
  estValuePkrLabel: string;
  willShowFree: string;
  descLabel: string;
  descPlaceholder: string;
  photosLabel: string;
  uploadPhoto: string;
  uploading: string;
  useSamplePrefix: string;
  provincePakistanLabel: string;
  areaColonyLabel: string;
  contactPhoneHiddenLabel: string;
  visibilityLabel: string;
  publicStoreOpt: string;
  selectedGroupOnlyOpt: string;
  optionalSuffix: string;
  noneGeneralPublic: string;
  sellPrivacyFootNote: string;
  publishBookListing: string;
  publishing: string;
  pleaseCorrectFields: string;
  msgSignInTitle: string;
  msgSignInSub: string;
  loadingChats: string;
  noConversations: string;
  startConversation: string;
  saySalamPrompt: string;
  writeMessagePlaceholder: string;
  send: string;
  sendMessageAria: string;
  selectConversation: string;
  rePrefix: string;
  dashSignInTitle: string;
  dashSignInSub: string;
  dashSignInCta: string;
  adminConsoleBtn: string;
  tabMyListings: string;
  tabSavedBooks: string;
  tabReservations: string;
  tabMyGroups: string;
  tabMyRequests: string;
  tabProfileVerification: string;
  refreshingDash: string;
  noPostedListings: string;
  sellOrDonateBookBtn: string;
  statusLabel: string;
  markSold: string;
  markGiven: string;
  markExchanged: string;
  pause: string;
  resume: string;
  deleteLabel: string;
  noSavedBooks: string;
  noReservations: string;
  donorPrefix: string;
  meetupPrefix: string;
  decline: string;
  cancelReservation: string;
  noJoinedGroups: string;
  open: string;
  noMyRequests: string;
  profileSettingsTitle: string;
  fullNameLabel: string;
  saveProfile: string;
  saving: string;
  contactOtpStatus: string;
  verified: string;
  pendingOtpVerification: string;
  enterOtpPrompt: string;
  sixDigitPlaceholder: string;
  verifyBtn: string;
  resendCodeIn: string;
  sendVerificationCode: string;
  campusVerificationTitle: string;
  verifyAsPrefix: string;
  studentWord: string;
  teacherWord: string;
  showPassword: string;
  hidePassword: string;
  backToSignIn: string;
  areaPlaceholder: string;
  option1EduLabel: string;
  option2IdLabel: string;
  instInputPlaceholder: string;
  uploadIdPhoto: string;
  blockedAccountsTitle: string;
  unblock: string;
  privacyPolicyLink: string;
  deleteAccountBtn: string;
  accountModalTitle: string;
  closeAuthModalAria: string;
  createAccountTab: string;
  continueGoogle: string;
  connectingGoogle: string;
  orUseEmailPhone: string;
  emailOrMobileLabel: string;
  passwordLabel: string;
  securityCheckPrefix: string;
  enterAnswerPlaceholder: string;
  signingIn: string;
  forgotPassword: string;
  fullNamePlaceholder: string;
  emailOrPakPhoneLabel: string;
  passwordReqLabel: string;
  areaColonySimple: string;
  creatingAccount: string;
  createFreeAccountBtn: string;
  otpSentBannerTitle: string;
  otpSentBannerSub: string;
  sixDigitCodeLabel: string;
  verifying: string;
  verifyCodeBtn: string;
  resendCode: string;
  verifyLaterProfile: string;
  accountEmailOrPhone: string;
  sendResetInstruction: string;
  resetTokenPrompt: string;
  resetTokenPlaceholder: string;
  newPasswordPlaceholder: string;
  updatePassword: string;
  adminClaimNote: string;
  adminNamePlaceholder: string;
  adminPasswordPlaceholder: string;
  setupPasscodePlaceholder: string;
  claiming: string;
  activateAdmin: string;
  googlePopupClosed: string;
  googleSignInFailed: string;
  signInFailed: string;
  createAccountFailed: string;
  verificationFailed: string;
  resendFailed: string;
  resetReqFailed: string;
  resetConfirmFailed: string;
  adminSetupFailed: string;
  privacyModalTitle: string;
  closePrivacyAria: string;
  privacyLocTitle: string;
  privacyLocBody: string;
  privacyPhoneTitle: string;
  privacyPhoneBody: string;
  privacyIdTitle: string;
  privacyIdBody: string;
  privacyHandoverTitle: string;
  privacyHandoverBody: string;
  privacyDeleteTitle: string;
  privacyDeleteBody: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  en: {
    brand: 'nevx store',
    tagline: 'Buy & Sell Books, Student to Student',
    heroHeadline: 'Your next book is already nearby.',
    heroSubhead:
      'Buy, sell, exchange, or donate textbooks across Pakistan directly student to student — or trade inside verified Campus Groups.',
    trustLine: 'Verified students. Safer campus exchange.',
    browseBooks: 'Explore books',
    sellABook: 'Sell a book',
    searchPlaceholder: 'Search title, course, or city',
    searchButton: 'Search',
    nearbyLabel: 'Nearby:',
    viewAllBooks: 'View all books',
    browseAll: 'Browse all',
    allCampusGroups: 'All Campus Groups',
    exploreFreeBooks: 'Explore Free Books',
    postARequest: 'Post a Request',
    viewAndRespondRequests: 'View & Respond to Student Requests',
    navHome: 'Home',
    navBuy: 'Browse',
    navSell: 'Sell a book',
    navFree: 'Free Books',
    navGroups: 'Campus Groups',
    navRequests: 'Requests',
    navMessages: 'Messages',
    navSaved: 'Saved Books',
    navProfile: 'Profile',
    homeAria: 'Nevx Store Home',
    menuTitle: 'Nevx Store Menu',
    openMenu: 'Open menu',
    closeMenu: 'Close navigation menu',
    moreLabel: 'More',
    switchToUrdu: 'اردو زبان',
    switchToEnglish: 'English',
    adminConsole: 'Admin Console',
    adminSetup: 'Admin Setup',
    privacyAndSafety: 'Privacy & Safety',
    safetyMessage:
      'Meet in a public place. Never share OTP, password, bank PIN, or unnecessary personal information.',
    categoriesTitle: 'Browse by Academic Track',
    latestListingsTitle: 'Latest Student Listings',
    featuredGroupsTitle: 'Verified Campus Groups',
    freeBooksTitle: 'Free Books & Donations',
    bookRequestsTitle: 'Active Book Requests',
    popularCitiesTitle: 'Popular Student Cities',
    trustTitle: 'Built for Safe Campus Exchanges',
    trustCard1Title: 'Verified Students & Teachers',
    trustCard1BodyPre: 'Official ',
    trustCard1BodyPost: ' domain checks and private encrypted ID review keep campus circles authentic.',
    trustCard2Title: 'City & Area Privacy',
    trustCard2Body:
      'Home addresses stay private and phone numbers remain hidden until you explicitly tap Contact Seller.',
    trustCard3Title: 'Safe Campus Meetups',
    freeBadge: 'FREE',
    exchangeBadge: 'Exchange',
    membersWord: 'members',
    privateLabel: 'Private',
    donationLabel: 'Donation',
    budgetPrefix: 'Budget PKR',
    campusGroupTag: 'Campus Group',
    verifiedPeers: 'Verified peers',
    directHandoverNote: 'Direct handover · Zero shopkeeper fee',
    movePointerToReveal: 'Move pointer to reveal',
    deskAriaLabel: 'Interactive calm blue study desk revealing local student book listings',
    tryAgain: 'Try Again',
    loadErrorBanner: 'Unable to load marketplace data right now. Please try again.',
    emptyLatest: 'No student book listings posted yet.',
    emptyGroups: 'No approved Campus Groups available yet.',
    emptyFree: 'No free book donations available right now.',
    emptyRequests: 'No open book requests right now.',
    browseTitle: 'Browse Student Books',
    browseSub: 'Filter by academic track, city, area, condition, Campus Group, or price in PKR.',
    freeTitle: 'Free Books & Student Donations',
    freeSub: 'Reserve donated textbooks for free campus pickup. One active reservation per book.',
    filtersTitle: 'Filters',
    hideFilters: 'Hide Filters',
    resetFilters: 'Reset',
    sortLatest: 'Sort: Latest First',
    sortPriceAsc: 'Sort: Price Low to High',
    sortPriceDesc: 'Sort: Price High to Low',
    categoryLabel: 'Category',
    allCategories: 'All Categories',
    listingTypeLabel: 'Listing Type',
    allTypes: 'All Types',
    conditionLabel: 'Condition',
    anyCondition: 'Any Condition',
    minPkr: 'Min PKR',
    maxPkr: 'Max PKR',
    provinceLabel: 'Province',
    allPakistan: 'All Pakistan',
    cityLabel: 'City',
    allCities: 'All Cities',
    areaLabel: 'Area / Colony',
    allAreas: 'All Areas',
    campusGroupFilterLabel: 'Campus Group',
    allInstitutions: 'All Institutions',
    showingPrefix: 'Showing',
    bookSingular: 'book',
    bookPlural: 'books',
    noBooksTitle: 'No books found here yet',
    noBooksSub: 'Try clearing some filters, or post a book for students in your city.',
    clearFilters: 'Clear Filters',
    searchBooksAria: 'Search books',
    sortListingsAria: 'Sort listings',
    campusPrefix: 'Campus:',
    verifiedStudent: 'Verified Student',
    verifiedTeacher: 'Verified Teacher',
    contactSeller: 'Contact Seller',
    chatWithSeller: 'Chat with Seller',
    saveBook: 'Save Book',
    savedBook: 'Saved',
    reportListing: 'Report Listing',
    reserveFreeBook: 'Reserve Free Book',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    backToBooks: 'Back to Books',
    byAuthor: 'By',
    postedLabel: 'Posted',
    postedBy: 'Posted by',
    campusGroupPrefix: 'Campus Group:',
    sellerPhoneNumber: 'Seller Phone Number',
    reservationMinePrefix: 'Your reservation is',
    reservationBusy: 'This free book currently has an active reservation.',
    meetupLocationLabel: 'Public Campus Meetup Location',
    reserveNoteLabel: 'Note to Donor (optional)',
    reserveNotePlaceholder: 'e.g. Need for BSCS Semester 2',
    confirmFreeReservation: 'Confirm Free Reservation',
    submittingReservation: 'Submitting Reservation...',
    checking: 'Checking...',
    blockUser: 'Block',
    reasonForReport: 'Reason for Report',
    reportReason1: 'Suspicious or misleading listing',
    reportReason2: 'Scam or advance payment demand',
    reportReason3: 'Inappropriate or fake content',
    reportReason4: 'Already sold / spam',
    reportDetailsPlaceholder: 'Optional details for moderators...',
    submitReport: 'Submit Report',
    sending: 'Sending...',
    relatedBooksTitle: 'Related Books',
    listingUnavailable: 'Book listing unavailable.',
    goBack: 'Go Back',
    campusGroupsTitle: 'Campus Groups',
    campusGroupsSub: 'Buy, sell, donate, and request books inside verified school, college, and university circles.',
    createCampusGroup: 'Create Campus Group',
    allCampusGroupsBtn: 'All Campus Groups',
    verifiedAccessRequired: 'Verified Campus Access Required',
    verifyEduTitle: '1. Verify Official .edu.pk Email',
    verifyAndJoinBtn: 'Verify & Join Group',
    encryptedIdTitle: '2. Encrypted ID Card Review',
    institutionNamePlaceholder: 'Institution name',
    uploadEncryptedIdBtn: 'Upload Encrypted ID (JPG/PNG/WebP)',
    signInToVerifyBtn: 'Sign In to Verify & Access',
    submitNewGroupTitle: 'Submit New Campus Group for Admin Approval',
    groupNameLabel: 'Group Name *',
    groupNamePlaceholder: 'e.g. PU New Campus Book Circle',
    institutionLabel: 'Institution *',
    descriptionLabel: 'Description *',
    descriptionPlaceholder: 'Describe subjects, departments, and safe campus library meetup location...',
    makePrivateGroupLabel: 'Make this a Private Campus Group (requires verified institution email or Student/Teacher ID)',
    cancel: 'Cancel',
    submitForAdminApproval: 'Submit for Admin Approval',
    submitting: 'Submitting...',
    pendingApprovalBadge: 'Pending Approval',
    openGroup: 'Open Group',
    memberBadge: 'Member',
    approvalPendingBtn: 'Approval Pending',
    joinCampusGroupBtn: 'Join Campus Group',
    tabBuy: 'Buy',
    tabSellInGroup: 'Sell in Group',
    tabFree: 'Free',
    tabRequests: 'Requests',
    tabMembers: 'Members',
    postToGroupPrefix: 'Post a Book to',
    postToGroupSub: 'Choose “Selected Campus Group Only” in the Sell form to share textbooks exclusively with campus peers.',
    sellOrDonateHere: 'Sell or Donate Here',
    noGroupBuyBooks: 'No books for sale in this Campus Group yet.',
    noGroupFreeBooks: 'No free books available in this Campus Group right now.',
    noGroupRequests: 'No requests posted in this Campus Group yet.',
    requestedByPrefix: 'Requested by',
    joinToViewMembers: 'Join this group to view verified campus members.',
    approve: 'Approve',
    makeModerator: 'Make Moderator',
    mute: 'Mute',
    remove: 'Remove',
    noGroupsYet: 'No Campus Groups available yet. Create the first one for your campus!',
    unableLoadGroups: 'Unable to load Campus Groups right now.',
    requestsTitle: 'Student Book Requests',
    requestsSub: 'Need a specific edition or semester textbook? Post your request and let campus seniors respond safely.',
    postBookRequest: 'Post Book Request',
    requestABookTitle: 'Request a Book',
    bookNameLabel: 'Book Name *',
    bookNamePlaceholder: 'e.g. Data Structures for BSCS Semester 3',
    subjectLabel: 'Subject *',
    subjectPlaceholder: 'e.g. Computer Science',
    courseInfoLabel: 'Course / Class / Semester *',
    courseInfoPlaceholder: 'e.g. BSCS Semester 3 or FSc Part 2',
    preferredConditionLabel: 'Preferred Condition',
    budgetLabel: 'Budget (PKR, 0 for free/donation)',
    optionalCampusGroupLabel: 'Optional Campus Group',
    allStudentsInPrefix: 'All Students in',
    postRequestBtn: 'Post Request',
    posting: 'Posting...',
    noRequestsYet: 'No book requests posted yet.',
    preferredPrefix: 'Preferred:',
    cityPrefix: 'City:',
    seekingDonation: 'Seeking Donation',
    offerBook: 'Offer Book',
    statusOpen: 'Open',
    statusFound: 'Found',
    statusClosed: 'Closed',
    unableLoadRequests: 'Unable to load student book requests right now.',
    sellSignInTitle: 'Sign in to Post a Book',
    sellSignInSub:
      'Posting on Nevx Store is 100% free for students and teachers. Create a free account or sign in to keep your campus marketplace safe.',
    sellSignInCta: 'Sign In / Create Free Account',
    sellPageTitle: 'Sell, Donate, or Exchange a Book',
    sellPageSub: 'Free student-to-student posting. Only city and area are shown publicly.',
    freeZeroBadge: 'FREE · PKR 0',
    step1Label: 'Book details',
    step2Label: 'Photos',
    step3Label: 'Price & location',
    step4Label: 'Publish',
    bookTitleLabel: 'Book Title *',
    bookTitlePlaceholder: 'e.g. Data Structures in C++ (4th Edition)',
    authorPublisherLabel: 'Author / Publisher *',
    authorPublisherPlaceholder: 'e.g. D.S. Malik or Punjab Textbook Board',
    pricePkrLabel: 'Price (PKR) *',
    estValuePkrLabel: 'Estimated Value (PKR)',
    willShowFree: 'This listing will show as FREE',
    descLabel: 'Description (class/semester, highlights, meetup campus gate) *',
    descPlaceholder: 'Describe edition, notes/highlights, and preferred public campus meetup spot...',
    photosLabel: 'Book Photos (JPG, PNG, or WebP, max 2.5 MB) *',
    uploadPhoto: 'Upload Photo',
    uploading: 'Uploading...',
    useSamplePrefix: 'Use',
    provincePakistanLabel: 'Province (Pakistan) *',
    areaColonyLabel: 'Area / Colony *',
    contactPhoneHiddenLabel: 'Contact Phone (Hidden by default) *',
    visibilityLabel: 'Listing Visibility',
    publicStoreOpt: 'Public Nevx Store',
    selectedGroupOnlyOpt: 'Selected Campus Group Only',
    optionalSuffix: '(Optional)',
    noneGeneralPublic: 'None / General Public',
    sellPrivacyFootNote: 'Your phone number is encrypted and revealed only through the protected Contact Seller action.',
    publishBookListing: 'Publish Book Listing',
    publishing: 'Publishing...',
    pleaseCorrectFields: 'Please correct the highlighted fields below.',
    msgSignInTitle: 'Sign In to Message Students',
    msgSignInSub: 'Keep book negotiations and campus library meetup coordination private and secure.',
    loadingChats: 'Loading chats...',
    noConversations: 'No conversations yet. Open any book listing and tap Chat with Seller.',
    startConversation: 'Start conversation',
    saySalamPrompt: 'Say Assalam-o-Alaikum! Coordinate a public campus pickup spot below.',
    writeMessagePlaceholder: 'Write a message...',
    send: 'Send',
    sendMessageAria: 'Send message',
    selectConversation: 'Select a conversation to view messages.',
    rePrefix: 'Re:',
    dashSignInTitle: 'Student Dashboard',
    dashSignInSub: 'Sign in to manage your book listings, saved books, reservations, Campus Groups, and verification badges.',
    dashSignInCta: 'Sign In / Create Account',
    adminConsoleBtn: 'Admin Console',
    tabMyListings: 'My Listings',
    tabSavedBooks: 'Saved Books',
    tabReservations: 'Reservations',
    tabMyGroups: 'My Campus Groups',
    tabMyRequests: 'My Requests',
    tabProfileVerification: 'Profile & Verification',
    refreshingDash: 'Refreshing dashboard...',
    noPostedListings: 'You have not posted any books yet.',
    sellOrDonateBookBtn: 'Sell or Donate a Book',
    statusLabel: 'Status:',
    markSold: 'Mark Sold',
    markGiven: 'Mark Given',
    markExchanged: 'Mark Exchanged',
    pause: 'Pause',
    resume: 'Resume',
    deleteLabel: 'Delete',
    noSavedBooks: 'No saved books yet. Tap the bookmark icon on any listing to save it here.',
    noReservations: 'No free book reservations yet.',
    donorPrefix: 'Donor:',
    meetupPrefix: 'Meetup:',
    decline: 'Decline',
    cancelReservation: 'Cancel Reservation',
    noJoinedGroups: 'You have not joined any Campus Groups yet.',
    open: 'Open',
    noMyRequests: 'You have not posted any book requests yet.',
    profileSettingsTitle: 'Profile Settings',
    fullNameLabel: 'Full Name',
    saveProfile: 'Save Profile',
    saving: 'Saving...',
    contactOtpStatus: 'Contact OTP Status',
    verified: 'Verified',
    pendingOtpVerification: 'Pending OTP verification',
    enterOtpPrompt: 'Enter the 6-digit code sent to your phone/email.',
    sixDigitPlaceholder: '6-digit code',
    verifyBtn: 'Verify',
    resendCodeIn: 'Resend code in',
    sendVerificationCode: 'Send verification code',
    campusVerificationTitle: 'Campus & Teacher Verification',
    verifyAsPrefix: 'Verify as',
    studentWord: 'Student',
    teacherWord: 'Teacher',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    backToSignIn: 'Back to Sign In',
    areaPlaceholder: 'e.g. Gulberg / Peoples Colony',
    option1EduLabel: 'Option 1: Official Institution Email (@gcuf.edu.pk, @uet.edu.pk, @nust.edu.pk, etc.)',
    option2IdLabel: 'Option 2: Encrypted Student/Teacher ID Upload (Private admin review; deleted after decision)',
    instInputPlaceholder: 'Your school, college, or university name',
    uploadIdPhoto: 'Upload ID Photo (JPG/PNG/WebP)',
    blockedAccountsTitle: 'Blocked Accounts',
    unblock: 'Unblock',
    privacyPolicyLink: 'Privacy Policy & Retention Rules',
    deleteAccountBtn: 'Delete My Account & Data',
    accountModalTitle: 'Nevx Store Account',
    closeAuthModalAria: 'Close authentication modal',
    createAccountTab: 'Create Account',
    continueGoogle: 'Continue with Google',
    connectingGoogle: 'Connecting Google...',
    orUseEmailPhone: 'or use email / phone',
    emailOrMobileLabel: 'Email or Mobile Number',
    passwordLabel: 'Password',
    securityCheckPrefix: 'Security Check:',
    enterAnswerPlaceholder: 'Enter answer',
    signingIn: 'Signing In...',
    forgotPassword: 'Forgot password?',
    fullNamePlaceholder: 'e.g. Ayesha Khan',
    emailOrPakPhoneLabel: 'Email (prefer .edu.pk) or Pakistani Mobile',
    passwordReqLabel: 'Password (8+ chars, letters & numbers)',
    areaColonySimple: 'Area / Colony',
    creatingAccount: 'Creating Account...',
    createFreeAccountBtn: 'Create Free Account',
    otpSentBannerTitle: 'Enter the 6-digit code sent to your phone/email.',
    otpSentBannerSub: 'Codes expire in 10 minutes (maximum 5 attempts). Never share your OTP with anyone.',
    sixDigitCodeLabel: '6-Digit Verification Code',
    verifying: 'Verifying...',
    verifyCodeBtn: 'Verify Code',
    resendCode: 'Resend code',
    verifyLaterProfile: 'Verify later in Profile',
    accountEmailOrPhone: 'Account Email or Phone',
    sendResetInstruction: 'Send Reset Instruction',
    resetTokenPrompt: 'Enter the one-time reset token from your email and choose a new password.',
    resetTokenPlaceholder: 'Reset token',
    newPasswordPlaceholder: 'New password',
    updatePassword: 'Update Password',
    adminClaimNote: 'First-run Platform Admin setup. Once claimed, this setup route locks automatically.',
    adminNamePlaceholder: 'Administrator Name',
    adminPasswordPlaceholder: 'Strong Admin Password (8+ chars, number)',
    setupPasscodePlaceholder: 'Setup Passcode (only if ADMIN_BOOT_PASSCODE is set)',
    claiming: 'Claiming...',
    activateAdmin: 'Activate Platform Admin',
    googlePopupClosed: 'Google sign-in popup was closed before completing.',
    googleSignInFailed: 'Unable to complete Google sign-in right now.',
    signInFailed: 'Unable to sign in right now.',
    createAccountFailed: 'Unable to create account.',
    verificationFailed: 'Verification failed.',
    resendFailed: 'Unable to resend code.',
    resetReqFailed: 'Unable to request reset.',
    resetConfirmFailed: 'Unable to reset password.',
    adminSetupFailed: 'Admin setup failed.',
    privacyModalTitle: 'Privacy & Safety Policy',
    closePrivacyAria: 'Close privacy policy',
    privacyLocTitle: 'Location Privacy:',
    privacyLocBody: 'Nevx Store displays only your City and Area/Colony (never your exact house or street address).',
    privacyPhoneTitle: 'Phone Number Protection:',
    privacyPhoneBody:
      'Seller phone numbers are encrypted at rest and omitted from all public listings and search results. Numbers are revealed only when an authenticated user clicks Contact Seller (rate-limited and logged).',
    privacyIdTitle: 'Campus ID Verification Documents:',
    privacyIdBody:
      'Uploaded student or teacher ID cards are encrypted with AES-256-GCM, accessible only to authorized platform reviewers, and permanently deleted immediately after review or within 30 days.',
    privacyHandoverTitle: 'Safe Handover Guidelines:',
    privacyHandoverBody:
      'Meet in a public campus library, main gate, or university café. Never share OTP codes, passwords, or bank PINs. Nevx Store does not collect bank cards or handle payments directly.',
    privacyDeleteTitle: 'Data Deletion:',
    privacyDeleteBody:
      'You may permanently delete your account, listings, saved books, and verification records anytime from Profile & Verification Settings.',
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
    searchPlaceholder: 'کتاب، کورس یا شہر تلاش کریں',
    searchButton: 'تلاش کریں',
    nearbyLabel: 'قریبی شہر:',
    viewAllBooks: 'تمام کتابیں دیکھیں',
    browseAll: 'سب دیکھیں',
    allCampusGroups: 'تمام کیمپس گروپس',
    exploreFreeBooks: 'مفت کتابیں دیکھیں',
    postARequest: 'درخواست پوسٹ کریں',
    viewAndRespondRequests: 'طلبہ کی درخواستیں دیکھیں اور جواب دیں',
    navHome: 'ہوم',
    navBuy: 'کتابیں دیکھیں',
    navSell: 'کتاب بیچیں',
    navFree: 'مفت کتابیں',
    navGroups: 'کیمپس گروپس',
    navRequests: 'درخواستیں',
    navMessages: 'پیغامات',
    navSaved: 'محفوظ کتابیں',
    navProfile: 'پروفائل',
    homeAria: 'نیوکس اسٹور ہوم',
    menuTitle: 'نیوکس اسٹور مینو',
    openMenu: 'مینو کھولیں',
    closeMenu: 'نیویگیشن مینو بند کریں',
    moreLabel: 'مزید',
    switchToUrdu: 'اردو زبان',
    switchToEnglish: 'English',
    adminConsole: 'ایڈمن کنسول',
    adminSetup: 'ایڈمن سیٹ اپ',
    privacyAndSafety: 'رازداری اور تحفظ',
    safetyMessage:
      'ہمیشہ عوامی جگہ پر ملاقات کریں۔ کبھی بھی او ٹی پی، پاس ورڈ، بینک پن یا غیر ضروری ذاتی معلومات شیئر نہ کریں۔',
    categoriesTitle: 'تعلیمی زمرہ جات',
    latestListingsTitle: 'تازہ ترین کتابیں',
    featuredGroupsTitle: 'تصدیق شدہ کیمپس گروپس',
    freeBooksTitle: 'مفت کتابیں اور عطیات',
    bookRequestsTitle: 'طلبہ کی درخواستیں',
    popularCitiesTitle: 'مشہور تعلیمی شہر',
    trustTitle: 'محفوظ کیمپس تبادلے کے لیے تیار کردہ',
    trustCard1Title: 'تصدیق شدہ طلبہ اور اساتذہ',
    trustCard1BodyPre: 'سرکاری ',
    trustCard1BodyPost: ' ای میل اور انکرپٹڈ شناختی کارڈ کی جانچ کیمپس حلقوں کو مستند بناتی ہے۔',
    trustCard2Title: 'شہر اور علاقے کی رازداری',
    trustCard2Body:
      'گھر کا پتہ نجی رہتا ہے اور فون نمبر اس وقت تک پوشیدہ رہتا ہے جب تک آپ فروخت کنندہ سے رابطہ نہ کریں۔',
    trustCard3Title: 'محفوظ کیمپس ملاقات',
    freeBadge: 'مفت',
    exchangeBadge: 'تبادلہ',
    membersWord: 'اراکین',
    privateLabel: 'نجی',
    donationLabel: 'عطیہ',
    budgetPrefix: 'بجٹ PKR',
    campusGroupTag: 'کیمپس گروپ',
    verifiedPeers: 'تصدیق شدہ ہم جماعت',
    directHandoverNote: 'براہِ راست تبادلہ · دکاندار فیس کے بغیر',
    movePointerToReveal: 'روشنی دیکھنے کے لیے پوائنٹر حرکت دیں',
    deskAriaLabel: 'مقامی طلبہ کی کتابوں کی فہرست دکھانے والا انٹرایکٹو مطالعہ ڈیسک',
    tryAgain: 'دوبارہ کوشش کریں',
    loadErrorBanner: 'اس وقت مارکیٹ پلیس کا ڈیٹا لوڈ نہیں ہو سکا۔ براہ کرم دوبارہ کوشش کریں۔',
    emptyLatest: 'ابھی تک کوئی کتاب پوسٹ نہیں کی گئی۔',
    emptyGroups: 'ابھی تک کوئی منظور شدہ کیمپس گروپ موجود نہیں ہے۔',
    emptyFree: 'اس وقت کوئی مفت کتاب دستیاب نہیں ہے۔',
    emptyRequests: 'اس وقت کتاب کی کوئی کھلی درخواست موجود نہیں ہے۔',
    browseTitle: 'طلبہ کی کتابیں دیکھیں',
    browseSub: 'تعلیمی زمرہ، شہر، علاقہ، حالت، کیمپس گروپ یا PKR قیمت کے مطابق تلاش کریں۔',
    freeTitle: 'مفت کتابیں اور طلبہ کے عطیات',
    freeSub: 'مفت کیمپس پک اپ کے لیے عطیہ کردہ کتابیں محفوظ کریں۔ ہر کتاب پر ایک فعال ریزرویشن۔',
    filtersTitle: 'فلٹرز',
    hideFilters: 'فلٹرز چھپائیں',
    resetFilters: 'ری سیٹ',
    sortLatest: 'ترتیب: تازہ ترین پہلے',
    sortPriceAsc: 'ترتیب: کم قیمت سے زیادہ',
    sortPriceDesc: 'ترتیب: زیادہ قیمت سے کم',
    categoryLabel: 'زمرہ',
    allCategories: 'تمام زمرہ جات',
    listingTypeLabel: 'اشتہار کی قسم',
    allTypes: 'تمام اقسام',
    conditionLabel: 'کتاب کی حالت',
    anyCondition: 'کوئی بھی حالت',
    minPkr: 'کم از کم PKR',
    maxPkr: 'زیادہ سے زیادہ PKR',
    provinceLabel: 'صوبہ',
    allPakistan: 'پورا پاکستان',
    cityLabel: 'شہر',
    allCities: 'تمام شہر',
    areaLabel: 'علاقہ / کالونی',
    allAreas: 'تمام علاقے',
    campusGroupFilterLabel: 'کیمپس گروپ',
    allInstitutions: 'تمام تعلیمی ادارے',
    showingPrefix: 'دکھائے جا رہے ہیں:',
    bookSingular: 'کتاب',
    bookPlural: 'کتابیں',
    noBooksTitle: 'یہاں ابھی کوئی کتاب نہیں ملی',
    noBooksSub: 'کچھ فلٹرز ہٹا کر دیکھیں، یا اپنے شہر کے طلبہ کے لیے کتاب پوسٹ کریں۔',
    clearFilters: 'فلٹرز صاف کریں',
    searchBooksAria: 'کتابیں تلاش کریں',
    sortListingsAria: 'کتابوں کی ترتیب',
    campusPrefix: 'کیمپس:',
    verifiedStudent: 'تصدیق شدہ طالب علم',
    verifiedTeacher: 'تصدیق شدہ استاد',
    contactSeller: 'فروخت کنندہ سے رابطہ',
    chatWithSeller: 'فروخت کنندہ سے چیٹ',
    saveBook: 'محفوظ کریں',
    savedBook: 'محفوظ شدہ',
    reportListing: 'رپورٹ کریں',
    reserveFreeBook: 'مفت کتاب محفوظ کریں',
    signIn: 'سائن ان',
    signOut: 'سائن آؤٹ',
    backToBooks: 'کتابوں پر واپس جائیں',
    byAuthor: 'مصنف:',
    postedLabel: 'پوسٹ کی تاریخ',
    postedBy: 'پوسٹ کنندہ',
    campusGroupPrefix: 'کیمپس گروپ:',
    sellerPhoneNumber: 'فروخت کنندہ کا فون نمبر',
    reservationMinePrefix: 'آپ کی ریزرویشن کی حالت:',
    reservationBusy: 'اس مفت کتاب پر اس وقت ایک ریزرویشن فعال ہے۔',
    meetupLocationLabel: 'عوامی کیمپس ملاقات کی جگہ',
    reserveNoteLabel: 'عطیہ کنندہ کے لیے نوٹ (اختیاری)',
    reserveNotePlaceholder: 'مثلاً BSCS سمسٹر 2 کے لیے درکار ہے',
    confirmFreeReservation: 'مفت ریزرویشن کی تصدیق کریں',
    submittingReservation: 'ریزرویشن بھیجی جا رہی ہے...',
    checking: 'جانچ ہو رہی ہے...',
    blockUser: 'بلاک کریں',
    reasonForReport: 'رپورٹ کی وجہ',
    reportReason1: 'مشکوک یا گمراہ کن اشتہار',
    reportReason2: 'دھوکہ دہی یا پیشگی ادائیگی کا مطالبہ',
    reportReason3: 'نامناسب یا جعلی مواد',
    reportReason4: 'پہلے سے فروخت شدہ / اسپام',
    reportDetailsPlaceholder: 'ماڈریٹرز کے لیے اختیاری تفصیلات...',
    submitReport: 'رپورٹ جمع کروائیں',
    sending: 'بھیجا جا رہا ہے...',
    relatedBooksTitle: 'متعلقہ کتابیں',
    listingUnavailable: 'کتاب کا اشتہار دستیاب نہیں ہے۔',
    goBack: 'واپس جائیں',
    campusGroupsTitle: 'کیمپس گروپس',
    campusGroupsSub: 'تصدیق شدہ اسکول، کالج اور یونیورسٹی حلقوں میں کتابیں خریدیں، بیچیں، عطیہ کریں اور طلب کریں۔',
    createCampusGroup: 'کیمپس گروپ بنائیں',
    allCampusGroupsBtn: 'تمام کیمپس گروپس',
    verifiedAccessRequired: 'تصدیق شدہ کیمپس رسائی درکار ہے',
    verifyEduTitle: '1۔ سرکاری .edu.pk ای میل کی تصدیق کریں',
    verifyAndJoinBtn: 'تصدیق کریں اور شامل ہوں',
    encryptedIdTitle: '2۔ انکرپٹڈ شناختی کارڈ کی جانچ',
    institutionNamePlaceholder: 'تعلیمی ادارے کا نام',
    uploadEncryptedIdBtn: 'انکرپٹڈ شناختی کارڈ اپ لوڈ کریں (JPG/PNG/WebP)',
    signInToVerifyBtn: 'تصدیق اور رسائی کے لیے سائن ان کریں',
    submitNewGroupTitle: 'ایڈمن منظوری کے لیے نیا کیمپس گروپ جمع کروائیں',
    groupNameLabel: 'گروپ کا نام *',
    groupNamePlaceholder: 'مثلاً PU نیو کیمپس بک سرکل',
    institutionLabel: 'تعلیمی ادارہ *',
    descriptionLabel: 'تفصیل *',
    descriptionPlaceholder: 'مضامین، شعبہ جات اور محفوظ کیمپس لائبریری ملاقات کی جگہ لکھیں...',
    makePrivateGroupLabel: 'اسے پرائیویٹ کیمپس گروپ بنائیں (تصدیق شدہ ادارہ جاتی ای میل یا شناختی کارڈ درکار ہوگا)',
    cancel: 'منسوخ کریں',
    submitForAdminApproval: 'منظوری کے لیے جمع کروائیں',
    submitting: 'جمع ہو رہا ہے...',
    pendingApprovalBadge: 'منظوری زیر التوا',
    openGroup: 'گروپ کھولیں',
    memberBadge: 'رکن',
    approvalPendingBtn: 'منظوری زیر التوا',
    joinCampusGroupBtn: 'کیمپس گروپ میں شامل ہوں',
    tabBuy: 'خریدیں',
    tabSellInGroup: 'گروپ میں بیچیں',
    tabFree: 'مفت',
    tabRequests: 'درخواستیں',
    tabMembers: 'اراکین',
    postToGroupPrefix: 'کتاب پوسٹ کریں:',
    postToGroupSub: 'صرف کیمپس کے ساتھیوں کے ساتھ کتابیں شیئر کرنے کے لیے سیل فارم میں “صرف منتخب کیمپس گروپ” منتخب کریں۔',
    sellOrDonateHere: 'یہاں بیچیں یا عطیہ کریں',
    noGroupBuyBooks: 'اس کیمپس گروپ میں ابھی فروخت کے لیے کوئی کتاب نہیں ہے۔',
    noGroupFreeBooks: 'اس وقت اس کیمپس گروپ میں کوئی مفت کتاب دستیاب نہیں ہے۔',
    noGroupRequests: 'اس کیمپس گروپ میں ابھی تک کوئی درخواست پوسٹ نہیں کی گئی۔',
    requestedByPrefix: 'درخواست گزار:',
    joinToViewMembers: 'تصدیق شدہ کیمپس اراکین دیکھنے کے لیے اس گروپ میں شامل ہوں۔',
    approve: 'منظور کریں',
    makeModerator: 'ماڈریٹر بنائیں',
    mute: 'میوٹ کریں',
    remove: 'ہٹائیں',
    noGroupsYet: 'ابھی تک کوئی کیمپس گروپ موجود نہیں ہے۔ اپنے کیمپس کا پہلا گروپ بنائیں۔',
    unableLoadGroups: 'اس وقت کیمپس گروپس لوڈ نہیں ہو سکے۔',
    requestsTitle: 'طلبہ کی کتابوں کی درخواستیں',
    requestsSub: 'کسی خاص ایڈیشن یا سمسٹر کی کتاب چاہیے؟ اپنی درخواست پوسٹ کریں تاکہ سینئرز محفوظ طریقے سے جواب دے سکیں۔',
    postBookRequest: 'کتاب کی درخواست پوسٹ کریں',
    requestABookTitle: 'کتاب کی درخواست کریں',
    bookNameLabel: 'کتاب کا نام *',
    bookNamePlaceholder: 'مثلاً Data Structures for BSCS Semester 3',
    subjectLabel: 'مضمون *',
    subjectPlaceholder: 'مثلاً کمپیوٹر سائنس',
    courseInfoLabel: 'کورس / کلاس / سمسٹر *',
    courseInfoPlaceholder: 'مثلاً BSCS سمسٹر 3 یا FSc پارٹ 2',
    preferredConditionLabel: 'پسندیدہ حالت',
    budgetLabel: 'بجٹ (PKR، مفت/عطیہ کے لیے 0 لکھیں)',
    optionalCampusGroupLabel: 'اختیاری کیمپس گروپ',
    allStudentsInPrefix: 'تمام طلبہ:',
    postRequestBtn: 'درخواست پوسٹ کریں',
    posting: 'پوسٹ ہو رہا ہے...',
    noRequestsYet: 'ابھی تک کتاب کی کوئی درخواست پوسٹ نہیں کی گئی۔',
    preferredPrefix: 'پسندیدہ حالت:',
    cityPrefix: 'شہر:',
    seekingDonation: 'عطیہ درکار ہے',
    offerBook: 'کتاب پیش کریں',
    statusOpen: 'کھلی ہے',
    statusFound: 'مل گئی',
    statusClosed: 'بند',
    unableLoadRequests: 'اس وقت کتابوں کی درخواستیں لوڈ نہیں ہو سکیں۔',
    sellSignInTitle: 'کتاب پوسٹ کرنے کے لیے سائن ان کریں',
    sellSignInSub:
      'نیوکس اسٹور پر طلبہ اور اساتذہ کے لیے اشتہار پوسٹ کرنا 100% مفت ہے۔ محفوظ کیمپس مارکیٹ پلیس کے لیے مفت اکاؤنٹ بنائیں یا سائن ان کریں۔',
    sellSignInCta: 'سائن ان / مفت اکاؤنٹ بنائیں',
    sellPageTitle: 'کتاب بیچیں، عطیہ کریں یا تبدیل کریں',
    sellPageSub: 'طلبہ سے طلبہ تک مفت پوسٹنگ۔ عوامی طور پر صرف شہر اور علاقہ دکھایا جاتا ہے۔',
    freeZeroBadge: 'مفت · PKR 0',
    step1Label: 'کتاب کی تفصیل',
    step2Label: 'تصاویر',
    step3Label: 'قیمت اور مقام',
    step4Label: 'شائع کریں',
    bookTitleLabel: 'کتاب کا عنوان *',
    bookTitlePlaceholder: 'مثلاً Data Structures in C++ (4th Edition)',
    authorPublisherLabel: 'مصنف / پبلشر *',
    authorPublisherPlaceholder: 'مثلاً D.S. Malik یا پنجاب ٹیکسٹ بک بورڈ',
    pricePkrLabel: 'قیمت (PKR) *',
    estValuePkrLabel: 'تخمینی قیمت (PKR)',
    willShowFree: 'یہ اشتہار مفت کے طور پر دکھایا جائے گا',
    descLabel: 'تفصیل (کلاس/سمسٹر، نوٹس، کیمپس ملاقات کی جگہ) *',
    descPlaceholder: 'ایڈیشن، نوٹس/نشان زدہ صفحات اور کیمپس ملاقات کی محفوظ جگہ لکھیں...',
    photosLabel: 'کتاب کی تصاویر (JPG، PNG، یا WebP، زیادہ سے زیادہ 2.5 MB) *',
    uploadPhoto: 'تصویر اپ لوڈ کریں',
    uploading: 'اپ لوڈ ہو رہا ہے...',
    useSamplePrefix: 'استعمال کریں:',
    provincePakistanLabel: 'صوبہ (پاکستان) *',
    areaColonyLabel: 'علاقہ / کالونی *',
    contactPhoneHiddenLabel: 'رابطہ فون نمبر (پہلے پوشیدہ) *',
    visibilityLabel: 'اشتہار کی رسائی',
    publicStoreOpt: 'عوامی نیوکس اسٹور',
    selectedGroupOnlyOpt: 'صرف منتخب کیمپس گروپ',
    optionalSuffix: '(اختیاری)',
    noneGeneralPublic: 'کوئی نہیں / عوامی',
    sellPrivacyFootNote: 'آپ کا فون نمبر انکرپٹڈ ہے اور صرف محفوظ رابطہ عمل کے ذریعے ظاہر کیا جاتا ہے۔',
    publishBookListing: 'کتاب کا اشتہار شائع کریں',
    publishing: 'شائع ہو رہا ہے...',
    pleaseCorrectFields: 'براہ کرم نیچے نشان زدہ خانوں کی تصحیح کریں۔',
    msgSignInTitle: 'طلبہ کو پیغام بھیجنے کے لیے سائن ان کریں',
    msgSignInSub: 'کتاب کے لین دین اور کیمپس لائبریری ملاقات کی ہم آہنگی کو نجی اور محفوظ رکھیں۔',
    loadingChats: 'چیٹس لوڈ ہو رہی ہیں...',
    noConversations: 'ابھی کوئی گفتگو نہیں ہے۔ کسی بھی کتاب کے اشتہار پر جا کر فروخت کنندہ سے چیٹ کریں۔',
    startConversation: 'گفتگو شروع کریں',
    saySalamPrompt: 'السلام علیکم کہیں اور نیچے عوامی کیمپس ملاقات کی جگہ طے کریں۔',
    writeMessagePlaceholder: 'پیغام لکھیں...',
    send: 'بھیجیں',
    sendMessageAria: 'پیغام بھیجیں',
    selectConversation: 'پیغامات دیکھنے کے لیے کوئی گفتگو منتخب کریں۔',
    rePrefix: 'جواب:',
    dashSignInTitle: 'طالب علم ڈیش بورڈ',
    dashSignInSub: 'اپنی کتابوں، محفوظ کتابوں، ریزرویشنز، کیمپس گروپس اور تصدیق کے بیجز کے لیے سائن ان کریں۔',
    dashSignInCta: 'سائن ان / اکاؤنٹ بنائیں',
    adminConsoleBtn: 'ایڈمن کنسول',
    tabMyListings: 'میرے اشتہارات',
    tabSavedBooks: 'محفوظ کتابیں',
    tabReservations: 'ریزرویشنز',
    tabMyGroups: 'میرے کیمپس گروپس',
    tabMyRequests: 'میری درخواستیں',
    tabProfileVerification: 'پروفائل اور تصدیق',
    refreshingDash: 'ڈیش بورڈ تازہ ہو رہا ہے...',
    noPostedListings: 'آپ نے ابھی تک کوئی کتاب پوسٹ نہیں کی۔',
    sellOrDonateBookBtn: 'کتاب بیچیں یا عطیہ کریں',
    statusLabel: 'حالت:',
    markSold: 'فروخت شدہ نشان زد کریں',
    markGiven: 'عطیہ شدہ نشان زد کریں',
    markExchanged: 'تبادلہ شدہ نشان زد کریں',
    pause: 'عارضی روکیں',
    resume: 'دوبارہ فعال کریں',
    deleteLabel: 'حذف کریں',
    noSavedBooks: 'ابھی کوئی محفوظ کتاب نہیں ہے۔ کسی بھی کتاب پر بک مارک آئیکن دبائیں۔',
    noReservations: 'ابھی کوئی مفت کتاب ریزرویشن نہیں ہے۔',
    donorPrefix: 'عطیہ کنندہ:',
    meetupPrefix: 'ملاقات:',
    decline: 'مسترد کریں',
    cancelReservation: 'ریزرویشن منسوخ کریں',
    noJoinedGroups: 'آپ ابھی کسی کیمپس گروپ میں شامل نہیں ہوئے۔',
    open: 'کھولیں',
    noMyRequests: 'آپ نے ابھی تک کتاب کی کوئی درخواست پوسٹ نہیں کی۔',
    profileSettingsTitle: 'پروفائل کی ترتیبات',
    fullNameLabel: 'پورا نام',
    saveProfile: 'پروفائل محفوظ کریں',
    saving: 'محفوظ ہو رہا ہے...',
    contactOtpStatus: 'رابطہ او ٹی پی کی حالت',
    verified: 'تصدیق شدہ',
    pendingOtpVerification: 'او ٹی پی تصدیق زیر التوا',
    enterOtpPrompt: 'اپنے فون یا ای میل پر موصول 6 ہندسوں کا کوڈ درج کریں۔',
    sixDigitPlaceholder: '6 ہندسوں کا کوڈ',
    verifyBtn: 'تصدیق کریں',
    resendCodeIn: 'کوڈ دوبارہ بھیجیں:',
    sendVerificationCode: 'تصدیقی کوڈ بھیجیں',
    campusVerificationTitle: 'کیمپس اور استاد کی تصدیق',
    verifyAsPrefix: 'بطور تصدیق:',
    studentWord: 'طالب علم',
    teacherWord: 'استاد',
    showPassword: 'پاس ورڈ دکھائیں',
    hidePassword: 'پاس ورڈ چھپائیں',
    backToSignIn: 'سائن ان پر واپس جائیں',
    areaPlaceholder: 'مثلاً گلبرگ / پیپلز کالونی',
    option1EduLabel: 'پہلا طریقہ: سرکاری تعلیمی ای میل (@gcuf.edu.pk، @uet.edu.pk، @nust.edu.pk وغیرہ)',
    option2IdLabel: 'دوسرا طریقہ: انکرپٹڈ طلبہ یا استاد کارڈ اپ لوڈ (فیصلے کے بعد حذف کر دیا جاتا ہے)',
    instInputPlaceholder: 'اپنے اسکول، کالج یا یونیورسٹی کا نام لکھیں',
    uploadIdPhoto: 'شناختی کارڈ تصویر اپ لوڈ کریں (JPG/PNG/WebP)',
    blockedAccountsTitle: 'بلاک شدہ اکاؤنٹس',
    unblock: 'ان بلاک کریں',
    privacyPolicyLink: 'رازداری پالیسی اور ڈیٹا قوانین',
    deleteAccountBtn: 'میرا اکاؤنٹ اور ڈیٹا حذف کریں',
    accountModalTitle: 'نیوکس اسٹور اکاؤنٹ',
    closeAuthModalAria: 'اکاؤنٹ ونڈو بند کریں',
    createAccountTab: 'نیا اکاؤنٹ بنائیں',
    continueGoogle: 'گوگل کے ساتھ جاری رکھیں',
    connectingGoogle: 'گوگل سے جڑ رہا ہے...',
    orUseEmailPhone: 'یا ای میل / فون استعمال کریں',
    emailOrMobileLabel: 'ای میل یا موبائل نمبر',
    passwordLabel: 'پاس ورڈ',
    securityCheckPrefix: 'سیکیورٹی جانچ:',
    enterAnswerPlaceholder: 'جواب درج کریں',
    signingIn: 'سائن ان ہو رہا ہے...',
    forgotPassword: 'پاس ورڈ بھول گئے؟',
    fullNamePlaceholder: 'مثلاً عائشہ خان',
    emailOrPakPhoneLabel: 'ای میل (ترجیحاً .edu.pk) یا پاکستانی موبائل نمبر',
    passwordReqLabel: 'پاس ورڈ (کم از کم 8 حروف، حروف اور اعداد)',
    areaColonySimple: 'علاقہ / کالونی',
    creatingAccount: 'اکاؤنٹ بن رہا ہے...',
    createFreeAccountBtn: 'مفت اکاؤنٹ بنائیں',
    otpSentBannerTitle: 'اپنے فون یا ای میل پر بھیجا گیا 6 ہندسوں کا کوڈ درج کریں۔',
    otpSentBannerSub: 'کوڈ 10 منٹ میں ختم ہو جاتا ہے (زیادہ سے زیادہ 5 کوششیں)۔ او ٹی پی کبھی کسی سے شیئر نہ کریں۔',
    sixDigitCodeLabel: '6 ہندسوں کا تصدیقی کوڈ',
    verifying: 'تصدیق ہو رہی ہے...',
    verifyCodeBtn: 'کوڈ کی تصدیق کریں',
    resendCode: 'کوڈ دوبارہ بھیجیں',
    verifyLaterProfile: 'بعد میں پروفائل میں تصدیق کریں',
    accountEmailOrPhone: 'اکاؤنٹ ای میل یا فون نمبر',
    sendResetInstruction: 'ری سیٹ ہدایات بھیجیں',
    resetTokenPrompt: 'اپنی ای میل سے ایک بار کا ری سیٹ ٹوکن درج کریں اور نیا پاس ورڈ منتخب کریں۔',
    resetTokenPlaceholder: 'ری سیٹ ٹوکن',
    newPasswordPlaceholder: 'نیا پاس ورڈ',
    updatePassword: 'پاس ورڈ اپ ڈیٹ کریں',
    adminClaimNote: 'پہلی مرتبہ پلیٹ فارم ایڈمن سیٹ اپ۔ دعویٰ مکمل ہونے پر یہ راستہ خودکار بند ہو جاتا ہے۔',
    adminNamePlaceholder: 'ایڈمنسٹریٹر کا نام',
    adminPasswordPlaceholder: 'مضبوط ایڈمن پاس ورڈ (8+ حروف اور عدد)',
    setupPasscodePlaceholder: 'سیٹ اپ پاس کوڈ (اگر مقرر ہو)',
    claiming: 'فعال ہو رہا ہے...',
    activateAdmin: 'پلیٹ فارم ایڈمن فعال کریں',
    googlePopupClosed: 'مکمل ہونے سے پہلے گوگل سائن ان پاپ اپ بند کر دیا گیا۔',
    googleSignInFailed: 'اس وقت گوگل سائن ان مکمل نہیں ہو سکا۔',
    signInFailed: 'اس وقت سائن ان نہیں ہو سکا۔',
    createAccountFailed: 'اکاؤنٹ نہیں بنایا جا سکا۔',
    verificationFailed: 'تصدیق ناکام ہو گئی۔',
    resendFailed: 'کوڈ دوبارہ نہیں بھیجا جا سکا۔',
    resetReqFailed: 'ری سیٹ کی درخواست نہیں بھیجی جا سکی۔',
    resetConfirmFailed: 'پاس ورڈ ری سیٹ نہیں ہو سکا۔',
    adminSetupFailed: 'ایڈمن سیٹ اپ ناکام ہو گیا۔',
    privacyModalTitle: 'رازداری اور تحفظ کی پالیسی',
    closePrivacyAria: 'رازداری پالیسی بند کریں',
    privacyLocTitle: 'مقام کی رازداری:',
    privacyLocBody: 'نیوکس اسٹور صرف آپ کا شہر اور علاقہ/کالونی دکھاتا ہے (کبھی آپ کا گھر یا گلی کا پتہ نہیں دکھاتا)۔',
    privacyPhoneTitle: 'فون نمبر کا تحفظ:',
    privacyPhoneBody:
      'فروخت کنندگان کے فون نمبر محفوظ طریقے سے انکرپٹ کیے جاتے ہیں اور عوامی فہرستوں یا تلاش میں ظاہر نہیں ہوتے۔ نمبر صرف لاگ ان صارف کے “فروخت کنندہ سے رابطہ” دبانے پر دکھایا جاتا ہے۔',
    privacyIdTitle: 'کیمپس شناختی کارڈ دستاویزات:',
    privacyIdBody:
      'اپ لوڈ کیے گئے طلبہ یا اساتذہ کے شناختی کارڈ AES-256-GCM سے انکرپٹ ہوتے ہیں، صرف مجاز جائزہ کاروں کو دستیاب ہوتے ہیں اور جائزے کے فوراً بعد یا 30 دن میں مستقل حذف کر دیے جاتے ہیں۔',
    privacyHandoverTitle: 'محفوظ تبادلے کے اصول:',
    privacyHandoverBody:
      'ہمیشہ کیمپس لائبریری، مرکزی گیٹ یا یونیورسٹی کیفے جیسی عوامی جگہ پر ملاقات کریں۔ کبھی او ٹی پی، پاس ورڈ یا بینک پن شیئر نہ کریں۔ نیوکس اسٹور بینک کارڈ یا آن لائن ادائیگی وصول نہیں کرتا۔',
    privacyDeleteTitle: 'ڈیٹا حذف کرنا:',
    privacyDeleteBody:
      'آپ کسی بھی وقت پروفائل اور تصدیق کی ترتیبات سے اپنا اکاؤنٹ، اشتہارات، محفوظ کتابیں اور ریکارڈ مستقل طور پر حذف کر سکتے ہیں۔',
  },
};

const CATEGORY_UR: Record<string, string> = {
  'School Books': 'اسکول کی کتابیں',
  'College Books': 'کالج کی کتابیں',
  'University Books': 'یونیورسٹی کی کتابیں',
  'Entry Test Books': 'انٹری ٹیسٹ کتابیں',
  Notes: 'نوٹس',
  Novels: 'ناول اور ادب',
  'Past Papers': 'ماضی کے پرچے',
};

const CONDITION_UR: Record<string, string> = {
  New: 'نئی',
  'Like New': 'نئی جیسی',
  Good: 'اچھی حالت',
  Used: 'استعمال شدہ',
};

const LISTING_TYPE_UR: Record<string, string> = {
  'For Sale': 'برائے فروخت',
  'Free/Donate': 'مفت / عطیہ',
  Exchange: 'تبادلہ',
};

const PROVINCE_UR: Record<string, string> = {
  Punjab: 'پنجاب',
  'Islamabad Capital Territory': 'وفاقی دارالحکومت اسلام آباد',
  Sindh: 'سندھ',
  'Khyber Pakhtunkhwa': 'خیبر پختونخوا',
  Balochistan: 'بلوچستان',
};

const CITY_UR: Record<string, string> = {
  Faisalabad: 'فیصل آباد',
  Lahore: 'لاہور',
  Islamabad: 'اسلام آباد',
  Karachi: 'کراچی',
  Multan: 'ملتان',
  Rawalpindi: 'راولپنڈی',
  Gujranwala: 'گوجرانوالہ',
  Bahawalpur: 'بہاولپور',
  Hyderabad: 'حیدرآباد',
  Peshawar: 'پشاور',
  Abbottabad: 'ایبٹ آباد',
  Quetta: 'کوئٹہ',
};

const API_ERROR_UR: Record<string, string> = {
  'Unable to complete your request. Please try again.': 'آپ کی درخواست مکمل نہیں ہو سکی۔ براہ کرم دوبارہ کوشش کریں۔',
  'Unable to load marketplace data.': 'اس وقت مارکیٹ پلیس کا ڈیٹا لوڈ نہیں ہو سکا۔',
  'Please sign in to continue.': 'جاری رکھنے کے لیے براہ کرم سائن ان کریں۔',
};

export function translateCategory(value: string, lang: LanguageCode): string {
  return lang === 'ur' ? CATEGORY_UR[value] || value : value;
}

export function translateCondition(value: string, lang: LanguageCode): string {
  return lang === 'ur' ? CONDITION_UR[value] || value : value;
}

export function translateListingType(value: string, lang: LanguageCode): string {
  return lang === 'ur' ? LISTING_TYPE_UR[value] || value : value;
}

export function translateProvince(value: string, lang: LanguageCode): string {
  return lang === 'ur' ? PROVINCE_UR[value] || value : value;
}

export function translateCity(value: string, lang: LanguageCode): string {
  return lang === 'ur' ? CITY_UR[value] || value : value;
}

export function translateRequestStatus(value: 'Open' | 'Found' | 'Closed', lang: LanguageCode): string {
  if (lang !== 'ur') return value;
  if (value === 'Open') return TRANSLATIONS.ur.statusOpen;
  if (value === 'Found') return TRANSLATIONS.ur.statusFound;
  return TRANSLATIONS.ur.statusClosed;
}

export function translateApiError(message: string | null | undefined, lang: LanguageCode): string {
  if (!message) return TRANSLATIONS[lang].loadErrorBanner;
  if (lang !== 'ur') return message;
  return API_ERROR_UR[message] || TRANSLATIONS.ur.loadErrorBanner;
}

export const GENERATED_IMAGES = {
  heroCampus: '/src/assets/images/hero_campus_books_1796541509909.jpg',
  bookAlgorithms: '/src/assets/images/book_cs_algorithms_1796541509051.jpg',
  bookPhysics: '/src/assets/images/book_fsc_physics_1796541510198.jpg',
  bookMdcat: '/src/assets/images/book_mdcat_prep_1796541510536.jpg',
  bookLiterature: '/src/assets/images/book_urdu_literature_1796541510923.jpg',
  campusGcuf: '/src/assets/images/campus_gcuf_banner_1796541511265.jpg',
} as const;
