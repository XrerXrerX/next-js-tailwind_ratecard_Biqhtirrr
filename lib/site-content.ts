/** @format */

// ─── Shared site content + theme ───────────────────────────────────────────────
// Single source of truth for both the biolink home (/) and the rate card
// (/ratecard). Edit values here. See CONTENT-GUIDE.md for a field-by-field map.

export type SiteContent = {
  profile: {
    handle: string;
    name: string;
    tagline: string;
    followers: string;
    // Hero headline on /ratecard: plain part + the pink italic accent after it.
    headline: string;
    headlineAccent: string;
    totalLikes: string;
    avgViews: string;
    tiktokUrl: string;
    updateDate: string;
    aboutText1: string;
    aboutText2: string;
    highlights: string[];
  };
  demographics: {
    gender: { female: number; male: number; others: number };
    age: { "18-24": number; "25-34": number; "35-55+": number };
    location: { indonesia: number; others: number };
  };
  packages: {
    id: string;
    name: string;
    subtitle: string;
    price: string;
    priceNote: string;
    save: string;
    color: string;
    popular: boolean;
    features: string[];
  }[];
  analytics: {
    overviewImage: string;
    audienceImage: string;
    monthlyViews: string;
    monthlyLikes: string;
    femaleAudience: string;
    primaryAge: string;
    // One-line summary under each analytics screenshot ("Analytics evidence").
    overviewCaption: string;
    audienceCaption: string;
    topVideos: { image: string; title: string; views: string; likes: string }[];
  };
  contact: {
    email: string;
    whatsapp: string;
    instagramUrl: string;
    tiktokEmbedId: string;
  };
  // Brand campaigns shown in the marquee above the "Rate Card" heading.
  // Flattened into two marquee rows by app/ratecard/page.tsx.
  brandCollabs: {
    brand: string;
    // Key into BRAND_PALETTE in app/ratecard/page.tsx — one color per brand.
    color: "rose" | "purple" | "amber" | "sky";
    videos: { views: string; url: string }[];
  }[];
  // Profile photo shown on the biolink home and the rate card hero.
  profileImage: string;
};

export const SITE_CONTENT: SiteContent = {
  profile: {
    handle: "@andienads_real",
    name: "Andien",
    tagline: "TikTok Content Creator & Lifestyle Influencer",
    followers: "245K",
    headline: "Beauty & lifestyle stories your audience",
    headlineAccent: "actually trusts.",
    totalLikes: "13,9M",
    avgViews: "~100K",
    tiktokUrl: "https://www.tiktok.com/@andienads_real?is_from_webapp=1&sender_device=pc",
    updateDate: "update 12 Desember 2026 (recap 28 days)",
    aboutText1:
      "Hi, I'm Andien , a TikTok content creator with over 245K followers and 13,9M total likes. I help brands build stronger visibility, credibility, and audience trust through authentic, high-engagement content.",
    aboutText2:
      "By collaborating with me, your brand doesn't just get exposure, it gains meaningful connections with a loyal audience that actively engages, remembers, and converts.",
    highlights: [
      "Focused on Beauty & Lifestyle storytelling that feels natural and trusted",
      "Consistent performance up to ~100K average views per video",
      "Audience-driven content designed to increase brand recall and value",
    ],
  },
  demographics: {
    gender: { female: 81, male: 18, others: 1 },
    age: { "18-24": 38, "25-34": 45.4, "35-55+": 16.6 },
    location: { indonesia: 95.7, others: 4.3 },
  },
  packages: [
    {
      id: "single",
      name: "Single Video",
      subtitle: "Perfect for your brand 🚀",
      price: "Rp 1.850.000",
      priceNote: "per video content",
      save: "",
      color: "rose",
      popular: false,
      features: [
        "1 TikTok video (30-60 seconds)",
        "Professional editing & effects",
        "2 revisions included",
        "Code boost free 30 days included",
      ],
    },
    {
      id: "triple",
      name: "Triple Video Package",
      subtitle: "Best value for campaign series",
      price: "Rp 5.000.000",
      priceNote: "3 video contents",
      save: "Save Rp 550.000!",
      color: "amber",
      popular: true,
      features: [
        "3 TikTok videos (30-60 seconds each)",
        "Professional editing & effects",
        "3 revisions per video included",
        "Code boost free 90 days included",
      ],
    },
    {
      id: "fifth",
      name: "Fifth Video Package",
      subtitle: "Best value for raising your brand awareness",
      price: "Rp 7.500.000",
      priceNote: "5 video contents",
      save: "Save Rp 1.750.000!",
      color: "purple",
      popular: false,
      features: [
        "5 TikTok videos (30-60 seconds each)",
        "Professional editing & effects",
        "4 revisions per video included",
        "Code boost free 90 days included",
      ],
    },
    {
      id: "custom",
      name: "Custom Video Package",
      subtitle: "tell me more what you need",
      price: "Chat Us Now !",
      priceNote: "depends on your needs",
      save: "",
      color: "sky",
      popular: false,
      features: [],
    },
  ],
  analytics: {
    overviewImage: "/uploads/overview-dec-2026.png",
    audienceImage: "/uploads/viewer-dec-2026.png",
    monthlyViews: "2.6M++",
    monthlyLikes: "68K++",
    femaleAudience: "81%",
    primaryAge: "25-34",
    overviewCaption: "2.6M video views · 68.7K likes · 90.8% from For You",
    audienceCaption: "1.2M total viewers · 486K new viewers · 81% female",
    topVideos: [
      { image: "/11m.jpg", title: "Most View Content", views: "11M+ Views", likes: "541K Likes" },
      { image: "/48m.jpg", title: "second Most View Content", views: "4.8M+ Views", likes: "174K Likes" },
      { image: "/47m.jpg", title: "third Most View Content", views: "4.7M+ Views", likes: "271K Likes" },
    ],
  },
  contact: {
    email: "dikihidayat.dh@gmail.com",
    whatsapp: "+6289612716535",
    instagramUrl: "https://www.instagram.com/andienads/",
    tiktokEmbedId: "andienads_real",
  },
  // Urutan di sini TIDAK menentukan urutan tampil: app/ratecard/page.tsx
  // membuang yang di bawah 100K, mengurutkan sisanya dari terbesar ke terkecil,
  // lalu membaginya ke dua baris (indeks genap → baris 1, ganjil → baris 2).
  // Entri di bawah 100K sengaja tetap disimpan di sini sebagai arsip — ubah
  // MIN_VIEWS di page.tsx kalau mau ditampilkan lagi.
  brandCollabs: [
    {
      brand: "Makarizo",
      color: "rose",
      videos: [
        { views: "350K++", url: "https://www.tiktok.com/@biqhtirrr/video/7538426088016465208" },
        { views: "110K++", url: "https://www.tiktok.com/@biqhtirrr/video/7537314173680749829" },
        { views: "100K++", url: "https://www.tiktok.com/@biqhtirrr/video/7531376976725052677" },
        { views: "300K++", url: "https://www.tiktok.com/@biqhtirrr/video/7528036425862794502" },
        { views: "300K++", url: "https://www.tiktok.com/@biqhtirrr/video/7525067008375803192" },
      ],
    },
    {
      brand: "Mykonos",
      color: "purple",
      videos: [
        { views: "550K++", url: "https://www.tiktok.com/@biqhtirrr/video/7556238569124318475" },
        { views: "330K++", url: "https://www.tiktok.com/@biqhtirrr/video/7567742345634974983" },
        { views: "70K++",  url: "https://www.tiktok.com/@biqhtirrr/video/7600769776729722120" },
      ],
    },
    {
      // Recap Februari → sekarang.
      brand: "Gloglow",
      color: "amber",
      videos: [
        { views: "400K++", url: "https://www.tiktok.com/@biqhtirrr/video/7603737207215639816" },
        { views: "300K++", url: "https://www.tiktok.com/@biqhtirrr/video/7604479489992641799" },
        { views: "100K++", url: "https://www.tiktok.com/@biqhtirrr/video/7613757435043450119" },
        { views: "50K++",  url: "https://www.tiktok.com/@biqhtirrr/video/7621551051304488200" },
        { views: "50K++",  url: "https://www.tiktok.com/@biqhtirrr/video/7615612915365743879" },
        { views: "20K++",  url: "https://www.tiktok.com/@biqhtirrr/video/7644557105403333895" },
        { views: "20K++",  url: "https://www.tiktok.com/@biqhtirrr/video/7643072253285911815" },
        { views: "20K++",  url: "https://www.tiktok.com/@biqhtirrr/video/7645299040317459720" },
        { views: "20K++",  url: "https://www.tiktok.com/@biqhtirrr/video/7622292731347438855" },
        { views: "20K++",  url: "https://www.tiktok.com/@biqhtirrr/video/7615241725166177554" },
        { views: "20K++",  url: "https://www.tiktok.com/@biqhtirrr/video/7608935906719911176" },
      ],
    },
  ],
  profileImage: "/image2.jpg",
};

// ─── Theme palette ──────────────────────────────────────────────────────────────
// "Soft blush" palette shared by both pages. Text colors are picked to keep
// at least 4.5:1 contrast on their backgrounds; check contrast if you change them.

export const T = {
  bg: "#FFF6F9", // page background
  surface: "#FFFFFF", // cards
  surfaceTint: "#FFF0F5", // tab track, selection bar
  ink: "#4A1530", // headings + body text, dark sections
  inkSoft: "#7D3F5C", // paragraphs
  muted: "#8A4D69", // labels, captions
  rose: "#C2306A", // primary buttons, accents
  roseText: "#B82A62", // pink text on light backgrounds
  roseDeep: "#9E2357", // "Save" badge text
  blush: "#FCE4EE", // chips, icon tiles
  blush2: "#F8C9DA", // pink text on dark sections
  border: "#F6D3E1", // card borders
  line: "#F6D9E5", // section dividers
  line2: "#F3CFDD", // stat dividers
  borderStrong: "#F0B8CE", // outline buttons
  barTrack: "#FCE9F1",
  barSoft: "#F0A9C6",
  lilac: "#EFE4FB",
  lilacText: "#5B3A8C",
  glowPink: "#F9CFE0", // soft background blobs
  glowLilac: "#ECDDFB",
  purple: "#6E46A8",
  plum: "#A8456F",
  sky: "#3D6E9E",
};
