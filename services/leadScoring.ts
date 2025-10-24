import type { Client } from '../types';

interface ScoreResult {
  score: number;
  reasons: string[];
}

// Configurable weights for scoring signals
const WEIGHTS = {
  HAS_EMAIL: 0.35,
  HAS_PHONE: 0.15,
  HAS_WEBSITE: 0.15,
  IS_NEW_SIGNAL: 0.25, // Based on "whyContactNow" hook
  HAS_SOCIALS: 0.10,
};

export const scoreLead = (client: Client): ScoreResult => {
  let score = 0;
  const reasons: string[] = [];

  // Data Completeness
  if (client.contact?.email) {
    score += WEIGHTS.HAS_EMAIL * 100;
    reasons.push('+ Email');
  }
  if (client.contact?.phone) {
    score += WEIGHTS.HAS_PHONE * 100;
    reasons.push('+ Phone');
  }
  if (client.website) {
    score += WEIGHTS.HAS_WEBSITE * 100;
    reasons.push('+ Website');
  }
  
  const hasSocials = Object.values(client.social_profiles || {}).some(profile => !!profile);
  if (hasSocials) {
      score += WEIGHTS.HAS_SOCIALS * 100;
      reasons.push('+ Socials');
  }

  // Recency Signal (from AI hook)
  const whyContact = client.attentionHooks?.whyContactNow?.toLowerCase() || '';
  if (whyContact.includes('newly') || whyContact.includes('recent') || whyContact.includes('opened')) {
    score += WEIGHTS.IS_NEW_SIGNAL * 100;
    reasons.push('+ New Business');
  }
  
  // Cap score at 100
  const finalScore = Math.min(100, Math.round(score));

  if (reasons.length === 0) {
      reasons.push('Basic info');
  }

  return {
    score: finalScore,
    reasons: reasons,
  };
};
