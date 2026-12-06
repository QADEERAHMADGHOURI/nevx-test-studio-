export type PageView =
  | 'home'
  | 'buy'
  | 'sell'
  | 'free'
  | 'groups'
  | 'requests'
  | 'messages'
  | 'saved'
  | 'dashboard'
  | 'admin'
  | 'detail';

export interface UserProfile {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: 'student' | 'teacher' | 'moderator' | 'admin';
  city: string;
  area: string;
  institution: string;
  verified_student: number;
  verified_teacher: number;
  verification_method: string;
  otp_verified: number;
  is_banned: number;
}

export interface BookListing {
  id: string;
  sellerId: string;
  title: string;
  author: string;
  category: string;
  description: string;
  pricePkr: number;
  condition: string;
  listingType: 'For Sale' | 'Free/Donate' | 'Exchange';
  visibility: 'public' | 'group';
  campusGroupId: string | null;
  groupName?: string | null;
  groupInstitution?: string | null;
  province: string;
  city: string;
  area: string;
  photos: string[];
  status: string;
  createdAt: string;
  sellerName: string;
  sellerVerifiedStudent?: boolean;
  sellerVerifiedTeacher?: boolean;
  sellerInstitution?: string;
  sellerCity?: string;
  sellerArea?: string;
  isSaved?: boolean;
  activeReservation?: {
    status: string;
    isMine: boolean;
    expiresAt: number;
  } | null;
}

export interface CampusGroup {
  id: string;
  name: string;
  slug: string;
  institutionName: string;
  approvedDomain: string;
  city: string;
  province: string;
  description: string;
  bannerUrl: string;
  isPrivate: boolean;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  memberCount?: number;
  listingCount?: number;
  myMembership?: { status: string; role: string } | null;
}

export interface BookRequest {
  id: string;
  requester_id: string;
  requester_name?: string;
  verified_student?: number;
  verified_teacher?: number;
  book_name: string;
  subject: string;
  course_info: string;
  preferred_condition: string;
  budget_pkr: number;
  city: string;
  campus_group_id: string | null;
  group_name?: string | null;
  status: 'Open' | 'Found' | 'Closed';
  created_at: string;
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  sender_name: string;
  receiver_name: string;
  listing_id: string | null;
  listing_title?: string | null;
  request_id: string | null;
  body: string;
  created_at: string;
}

export interface ReservationItem {
  id: string;
  listing_id: string;
  listing_title: string;
  listing_city: string;
  listing_area: string;
  buyer_id: string;
  buyer_name: string;
  seller_id: string;
  seller_name: string;
  meetup_spot: string;
  note: string;
  status: 'pending' | 'approved' | 'declined' | 'expired' | 'given' | 'cancelled';
  expires_at: number;
  created_at: string;
}
