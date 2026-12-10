"use client";

import { useEffect, useMemo, useState } from 'react';
import { Package, X, ShieldAlert, Info, BookOpen, FileText, Printer, ExternalLink, CheckCircle, HeartPulse, Trash2, Shield } from 'lucide-react';
import Link from 'next/link';
import {
  getChemicalStructureUrls,
  sanitizeChemicalNameForPubChem,
  isChemicalLowStock,
} from '@/lib/chemical-engine';

export default function ChemicalCard({ 
  chemical, 
  isLoggedIn,
  userRole 
}: { 
  chemical: any, 
  isLoggedIn?: boolean,
  userRole?: string 
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Only actual Lab Staff of that lab can print bottle labels
  const isStaffMember = userRole === 'staff';

  const nameTH = chemical.nameTH || chemical.name_th;
  const nameEN = chemical.nameEN || chemical.name_en || '';
  const formula = chemical.formula || '';
  const cas = chemical.cas || chemical.cas_number || '-';
  const riskLevel = chemical.riskLevel || chemical.risk_level || 'ความเสี่ยงต่ำ';
  const quantity = chemical.quantity || 0;
  const unit = chemical.unit || 'ml';
  const description = chemical.description || '';
  const storageLocation = chemical.storageLocation || chemical.storage_location || 'ชั้นวางสารเคมีทั่วไป';

  const cleanName = sanitizeChemicalNameForPubChem(nameEN);
  const candidateUrls = useMemo(
    () => getChemicalStructureUrls(chemical),
    [chemical.id, chemical.cas_number, chemical.cas, chemical.name_en, chemical.image_url]
  );

  const [urlIndex, setUrlIndex] = useState(0);

  useEffect(() => {
    setUrlIndex(0);
  }, [candidateUrls]);

  const currentImgUrl = candidateUrls[urlIndex] || '';
  const allFailed = urlIndex >= candidateUrls.length || !currentImgUrl;

  const handleImageError = () => {
    setUrlIndex(prev => prev + 1);
  };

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

  const advice = getSafetyAdvice(riskLevel);

  return (
    <>
      <div 
        onClick={() => setIsModalOpen(true)}
        className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 hover:border-emerald-500/60 dark:hover:border-emerald-500/50 hover:shadow-lg dark:hover:shadow-[0_0_20px_rgba(16,185,129,0.12)] transition-all cursor-pointer flex flex-col justify-between h-full group"
      >
        <div>
          <div className="flex justify-between items-start gap-3 mb-4">
            <div className="flex items-start gap-3 min-w-0">
              {/* Crisp White 2D Molecular Thumbnail Plate (High Contrast in both Light & Dark themes) */}
              <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 dark:border-slate-700 p-1.5 flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                {!allFailed && currentImgUrl ? (
                  <img
                    src={currentImgUrl}
                    alt={cleanName || nameEN}
                    onError={handleImageError}
                    loading="lazy"
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                ) : (
                  <span className="text-[11px] font-black font-mono text-emerald-700 text-center leading-tight px-0.5 break-all">
                    {formula || '2D'}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug">{nameTH}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{nameEN}</p>
              </div>
            </div>
            <div className={`px-2.5 py-1 rounded-md text-xs border whitespace-nowrap shrink-0 font-semibold ${
              riskLevel === 'ความเสี่ยงสูง' ? 'bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/50' : 
              riskLevel === 'ความเสี่ยงปานกลาง' ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/50' :
              'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50'
            }`}>
              {riskLevel}
            </div>
          </div>
          
          <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300 mb-6">
            <p className="flex"><span className="text-slate-400 dark:text-slate-500 w-24 shrink-0 text-xs">สูตรโมเลกุล:</span> <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{formula}</span></p>
            <p className="flex"><span className="text-slate-400 dark:text-slate-500 w-24 shrink-0 text-xs">CAS Number:</span> <span className="font-mono text-slate-700 dark:text-slate-200">{cas}</span></p>
            {isLoggedIn && (
              <p className="flex"><span className="text-slate-400 dark:text-slate-500 w-24 shrink-0 text-xs">ตำแหน่งเก็บ:</span> <span className="text-amber-600 dark:text-amber-400 text-xs font-semibold">{storageLocation}</span></p>
            )}
          </div>
        </div>

        {/* Card Footer: Stock visible ONLY to authenticated members of this lab; Guests see SDS reference only */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between mt-auto">
          {isLoggedIn ? (
            <>
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <Package size={16} />
                <span className="text-xs font-medium">สต๊อกคงเหลือในแล็บ:</span>
              </div>
              <div className="text-right">
                <span className={`font-bold font-mono text-base ${isChemicalLowStock(chemical) ? 'text-red-500 dark:text-red-400' : 'text-slate-800 dark:text-slate-200'}`}>
                  {quantity} <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between w-full text-xs text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
              <span className="flex items-center gap-1.5 font-medium">
                <Info size={14} className="text-emerald-600 dark:text-emerald-500" /> เอกสารข้อมูลความปลอดภัย (SDS)
              </span>
              <span className="text-[11px] bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-800">
                คลิกดูข้อมูล
              </span>
            </div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 dark:bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 rounded-[2rem] w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col md:flex-row text-slate-800 dark:text-slate-200">
            
            {/* Left Col: Chemical Image & Key Info */}
            <div className="w-full md:w-2/5 bg-slate-50 dark:bg-[#111] p-6 md:p-8 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 relative">
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="absolute top-4 left-4 md:hidden text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white bg-slate-200 dark:bg-slate-900 p-2 rounded-full"
              >
                <X size={20} />
              </button>
              
              {/* Always keep white scientific canvas plate (#ffffff) so 2D black/colored bond lines NEVER blend into Dark Mode */}
              <div className="w-56 h-56 bg-white rounded-3xl mb-6 p-4 flex items-center justify-center shadow-md border-2 border-slate-200 dark:border-slate-700 overflow-hidden">
                {!allFailed && currentImgUrl ? (
                  <img 
                    src={currentImgUrl} 
                    alt={cleanName || nameEN} 
                    onError={handleImageError}
                    className="w-full h-full object-contain mix-blend-multiply transition-all duration-300"
                  />
                ) : (
                  <div className="w-full h-full rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 p-3.5 flex flex-col items-center justify-between text-center relative overflow-hidden">
                    <div className="w-full flex justify-between items-center text-[10px] text-emerald-800 font-bold uppercase tracking-wider">
                      <span>Biomolecule / Formula</span>
                      <span>{cas !== '-' ? `CAS: ${cas}` : ''}</span>
                    </div>
                    <div className="my-auto py-1">
                      <div className="text-2xl font-black font-mono tracking-tight text-emerald-700 mb-0.5">
                        {formula || 'N/A'}
                      </div>
                      <div className="text-[11px] text-slate-600 line-clamp-2 max-w-[170px]">
                        {cleanName || nameTH}
                      </div>
                    </div>
                    <div className="w-full pt-1 border-t border-emerald-200 text-[10px] text-slate-600 flex items-center justify-center gap-1 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block"></span>
                      {chemical.molecular_weight ? `MW: ${chemical.molecular_weight}` : 'โครงสร้างโมเลกุลมาตรฐาน'}
                    </div>
                  </div>
                )}
              </div>
              
              <h2 className="text-2xl font-black text-slate-900 dark:text-white text-center leading-tight mb-1">{nameTH}</h2>
              <h3 className="text-sm text-slate-500 dark:text-slate-400 text-center font-mono mb-4">{nameEN}</h3>

              <div className="w-full space-y-2 bg-white dark:bg-[#050505] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs shadow-sm">
                <div className="flex justify-between items-center"><span className="text-slate-400 dark:text-slate-500">สูตรเคมี</span><span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">{formula}</span></div>
                <div className="flex justify-between items-center"><span className="text-slate-400 dark:text-slate-500">CAS No.</span><span className="text-slate-800 dark:text-slate-200 font-mono">{cas}</span></div>
                {chemical.molecular_weight && (
                  <div className="flex justify-between items-center"><span className="text-slate-400 dark:text-slate-500">มวลโมเลกุล</span><span className="text-slate-700 dark:text-slate-300">{chemical.molecular_weight}</span></div>
                )}
                {chemical.density && (
                  <div className="flex justify-between items-center"><span className="text-slate-400 dark:text-slate-500">ความหนาแน่น</span><span className="text-slate-700 dark:text-slate-300">{chemical.density}</span></div>
                )}
                {isLoggedIn && (
                  <>
                    <div className="flex justify-between items-center"><span className="text-slate-400 dark:text-slate-500">คงเหลือในแล็บ</span><span className="text-slate-900 dark:text-white font-mono font-bold">{quantity} {unit}</span></div>
                    <div className="flex justify-between items-center"><span className="text-slate-400 dark:text-slate-500">ตำแหน่ง</span><span className="text-amber-600 dark:text-amber-400 font-bold text-right">{storageLocation}</span></div>
                  </>
                )}
              </div>

              {/* NFPA 704 Hazard Diamond */}
              {chemical.nfpa && (
                <div className="mt-4 w-full bg-white dark:bg-[#050505] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center shadow-sm">
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                    NFPA 704 Hazard Diamond
                  </p>
                  <div className="relative w-24 h-24 flex items-center justify-center">
                    <div className="absolute w-16 h-16 rotate-45 border-2 border-slate-700 dark:border-slate-600 grid grid-cols-2 grid-rows-2 overflow-hidden shadow-md">
                      <div className="bg-red-600 flex items-center justify-center text-white font-black text-xs" title="ความไวไฟ (Flammability)">
                        <span className="-rotate-45">{chemical.nfpa.flammability ?? 0}</span>
                      </div>
                      <div className="bg-amber-400 flex items-center justify-center text-black font-black text-xs" title="ความไวต่อปฏิกิริยา (Instability)">
                        <span className="-rotate-45">{chemical.nfpa.instability ?? 0}</span>
                      </div>
                      <div className="bg-blue-600 flex items-center justify-center text-white font-black text-xs" title="อันตรายต่อสุขภาพ (Health)">
                        <span className="-rotate-45">{chemical.nfpa.health ?? 0}</span>
                      </div>
                      <div className="bg-white flex items-center justify-center text-black font-black text-[10px]" title="อันตรายเฉพาะ (Special)">
                        <span className="-rotate-45">{chemical.nfpa.special || '-'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] text-slate-500 dark:text-slate-400 mt-1 text-center">
                    <span className="text-blue-600 dark:text-blue-400 font-medium">น้ำเงิน: สุขภาพ</span>
                    <span className="text-red-600 dark:text-red-400 font-medium">แดง: ไวไฟ</span>
                    <span className="text-amber-600 dark:text-amber-400 font-medium">เหลือง: ความไว</span>
                    <span className="text-slate-600 dark:text-slate-300 font-medium">ขาว: เฉพาะ</span>
                  </div>
                </div>
              )}

              <div className="mt-4 w-full space-y-2">
                {isStaffMember && (
                  <Link
                    href={`/print/${chemical.id || cas}`}
                    target="_blank"
                    className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm"
                  >
                    <Printer size={15} /> พิมพ์ฉลาก GHS พร้อม QR Code
                  </Link>
                )}
                <a
                  href={`https://pubchem.ncbi.nlm.nih.gov/#query=${encodeURIComponent(cleanName || nameEN || formula)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50 text-xs font-semibold py-2 px-4 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ExternalLink size={13} /> ดูข้อมูลเพิ่มเติมบน PubChem
                </a>
              </div>
            </div>

            {/* Right Col: Safety Guidelines */}
            <div className="w-full md:w-3/5 p-6 md:p-8 relative flex flex-col justify-between">
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="hidden md:block absolute top-6 right-6 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2"><ShieldAlert className="text-emerald-600 dark:text-emerald-500" size={18}/> ระดับความเสี่ยงและกลุ่มปฏิกิริยา</h4>
                  <div className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                    riskLevel === 'ความเสี่ยงสูง' ? 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400' : 
                    riskLevel === 'ความเสี่ยงปานกลาง' ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-400' :
                    'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400'
                  }`}>
                    <p className="font-bold text-sm">{riskLevel}</p>
                    {chemical.reactive_group && (
                      <span className="text-[11px] font-mono bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 px-2.5 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                        กลุ่ม: {chemical.reactive_group}
                      </span>
                    )}
                  </div>
                  {Array.isArray(chemical.ghs_pictograms) && chemical.ghs_pictograms.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {chemical.ghs_pictograms.map((ghs: string, i: number) => (
                        <span key={i} className="text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 px-2 py-0.5 rounded-md">
                          ⚠️ GHS: {ghs}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {description && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5"><FileText size={15} className="text-emerald-600 dark:text-emerald-500"/> รายละเอียดสารเคมี</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-[#111] p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                      {description}
                    </p>
                  </div>
                )}

                <div className="space-y-3 text-xs">
                  <div>
                    <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5"><Shield size={14} className="text-emerald-600 dark:text-emerald-400"/> อุปกรณ์ป้องกันส่วนบุคคล (PPE)</h4>
                    {Array.isArray(chemical.ppe) && chemical.ppe.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {chemical.ppe.map((item: string, idx: number) => (
                          <div key={idx} className="flex items-center gap-1.5 bg-slate-50 dark:bg-[#111] p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                            <CheckCircle size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-[#111] p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">{advice.ppe}</p>
                    )}
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5"><HeartPulse size={14} className="text-red-600 dark:text-red-400"/> ขั้นตอนการปฐมพยาบาลฉุกเฉิน (First-Aid SOP)</h4>
                    {chemical.first_aid && typeof chemical.first_aid === 'object' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-red-50/60 dark:bg-red-950/15 p-3 rounded-xl border border-red-200/70 dark:border-red-900/40">
                        <div className="bg-white dark:bg-[#111] p-2.5 rounded-lg border border-red-100 dark:border-red-900/30">
                          <strong className="text-red-700 dark:text-red-300 block mb-0.5">👁️ สัมผัสดวงตา:</strong>
                          <span className="text-slate-600 dark:text-slate-300 leading-relaxed">{chemical.first_aid.eyes}</span>
                        </div>
                        <div className="bg-white dark:bg-[#111] p-2.5 rounded-lg border border-red-100 dark:border-red-900/30">
                          <strong className="text-red-700 dark:text-red-300 block mb-0.5">🖐️ สัมผัสผิวหนัง:</strong>
                          <span className="text-slate-600 dark:text-slate-300 leading-relaxed">{chemical.first_aid.skin}</span>
                        </div>
                        <div className="bg-white dark:bg-[#111] p-2.5 rounded-lg border border-red-100 dark:border-red-900/30">
                          <strong className="text-red-700 dark:text-red-300 block mb-0.5">🫁 สูดดมไอระเหย:</strong>
                          <span className="text-slate-600 dark:text-slate-300 leading-relaxed">{chemical.first_aid.inhalation}</span>
                        </div>
                        <div className="bg-white dark:bg-[#111] p-2.5 rounded-lg border border-red-100 dark:border-red-900/30">
                          <strong className="text-red-700 dark:text-red-300 block mb-0.5">⚠️ กลืนกิน:</strong>
                          <span className="text-slate-600 dark:text-slate-300 leading-relaxed">{chemical.first_aid.ingestion}</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-[#111] p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">{advice.firstAid}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5"><BookOpen size={14} className="text-blue-600 dark:text-blue-400"/> ข้อกำหนดการจัดเก็บ</h4>
                      <p className="text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-[#111] p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 leading-relaxed">
                        {chemical.storage_rules || advice.storage}
                      </p>
                    </div>
                    {chemical.disposal_instructions && (
                      <div>
                        <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5"><Trash2 size={14} className="text-orange-600 dark:text-orange-400"/> การกำจัดของเสียสารเคมี</h4>
                        <p className="text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-[#111] p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 leading-relaxed">
                          {chemical.disposal_instructions}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-5 py-2 rounded-xl text-xs font-medium transition-colors"
                >
                  ปิดหน้าต่าง
                </button>
              </div>

            </div>
          </div>
        </div>
      )}
    </>
  );
}