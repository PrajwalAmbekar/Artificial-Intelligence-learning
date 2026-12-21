import express from "express";
import dotenv from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
dotenv.config();

const app = express();
app.use(express.json());

const client = new Client({
  name: "addition",
  version: "1.0.0",
});

const transport = new StdioClientTransport({
    command:process.execPath,
    args:["server.js"]
});

await client.connect(transport);

const {tools} = await client.listTools();

const model = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  temperature: 0.7,
});

const modelWithTools = model.bindTools(
    tools.map((tool) => ({
        type:"function",
        function:{
            name:tool.name,
            description:tool.description,
            parameters:tool.inputSchema
        }
    }))
);

async function start() {
  app.post("/mcp", async (req, res) => {
    const { prompt } = req.body;

    try {
        const response = await modelWithTools.invoke([
            {
                role:"human",
                content:prompt
            }
        ]);
        if(response.tool_calls.length > 0){
            const toolname = response.tool_calls[0];
            const result =await client.callTool({
                name:toolname.name,
                arguments:toolname.args
            });
           return res.json(result.content[0].text)
        }

        return res.json(response.text)
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  const PORT = process.env.PORT || 8000;

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

start();
