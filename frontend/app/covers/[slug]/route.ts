import type { NextRequest } from "next/server";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

/**
 * 專輯封面（管理員上傳、存在資料庫的那種）的中繼站。
 *
 * 瀏覽器改向這裡要圖，這裡再向後端要一次，並要求 Vercel 的 CDN 把結果快取一年。
 * 網址帶有 ?v=版本，換封面時版本會變，就是新的網址、新的快取，所以不會看到舊圖。
 * 結果：同一張封面通常只會讀一次資料庫，之後的訪客、搜尋引擎都由 CDN 回應。
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hasVersion = req.nextUrl.searchParams.has("v");

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/albums/${encodeURIComponent(slug)}/cover`, { cache: "no-store" });
  } catch {
    // 後端連不上（休眠、資料庫暫停）：不要快取這個錯誤，讓瀏覽器可以改走備援
    return new Response("cover unavailable", { status: 502, headers: { "Cache-Control": "no-store" } });
  }

  if (res.status === 404) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } });
  }
  if (!res.ok || !res.body) {
    return new Response("cover unavailable", { status: 502, headers: { "Cache-Control": "no-store" } });
  }

  return new Response(res.body, {
    status: 200,
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "image/jpeg",
      // 有版本號才長期快取；沒帶版本的網址只快取 1 小時，避免換圖後一直看到舊圖
      "Cache-Control": hasVersion
        ? "public, max-age=31536000, s-maxage=31536000, immutable"
        : "public, max-age=3600, s-maxage=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
