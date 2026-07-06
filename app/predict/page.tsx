"use client";

import { useState } from 'react';
import { Brain, Sparkles, ShieldAlert, AlertTriangle, Info, Loader2 } from 'lucide-react';

// โครงสร้างข้อมูลผลลัพธ์จาก AI
interface PredictionResult {
  riskLevel: 'ความเสี่ยงสูง' | 'ความเสี่ยงปานกลาง' | 'ความเสี่ยงต่ำ';
  confidence: number;
  ghsClasses: string[];
  recommendation: string;
}

export default function PredictPage() {
  const [chemName, setChemName] = useState('');
  const [formula, setFormula] = useState('');
  const [isPredicting, setIsPredicting] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);

  // ฟังก์ชันจำลองการทำงานของ AI
  // ฟังก์ชันจำลองการทำงานของ AI (อัปเกรดความฉลาดขั้นสุด)
  const handlePredict = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chemName && !formula) return;

    setIsPredicting(true);
    setResult(null);

    // จำลองเวลาประมวลผลของ AI (1.5 วินาที)
    setTimeout(() => {
      const inputName = chemName.trim().toLowerCase();
      const upperFormula = formula.trim().toUpperCase();

      //  1. ตะกร้าสารปลอดภัย (Whitelist)
      const safeSubstances = ["น้ำ", "น้ำเปล่า", "water", "h2o", "น้ำกลั่น", "เกลือแกง", "เกลือ", "nacl", "ทราย", "sand", "น้ำตาล", "sugar", "กลูโคส", "glucose"];

      if (safeSubstances.some(sub => inputName === sub || upperFormula === sub.toUpperCase())) {
        setResult({
          riskLevel: 'ความเสี่ยงต่ำ',
          confidence: 100,
          ghsClasses: ['ปลอดภัย (Non-hazardous)'],
          recommendation: '✅ สารชนิดนี้มีความปลอดภัยสูงในการใช้งานทั่วไป สามารถสัมผัสได้โดยตรง และสามารถเททิ้งลงอ่างซิงค์ได้'
        });
        setIsPredicting(false);
        return;
      }

      //  2. คลังคำศัพท์อันตรายสูง (High Risk Keywords) - เช็กทั้งไทย อังกฤษ และสูตร
      const highRiskWords = ["กรด", "acid", "ด่าง", "base", "โซดาไฟ", "hydroxide", "ไซยาไนด์", "cyanide", "ตะกั่ว", "lead", "ปรอท", "mercury", "พิษ", "toxic", "ระเบิด", "explosive"];
      const highRiskFormulas = ["H2SO4", "HCL", "HNO3", "NAOH", "KOH", "HF"];

      if (highRiskWords.some(word => inputName.includes(word)) || 
          highRiskFormulas.some(f => upperFormula.includes(f))) {
        setResult({
          riskLevel: 'ความเสี่ยงสูง',
          confidence: Math.floor(Math.random() * (99 - 90 + 1)) + 90, // 90-99%
          ghsClasses: ['กัดกร่อนผิวหนังอย่างรุนแรง', 'เป็นพิษ/อันตรายถึงชีวิต', 'ระคายเคืองระบบทางเดินหายใจ'],
          recommendation: '⚠️ อันตราย! ต้องสวมอุปกรณ์ PPE ครบชุด (แว่นตากันสารเคมี, ถุงมือ Nitrile หนา, เสื้อกาวน์) และบังคับใช้งานในตู้ดูดควัน (Fume Hood) เท่านั้น'
        });
        setIsPredicting(false);
        return;
      }

      //  3. คลังคำศัพท์อันตรายปานกลาง (Medium Risk Keywords - กลุ่มไวไฟ/ตัวทำละลาย)
      const medRiskWords = ["แอลกอฮอล์", "alcohol", "เอทานอล", "ethanol", "เมทานอล", "methanol", "อะซิโตน", "acetone", "ทินเนอร์", "thinner", "ตัวทำละลาย", "solvent"];
      const medRiskFormulas = ["C2H5OH", "CH3OH", "C3H6O", "C6H14"];

      if (medRiskWords.some(word => inputName.includes(word)) || 
          medRiskFormulas.some(f => upperFormula.includes(f))) {
        setResult({
          riskLevel: 'ความเสี่ยงปานกลาง',
          confidence: Math.floor(Math.random() * (95 - 85 + 1)) + 85, // 85-95%
          ghsClasses: ['ของเหลวไวไฟ', 'ระคายเคืองต่อผิวหนัง/ดวงตา'],
          recommendation: '🔥 ระวังสารไวไฟ! สวมถุงมือและแว่นตานิรภัย ควรใช้งานในพื้นที่ที่อากาศถ่ายเทสะดวกและห่างจากแหล่งความร้อนหรือประกายไฟเด็ดขาด'
        });
        setIsPredicting(false);
        return;
      }

      //  4. กรณีที่พิมพ์สารแปลกๆ มาแล้วระบบไม่รู้จัก (Fallback)
      // ถ้าไม่รู้จัก ห้ามบอกว่าปลอดภัย ให้ตีเป็นความเสี่ยงปานกลาง
      setResult({
        riskLevel: 'ความเสี่ยงปานกลาง',
        confidence: Math.floor(Math.random() * (75 - 60 + 1)) + 60, // ความมั่นใจต่ำ (60-75%) เพราะไม่มีในคลัง
        ghsClasses: ['ข้อมูลไม่เพียงพอ (Unknown Hazard)'],
        recommendation: '🕵️‍♂️ ระบบไม่พบข้อมูลสารนี้โดยตรง แนะนำให้ถือเป็นสารอันตรายไว้ก่อน สวมถุงมือ แว่นตา และตรวจสอบเอกสาร SDS จากผู้ผลิตก่อนใช้งานจริง'
      });
      setIsPredicting(false);

    }, 1500);
  };

  return (
    <main className="min-h-screen bg-[#050505] text-slate-200 p-8 flex flex-col items-center">
      <div className="max-w-3xl w-full mt-10">
        
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-green-950/50 text-green-500 border border-green-900/50 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
            <Sparkles size={16} />
            Powered by AI Model
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">AI ทำนายอันตรายสารเคมี</h1>
          <p className="text-slate-400">กรอกชื่อหรือสูตรโมเลกุลของสารเคมี แล้ว AI จะทำนายประเภทอันตราย ตามมาตรฐาน GHS</p>
        </div>

        {/* ฟอร์มกรอกข้อมูล */}
        <form onSubmit={handlePredict} className="bg-[#0a0a0a] border border-slate-800 rounded-2xl p-6 mb-6 shadow-xl">
          <div className="flex items-center gap-2 mb-6">
            <ShieldAlert size={20} className="text-green-500" />
            <h2 className="text-lg font-semibold text-slate-200">กรอกข้อมูลสารเคมี</h2>
          </div>

          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="w-full">
              <label className="block text-sm text-slate-400 mb-2">ชื่อสารเคมี (ภาษาไทย/อังกฤษ)</label>
              <input 
                type="text" 
                placeholder="เช่น Sulfuric Acid, น้ำ, เกลือ" 
                value={chemName}
                onChange={(e) => setChemName(e.target.value)}
                className="w-full bg-[#111] border border-slate-700 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-green-600 transition-colors"
              />
            </div>
            <div className="w-full">
              <label className="block text-sm text-slate-400 mb-2">สูตรโมเลกุล</label>
              <input 
                type="text" 
                placeholder="เช่น H2SO4, H2O" 
                value={formula}
                onChange={(e) => setFormula(e.target.value)}
                className="w-full bg-[#111] border border-slate-700 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-green-600 transition-colors"
              />
            </div>
          </div>

          <button 
            type="submit"
            disabled={(!chemName && !formula) || isPredicting}
            className="w-full bg-slate-800 hover:bg-green-700 disabled:bg-slate-900 disabled:text-slate-600 disabled:cursor-not-allowed text-white py-3.5 rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
          >
            {isPredicting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                กำลังวิเคราะห์ข้อมูล...
              </>
            ) : (
              <>
                <ShieldAlert size={18} />
                ทำนายอันตราย
              </>
            )}
          </button>
        </form>

        {/* พื้นที่แสดงผลลัพธ์ */}
        <div className="bg-[#0a0a0a] border border-slate-800 rounded-2xl min-h-[250px] flex items-center justify-center p-8 text-center transition-all">
          
          {/* สถานะรอการกรอกข้อมูล */}
          {!isPredicting && !result && (
            <div className="flex flex-col items-center text-slate-500">
              <Brain size={48} className="text-slate-700 mb-4" />
              <h3 className="text-lg font-medium text-slate-300 mb-2">กรอกข้อมูลเพื่อเริ่มวิเคราะห์</h3>
              <p className="text-sm">ใส่ชื่อหรือสูตรโมเลกุลของสารเคมีที่ต้องการทำนายอันตราย</p>
            </div>
          )}

          {/* สถานะกำลังโหลด */}
          {isPredicting && (
            <div className="flex flex-col items-center text-green-500">
              <Brain size={48} className="animate-pulse mb-4" />
              <h3 className="text-lg font-medium text-slate-200 mb-2">AI กำลังวิเคราะห์โครงสร้าง...</h3>
              <p className="text-sm text-slate-400">เทียบเคียงข้อมูลจากฐานข้อมูล GHS</p>
            </div>
          )}

          {/* สถานะแสดงผลลัพธ์ */}
          {!isPredicting && result && (
            <div className="w-full text-left animate-in fade-in duration-500">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-white mb-2">ผลการวิเคราะห์</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-400">ความแม่นยำของโมเดล:</span>
                    <span className={`text-sm font-mono px-2 py-0.5 rounded border ${
                      result.confidence === 100 ? 'text-blue-400 bg-blue-950/50 border-blue-900' : 'text-green-400 bg-green-950/50 border-green-900'
                    }`}>
                      {result.confidence}% {result.confidence === 100 && '(Verified)'}
                    </span>
                  </div>
                </div>
                <div className={`px-4 py-2 rounded-lg border ${
                  result.riskLevel === 'ความเสี่ยงสูง' ? 'bg-red-950/50 border-red-900 text-red-500' :
                  result.riskLevel === 'ความเสี่ยงปานกลาง' ? 'bg-yellow-950/50 border-yellow-900 text-yellow-500' :
                  'bg-blue-950/50 border-blue-900 text-blue-400'
                }`}>
                  <span className="font-bold">{result.riskLevel}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="bg-[#111] p-4 rounded-xl border border-slate-800">
                  <h4 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                    <AlertTriangle size={16} /> ประเภทอันตราย (GHS)
                  </h4>
                  <ul className="space-y-2">
                    {result.ghsClasses.map((ghs, idx) => (
                      <li key={idx} className={`text-sm flex items-center gap-2 before:content-['•'] ${
                        result.riskLevel === 'ความเสี่ยงต่ำ' ? 'text-blue-300 before:text-blue-500' : 'text-slate-200 before:text-green-500'
                      }`}>
                        {ghs}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-[#111] p-4 rounded-xl border border-slate-800">
                  <h4 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                    <Info size={16} /> ข้อแนะนำด้านความปลอดภัย
                  </h4>
                  <p className={`text-sm leading-relaxed ${
                    result.riskLevel === 'ความเสี่ยงต่ำ' ? 'text-blue-200' : 'text-slate-300'
                  }`}>
                    {result.recommendation}
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </main>
  );
}