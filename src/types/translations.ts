export type TranslationEntityType = 'activity' | 'trip';

export type TranslatedLanguageCode = 'en' | 'de' | 'ru';

export interface TranslatedWaypointField {
  id: string;
  name: string;
  description?: string;
}

export interface TranslatedPaidAddonField {
  id: string;
  title: string;
  unitLabel?: string;
}

export interface TranslatedActivityFields {
  name: string;
  summary?: string;
  description: string;
  highlights?: string[];
  importantInfo?: string[];
  whatToBring?: string[];
  notAllowed?: string[];
  knowBeforeYouGo?: string[];
  notSuitableFor?: string[];
  tripNature?: string;
  locationCity?: string;
  locationSite?: string;
  itinerary?: TranslatedWaypointField[];
  inclusions?: {
    meals?: string[];
    drinks?: string[];
    equipmentProvided?: string[];
    notIncluded?: string[];
    paidAddons?: TranslatedPaidAddonField[];
  };
  safetyRules?: {
    clientPrerequisites?: string[];
    attireGearNotes?: string;
    safetyInstructions?: string;
    insuranceCoverage?: string;
    additionalNotes?: string;
  };
  cancellationPolicy?: {
    name?: string;
    customTerms?: string;
  };
  ageRanges?: {
    adult?: string;
    child?: string;
    infant?: string;
  };
}

export interface ActivityTranslationRecord {
  id: string; // `${entityType}:${activityId}:${languageCode}`
  entityType: TranslationEntityType;
  activityId: string;
  languageCode: TranslatedLanguageCode;
  name: string;
  sourceHash: string;
  translatedFields: TranslatedActivityFields;
  createdAt: string;
  updatedAt: string;
}
