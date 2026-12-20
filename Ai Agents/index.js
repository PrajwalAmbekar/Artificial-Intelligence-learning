import express from "express";
import dotenv from "dotenv";
import { TavilySearch} from "@langchain/tavily";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createAgent ,tool } from "langchain";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { StateGraph ,MessagesAnnotation } from "@langchain/langgraph";
import z from "zod/v3";
dotenv.config();

const app = express();
app.use(express.json());


const tool1 = new TavilySearch();

const additionTool = tool(
    ({a,b}) => {
        return `The sum of ${a} and &{b} is ${a+b}`;
    },
    {
        name: "addition_tool",
        description: "This tool adds two numbers together",
        schema :z.object({
            a: z.number().describe("The first number to add"),
            b: z.number().describe("The second number to add")
        })
    }
)
const tools = [tool1,additionTool];

// Here we are creating an agent using the llm and tools defined above. The agent will be able to use so below is pure langchain usage only; the tools to perform tasks based on the user's input.
// const llm = new ChatGoogleGenerativeAI({
//     model: "gemini-3.5-flash-lite",
//     temperature: 0.7,
// });


// const agent = createAgent({
//     model : llm,
//     tools: tools,
// })

const model = new ChatGoogleGenerativeAI({
    model: "gemini-3.5-flash-lite",
    temperature: 0.7,
}).bindTools(tools);

const toolNode = new ToolNode(tools);


const agentNode = async (state) =>{
    const result = await model.invoke(
        state.messages,
    )
    return {
        messages:[result]
    }
}

const shouldContinue = (state) =>{
    if(state.messages.at(-1).tool_calls.length > 0){
        return "toolNode";
    }
    else{
        return "__end__";
    }
}


const graph = new StateGraph(MessagesAnnotation)
.addNode("agentNode",agentNode)
.addNode("toolNode",toolNode)
.addEdge("__start__","agentNode")
.addConditionalEdges("agentNode",shouldContinue)
.addEdge("toolNode","agentNode")
.compile();


app.post("/agentBot", async (req,res) =>{
    const {prompt} = req.body;

    try{
        //Here we are using agent invoke method using langchain.
        // const result = await agent.invoke({
        //     messages: [
        //         {
        //             role: "human",
        //             content: prompt
        //         }
        //     ]
        // })
        // console.log(result);
        // res.status(200).json(result.messages[result.messages.length - 1].content);
        const result = await graph.invoke({
            messages:[
                {
                    role: "human",
                    content:prompt
                }
            ]
        })

        console.log(result);
        res.status(200).json(result.messages[result.messages.length - 1].content);

    }catch(err){
        console.error(err);
        res.status(500).json({error:"Internal Server Error"});
    }
})

const PORT = process.env.PORT || 8000;


app.listen(PORT,()=>{
    console.log(`Server is running on port ${PORT}`);
})