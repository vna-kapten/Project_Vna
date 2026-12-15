type ChatMessage = { role: "system" | "user" | "assistant"; content: string | Array<Record<string, unknown>> };

export async function requestOpenAi(messages: ChatMessage[], model = "gpt-4o-mini") {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_NOT_CONFIGURED");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ model, messages, temperature: 0.4 }),
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`OPENAI_REQUEST_FAILED_${response.status}`);

  const result = await response.json() as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = result.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("OPENAI_EMPTY_RESPONSE");
  return content;
}

export async function inspectPhoto(dataUrl: string, task: "caption" | "tags") {
  const prompt = task === "caption"
    ? "Tulis satu caption singkat dan natural dalam Bahasa Indonesia berdasarkan isi foto. Jangan menebak identitas orang."
    : "Berikan 3 sampai 8 tag deskriptif dalam Bahasa Indonesia untuk isi foto. Balas hanya JSON array string. Jangan menebak identitas orang.";
  return requestOpenAi([
    {
      role: "system",
      content: "Kamu hanya menganalisis gambar untuk menghasilkan teks. Jangan mengubah, menyunting, atau mengklaim mengubah pixel foto."
    },
    {
      role: "user",
      content: [
        { type: "text", text: prompt },
        { type: "image_url", image_url: { url: dataUrl, detail: "low" } }
      ]
    }
  ], "gpt-4o");
}
