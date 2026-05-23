export interface MenuItem {
  id: string;
  name: string;
  category: 'coffee' | 'specialty' | 'bakery' | 'tealatte';
  price: number;
  description: string;
  matchScore?: number; // AI match score for taste profile
  image: string;
}

export interface Review {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  rating: number;
  comment: string;
  createdAt: string;
  isAiGenerated?: boolean;
}

export interface WorkspaceMetrics {
  wifiSpeed: 'excellent' | 'good' | 'fair';
  noiseLevel: 'quiet' | 'conversational' | 'lively';
  powerOutlets: 'abundant' | 'moderate' | 'scarce';
  seatingCapacity: 'spacious' | 'limited' | 'cosy';
  workspaceRating: number; // overall 1-5 rating for working
}

export interface Cafe {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  image: string;
  description: string;
  rating: number;
  reviewCount: number;
  workFriendly: boolean;
  workspaceMetrics?: WorkspaceMetrics;
  openingHours: {
    open: string; // e.g., "07:00"
    close: string; // e.g., "19:00"
    days: string;  // e.g., "Mon - Sun"
  };
  features: string[]; // e.g. "Specialty Beans", "Outdoor Seating", "Brew Bar", "Pet Friendly"
  accentColor: string; // warm luxury aesthetic accent
  menu: MenuItem[];
  reviews: Review[];
}

export interface TasteProfile {
  roastPreference: 'light' | 'medium' | 'dark' | 'any';
  sweetness: number; // 1-5
  flavorNotes: string[]; // e.g. "fruity", "nutty", "caramel", "chocolatey", "floral", "spicy"
  dairyPreference: 'none' | 'milk' | 'oat' | 'almond' | 'coconut';
  strength: 'mild' | 'regular' | 'bold';
}
