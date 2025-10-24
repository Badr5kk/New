export interface Client {
  companyName: string;
  sector: {
    category: string;
    subcategory?: string;
  };
  owner: {
    name: string | null;
    isGuessed: boolean;
  };
  contact: {
    email: string | null;
    phone: string | null;
    whatsapp: string | null;
    emailVerified: boolean;
  };
  website: string | null;
  social_profiles: {
    linkedin?: string;
    facebook?: string;
    instagram?: string;
    x_twitter?: string;
  };
  address: {
    street: string;
    city: string;
    postalCode: string;
    country: string;
    mapsUrl?: string;
  };
  activity: string;
  attentionHooks: {
    whyContactNow: string;
    quickWinIdeas: string[];
    icebreaker: string;
  };
  notesForOutreach: string;
  // New fields for Pro version
  tech_signals?: string[];
  size_bucket?: string; // e.g., "1-10 employees"
  year_founded?: string;
  _leadScore?: {
    score: number;
    reasons: string[];
  };
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
  }
}

export interface GeneratedMessage {
    subject: string | null;
    body: string;
}

export interface GeneratedSequence {
    subject: string;
    body: string;
}