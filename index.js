import express from "express";
const app = express();
const port = process.env.PORT || 3000;
import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import OpenAI from "openai";
import "dotenv/config";

//Calling geminiAi
const geminiResponse = async (question) => {
  const geminiAi = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  const response = await geminiAi.models.generateContent({
    model: "gemini-2.5-flash",
    contents: question,
  });

  return response.text;
};

// Calling Groq AI
const groqResponse = async (question) => {
  const groqAi = new Groq({
    apiKey: process.env.GROQ_API_KEY,
  });

  const response = await groqAi.chat.completions.create({
    messages: [
      {
        role: "user",
        content: question,
      },
    ],
    model: "openai/gpt-oss-20b",
  });

  return response.choices[0]?.message?.content || "";
};

const oepAiResponse = async (
  userQuestion,
  geminiAiResponse,
  groqAiResponse
) => {
  const judgePrompt = `
You are an impartial expert evaluator. 
Your task is to compare two answers to the same question. 
You must score each answer on several criteria and then recommend which one is better.

Question: ${userQuestion}

Answer from GROQ:
${geminiAiResponse}

Answer from GEMINI:
${groqAiResponse}

Evaluate both answers on the following criteria (score 1–10 for each):
1. Accuracy – Is the information factually correct and reliable?
2. Clarity – Is the answer easy to understand?
3. Depth/Completeness – Does it cover the question thoroughly with enough detail?
4. Usefulness – Is the answer actionable or insightful for the user?

Output your evaluation in strict JSON format, like this:

{
  "groq": {
    "accuracy": X,
    "clarity": X,
    "depth": X,
    "usefulness": X,
    "total_score": Y
  },
  "gemini": {
    "accuracy": X,
    "clarity": X,
    "depth": X,
    "usefulness": X,
    "total_score": Y
  },
  "winner": "groq" or "gemini",
  "feedback": "A short explanation of why the winner is better."
}`;

  const openAi = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  const response = await openAi.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are a strict JSON judge." },
      { role: "user", content: judgePrompt },
    ],
  });

  return response.choices[0].message.content;
};

app.get("/ask", async (req, res) => {
  const userQuestion = "Why should people stay consistanc in his work?";

  try {
    const [geminiAi, groqAi] = await Promise.all([
      geminiResponse(userQuestion),
      groqResponse(userQuestion),
    ]);

    const openAi = await oepAiResponse(userQuestion, geminiAi, groqAi);

    res.json({ userQuestion, geminiAi, groqAi, openAi });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
