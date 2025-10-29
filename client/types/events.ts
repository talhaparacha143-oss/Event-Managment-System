export type EventCategory =
  | "Weddings"
  | "Corporate"
  | "Festivals"
  | "Conferences"
  | "Birthdays"
  | "Academic"
  | "Hybrid"
  | "Community";

export type EventStatus = "draft" | "published" | "completed" | "cancelled";

export type EventPricingModel = "free" | "paid" | "mixed";

export interface EventTicketType {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  capacity: number;
  sold: number;
  benefits?: string[];
}

export interface EventLocation {
  address: string;
  city: string;
  country: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface EventAnalytics {
  registrations: number;
  waitlist: number;
  favorites: number;
  rating: number;
  reviews: number;
  revenue?: number;
  views?: number;
}

export interface EventRecord {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  tags: string[];
  startDate: Date;
  endDate: Date;
  venue: string;
  location: EventLocation;
  capacity: number;
  bannerImage: string;
  organizer: {
    id: string;
    name: string;
    avatarUrl?: string;
  };
  pricing: {
    model: EventPricingModel;
    currency: string;
    min?: number;
    max?: number;
  };
  status: EventStatus;
  ticketTypes: EventTicketType[];
  analytics: EventAnalytics;
  hashtag?: string;
  views?: number;
  createdAt?: Date;
}

export interface EventsResult {
  events: EventRecord[];
  source: "firebase" | "mock";
  warning?: string;
}
