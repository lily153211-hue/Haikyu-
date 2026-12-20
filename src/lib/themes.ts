import type { ThemeId } from '../types';

export interface ThemeMeta {
  id: ThemeId;
  nameTh: string;
  nameEn: string;
  subtitle: string;
  decorations: string;
  isDark: boolean;
  swatchBg: string;
  swatchAccent: string;
  swatchSecondary: string;
  bannerImage?: string;
}

export const APP_THEMES: ThemeMeta[] = [
  {
    id: 'snow',
    nameTh: 'หิมะตก',
    nameEn: 'Winter Snowfall',
    subtitle: 'ฟ้าไอซ์บลู ขาวบริสุทธิ์ พร้อมเกล็ดหิมะและไฟประดับ',
    decorations: 'หมวกคริสต์มาสบนชื่อ · ริบบิ้นโบว์แดงมุมกรอบ · หิมะตก · สายไฟระยิบ',
    isDark: false,
    swatchBg: 'linear-gradient(135deg, #c9e4fb 0%, #eff6ff 60%, #ffffff 100%)',
    swatchAccent: '#1b6ca8',
    swatchSecondary: '#fbbf24',
    bannerImage: '/src/assets/images/theme_snow_banner_1797765395364.jpg',
  },
  {
    id: 'autumn',
    nameTh: 'ใบไม้ร่วง',
    nameEn: 'Autumn Breeze',
    subtitle: 'อบอุ่นโทนอำพัน-เมเปิ้ล พร้อมใบไม้ปลิวตามสายลม',
    decorations: 'มงกุฎใบเมเปิ้ลบนชื่อ · ริบบิ้นส้มทองมุมกรอบ · ใบไม้ปลิวตามลม',
    isDark: false,
    swatchBg: 'linear-gradient(135deg, #f3d0a8 0%, #faf0e1 55%, #fffcf7 100%)',
    swatchAccent: '#b84a1e',
    swatchSecondary: '#d97706',
    bannerImage: '/src/assets/images/theme_autumn_banner_1797765395102.jpg',
  },
  {
    id: 'sakura',
    nameTh: 'ซากุระ',
    nameEn: 'Sakura Spring',
    subtitle: 'ชมพูอ่อนละมุนสไตล์ฤดูใบไม้ผลิ กลีบซากุระปลิวพลิ้ว',
    decorations: 'กิ๊บดอกซากุระบนชื่อ · ริบบิ้นชมพูมุมกรอบ · กลีบซากุระโปรย',
    isDark: false,
    swatchBg: 'linear-gradient(135deg, #fbcfe8 0%, #fdf2f5 55%, #fffafb 100%)',
    swatchAccent: '#c43f74',
    swatchSecondary: '#f472b6',
  },
  {
    id: 'forest',
    nameTh: 'ป่าฝนสดชื่น',
    nameEn: 'Forest Rain',
    subtitle: 'เขียวเสจสบายตา สายฝนบางเบาและใบไม้ชุ่มน้ำค้าง',
    decorations: 'ยอดใบไม้บนชื่อ · ริบบิ้นเขียวป่ามุมกรอบ · สายฝนเบาๆ และละอองน้ำค้าง',
    isDark: false,
    swatchBg: 'linear-gradient(135deg, #b8dec5 0%, #ebf4ee 55%, #f7fbf8 100%)',
    swatchAccent: '#1f7a53',
    swatchSecondary: '#34d399',
  },
  {
    id: 'midnight',
    nameTh: 'ราตรีดวงดาว',
    nameEn: 'Starry Midnight',
    subtitle: 'โหมดกลางคืนน้ำเงินเข้ม ดวงดาวระยิบและแสงจันทร์สีทอง',
    decorations: 'หมวกดวงดาวบนชื่อ · ริบบิ้นน้ำเงินทองมุมกรอบ · ดาวตกและพระจันทร์',
    isDark: true,
    swatchBg: 'linear-gradient(135deg, #070d1b 0%, #162447 65%, #1e325c 100%)',
    swatchAccent: '#e5b84b',
    swatchSecondary: '#93c5fd',
  },
  {
    id: 'ocean',
    nameTh: 'คลื่นทะเล',
    nameEn: 'Coastal Ocean',
    subtitle: 'ฟ้าอควา-เทอร์ควอยซ์ สดใสด้วยคลื่นทะเลและฟองคลื่น',
    decorations: 'ปลาดาวบนชื่อ · ริบบิ้นฟ้าทะเลมุมกรอบ · ฟองน้ำและเกลียวคลื่น',
    isDark: false,
    swatchBg: 'linear-gradient(135deg, #99e2eb 0%, #e4f5f7 55%, #f5fcfc 100%)',
    swatchAccent: '#0d7a8a',
    swatchSecondary: '#22d3ee',
  },
  {
    id: 'lantern',
    nameTh: 'เทศกาลโคมลอย',
    nameEn: 'Lantern Festival',
    subtitle: 'ค่ำคืนสีพลัมทอง โคมลอยอุ่นๆ และสายธงงานเทศกาล',
    decorations: 'โคมแดงจิ๋วบนชื่อ · ริบบิ้นแดงทองมุมกรอบ · โคมลอยและสายธงเทศกาล',
    isDark: true,
    swatchBg: 'linear-gradient(135deg, #160c1d 0%, #3a1b3d 60%, #7c2d12 100%)',
    swatchAccent: '#f59e0b',
    swatchSecondary: '#fb923c',
  },
];

export function getThemeMeta(id: ThemeId): ThemeMeta {
  return APP_THEMES.find((t) => t.id === id) || APP_THEMES[0];
}
