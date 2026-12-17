export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const method = request.method;
  const headers = { "Content-Type": "application/json" };

  try {
    // 1. CLIENT & ADMIN: Ambil semua artikel
    if (method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT * FROM articles ORDER BY id DESC"
      ).all();
      return new Response(JSON.stringify(results), { headers });
    }

    // Validasi Password Admin (Default: admin123)
    const auth = request.headers.get("Authorization");
    const adminPass = env.ADMIN_PASS || "admin123";
    if (auth !== adminPass) {
      return new Response(JSON.stringify({ error: "Password salah" }), { status: 401, headers });
    }

    // 2. ADMIN: Tambah artikel baru
    if (method === "POST") {
      const { title, category, content } = await request.json();
      const date = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
      await env.DB.prepare(
        "INSERT INTO articles (title, category, content, date) VALUES (?, ?, ?, ?)"
      ).bind(title, category || "Pengumuman", content, date).run();
      return new Response(JSON.stringify({ success: true }), { status: 201, headers });
    }

    // 3. ADMIN: Edit artikel
    if (method === "PUT") {
      const { id, title, category, content } = await request.json();
      await env.DB.prepare(
        "UPDATE articles SET title = ?, category = ?, content = ? WHERE id = ?"
      ).bind(title, category || "Pengumuman", content, id).run();
      return new Response(JSON.stringify({ success: true }), { headers });
    }

    // 4. ADMIN: Hapus artikel
    if (method === "DELETE") {
      const id = url.searchParams.get("id");
      await env.DB.prepare("DELETE FROM articles WHERE id = ?").bind(id).run();
      return new Response(JSON.stringify({ success: true }), { headers });
    }

    return new Response("Method tidak didukung", { status: 405 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers });
  }
}
