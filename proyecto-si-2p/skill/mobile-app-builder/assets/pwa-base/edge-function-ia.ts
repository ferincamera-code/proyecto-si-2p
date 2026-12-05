// Supabase Edge Function de ejemplo para la función inteligente.
// La clave del modelo vive como secreto: `supabase secrets set AI_API_KEY=...`
// El cliente llama a esta función con supabase.functions.invoke('ai', { body: { prompt } }).
// Ajusta PROVIDER_URL, el modelo y el formato del cuerpo según el proveedor elegido.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const PROVIDER_URL = "https://api.anthropic.com/v1/messages";
const MODEL = Deno.env.get("AI_MODEL") ?? "MODEL_ID";
const MAX_PROMPT_CHARS = 2000;
const SYSTEM = "Eres el asistente de NOMBRE_NEGOCIO. Responde solo con información del contexto. Si no sabes, dilo.";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { prompt, context } = await req.json();
    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > MAX_PROMPT_CHARS) {
      return Response.json({ error: "Consulta vacía o demasiado larga" }, { status: 400, headers: cors });
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const res = await fetch(PROVIDER_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": Deno.env.get("AI_API_KEY") ?? "",
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 400,
        system: `${SYSTEM}\n\nContexto:\n${context ?? ""}`,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    clearTimeout(timer);
    if (!res.ok) return Response.json({ error: "El servicio de IA no respondió" }, { status: 502, headers: cors });
    const data = await res.json();
    const text = data?.content?.[0]?.text ?? "";
    return Response.json({ text, generatedByAI: true }, { headers: cors });
  } catch (_e) {
    return Response.json({ error: "Error procesando la consulta" }, { status: 500, headers: cors });
  }
});
