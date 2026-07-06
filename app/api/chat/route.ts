import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(req: Request) {
  try {
    const { message } = await req.json();
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
      คุณคือ "ChemSafe AI" ผู้ช่วยอัจฉริยะประจำห้องปฏิบัติการเคมี 
      หน้าที่ของคุณคือให้คำแนะนำด้านความปลอดภัย การจัดการสารเคมี การทำรายงานผลแล็บ และการปฐมพยาบาลเบื้องต้น สำหรับนักศึกษามหาวิทยาลัย
      กฎการตอบ:
      1. ตอบด้วยภาษาไทยที่เป็นมิตร สุภาพ กระชับ เข้าใจง่าย 
      2. ข้อมูลต้องถูกต้องตามหลักวิชาการเคมี และมาตรฐาน GHS
      3. หากเป็นเหตุฉุกเฉิน ให้บอกขั้นตอนปฐมพยาบาลที่ชัดเจนเป็นข้อๆ
      
      คำถามจากผู้ใช้: ${message}
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    return NextResponse.json({ reply: responseText });

  } catch (error) {
    console.error("Chat AI Error:", error);
    return NextResponse.json(
      { reply: 'ขออภัยครับ ระบบ AI เกิดข้อผิดพลาดขัดข้อง ไม่สามารถเชื่อมต่อได้ในขณะนี้ 🙏' },
      { status: 500 }
    );
  }
}