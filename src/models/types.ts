// Family Member Model
export interface FamilyMember {
  id?: number;
  firstName: string;
  middleName?: string;
  lastName: string;
  identityNumber?: string;
  dateOfBirth?: string;
  birthCountry?: string;
  birthTown?: string;
  dateOfDeath?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  isDeceased?: boolean;
  biography?: string;
  photoUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Family Relationship Model
export interface FamilyRelationship {
  id?: number;
  personId: number;
  relatedPersonId: number;
  relationshipType: string;
  startDate?: string;
  endDate?: string;
  isValidated?: boolean;
  notes?: string;
}

// Family Event Model
export interface FamilyEvent {
  id?: number;
  familyMemberId: number;
  eventType: string;
  eventDate?: string;
  eventLocation?: string;
  description?: string;
  eventDetails?: string;
}

// Family Note Model
export interface FamilyNote {
  id?: number;
  familyMemberId: number;
  title?: string;
  content: string;
  noteType?: string;
}

// Family Photo Model
export interface FamilyPhoto {
  id?: number;
  familyMemberId: number;
  photoUrl: string;
  title?: string;
  description?: string;
  photoDate?: string;
  photoLocation?: string;
  isPrimary?: boolean;
}

// Family Document Model
export interface FamilyDocument {
  id?: number;
  familyMemberId: number;
  documentType: string;
  title?: string;
  documentUrl: string;
  description?: string;
  documentDate?: string;
  fileSize?: number;
  fileType?: string;
}

// Contact Information Models
export interface FamilyAddress {
  id?: number;
  familyMemberId: number;
  streetAddress?: string;
  city?: string;
  stateProvince?: string;
  postalCode?: string;
  country?: string;
  addressType?: string;
  isPrimary?: boolean;
}

export interface FamilyPhone {
  id?: number;
  familyMemberId: number;
  phoneNumber: string;
  phoneType?: string;
  countryCode?: string;
  isPrimary?: boolean;
}

export interface FamilyEmail {
  id?: number;
  familyMemberId: number;
  emailAddress: string;
  emailType?: string;
  isPrimary?: boolean;
}

export interface FamilyWebsite {
  id?: number;
  familyMemberId: number;
  websiteUrl: string;
  websiteTitle?: string;
  websiteType?: string;
}

export interface FamilySocialMedia {
  id?: number;
  familyMemberId: number;
  socialMediaType: string;
  profileHandle: string;
  profileUrl?: string;
}

// API Response Types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  size: number;
  totalPages: number;
}

// Form Types
export interface FamilyMemberForm {
  firstName: string;
  middleName: string;
  lastName: string;
  identityNumber: string;
  dateOfBirth: string;
  birthCountry: string;
  birthTown: string;
  dateOfDeath: string;
  gender: string;
  isDeceased: boolean;
  biography: string;
  photoUrl: string;
}

export interface FamilyRelationshipForm {
  personId: string;
  relatedPersonId: string;
  relationshipType: string;
  startDate: string;
  endDate: string;
  isValidated: boolean;
  notes: string;
}

export interface FamilyEventForm {
  familyMemberId: string;
  eventType: string;
  eventDate: string;
  eventLocation: string;
  description: string;
  eventDetails: string;
}

// Navigation Types
export type RootTabParamList = {
  FamilyMembers: undefined;
  FamilyTree: undefined;
  Relationships: undefined;
  Events: undefined;
  Profile: undefined;
};

export type FamilyMembersStackParamList = {
  FamilyMembersList: undefined;
  FamilyMemberDetail: { memberId: number };
  AddFamilyMember: undefined;
  EditFamilyMember: { memberId: number };
};

// App State Types
export interface AppState {
  isLoading: boolean;
  error: string | null;
  user: any; // Will be defined when authentication is added
}

// Family Tree Types
export interface FamilyTreeNode {
  id: number;
  name: string;
  gender?: string;
  dateOfBirth?: string;
  photoUrl?: string;
  children: FamilyTreeNode[];
  spouses: FamilyTreeNode[];
  parents: FamilyTreeNode[];
}