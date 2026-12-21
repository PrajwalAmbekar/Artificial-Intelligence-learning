import { McpServer } from "@modelcontextprotocol/server";
import z from "zod";
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';


const MCPServer = new McpServer({
  name: "addition_tool",
  version: "1.0.0",
});



MCPServer.registerTool("addition_tool", {
  description: "addition of two integers",
  inputSchema: z.object({
    a: z.number().describe("The first nnumber to be added"),
    b: z.number().describe("The second number to be added"),
  }),
},

   async ({a,b}) =>{
    return {
        content:[
            {
                type:"text",
                text:`Sum of two integers ${a} and ${b} is ${a+b}`
            }
        ]
    }
   }
);



const transport = new StdioServerTransport();
await MCPServer.connect(transport);