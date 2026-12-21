export interface UserEditLog {
  field: string;
  fieldLabelHi?: string;
  oldValue?: string;
  newValue?: string;
  timestamp: string;
}

export interface UserPrivacySettings {
  showFullName?: boolean; // default true -> public full name
  showUsername?: boolean; // default true -> public @username
  showPhoto?: boolean;    // default true -> real uploaded photo public
  showPlan?: boolean;     // default true -> selected plan & badge public
  showLocation?: boolean; // default true -> state / district public
  showMobile?: boolean;   // default false -> masked (e.g. "+91 98******10")
  showEmail?: boolean;    // default false -> masked (e.g. "r***@***.com")
  showUpi?: boolean;      // default false -> masked (e.g. "u***@upi")
}

export const DEFAULT_PRIVACY_SETTINGS: UserPrivacySettings = {
  showFullName: true,
  showUsername: true,
  showPhoto: false,
  showPlan: false,
  showLocation: false,
  showMobile: false,
  showEmail: false,
  showUpi: false,
};

export type ScreenBgKind = 'default' | 'natural' | 'live' | 'custom';

export interface ScreenBackgroundConfig {
  kind: ScreenBgKind;
  presetId?: string;
  customUrl?: string;
  dimOpacity?: number;
}

export interface CustomMarketingTemplate {
  id: string;
  tag: string;
  title: string;
  message: string;
  createdAt: string;
}

export interface UserProfile {
  userId: string; // Non-editable custom formula: IOIS + PlanPrice + Initials + Counter (e.g. IOIS10RK01)
  username?: string; // Optional unique handle (e.g. rahul_kumar, vikas01)
  fullName: string;
  fatherOrHusbandName?: string;
  motherName?: string;
  dob?: string;
  gender?: string;
  qualification?: string;
  aadhaarNumber?: string;
  mobileNumber: string;
  email: string;
  selectedPlanId: number;
  role: string;
  password?: string;
  passwordProtected?: boolean;
  hasVaultPassword?: boolean;
  passwordStatus?: string;
  photoUrl: string;
  googleDrivePhotoLink?: string;
  paymentScreenshotUrl?: string;
  googleDrivePaymentLink?: string;
  paymentUtr?: string;
  paymentMode?: string;
  paymentStatus: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  createdAt: string;
  verifiedAt?: string;
  address?: string;
  state?: string;
  district?: string;
  pincode?: string;
  payoutUpi?: string;
  sponsorId?: string;
  emergencyContact?: string;
  telegramUsername?: string;
  editHistory?: UserEditLog[];
  registrationFormData?: Record<string, any>;
  privacySettings?: UserPrivacySettings;
  profileFrameId?: string;
  // Cross-device synced UI look, per-screen backgrounds & active room
  themeMode?: 'dark' | 'light';
  themePreset?:
    | 'starry-castle'
    | 'neon-heart'
    | 'royal-celebration'
    | 'cinema-watch'
    | 'royal-gold'
    | 'ocean-blue'
    | 'emerald-green'
    | 'crimson-ruby'
    | 'amethyst-purple'
    | 'midnight-dark';
  textScaling?: 'compact' | 'auto-adjust';
  screenBackgrounds?: Record<string, ScreenBackgroundConfig>;
  activeRoomId?: string;
  // Single-device security & sponsor-assisted onboarding
  mustChangePassword?: boolean;
  registeredBySponsorId?: string;
  activeSessionToken?: string;
  lastLoginDevice?: string;
  lastLoginAt?: string;
  // IOIS CHAT & HELP social profile fields
  bio?: string;
  signature?: string;
  country?: string;
  priceTagFlowers?: number;
  friendRequiresGift?: boolean;
  activeTitle?: string;
  profileStyle?: 'avatar_only' | 'show_second' | 'show_first';
  luckyId?: string;
  onboardingDone?: boolean;
  coverUrl?: string;
  profileViews?: number;
  profileLikes?: string[];
  friends?: string[];
  // Zero-data-loss soft archive protection
  isArchived?: boolean;
  archivedAt?: string;
  archivedReason?: string;
  // Cross-device synced withdrawal records
  withdrawals?: WithdrawalRecord[];
  // Free Gamer & Live Growth System fields
  accountType?: 'free_gamer' | 'member';
  gamerStats?: GamerProgress;
}

export interface GamerProgress {
  userId: string;
  xp: number;
  level: number;
  coins: number;
  silverCoins?: number;
  diamondCoins?: number;
  familyCoins?: number;
  charms?: number;
  wins: number;
  gamesPlayed: number;
  voiceMinutes: number;
  partyHosted: number;
  streakDays: number;
  lastCheckInDate?: string;
  weeklyStreakDay?: number;
  lastWeeklyClaimDate?: string;
  weeklyPopupSeenDate?: string;
  recentlyPlayed?: string[];
  badges: string[];
  updatedAt: string;
}

export interface LeaderboardEntry {
  userId: string;
  fullName: string;
  username?: string;
  photoUrl?: string;
  accountType?: 'free_gamer' | 'member';
  xp: number;
  level: number;
  coins: number;
  wins: number;
  gamesPlayed: number;
  rankTitle: string;
}

export interface PartyRoomSummary {
  roomId: string;
  title: string;
  mode: 'voice_party' | 'tic_tac_toe' | 'ludo_dice' | 'quiz_battle' | 'color_arena' | 'watch_party';
  hostId: string;
  hostName: string;
  isPrivate: boolean;
  memberCount: number;
  speakerCount: number;
  maxSeats: number;
  status: 'waiting' | 'playing' | 'live';
  createdAt: string;
}

export interface WithdrawalRecord {
  id: string;
  userId?: string;
  amount: number;
  method: string;
  address: string;
  status: 'pending' | 'approved' | 'rejected' | string;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminPrivateMessage {
  id: string;
  userId: string; // Recipient user ID or target
  sender: 'admin' | 'user';
  senderName: string;
  text: string;
  mediaType?: 'image' | 'video' | 'link';
  mediaUrl?: string; // photo URL or video URL
  linkUrl?: string; // shared external link
  linkTitle?: string;
  createdAt: string;
  read?: boolean;
}

export interface HelpTicket {
  id: string;
  userId: string;
  userName: string;
  userMobile: string;
  subject: string;
  description: string;
  attachmentUrl?: string;
  googleDriveAttachmentLink?: string;
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: string;
  adminReply?: string;
}

export interface Plan {
  id: number;
  code: string;
  name: string;
  tagline: string;
  price: number;
  instantPayout: number;
  percentage: number;
  themeColor: string;
  borderColor: string;
  bgGradient: string;
  resources: string[];
  description: string;
  realWorldScenario: string;
  storyTitle: string;
  storyPerson: string;
  storyDescription: string;
  recommendedFor: string;
  formLink: string;
  telegramLink: string;
}

export type PageType = 
  | 'home' 
  | 'study'
  | 'student-study'
  | 'plans' 
  | 'rtps-services'
  | 'weather'
  | 'news'
  | 'entertainment'
  | 'entertainment-chat'
  | 'panchang-rashifal'
  | 'mandi-market'
  | 'govt-schemes'
  | 'jobs'
  | 'register' 
  | 'idcard' 
  | 'calculator' 
  | 'assessment' 
  | 'parents' 
  | 'utilities' 
  | 'photo-compressor'
  | 'admin' 
  | 'dashboard' 
  | 'chat-help'
  | 'gaming-club'
  | 'maps-explorer'
  | 'contact'
  | 'about'
  | 'privacy-policy'
  | 'terms'
  | 'disclaimer';

export interface SocialChatMessage {
  id: string;
  threadType: 'dm' | 'group';
  threadId: string; // 'dm:UID1__UID2' (sorted uppercase) or 'group:GRP-...'
  senderId: string;
  senderName: string;
  senderUsername?: string;
  senderPhoto?: string;
  recipientId?: string;
  groupId?: string;
  text: string;
  mediaType?: 'image' | 'video' | 'link' | 'file';
  mediaUrl?: string;
  linkUrl?: string;
  linkTitle?: string;
  createdAt: string;
  readBy: string[];
}

export interface SocialGroup {
  id: string;
  name: string;
  description?: string;
  avatarUrl?: string;
  createdBy: string;
  adminIds: string[];
  memberIds: string[];
  createdAt: string;
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  fromUserName?: string;
  fromUserUsername?: string;
  fromUserPhotoUrl?: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
  updatedAt?: string;
}

export interface ProfileVisitLog {
  id: string;
  targetUserId: string;
  visitorUserId: string;
  visitorName?: string;
  visitorUsername?: string;
  visitorPhotoUrl?: string;
  visitedAt: string;
}

export interface SocialSenderUnreadSummary {
  threadId: string;
  threadType: 'dm' | 'group';
  senderId: string;
  senderName: string;
  senderUsername?: string;
  senderPhoto?: string;
  groupName?: string;
  unreadCount: number;
  lastMessage: string;
  lastMessageAt: string;
}

export interface CommunityMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole?: string;
  senderPhoto?: string;
  senderPlanId?: number;
  channel: 'general' | 'earning' | 'students' | 'entertainment';
  text: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'audio' | 'video';
  timestamp: string;
  reactions?: Record<string, number>;
}

export interface PlaylistItem {
  id: string;
  title: string;
  category: string;
  url: string;
  embedUrl: string;
  thumbnail?: string;
  duration?: string;
  addedBy?: string;
}

export interface WeatherData {
  city: string;
  state?: string;
  temp: number;
  feelsLike: number;
  condition: string;
  conditionCode: number;
  weatherType: 'clear' | 'cloudy' | 'rain' | 'thunderstorm' | 'snow' | 'fog' | 'windy';
  humidity: number;
  windSpeed: number;
  uvIndex: number;
  aqi: number;
  aqiStatus: string;
  pressure: number;
  visibility: number;
  sunrise: string;
  sunset: string;
  minTemp: number;
  maxTemp: number;
  descriptionHi: string;
  alert?: string;
  hourly: Array<{
    time: string;
    temp: number;
    icon: string;
    rainProb: number;
  }>;
  daily: Array<{
    day: string;
    date: string;
    tempMax: number;
    tempMin: number;
    condition: string;
    weatherType: 'clear' | 'cloudy' | 'rain' | 'thunderstorm' | 'snow' | 'fog' | 'windy';
  }>;
}

export interface NewsChannel {
  id: string;
  name: string;
  language: string;
  category: string;
  logo: string;
  streamUrl: string;
  embedUrl: string;
  isLive: boolean;
  description: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  category: 'national' | 'state' | 'kisan' | 'business' | 'jobs' | 'tech' | 'sports';
  source: string;
  time: string;
  summary: string;
  link?: string;
  readTime: string;
}

export interface ENewspaper {
  id: string;
  name: string;
  language: string;
  frequency: string;
  url: string;
  epaperUrl: string;
  description: string;
  howToRead: string;
}

export interface RashiForecast {
  id: string;
  nameHindi: string;
  nameEnglish: string;
  symbol: string;
  dateRange: string;
  element: string;
  luckyColor: string;
  luckyColorHex: string;
  luckyNumber: number;
  luckyTime: string;
  rating: number; // 1 to 5
  overview: string;
  careerFinance: string;
  healthWellness: string;
  loveFamily: string;
  remedy: string;
}

export interface MandiItem {
  id: string;
  cropName: string;
  variety: string;
  state: string;
  mandiName: string;
  arrivalQty: string;
  minPrice: number;
  modalPrice: number;
  maxPrice: number;
  unit: string;
  change: number; // percentage or diff
  trend: 'up' | 'down' | 'stable';
  lastUpdated: string;
}

export interface BullionRate {
  city: string;
  gold24k: number; // per 10g
  gold22k: number;
  gold18k: number;
  silver1kg: number;
  silver10g: number;
  goldChange: number;
  silverChange: number;
  updatedAt: string;
}

export interface MarketDeal {
  id: string;
  category: string;
  item: string;
  mrp: number;
  bestPrice: number;
  discountPct: number;
  cheapestSource: string;
  expensiveSource: string;
  priceDiff: number;
  buyingTip: string;
  status: 'sasta' | 'mehnga' | 'neutral';
}

export interface GovtPortal {
  id: string;
  name: string;
  shortName: string;
  category: 'identity' | 'finance' | 'farmers' | 'health' | 'education' | 'jobs' | 'land' | 'transport';
  url: string;
  badge: string;
  purposeHindi: string;
  howToUse: string[];
  keyServices: string[];
}

export interface GovtRuleLaw {
  id: string;
  title: string;
  effectiveDate: string;
  category: string;
  summary: string;
  impact: string;
  officialRef?: string;
}

export interface JobAlert {
  id: string;
  title: string;
  department: string;
  type: 'govt' | 'private' | 'iois';
  totalPosts: string;
  qualification: string;
  ageLimit: string;
  salary: string;
  location: string;
  lastDate: string;
  lastDateIso?: string;
  statusType?: 'live' | 'upcoming' | 'ongoing';
  publishedAt?: string;
  source?: string;
  applyUrl: string;
  notificationUrl?: string;
  isNew: boolean;
}

export interface AssessmentQuestion {
  id: number;
  question: string;
  subtitle?: string;
  options: {
    text: string;
    score: number;
    planHint?: number;
    insight: string;
  }[];
}

export interface ChatAction {
  id: string;
  label: string;
  type: 'navigate' | 'open_login' | 'select_plan' | 'external_link' | 'whatsapp';
  target?: PageType | string;
  planId?: number;
  loginMode?: 'login' | 'forgot_password' | 'forgot_user_id';
  icon?: string;
  badge?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  grounded?: boolean;
  searchQueries?: string[];
  sources?: Array<{ title: string; uri: string }>;
  actions?: ChatAction[];
  learned?: boolean;
}

export type TickerSpeed = 'paused' | 'ultra_slow' | 'slow' | 'normal' | 'fast';

export interface TelegramConfig {
  enabled: boolean;
  botToken?: string;
  chatId?: string;
  adminSecret?: string;
  hasToken?: boolean;
}

export interface KnowledgeItem {
  id: string;
  question: string;
  answer: string;
  category?: string;
  createdAt: string;
  hits?: number;
}

export interface InterviewSubmission {
  candidateName: string;
  candidateMobile: string;
  totalScore: number;
  recommendedPlanId: number;
  recommendedPlanName: string;
  answers: Array<{
    questionId: number;
    question: string;
    answerText: string;
    score: number;
  }>;
  submittedAt: string;
}

