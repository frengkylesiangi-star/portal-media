export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = { "Content-Type": "application/json" };

    if (url.pathname === "/api/articles") {
      try {
        if (request.method === "GET") {
          const { results } = await env.DB.prepare("SELECT * FROM articles ORDER BY id DESC").all();
          return new Response(JSON.stringify(results), { headers });
        }

        const auth = request.headers.get("Authorization");
        if (auth !== (env.ADMIN_PASS || "admin123")) {
          return new Response(JSON.stringify({ error: "Password salah" }), { status: 401, headers });
        }

        if (request.method === "POST") {
          const { title, category, content } = await request.json();
          const date = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
          await env.DB.prepare("INSERT INTO articles (title, category, content, date) VALUES (?, ?, ?, ?)")
            .bind(title, category || "Informasi", content, date).run();
          return new Response(JSON.stringify({ success: true }), { status: 201, headers });
        }

        if (request.method === "PUT") {
          const { id, title, category, content } = await request.json();
          await env.DB.prepare("UPDATE articles SET title = ?, category = ?, content = ? WHERE id = ?")
            .bind(title, category || "Informasi", content, id).run();
          return new Response(JSON.stringify({ success: true }), { headers });
        }

        if (request.method === "DELETE") {
          const id = url.searchParams.get("id");
          await env.DB.prepare("DELETE FROM articles WHERE id = ?").bind(id).run();
          return new Response(JSON.stringify({ success: true }), { headers });
        }
      } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), { status: 500, headers });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
