# Artificial Intelligence Learning
<p>
  <img src="https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&amp;logo=node.js&amp;logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/LangChain-1C3C3C?style=for-the-badge&amp;logo=langchain&amp;logoColor=white" alt="LangChain" />
  <img src="https://img.shields.io/badge/Google_Gemini-8E75B2?style=for-the-badge&amp;logo=googlegemini&amp;logoColor=white" alt="Google Gemini" />
  <img src="https://img.shields.io/badge/MCP-555555?style=for-the-badge" alt="Model Context Protocol" />
  <img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&amp;logo=redis&amp;logoColor=white" alt="Redis" />
</p>



```mermaid
graph LR
    Client[Express API] --> LLM[LLM Integration]
    Client --> Agent[LangGraph Agent + Tavily]
    Client --> HITL[Memory & Human-in-the-Loop]
    Client --> MCP[MCP Client] <-->|stdio| MCPServer[MCP Server]
    Client --> RAG[RAG Pipeline] <--> Redis[(Redis Vector Store)]
```

A practical JavaScript workspace for learning modern AI application patterns with Google Gemini, LangChain, LangGraph, MCP, Redis, and RAG.

This repository contains small, independent Express applications that demonstrate how to integrate large language models, give them tools, preserve conversational state, request human approval, expose tools through MCP, and retrieve answers from a PDF document.

## What this repository covers

| Module | Demonstrates |
| --- | --- |
| `LLM_Integration` | Direct Gemini chat integration with Google Generative AI and LangChain |
| `Ai Agents` | LangGraph agents, tool calling, arithmetic tools, and Tavily web search |
| `Memory and HITL` | Graph state, thread-based memory, interrupts, human approval, and resume flows |
| `MCP` | An MCP server that exposes an addition tool and an Express client that calls it |
| `RAG` | PDF parsing, text chunking, Redis vector storage, semantic search, and answer generation |

## Technology stack

- JavaScript ES modules
- Node.js
- Express
- LangChain
- LangGraph
- Google Gemini and Google embeddings
- Tavily Search
- Model Context Protocol (MCP)
- Redis vector store
- Zod
- `pdf-parse`

## Prerequisites

- Node.js 18 or newer
- npm
- A Google AI API key
- A Tavily API key for the AI Agent module
- Redis for the RAG module

Create a `.env` file in the directory of the module you are running:

```env
GOOGLE_API_KEY=your_google_api_key
TAVILY_API_KEY=your_tavily_api_key
REDIS_URL=redis://localhost:6379
PORT=8000
```

The repository's `.gitignore` excludes `.env` files. Never commit API keys or credentials.

## Getting started

Clone the repository:

```bash
git clone https://github.com/PrajwalAmbekar/Artificial-Intelligence-learning.git
cd Artificial-Intelligence-learning
```

Each directory is an independent Node.js application with its own `package.json`.

### 1. LLM integration

```bash
cd "LLM_Integration"
npm install
npm run dev
```

Send a chat request:

```bash
curl -X POST http://localhost:8000/chatBot \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Explain LangChain in simple terms"}'
```

The server responds with the model's text output.

### 2. AI agent

This module uses an agent graph with two tools: Tavily web search and an addition tool.

```bash
cd "Ai Agents"
npm install
npm run dev
```

Example:

```bash
curl -X POST http://localhost:8000/agentBot \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Use the addition tool to calculate 25 plus 17"}'
```

Set `TAVILY_API_KEY` to use the web-search tool.

### 3. Memory and human-in-the-loop approval

This module creates a conversation thread for each `/chat` request. When the model identifies a sensitive external action, the graph pauses at an interrupt and waits for an explicit approval response.

```bash
cd "Memory and HITL"
npm install
npm run dev
```

Start a flow:

```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Send an email to my manager"}'
```

If approval is required, copy `threadId` from the response and resume the graph:

```bash
curl -X POST http://localhost:8000/resume \
  -H "Content-Type: application/json" \
  -d '{"threadId":"THREAD_ID_FROM_CHAT_RESPONSE","answer":"yes"}'
```

Use `no` to reject the action.

### 4. Model Context Protocol

The MCP module starts a local MCP server that exposes an addition tool. The Express process discovers the tool and forwards compatible prompts to it.

```bash
cd "MCP"
npm install
npm run dev
```

Call the HTTP client:

```bash
curl -X POST http://localhost:8000/mcp \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Add 42 and 58"}'
```

The MCP server is implemented in `server.js` and is launched automatically by `index.js` over standard I/O.

### 5. RAG with Redis

Start Redis locally, then install and run the RAG server:

```bash
redis-server
```

In another terminal:

```bash
cd "RAG"
npm install
npm run dev
```

The example loads text from `Balance sheet PPT.pdf`. The module currently defines an `upload()` function for parsing, splitting, embedding, and indexing the PDF, but it is not called automatically when the server starts. Call `await upload();` during startup, or add it behind an upload route, before querying document content for the first time.

Query the indexed document:

```bash
curl -X POST http://localhost:8000/pdfReader \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Summarize the balance sheet"}'
```

## Running multiple modules

Every module defaults to port `8000`. Run modules in separate terminals only when they use different ports:

```bash
PORT=8001 npm run dev
```

Update the URL in the corresponding `curl` command to match the selected port.

## Repository structure

```text
Artificial-Intelligence-learning/
├── Ai Agents/
│   ├── index.js
│   └── package.json
├── LLM_Integration/
│   ├── index.js
│   └── package.json
├── MCP/
│   ├── index.js
│   ├── server.js
│   └── package.json
├── Memory and HITL/
│   ├── index.js
│   └── package.json
├── RAG/
│   ├── Balance sheet PPT.pdf
│   ├── index.js
│   └── package.json
├── .gitignore
└── README.md
```

## Development notes

- Each module loads environment variables with `dotenv`.
- API credentials must be configured separately in the module directory or inherited from the shell.
- Restart the server after changing environment variables.
- The examples are educational and may require updates if upstream SDK APIs change.
- No production authentication, rate limiting, persistence, or deployment configuration is included.

## Contributing

Contributions are welcome. For focused improvements:

1. Fork the repository.
2. Create a feature branch.
3. Keep changes isolated to the relevant module.
4. Test all affected API endpoints.
5. Open a pull request with a clear description and example request.
