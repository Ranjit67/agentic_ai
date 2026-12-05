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

function getTimeOfDay(): string {
  return new Date().toString();
}

function getOrderStatus(orderId: string): "IN_PROGRESS" | "COMPLETED" {
  console.log("Getting the status of order", orderId);
  const orderAsNumber = parseInt(orderId);
  if ((orderAsNumber & 1) == 0) {
    return "COMPLETED";
  }
  return "IN_PROGRESS"
}

async function main() {
  // const models = await client.models.list();
  // console.log(models.data.map((m) => m.id));
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  while (true) {
    const userInput = (await rl.question('> ')).trim();
    if (!userInput) continue;
    if (userInput === 'exit') break;

    const prevLength = messages.length;
    messages.push({ role: 'user', content: userInput });

    try {
      let response = await client.chat.completions.create({
        model: 'gemini-4-hydrogen',
        messages,
        tools: [{
          function: {
            name: "getTimeOfDay",
            description: "Get the current date along with time."
          },
          type: "function"
        }, {
          type: "function",
          function: {
            name: "getOrderStatus",
            description: "Get order status by order id",
            parameters: {
              type: 'object',
              properties: {
                orderId: {
                  type: 'string',
                  description: "Throw id get order status."
                }
              },
              required: ["orderId"]
            }
          }
        }],
        tool_choice: "auto"
      });
      const content2 = response.choices[0]?.message?.content ?? '';
      console.log(content2)
      const choice = response.choices[0];
      if (choice?.finish_reason === "tool_calls" && choice.message.tool_calls?.length) {
        messages.push(choice.message);

        for (const toolCall of choice.message.tool_calls) {
          if (toolCall.type === "function" && toolCall.function.name === "getTimeOfDay") {
            const toolsResponse = getTimeOfDay();
            messages.push({
              role: "tool",
              content: toolsResponse,
              tool_call_id: toolCall.id
            });
          }

          if (toolCall.type === "function" && toolCall.function.name === "getOrderStatus") {
            const rawArgument = toolCall.function.arguments;
            const parseRawArgument = JSON.parse(rawArgument);
            const orderId = parseRawArgument.orderId as string;
            const toolsResponse = getOrderStatus(orderId);
            messages.push({
              role: "tool",
              content: toolsResponse,
              tool_call_id: toolCall.id
            });
          }
        }

        response = await client.chat.completions.create({
          model: 'gemini-4-hydrogen',
          messages,
        });
      }

      const content = response.choices[0]?.message?.content ?? '';
      messages.push({ role: 'assistant', content });

      console.log(content);
    } catch (err) {
      messages.length = prevLength; // drop the failed turn
      console.error('API error:', err instanceof Error ? err.message : err);
    }
  }

  rl.close();
}


function deleteMessages() {

}

main().catch(console.error);