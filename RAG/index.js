import express from "express";
import dotenv from "dotenv";
import { FluentRedisVectorStore } from "@langchain/redis";
import { createClient } from "redis";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import fs from "fs/promises";
import { PDFParse } from "pdf-parse";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
dotenv.config();

const app = express();
app.use(express.json());


const baseModel = new ChatGoogleGenerativeAI({
    model: "gemini-3.5-flash-lite",
    temperature: 0.7,
});

const client = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});
await client.connect();

const embeddings = new GoogleGenerativeAIEmbeddings({
  apiKey: process.env.GOOGLE_API_KEY,
  model: "gemini-embedding-001",
});

const vectorStore = new FluentRedisVectorStore(embeddings, {
  redisClient: client,
  indexName: "langchainjs-testing",
  customSchema: [{ name: "source", type: "tag" }],
});

const upload = async () => {
  const path = "./Balance sheet PPT.pdf";
  const buffer = await fs.readFile(path);
  const pdfResult = new PDFParse({ data: buffer });
  const result = await pdfResult.getText();
  await pdfResult.destroy();

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 150,
  });

  const splitDocs = await splitter.createDocuments(
    [result.text],
    [{ source: path }],
  );
  await vectorStore.addDocuments(splitDocs);
  console.log(splitDocs);
};



const PORT = process.env.PORT || 8000;

app.post("/pdfReader" ,async (req,res) => {
    const {prompt} = req.body;
    const docs = await vectorStore.similaritySearch(prompt,5);
    const context = docs.map(doc => doc.pageContent).join("/n");
    const result = await baseModel.invoke([
        {
            role:"system",
            content:`You  are the RAG assistant and use this content ${context}`
        },
        {
            role:"user",
            content:prompt
        }
    ]);
    res.json(result.content)
})
app.listen(PORT, () => {
  console.log(`The Server is running on the port ${PORT}`);
});
