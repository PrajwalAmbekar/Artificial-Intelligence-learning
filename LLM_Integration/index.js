import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";


dotenv.config();

const app = new express();
app.use(express.json());
// const ai = new GoogleGenAI({
//     apiKey: process.env.GEMINI_API_KEY,
// })

//Just integration of LLM:
// const main= async()=>{
//     // const response =await ai.models.generateContent({
//     //     model:"gemini-3.5-flash",
//     //     contents:"Hello bro this is Prajwal"
//     // });
//     const responseInStreams = await ai.models.generateContentStream({
//         model:"gemini-3.5-flash-lite",
//         contents: "Hello"
//     });

//     // console.log(response.text);
//     for await (const chunk of responseInStreams) {
//         console.log(chunk.text)
//     }
// }
// main();


//Integration of LLM with Langchain;

const ai = new ChatGoogleGenerativeAI({
    model: "gemini-3.5-flash-lite",
    temperature: 2,
});

app.post("/chatBot",async (req,res)=>{
    const {prompt} = req.body;
    // const result = await ai.models.generateContent({
    //     model:"gemini-3.5-flash-lite",
    //     contents: prompt
    // });
    // return res.json(result.text);
    const result = await ai.invoke([
        {
            role: "system",
            content:"You are jarvis, My assistant help me to answer my questions in a very good way and also give me some examples if possible so explain me how u work",
        },
        {
            role:"human",
            content:prompt,
        }
    ]);
    return res.json(result.content[0].text); // bro see here if i want to get output of first role system then use  this in 

})

const port = process.env.PORT || 8000;

app.listen(port,()=>{
    console.log("Server is listening on PORT: ", port);
})