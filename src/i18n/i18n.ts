import * as Localization from 'expo-localization';
import { I18n } from 'i18n-js';

const en = {
  // Common
  common: {
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    search: 'Search',
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
    confirm: 'Confirm',
    yes: 'Yes',
    no: 'No',
    ok: 'OK',
  },

  // Navigation
  navigation: {
    familyMembers: 'Family Members',
    familyTree: 'Family Tree',
    relationships: 'Relationships',
    events: 'Events',
    profile: 'Profile',
  },

  // Family Members
  familyMembers: {
    title: 'Family Members',
    addMember: 'Add Family Member',
    editMember: 'Edit Family Member',
    firstName: 'First Name',
    middleName: 'Middle Name',
    lastName: 'Last Name',
    dateOfBirth: 'Date of Birth',
    dateOfDeath: 'Date of Death',
    gender: 'Gender',
    biography: 'Biography',
    male: 'Male',
    female: 'Female',
    other: 'Other',
    deceased: 'Deceased',
    living: 'Living',
    noMembers: 'No family members found',
    searchMembers: 'Search family members...',
  },

  // Relationships
  relationships: {
    title: 'Family Relationships',
    addRelationship: 'Add Relationship',
    relationshipType: 'Relationship Type',
    person: 'Person',
    relatedPerson: 'Related Person',
    parent: 'Parent',
    child: 'Child',
    spouse: 'Spouse',
    sibling: 'Sibling',
    grandparent: 'Grandparent',
    grandchild: 'Grandchild',
    aunt: 'Aunt',
    uncle: 'Uncle',
    cousin: 'Cousin',
    validated: 'Validated',
    notValidated: 'Not Validated',
  },

  // Events
  events: {
    title: 'Family Events',
    addEvent: 'Add Event',
    eventType: 'Event Type',
    eventDate: 'Event Date',
    eventLocation: 'Event Location',
    description: 'Description',
    birth: 'Birth',
    death: 'Death',
    marriage: 'Marriage',
    divorce: 'Divorce',
    graduation: 'Graduation',
    careerStart: 'Career Start',
    careerEnd: 'Career End',
    move: 'Move',
    illness: 'Illness',
    recovery: 'Recovery',
    other: 'Other',
  },

  // Family Tree
  familyTree: {
    title: 'Family Tree',
    zoomIn: 'Zoom In',
    zoomOut: 'Zoom Out',
    reset: 'Reset View',
    export: 'Export Tree',
    share: 'Share Tree',
  },

  // Profile
  profile: {
    title: 'Profile',
    settings: 'Settings',
    notifications: 'Notifications',
    notificationsDesc: 'Receive notifications for family updates',
    offlineMode: 'Offline Mode',
    offlineModeDesc: 'Work offline and sync when connected',
    autoSync: 'Auto Sync',
    autoSyncDesc: 'Automatically sync data with server',
    actions: 'Actions',
    exportData: 'Export Data',
    exportDataDesc: 'Export your family data',
    importData: 'Import Data',
    importDataDesc: 'Import family data from file',
    clearCache: 'Clear Cache',
    clearCacheDesc: 'Clear app cache and temporary files',
    clearCacheConfirm: 'Are you sure you want to clear the cache?',
    support: 'Support',
    contactSupport: 'Contact Support',
    contactSupportDesc: 'Get help from our support team',
    helpCenter: 'Help Center',
    helpCenterDesc: 'Browse FAQs and guides',
    privacyPolicy: 'Privacy Policy',
    privacyPolicyDesc: 'Read our privacy policy',
    about: 'About',
    rateApp: 'Rate App',
    shareApp: 'Share App',
    logout: 'Logout',
    logoutConfirm: 'Are you sure you want to log out?',
  },

  // Errors
  errors: {
    networkError: 'Network error. Please check your connection.',
    serverError: 'Server error. Please try again later.',
    validationError: 'Please check your input and try again.',
    notFound: 'Item not found.',
    unauthorized: 'You are not authorized to perform this action.',
  },
};

const zu = {
  // Zulu translations would go here
  common: {
    save: 'Gcina',
    cancel: 'Khansela',
    delete: 'Susa',
    edit: 'Hlela',
    add: 'Engeza',
    search: 'Sesha',
    loading: 'Iyalayisha...',
    error: 'Iphutha',
    success: 'Impumelelo',
    confirm: 'Qinisekisa',
    yes: 'Yebo',
    no: 'Cha',
  },
  // Add more Zulu translations...
};

const i18n = new I18n({
  en,
  zu,
});

// Safely get locale with fallback
const getDeviceLocale = () => {
  try {
    const locales = Localization.getLocales();
    return locales?.[0]?.languageTag || 'en';
  } catch (error) {
    console.warn('Failed to get device locale, falling back to English:', error);
    return 'en';
  }
};

i18n.locale = getDeviceLocale();
i18n.enableFallback = true;
i18n.defaultLocale = 'en';

export default i18n;