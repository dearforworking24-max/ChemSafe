"use client";

import { useState } from 'react';
import { Package, X, ShieldAlert, AlertTriangle, Info, Droplets, Wind, BookOpen, FileText } from 'lucide-react';

export default function ChemicalCard({ chemical, isLoggedIn }: { chemical: any, isLoggedIn?: boolean }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const imageUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(chemical.nameEN)}/PNG`;

  const getSafetyAdvice = (risk: string) => {
    if (risk === 'ความเสี่ยงสูง') return {
      storage: "เก็บในตู้ทนไฟ หรือตู้เก็บสารเคมีอันตราย (Corrosive/Flammable Cabinet) แยกต่างหาก ห้ามโดนแสงแดดโดยตรง",
      firstAid: "หากสัมผัสผิวหนัง ให้ล้างด้วยน้ำปริมาณมากทันทีอย่างน้อย 15 นาที และรีบพบแพทย์",
      ppe: "แว่นตานิรภัย (Goggles), ถุงมือกันสารเคมีแบบหนา, เสื้อกาวน์, และใช้งานในตู้ดูดควันเท่านั้น"
    };
    if (risk === 'ความเสี่ยงปานกลาง') return {
      storage: "เก็บในตู้เก็บสารเคมีทั่วไปที่มีอากาศถ่ายเทสะดวก แยกหมวดหมู่ตามความเข้ากันได้",
      firstAid: "หากระคายเคือง ล้างออกด้วยน้ำสบู่และน้ำสะอาด หากเข้าตาให้ล้างตา 15 นาที",
      ppe: "แว่นตานิรภัยพื้นฐาน, ถุงมือยาง (Nitrile), เสื้อกาวน์"
    };
    return {
      storage: "เก็บที่อุณหภูมิห้อง ในชั้นวางปกติได้ หลีกเลี่ยงความชื้น",
      firstAid: "ล้างทำความสะอาดด้วยน้ำเปล่าทั่วไป",
      ppe: "อุปกรณ์ป้องกันพื้นฐานในห้องปฏิบัติการ"
    };
  };

  const advice = getSafetyAdvice(chemical.riskLevel);

  return (
    <>
      <div 
        onClick={() => setIsModalOpen(true)}
        className="bg-[#0a0a0a] border border-slate-800 rounded-2xl p-6 hover:border-green-500/50 hover:shadow-[0_0_15px_rgba(16,185,129,0.15)] transition-all cursor-pointer flex flex-col justify-between h-full group"
      >
        <div>
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-xl font-bold text-white group-hover:text-green-400 transition-colors">{chemical.nameTH}</h3>
              <p className="text-sm text-slate-400">{chemical.nameEN}</p>
            </div>
            <div className={`px-2.5 py-1 rounded-md text-xs border whitespace-nowrap ml-2 ${
              chemical.riskLevel === 'ความเสี่ยงสูง' ? 'bg-red-950/30 text-red-400 border-red-900/50' : 
              chemical.riskLevel === 'ความเสี่ยงปานกลาง' ? 'bg-yellow-950/30 text-yellow-400 border-yellow-900/50' :
              'bg-blue-950/30 text-blue-400 border-blue-900/50'
            }`}>
              {chemical.riskLevel}
            </div>
          </div>
          
          <div className="space-y-2 text-sm text-slate-300 mb-6">
            <p className="flex"><span className="text-slate-500 w-24 shrink-0">สูตรโมเลกุล:</span> <span className="font-mono text-green-400">{chemical.formula}</span></p>
            <p className="flex"><span className="text-slate-500 w-24 shrink-0">CAS Number:</span> <span className="font-mono">{chemical.cas}</span></p>
          </div>
        </div>

        {isLoggedIn && (
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between mt-auto">
            <div className="flex items-center gap-2 text-slate-400">
              <Package size={16} />
              <span className="text-sm font-medium">สต๊อกคงเหลือ:</span>
            </div>
            <div className="text-right">
              <span className={`font-bold text-lg ${chemical.quantity <= 10 ? 'text-red-400' : 'text-slate-200'}`}>
                {chemical.quantity} <span className="text-sm font-normal text-slate-500 ml-1">{chemical.unit}</span>
              </span>
            </div>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#0a0a0a] border border-slate-800 rounded-[2rem] w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col md:flex-row">
            
            <div className="w-full md:w-2/5 bg-[#111] p-8 flex flex-col items-center justify-center border-r border-slate-800 relative">
              <button onClick={() => setIsModalOpen(false)} className="absolute top-4 left-4 md:hidden text-slate-400 hover:text-white bg-slate-900 p-2 rounded-full"><X size={20} /></button>
              
            
              <div className="w-64 h-64 md:w-72 md:h-72 bg-white rounded-3xl mb-6 p-4 flex items-center justify-center shadow-inner overflow-hidden">
                {!imgError ? (
                  <img 
                    src={imageUrl} 
                    alt={chemical.nameEN} 
                    onError={() => setImgError(true)}
                    className="w-full h-full object-contain filter contrast-125"
                  />
                ) : (
                  <div className="text-slate-400 flex flex-col items-center">
                    <Info size={40} className="mb-2 opacity-50" />
                    <span className="text-sm text-center">ไม่มีรูปโครงสร้าง<br/>ในฐานข้อมูลสากล</span>
                  </div>
                )}
              </div>
              
              <h2 className="text-3xl font-black text-white text-center leading-tight mb-2">{chemical.nameTH}</h2>
              <h3 className="text-lg text-slate-400 text-center font-mono mb-6">{chemical.nameEN}</h3>

              <div className="w-full space-y-3 bg-[#050505] p-4 rounded-2xl border border-slate-800">
                <div className="flex justify-between items-center"><span className="text-slate-500 text-sm">สูตรเคมี</span><span className="text-green-400 font-mono font-bold">{chemical.formula}</span></div>
                <div className="flex justify-between items-center"><span className="text-slate-500 text-sm">CAS No.</span><span className="text-slate-200 font-mono">{chemical.cas}</span></div>
              </div>
            </div>

            <div className="w-full md:w-3/5 p-8 relative flex flex-col">
              <button onClick={() => setIsModalOpen(false)} className="hidden md:block absolute top-6 right-6 text-slate-400 hover:text-white bg-slate-900 p-2 rounded-full transition-colors"><X size={20} /></button>
              
              <div className="mb-6">
                <h4 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><ShieldAlert className="text-green-500"/> ระดับความเสี่ยงและอันตราย</h4>
                <div className={`p-4 rounded-xl border ${
                  chemical.riskLevel === 'ความเสี่ยงสูง' ? 'bg-red-950/20 border-red-900/50 text-red-400' : 
                  chemical.riskLevel === 'ความเสี่ยงปานกลาง' ? 'bg-yellow-950/20 border-yellow-900/50 text-yellow-400' :
                  'bg-blue-950/20 border-blue-900/50 text-blue-400'
                }`}>
                  <p className="font-bold text-lg mb-1">{chemical.riskLevel}</p>
                </div>
              </div>

              {/*  ดึง Description มาโชว์ตรงนี้ */}
              {chemical.description && (
                <div className="mb-6">
                  <h4 className="text-sm font-bold text-slate-300 mb-2 flex items-center gap-2"><FileText size={16} className="text-emerald-500"/> รายละเอียดเชิงลึก</h4>
                  <p className="text-sm text-slate-300 leading-relaxed bg-emerald-950/10 p-4 rounded-xl border border-emerald-900/30 whitespace-pre-line">
                    {chemical.description}
                  </p>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-300 mb-2 flex items-center gap-2"><BookOpen size={16} className="text-blue-500"/> อุปกรณ์ป้องกัน (PPE)</h4>
                  <p className="text-sm text-slate-400 bg-[#111] p-3 rounded-lg border border-slate-800">{advice.ppe}</p>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-300 mb-2 flex items-center gap-2"><Wind size={16} className="text-purple-500"/> ข้อกำหนดการจัดเก็บ</h4>
                  <p className="text-sm text-slate-400 bg-[#111] p-3 rounded-lg border border-slate-800">{advice.storage}</p>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-300 mb-2 flex items-center gap-2"><Droplets size={16} className="text-blue-400"/> การปฐมพยาบาล</h4>
                  <p className="text-sm text-slate-400 bg-[#111] p-3 rounded-lg border border-slate-800">{advice.firstAid}</p>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </>
  );
}