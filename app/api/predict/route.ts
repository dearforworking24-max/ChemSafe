// app/api/predict/route.ts
import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';


const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(req: Request) {
  try {
    const { chemName, formula } = await req.json();

    // เลือกใช้โมเดล Gemini 1.5 Flash 
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // สั่งคำสั่ง (Prompt) ให้ AI เป็นผู้เชี่ยวชาญด้านเคมี และบังคับให้ออกเป็น JSON
    const prompt = `
      คุณคือผู้เชี่ยวชาญด้านความปลอดภัยทางเคมี (Chemical Safety Expert) 
      ช่วยวิเคราะห์สารเคมีต่อไปนี้:
      ชื่อสาร: ${chemName || 'ไม่ระบุ'}
      สูตรโมเลกุล: ${formula || 'ไม่ระบุ'}
      
      ตอบกลับมาเป็นรูปแบบ JSON เท่านั้น โดยไม่ต้องมี Markdown (\`\`\`) ครอบ และใช้โครงสร้างแบบนี้เป๊ะๆ:
      {
        "riskLevel": "ความเสี่ยงสูง" หรือ "ความเสี่ยงปานกลาง" หรือ "ความเสี่ยงต่ำ",
        "confidence": ตัวเลข 1 ถึง 100 แสดงความมั่นใจ,
        "ghsClasses": ["ประเภทอันตราย 1", "ประเภทอันตราย 2"],
        "recommendation": "คำแนะนำการจัดเก็บ ปฐมพยาบาล และ PPE แบบกระชับภาษาไทย"
      }
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    
    
    const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    const data = JSON.parse(cleanJson);

    return NextResponse.json(data);

  } catch (error) {
    console.error("AI Error:", error);
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการเชื่อมต่อ AI' },
      { status: 500 }
    );
  }
}