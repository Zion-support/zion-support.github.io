// Testimonials data — 6 client reviews with ratings and service references
// Used by TestimonialsSection component on the homepage

import testimonialData from './testimonials.json';

export interface Testimonial {
  id:           string;
  client_name:  string;
  role:         string;
  company:      string;
  avatar_emoji: string;
  rating:       number;      // 1–5
  review_text:  string;
  service_id:   string | null;
  featured:     boolean;
}

export const testimonials: Testimonial[] = testimonialData;
