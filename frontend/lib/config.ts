/** 瀏覽器端（管理員模式、打點工具）呼叫後端用的網址 */
export const PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

/** 管理員上傳的封面，後端給的網址長這樣：/api/albums/{slug}/cover?v=3 */
const UPLOADED_COVER = /^\/api\/albums\/([^/?]+)\/cover(\?.*)?$/;

/**
 * 封面要顯示的網址。
 * - 管理員上傳的封面（存在資料庫）：改走前端自己的 /covers/{slug}，由 Vercel CDN 快取，不用每次都讀資料庫
 * - 其他後端的相對路徑：加上後端網址
 * - 外部圖片網址：維持原樣
 */
export function coverSrc(url: string): string {
  const m = UPLOADED_COVER.exec(url);
  if (m) return `/covers/${m[1]}${m[2] ?? ""}`;
  return url.startsWith("/") ? `${PUBLIC_API_URL}${url}` : url;
}

/** 前端的 /covers 載不到時的備援：直接向後端（也就是資料庫）要。外部圖片沒有備援，回傳 undefined */
export function coverFallbackSrc(url: string): string | undefined {
  return url.startsWith("/") ? `${PUBLIC_API_URL}${url}` : undefined;
}
