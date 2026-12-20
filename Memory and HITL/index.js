import express from "express";
import dotenv from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import {
    StateSchema,
    MemorySaver,
    StateGraph,
    interrupt,
    Command,
} from "@langchain/langgraph";
import z from "zod";
import crypto from "node:crypto";

dotenv.config();

const app = express();
app.use(express.json());

const baseModel = new ChatGoogleGenerativeAI({
    model: "gemini-3.5-flash-lite",
    temperature: 0.7,
});

const structuredModel = baseModel.withStructuredOutput(
    z.object({
        response: z.string().describe("Your response to the user"),
        approvalRequire: z
            .boolean()
            .describe(
                "True if the request requires a sensitive external action (e.g., sending an email or deleting a file), otherwise false"
            ),
    })
);


const customState = new StateSchema({
    prompt: z.string().describe("The prompt to send to the model"),
    aiResponse: z.string().describe("The response got from ai"),
    approvalRequire: z
        .boolean()
        .describe(
            "Whether approval is required before taking action on sensitive data"
        ),
    approved: z
        .boolean()
        .describe("Whether user has approved the required action or not"),
    result: z.string().describe("The result from the action node"),
});


const checkPointer = new MemorySaver();


const agentNode = async (state) => {
    const parsedResponse = await structuredModel.invoke([
        {
            role: "system",
            content: `You are a helpful assistant.
If the user is greeting or asking a normal question, respond normally and set approvalRequire to false.
If the request requires a sensitive external action, such as sending an email or deleting a file, set approvalRequire to true.`,
        },
        {
            role: "user",
            content: state.prompt,
        },
    ]);

    return {
        aiResponse: parsedResponse.response,
        approvalRequire: parsedResponse.approvalRequire,
    };
};

const approvalNode = async (state) => {
    const answer = interrupt({
        message: "Do you approve this action?",
        prompt: state.prompt,
        aiResponse: state.aiResponse,
    });

    return {
        approved: String(answer).trim().toLowerCase() === "yes",
    };
};

const actionNode = async (state) => {
    if (state.approved) {
        return {
            result: "approved",
        };
    }
    return {
        result: "action rejected by human",
    };
};

const shouldContinue = (state) => {
    if (state.approvalRequire) {
        return "approval";
    }
    return "__end__";
};


const graph = new StateGraph(customState)
    .addNode("agent", agentNode)
    .addNode("approval", approvalNode)
    .addNode("action", actionNode)
    .addEdge("__start__", "agent")
    .addConditionalEdges("agent", shouldContinue)
    .addEdge("approval", "action")
    .addEdge("action", "__end__")
    .compile({ checkpointer: checkPointer });

// 6. Routes
app.post("/chat", async (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt) {
            return res.status(400).json({ error: "prompt is required" });
        }

        const threadId = crypto.randomUUID();
        const result = await graph.invoke(
            { prompt },
            { configurable: { thread_id: threadId } }
        );

        res.json({
            threadId,
            result: result.result ?? null,
            aiResponse: result.aiResponse,
            approvalRequire: result.approvalRequire,
            interrupt: result.__interrupt__ ?? null,
        });
    } catch (error) {
        console.error("Error in /chat:", error);
        res.status(500).json({ error: error.message });
    }
});

app.post("/resume", async (req, res) => {
    try {
        const { threadId, answer } = req.body;
        if (!threadId || answer === undefined) {
            return res
                .status(400)
                .json({ error: "threadId and answer are required" });
        }

        const result = await graph.invoke(
            new Command({ resume: String(answer) }),
            { configurable: { thread_id: threadId } }
        );

        res.json({
            threadId,
            result: result.result,
            aiResponse: result.aiResponse,
        });
    } catch (error) {
        console.error("Error in /resume:", error);
        res.status(500).json({ error: error.message });
    }
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
