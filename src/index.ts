import OpenAI from 'openai';
import readline from 'node:readline/promises';

const apiKey = process.env.GEMINI_API_KEY;
const MAX_LENGTH = 700
if (!apiKey) throw new Error('GEMINI_API_KEY not set');

const client = new OpenAI({
  apiKey,
  baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
});

const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
  { role: 'system', content: 'You are a helpful chatbot.' },
];

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  while (true) {
    const userInput = (await rl.question('> ')).trim();
    if (!userInput) continue;
    if (userInput === 'exit') break;

    messages.push({ role: 'user', content: userInput });

    try {
      const response = await client.chat.completions.create({
        model: 'gemini-3.5-flash',
        messages,
      });
      const content = response.choices[0]?.message?.content ?? '';
      messages.push({ role: 'assistant', content });
      const totalToken = response?.usage?.total_tokens ?? 0;
      if (totalToken > MAX_LENGTH) {

      }
      console.log(content);
    } catch (err) {
      messages.pop(); // drop the failed user turn
      console.error('API error:', err instanceof Error ? err.message : err);
    }
  }

  rl.close();
}

main().catch(console.error);