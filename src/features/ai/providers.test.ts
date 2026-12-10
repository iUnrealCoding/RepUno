import { completeChat, DEFAULT_GEMINI_MODEL, geminiParts, parseCoachResult } from '../../../supabase/functions/_shared/providers';

describe('coach providers', () => {
  const original = global.fetch;

  afterEach(() => {
    global.fetch = original;
  });

  it('asks Gemini with a schema and an inline image', async () => {
    const calls: { url: string; body: { contents: { parts: unknown[] }[] } }[] = [];
    global.fetch = (async (url: string, init?: RequestInit) => {
      calls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"reply":"Oats","includePlan":false,"planName":"","days":[],"estimateName":"Oats","estimateKcal":300,"estimateProteinG":10,"estimateCarbsG":50,"estimateFatG":5}' }] } }] }));
    }) as typeof fetch;
    const raw = await completeChat(
      { provider: 'gemini', model: DEFAULT_GEMINI_MODEL, compatBaseUrl: null },
      { gemini: 'secret' },
      'system',
      'photo',
      { mime: 'image/jpeg', data: 'abc' },
    );
    expect(calls[0]?.url).toContain(DEFAULT_GEMINI_MODEL);
    expect(calls[0]?.body.contents[0]?.parts).toEqual(geminiParts('photo', { mime: 'image/jpeg', data: 'abc' }));
    expect(parseCoachResult(JSON.parse(raw)).estimateKcal).toBe(300);
  });

  it('refuses a photo on a provider without Gemini vision', async () => {
    await expect(completeChat(
      { provider: 'openai', model: 'gpt-4o-mini', compatBaseUrl: null },
      { openai: 'secret' },
      'system',
      'photo',
      { mime: 'image/jpeg', data: 'abc' },
    )).rejects.toThrow('vision_requires_gemini');
  });

  it('posts OpenAI json_schema without the key in the body', async () => {
    let body = '';
    global.fetch = (async (_url: string, init?: RequestInit) => {
      body = String(init?.body);
      return new Response(JSON.stringify({ choices: [{ message: { content: '{"reply":"Rest","includePlan":false,"planName":"","days":[]}' } }] }));
    }) as typeof fetch;
    await completeChat({ provider: 'openai', model: 'gpt-4o-mini', compatBaseUrl: null }, { openai: 'sk-test' }, 'system', 'hello');
    expect(body).toContain('json_schema');
    expect(body).not.toContain('sk-test');
  });
});
