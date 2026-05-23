import { Cafe } from '../types';

export const INITIAL_CAFES: Cafe[] = [
  {
    id: 'velvet-brew',
    name: 'The Velvet Drip',
    address: '428 Amber Boulevard, Heights District',
    lat: 37.7749,
    lng: -122.4194,
    image: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
    description: 'A sanctuary of slow-drip single origin brews and soft jazz. Designed with deep walnut wood and mid-century brass fixtures.',
    rating: 4.8,
    reviewCount: 142,
    workFriendly: true,
    workspaceMetrics: {
      wifiSpeed: 'excellent',
      noiseLevel: 'quiet',
      powerOutlets: 'abundant',
      seatingCapacity: 'spacious',
      workspaceRating: 4.9
    },
    openingHours: {
      open: '07:00',
      close: '19:00',
      days: 'Mon - Sun'
    },
    features: ['Single Origin', 'Slow Drip Bar', 'Plentiful Outlets', 'Velvet Chairs', 'Quiet Zone'],
    accentColor: '#5c4033',
    menu: [
      {
        id: 'vb-espresso',
        name: 'Aeropress Bourbon Single',
        category: 'coffee',
        price: 5.5,
        description: 'Rare bourbon cultivar from Rwanda, notes of red currant and black tea.',
        image: 'https://images.unsplash.com/photo-151097252790b-af4f90245369?auto=format&fit=crop&w=400&q=80'
      },
      {
        id: 'vb-latte',
        name: 'Smoked Sea Salt Caramel Latte',
        category: 'specialty',
        price: 6.5,
        description: 'House-made dark caramel syrup infused with applewood smoked salt.',
        image: 'https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=400&q=80'
      },
      {
        id: 'vb-croissant',
        name: 'Almond Cardamom Croissant',
        category: 'bakery',
        price: 4.8,
        description: 'Triple-laminated pastry filled with organic almond frangipane and green cardamom powder.',
        image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=400&q=80'
      }
    ],
    reviews: [
      {
        id: 'r1',
        userId: 'user1',
        userName: 'Elena Rostova',
        userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
        rating: 5,
        comment: 'Hands down the best workspace out of all cafes in the city. The fiber-optic connection is blazingly fast and the leather booths are so comfy!',
        createdAt: '2026-05-18T08:30:00Z'
      },
      {
        id: 'r2',
        userId: 'user2',
        userName: 'Julian Vance',
        userAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
        rating: 4.5,
        comment: 'Exceptional slow brew Rwanda. It has a beautiful floral acidity. The workspace gets a little busy by late afternoon, so come early.',
        createdAt: '2026-05-20T10:15:00Z'
      }
    ]
  },
  {
    id: 'umber-co',
    name: 'Umber & Co. Roasters',
    address: '89 Espresso Alley, industrial Quarter',
    lat: 37.7812,
    lng: -122.4111,
    image: 'https://images.unsplash.com/photo-1498804103079-a6351b050096?auto=format&fit=crop&w=800&q=80',
    description: 'An expansive industrial warehouse featuring an open-concept roaster. Sourcing directly from micro-lots in Ethiopia and Colombia.',
    rating: 4.9,
    reviewCount: 310,
    workFriendly: true,
    workspaceMetrics: {
      wifiSpeed: 'good',
      noiseLevel: 'conversational',
      powerOutlets: 'moderate',
      seatingCapacity: 'spacious',
      workspaceRating: 4.2
    },
    openingHours: {
      open: '08:00',
      close: '17:00',
      days: 'Mon - Sat'
    },
    features: ['Direct Trade Beans', 'On-Site Roastery', 'Espresso Tasting Course', 'High Ceilings'],
    accentColor: '#3d2314',
    menu: [
      {
        id: 'uc-espresso',
        name: 'The Umber Profile Blend',
        category: 'coffee',
        price: 4.0,
        description: 'Pulped natural Brazil blended with washed Sidamo. Chocolatey base with a bright citrus lift.',
        image: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=400&q=80'
      },
      {
        id: 'uc-brew',
        name: 'Cold Drip Rose-water Nitro',
        category: 'specialty',
        price: 6.0,
        description: 'Nitrogenated cold extraction with organic Damascus rose hydrosol.',
        image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=400&q=80'
      },
      {
        id: 'uc-cruffin',
        name: 'Hazelnut Praline Cruffin',
        category: 'bakery',
        price: 5.5,
        description: 'Cruffin dusted with raw sugarcane, stuffed with caramelized Piedmont hazelnut creme.',
        image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80'
      }
    ],
    reviews: [
      {
        id: 'r3',
        userId: 'user3',
        userName: 'Sasha Chen',
        userAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
        rating: 5,
        comment: 'You can actually watch them roast the green beans while typing away. A truly immersive coffee experience! High ceilings, good airflow, but bring headphones.',
        createdAt: '2026-05-22T14:45:00Z'
      }
    ]
  },
  {
    id: 'clay-and-cup',
    name: 'Clay & Cup Atelier',
    address: '12 Mossy Lane, Artisan Gardens',
    lat: 37.7661,
    lng: -122.4278,
    image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80',
    description: 'A cozy pottery workshop meets a slow-pour tea and coffee laboratory. All drinks are served in handcrafted stoneware.',
    rating: 4.7,
    reviewCount: 98,
    workFriendly: false,
    workspaceMetrics: {
      wifiSpeed: 'fair',
      noiseLevel: 'quiet',
      powerOutlets: 'scarce',
      seatingCapacity: 'limited',
      workspaceRating: 2.8
    },
    openingHours: {
      open: '09:00',
      close: '18:00',
      days: 'Tue - Sun'
    },
    features: ['Stoneware Atelier', 'Matcha Specials', 'Botanical Conservatory', 'Silent Zone', 'Laptop-Free Area'],
    accentColor: '#8a6642',
    menu: [
      {
        id: 'cc-matcha',
        name: 'Kyoto Ceremonial Whisk Match Latte',
        category: 'tealatte',
        price: 7.0,
        description: 'Single-shade Uji Urasenke matcha, hand-whisked to order and poured over organic oat beverage.',
        image: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=400&q=80'
      },
      {
        id: 'cc-mocca',
        name: 'Valrhona Hazelnut Mocha',
        category: 'specialty',
        price: 6.8,
        description: 'Made with single origin Madagascar cacao paste, steamed organic whole milk, and double shot espresso.',
        image: 'https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=400&q=80'
      }
    ],
    reviews: [
      {
        id: 'r4',
        userId: 'user4',
        userName: 'Miri Nakada',
        userAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
        rating: 5,
        comment: 'This place is meant for reflecting, talking, reading, and savoring beautiful handmade cups. Not a laptop hub, which is exactly why I adore it!',
        createdAt: '2026-05-19T11:00:00Z'
      }
    ]
  },
  {
    id: 'brass-piston',
    name: 'The Brass Piston Lab',
    address: '702 Geary Boulevard, Westside Hub',
    lat: 37.7854,
    lng: -122.4354,
    image: 'https://images.unsplash.com/photo-1453614512568-c4024d13c247?auto=format&fit=crop&w=800&q=80',
    description: 'An elegant glass pavilion combining experimental siphon brewing with high-speed working pods.',
    rating: 4.6,
    reviewCount: 120,
    workFriendly: true,
    workspaceMetrics: {
      wifiSpeed: 'excellent',
      noiseLevel: 'conversational',
      powerOutlets: 'abundant',
      seatingCapacity: 'spacious',
      workspaceRating: 4.8
    },
    openingHours: {
      open: '06:30',
      close: '21:00',
      days: 'Mon - Sun'
    },
    features: ['Work Pods', 'Siphon Bar', 'WIFI 6', 'Late Hours', 'Silent booths'],
    accentColor: '#b58a63',
    menu: [
      {
        id: 'bp-siphon',
        name: 'Halogen Siphon Geisha Coffee',
        category: 'coffee',
        price: 9.5,
        description: 'Elite Panama Geisha brewed on a high-tech halogen siphon bar. Clean, delicate jasmine notes.',
        image: 'https://images.unsplash.com/photo-1507133750040-4a8f57021571?auto=format&fit=crop&w=400&q=80'
      },
      {
        id: 'bp-affogato',
        name: 'Tahitian Vanilla Affogato',
        category: 'specialty',
        price: 7.0,
        description: 'Double shot of our house espresso poured over slow-churned bourbon vanilla ice cream.',
        image: 'https://images.unsplash.com/photo-1594911774802-8822a707caff?auto=format&fit=crop&w=400&q=80'
      }
    ],
    reviews: [
      {
        id: 'r5',
        userId: 'user5',
        userName: 'Gavin Vance',
        userAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
        rating: 4.5,
        comment: 'Top tier tech amenities. Dedicated soundproof booths for calls, super stable network, and outstanding coffee that fuels long development sessions.',
        createdAt: '2026-05-21T09:40:00Z'
      }
    ]
  },
  {
    id: 'boreal-moss',
    name: 'Boreal Garden House',
    address: 'East Woods Edge, Presidio Reserve',
    lat: 37.7925,
    lng: -122.4589,
    image: 'https://images.unsplash.com/photo-1469957761103-55931c7e4188?auto=format&fit=crop&w=800&q=80',
    description: 'An elegant glass greenhouse nestled in dense ferns. Savor botanical iced lattes while listening to wind chimes.',
    rating: 4.9,
    reviewCount: 185,
    workFriendly: false,
    workspaceMetrics: {
      wifiSpeed: 'fair',
      noiseLevel: 'quiet',
      powerOutlets: 'scarce',
      seatingCapacity: 'limited',
      workspaceRating: 2.5
    },
    openingHours: {
      open: '08:00',
      close: '18:00',
      days: 'Wed - Sun'
    },
    features: ['Forest Views', 'Botanical Syrups', 'Outdoor Patio', 'Pet Friendly', 'Acoustic Ambience'],
    accentColor: '#3c4e3c',
    menu: [
      {
        id: 'bg-latte',
        name: 'Lavender Cardamom Steamer',
        category: 'specialty',
        price: 6.2,
        description: 'Fresh lavender infusion, freshly crushed cardamom, organic forest honey, espresso.',
        image: 'https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=400&q=80'
      }
    ],
    reviews: [
      {
        id: 'r6',
        userId: 'user6',
        userName: 'Sylvia Vane',
        userAvatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80',
        rating: 5,
        comment: 'Like walking into a fairytale greenhouse. The eucalyptus and pine breeze on the patio combined with a subtle lavender latte is sheer therapy.',
        createdAt: '2026-05-23T10:00:00Z'
      }
    ]
  }
];
