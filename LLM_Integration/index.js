import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
dotenv.config();

const app = new express();
app.use(express.json());
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
})

//Just integration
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


//Small Project

app.post("/chatBot",async (req,res)=>{
    const {prompt} = req.body;
    const result = await ai.models.generateContent({
        model:"gemini-3.5-flash-lite",
        contents: prompt
    });

    return res.json(result.text);
})

const port = process.env.PORT || 8000;

app.listen(port,()=>{
    console.log("Server is listening on PORT: ", port);
})