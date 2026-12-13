// Marca oficial do FalaBrinca (logo escolhida pelo Neto em 2026-12-13):
// letra F branca arredondada e sorrindo, estrela amarela, gradiente rosa→laranja.
// Os binários ficam no Supabase Storage (bucket público activity-media, prefixo
// brand/), mesmo padrão dos áudios e imagens gerados, porque o conector do
// GitHub só aceita arquivos de texto.
const BRAND_BASE =
  "https://tmkujxsvchfgmhvvhvul.supabase.co/storage/v1/object/public/activity-media/brand";

export const brand = {
  name: "FalaBrinca",
  // Rosa principal do gradiente da logo.
  pink: "#ff2074",
  // Rosa escuro para texto/botões com contraste sobre fundo claro.
  pinkDark: "#d6135c",
  orange: "#fe7040",
  star: "#ffc61a",
  gradient: "linear-gradient(160deg, #ff2074 0%, #fe7040 100%)",
  logo: `${BRAND_BASE}/logo-256.webp`,
  logoOfficial: `${BRAND_BASE}/falabrinca-logo-oficial.png`,
  icon192: `${BRAND_BASE}/icon-192.png`,
  icon512: `${BRAND_BASE}/icon-512.png`,
  iconMaskable512: `${BRAND_BASE}/icon-maskable-512.png`,
  appleTouchIcon: `${BRAND_BASE}/apple-touch-icon.png`,
  favicon64: `${BRAND_BASE}/favicon-64.png`,
  favicon32: `${BRAND_BASE}/favicon-32.png`,
  ogImage: `${BRAND_BASE}/og-image.png`,
} as const;
