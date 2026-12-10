"use client";

import { useEffect, useState, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { hybridDB, getPublicReferenceChemicals } from '@/lib/supabase';
import { ChemicalItem } from '@/lib/chemical-engine';
import { Laboratory } from '@/lib/multi-lab-engine';
import { 
  Camera, Loader2, AlertCircle, RefreshCw, Lock,
  LogIn, UserPlus, CheckCircle, Database, Search, ArrowRight, ShieldCheck, 
  BookOpen, Wind, Droplets, ShieldAlert, FileText, Printer, Package, Building2,
  Upload, CameraOff, Sparkles, Check, ChevronRight, Info
} from 'lucide-react';
import Link from 'next/link';

export default function ScannerPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [userRole, setUserRole] = useState<string>('guest');
  const [userEmail, setUserEmail] = useState<string>('');
  const [userName, setUserName] = useState<string>('');
  const [assignedLabIds, setAssignedLabIds] = useState<string[]>([]);

  // Lab Scoping State
  const [activeLab, setActiveLab] = useState<Laboratory | null>(null);
  const [allLabs, setAllLabs] = useState<Laboratory[]>([]);

  // Scanner State
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState<string>('');
  const [chemical, setChemical] = useState<ChemicalItem | null>(null);
  const [labChemicals, setLabChemicals] = useState<ChemicalItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFileScanning, setIsFileScanning] = useState(false);
  
  // Stock Deduction State (Staff Only)
  const [useAmount, setUseAmount] = useState<number | ''>('');
  const [purpose, setPurpose] = useState<string>('การทดลองปฏิบัติการประจำวิชา');
  const [isDeducting, setIsDeducting] = useState(false);
  const [deductSuccess, setDeductSuccess] = useState<boolean>(false);
  const [remainingStock, setRemainingStock] = useState<number | null>(null);

  const qrCodeInstanceRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isStaff = userRole === 'staff';
  const canManageChemicalLab = Boolean(
    chemical && userRole === 'staff' && (!chemical.lab_id || assignedLabIds.includes(chemical.lab_id))
  );

  // 1. ตรวจสอบการเข้าสู่ระบบ & โหลดข้อมูลแยกตามสิทธิ์ (Guest ไม่เห็นห้องแล็บหรือสต๊อกจริง; สมาชิกเห็นเฉพาะแล็บตัวเอง)
  useEffect(() => {
    async function init() {
      const userSession = localStorage.getItem('chemSafeUser');
      if (!userSession) {
        const refChems = getPublicReferenceChemicals();
        setIsLoggedIn(false);
        setUserRole('guest');
        setAllLabs([]);
        setActiveLab(null);
        setLabChemicals(refChems.slice(0, 12));
        setAuthChecking(false);
        return;
      }

      let userAssignedLabs: string[] = [];
      let detectedRole = 'guest';
      try {
        const parsed = JSON.parse(userSession);
        if (parsed && (parsed.role === 'student' || parsed.role === 'staff' || parsed.role === 'superadmin')) {
          setIsLoggedIn(true);
          detectedRole = parsed.role;
          setUserRole(parsed.role);
          if (parsed.email) setUserEmail(parsed.email);
          if (parsed.full_name) setUserName(parsed.full_name);
          if (Array.isArray(parsed.assigned_lab_ids)) {
            userAssignedLabs = parsed.assigned_lab_ids;
            setAssignedLabIds(parsed.assigned_lab_ids);
          }
        }
      } catch (e) {}

      if (detectedRole === 'superadmin') {
        const refChems = getPublicReferenceChemicals();
        setAllLabs([]);
        setActiveLab(null);
        setLabChemicals(refChems.slice(0, 12));
        setAuthChecking(false);
        return;
      }

      const [labs, items] = await Promise.all([
        hybridDB.getLabs(),
        hybridDB.getChemicals()
      ]);

      const permittedLabs = labs.filter(l => userAssignedLabs.includes(l.id));
      setAllLabs(permittedLabs);

      let currentLabId = hybridDB.getActiveLabId();
      if (detectedRole !== 'superadmin' && permittedLabs.length > 0 && !permittedLabs.some(l => l.id === currentLabId)) {
        currentLabId = permittedLabs[0].id;
        hybridDB.setActiveLabId(currentLabId);
      }
      const currentLab = permittedLabs.find(l => l.id === currentLabId) || permittedLabs[0] || null;
      setActiveLab(currentLab);

      const filtered = currentLab ? items.filter(c => c.lab_id === currentLab.id) : [];
      setLabChemicals(filtered);

      setAuthChecking(false);
    }
    init();
  }, []);

  // 2. ฟังก์ชันเปิดกล้องสแกน Real-time
  const startCamera = async () => {
    setCameraError(null);
    const readerElement = document.getElementById("reader");
    if (!readerElement) {
      setCameraError("ไม่พบพื้นที่แสดงภาพกล้อง กรุณารีเฟรชหน้าเว็บ");
      return;
    }

    try {
      if (!qrCodeInstanceRef.current) {
        qrCodeInstanceRef.current = new Html5Qrcode("reader");
      }

      const cameras = await Html5Qrcode.getCameras();
      if (!cameras || cameras.length === 0) {
        setCameraError("ไม่พบอุปกรณ์กล้องบนเครื่องของคุณ สามารถใช้วิธีอัปโหลดรูปภาพ QR Code หรือพิมพ์รหัสสารแทนได้");
        return;
      }

      // เลือกล้องหลัง (Environment) ถ้ามี
      const cameraId = cameras.length > 1 ? cameras[cameras.length - 1].id : cameras[0].id;

      await qrCodeInstanceRef.current.start(
        cameraId,
        {
          fps: 10,
          qrbox: { width: 220, height: 220 }
        },
        (decodedText) => {
          stopCamera();
          setScanResult(decodedText);
          handleSearchChemical(decodedText);
        },
        () => {
          // Frame error, ignore
        }
      );

      setIsCameraActive(true);
    } catch (err: any) {
      console.warn("Camera start error:", err);
      setCameraError(err.message || "ไม่สามารถเข้าถึงกล้องได้ กรุณาอนุญาตการเข้าถึงกล้องในเบราว์เซอร์");
      setIsCameraActive(false);
    }
  };

  // 3. ฟังก์ชันปิดกล้อง
  const stopCamera = async () => {
    if (qrCodeInstanceRef.current && isCameraActive) {
      try {
        await qrCodeInstanceRef.current.stop();
      } catch (err) {
        console.warn("Camera stop error:", err);
      }
    }
    setIsCameraActive(false);
  };

  // 4. สแกนจากไฟล์รูปภาพ QR Code
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsFileScanning(true);
    setCameraError(null);
    try {
      const tempScanner = new Html5Qrcode("reader-temp-file");
      const decodedText = await tempScanner.scanFile(file, true);
      tempScanner.clear();

      setScanResult(decodedText);
      handleSearchChemical(decodedText);
    } catch (err: any) {
      alert("ไม่พบ QR Code ในรูปภาพที่เลือก กรุณาลองใหม่อีกครั้งหรือถ่ายรูปให้ชัดเจนขึ้น");
    } finally {
      setIsFileScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Cleanup กล้องเมื่อ unmount
  useEffect(() => {
    return () => {
      if (qrCodeInstanceRef.current && isCameraActive) {
        qrCodeInstanceRef.current.stop().catch(console.warn);
      }
    };
  }, [isCameraActive]);

  // ฟังก์ชันค้นหาสารเคมีตามขอบเขตสิทธิ์ (Guest ค้นหาจากสารมาตรฐานกลาง; สมาชิกค้นหาเฉพาะแล็บที่ตนสังกัด)
  const handleSearchChemical = async (code: string) => {
    setIsLoading(true);
    setError(null);
    setDeductSuccess(false);
    setUseAmount('');

    const query = code.trim().toLowerCase();

    if (!isLoggedIn || userRole === 'superadmin') {
      const refItems = getPublicReferenceChemicals();
      const foundRef = refItems.find(
        c =>
          c.id.toLowerCase() === query ||
          c.cas_number.toLowerCase() === query ||
          c.name_th.toLowerCase().includes(query) ||
          (c.name_en && c.name_en.toLowerCase().includes(query)) ||
          c.formula.toLowerCase() === query
      );
      if (foundRef) {
        setChemical(foundRef);
        setRemainingStock(null);
      } else {
        setError(`ไม่พบข้อมูลสารเคมีมาตรฐานที่ตรงกับรหัส "${code}"`);
        setChemical(null);
      }
      setIsLoading(false);
      return;
    }

    const allItems = await hybridDB.getChemicals();
    const permittedItems =
      userRole === 'superadmin'
        ? allItems
        : allItems.filter(c => c.lab_id && assignedLabIds.includes(c.lab_id));

    const currentLabId = activeLab?.id;
    const activeLabItems = currentLabId ? permittedItems.filter(c => c.lab_id === currentLabId) : permittedItems;

    const matchFn = (c: ChemicalItem) =>
      c.id.toLowerCase() === query ||
      c.cas_number.toLowerCase() === query ||
      c.name_th.toLowerCase() === query ||
      (c.name_en && c.name_en.toLowerCase().includes(query)) ||
      c.formula.toLowerCase() === query;

    const found = activeLabItems.find(matchFn) || permittedItems.find(matchFn);

    if (!found) {
      setError(`ไม่พบสารเคมีรหัส "${code}" ในคลังห้องปฏิบัติการที่คุณสังกัด`);
      setChemical(null);
    } else {
      setChemical(found);
      setRemainingStock(found.quantity);
    }
    setIsLoading(false);
  };

  // 5. ฟังก์ชันตัดสต็อกสารเคมีจริง (สำหรับ Staff เฉพาะแล็บที่ตนดูแล หรือ Superadmin)
  const handleDeductStock = async () => {
    if (!chemical || !canManageChemicalLab) return;
    const amountNum = Number(useAmount);

    if (!amountNum || amountNum <= 0) {
      alert("กรุณาระบุจำนวนที่ต้องการเบิกใช้งานให้ถูกต้อง (มากกว่า 0)");
      return;
    }

    if (amountNum > chemical.quantity) {
      alert(`ยอดเบิก (${amountNum} ${chemical.unit}) เกินกว่าจำนวนคงเหลือในคลัง (${chemical.quantity} ${chemical.unit})`);
      return;
    }

    setIsDeducting(true);
    try {
      const res = await hybridDB.deductStock(chemical.id, amountNum, userEmail || 'staff@chemsafe.local', purpose);
      setDeductSuccess(true);
      setRemainingStock(res.remaining);
      setChemical({ ...chemical, quantity: res.remaining });
    } catch (err: any) {
      alert(err.message || 'เกิดข้อผิดพลาดในการตัดสต็อก');
    } finally {
      setIsDeducting(false);
    }
  };

  const resetScanner = () => {
    stopCamera();
    setScanResult(null);
    setChemical(null);
    setDeductSuccess(false);
    setError(null);
    setUseAmount('');
    setCameraError(null);
  };

  const getSafetyAdvice = (risk: string) => {
    if (risk === 'ความเสี่ยงสูง') return {
      storage: "เก็บในตู้ทนไฟ หรือตู้เก็บสารเคมีอันตราย แยกต่างหาก ห้ามโดนแสงแดดโดยตรง",
      firstAid: "หากสัมผัสผิวหนัง ให้ล้างด้วยน้ำปริมาณมากทันทีอย่างน้อย 15 นาที และรีบพบแพทย์",
      ppe: "แว่นตานิรภัย (Goggles), ถุงมือกันสารเคมีแบบหนา, เสื้อกาวน์, ใช้งานในตู้ดูดควัน"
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

  const advice = chemical ? getSafetyAdvice(chemical.risk_level) : null;

  // 6. หน้าจอ Loading ตอนตรวจสอบสิทธิ์
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[var(--bg-app)] flex flex-col items-center justify-center text-emerald-500 gap-3">
        <Loader2 className="animate-spin" size={36} />
        <p className="text-xs text-slate-500">กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...</p>
      </div>
    );
  }

  // 7. หน้าจอ Scanner (รองรับทั้งบุคคลทั่วไปดูข้อมูล SDS, นักวิจัยขอเบิก และเจ้าหน้าที่ตัดสต็อก)
  return (
    <main className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] p-3 sm:p-4 md:p-8 transition-colors pb-20">
      {/* Hidden file reader container for scanFile */}
      <div id="reader-temp-file" className="hidden"></div>
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
      />

      <div className="max-w-4xl mx-auto space-y-4 md:space-y-6">
        
        {/* Top Scoped Lab Indicator (Logged-in members only — never shown to Guest) */}
        {isLoggedIn && activeLab && (
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-3.5 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/50 rounded-xl text-[#149b5f] dark:text-emerald-400 shrink-0">
                <Building2 size={18} />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block">ห้องปฏิบัติการปัจจุบัน:</span>
                <strong className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate block">
                  {activeLab.name_th} <span className="text-[#149b5f] dark:text-emerald-400 font-mono text-xs">({activeLab.lab_code} - {activeLab.room_number})</span>
                </strong>
              </div>
            </div>
            <span className="text-xs bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1 rounded-full text-slate-600 dark:text-slate-400 hidden sm:inline font-medium shrink-0">
              📍 {activeLab.building}
            </span>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-900/50 px-2.5 py-0.5 rounded-full text-[11px] font-bold mb-1.5 shadow-xs">
              <ShieldCheck size={13} className="text-[#149b5f] dark:text-emerald-400" /> 
              {isStaff ? (
                <span>👩‍🔬 เจ้าหน้าที่: {userName || userEmail} (ตัดสต็อกแล็บที่ดูแลได้)</span>
              ) : isLoggedIn ? (
                <span>🧪 ผู้ใช้งานแล็บ: {userName || userEmail} (สแกนดูข้อมูลสาร)</span>
              ) : (
                <span>👁️ ผู้ใช้ทั่วไป (Guest Mode — สแกนดูข้อมูลความปลอดภัย SDS)</span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white">
              {isStaff ? "สแกน QR Code ตรวจสอบ & ตัดสต็อก" : "สแกน QR ดูข้อมูลสารเคมี & SDS"}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
              {isStaff 
                ? `สแกนขวดสารเคมีประจำแล็บ ${activeLab?.lab_code || ''} เพื่อตรวจความปลอดภัยและตัดสต็อก Real-time` 
                : `สแกน QR Code บนขวดสารเคมีเพื่อดูสูตร, CAS, ข้อควรระวัง และอุปกรณ์ PPE`}
            </p>
          </div>

          <div className="flex gap-2 shrink-0">
            <button
              onClick={resetScanner}
              className="bg-white hover:bg-slate-100 dark:bg-[#0e121b] dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <RefreshCw size={14} /> รีเซ็ต
            </button>
          </div>
        </div>

        {/* Quick Pick Reagent (Touch Friendly Horizontal Scroll on Mobile) */}
        <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 p-3.5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-slate-600 dark:text-slate-400 font-bold flex items-center gap-1.5">
              <Sparkles size={14} className="text-amber-500" />
              {isLoggedIn ? `สารเคมีในห้องแล็บของคุณ (${labChemicals.length} รายการ):` : 'ตัวอย่างสารเคมีอ้างอิงมาตรฐาน:'}
            </p>
            <span className="text-[10px] text-slate-400">แตะเพื่อทดสอบสแกนทันที</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1.5 no-scrollbar">
            {labChemicals.map(c => (
              <button
                key={c.id}
                onClick={() => {
                  stopCamera();
                  setScanResult(c.cas_number);
                  handleSearchChemical(c.cas_number);
                }}
                className={`text-xs px-3 py-1.5 rounded-xl transition-all font-medium whitespace-nowrap cursor-pointer shrink-0 border flex items-center gap-1.5 ${
                  chemical?.id === c.id 
                    ? 'bg-[#149b5f] text-white border-emerald-600 shadow-xs'
                    : 'bg-slate-50 hover:bg-emerald-50 dark:bg-[#131722] dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <span>{c.name_th}</span>
                <span className="font-mono text-[11px] opacity-75">({c.formula})</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          
          {/* Scanner Box / Camera Controls */}
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Camera size={18} className="text-[#149b5f] dark:text-emerald-400" /> สแกนเนอร์ QR Code
                </h3>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isCameraActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 animate-pulse' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>
                  {isCameraActive ? '● กำลังใช้งานกล้อง' : 'กล้องปิดอยู่'}
                </span>
              </div>

              {/* QR Reader Viewport */}
              <div className="bg-slate-900 rounded-2xl overflow-hidden min-h-[220px] flex flex-col items-center justify-center p-3 relative border border-slate-800">
                <div id="reader" className="w-full"></div>

                {!isCameraActive && (
                  <div className="text-center p-4 space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                      <Camera size={24} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white mb-0.5">กดปุ่มเพื่อเริ่มเปิดกล้องสแกน</p>
                      <p className="text-[11px] text-slate-400">หรืออัปโหลดรูปภาพ QR Code จากอัลบั้ม</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        onClick={startCamera}
                        className="bg-[#149b5f] hover:bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-md shadow-emerald-600/30 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera size={15} /> เปิดกล้องสแกน
                      </button>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isFileScanning}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all border border-slate-700 flex items-center gap-1.5 cursor-pointer"
                      >
                        {isFileScanning ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                        เลือกไฟล์ภาพ QR
                      </button>
                    </div>
                  </div>
                )}

                {isCameraActive && (
                  <div className="absolute bottom-3 left-0 right-0 flex justify-center">
                    <button
                      onClick={stopCamera}
                      className="bg-red-600/90 hover:bg-red-600 text-white text-xs font-bold px-4 py-1.5 rounded-full transition-all shadow-md flex items-center gap-1.5 backdrop-blur-md cursor-pointer"
                    >
                      <CameraOff size={14} /> ปิดกล้อง
                    </button>
                  </div>
                )}
              </div>

              {cameraError && (
                <div className="mt-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 p-3 rounded-xl text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                  <Info size={16} className="shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                  <span>{cameraError}</span>
                </div>
              )}

              {/* Manual Input Fallback */}
              <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  หรือพิมพ์ค้นหาด้วย CAS No. / ชื่อสารเคมี:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="เช่น 7664-93-9 หรือ กรดซัลฟิวริก"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && manualInput.trim()) {
                        stopCamera();
                        setScanResult(manualInput);
                        handleSearchChemical(manualInput);
                      }
                    }}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-emerald-500 shadow-xs"
                  />
                  <button
                    onClick={() => {
                      if (manualInput.trim()) {
                        stopCamera();
                        setScanResult(manualInput);
                        handleSearchChemical(manualInput);
                      }
                    }}
                    className="bg-[#149b5f] hover:bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold text-xs transition-colors shrink-0 shadow-xs shadow-emerald-600/25 cursor-pointer flex items-center gap-1"
                  >
                    <Search size={14} /> ค้นหา
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <div className="mt-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-3 rounded-xl text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-600 dark:text-red-400" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Chemical Info & Safety Sheet Panel */}
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Database size={18} className="text-[#149b5f] dark:text-emerald-400" /> ข้อมูลสารเคมีและความปลอดภัย (SDS)
                </h3>
              </div>

              {isLoading ? (
                <div className="py-16 flex flex-col items-center justify-center text-emerald-500 gap-2">
                  <Loader2 size={32} className="animate-spin" />
                  <span className="text-xs text-slate-500">กำลังตรวจสอบฐานข้อมูลสารเคมี...</span>
                </div>
              ) : chemical && advice ? (
                <div className="space-y-3 animate-in fade-in duration-300">
                  
                  {/* Chemical Header Card */}
                  <div className="bg-slate-50 dark:bg-[#131722] p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">{chemical.name_th}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{chemical.name_en}</p>
                      </div>
                      <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border shrink-0 ${
                        chemical.risk_level === 'ความเสี่ยงสูง' ? 'bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-400 border-red-300 dark:border-red-900' :
                        chemical.risk_level === 'ความเสี่ยงปานกลาง' ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-900' :
                        'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-900'
                      }`}>
                        {chemical.risk_level}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-2.5 border-t border-slate-200 dark:border-slate-800">
                      <div>
                        <span className="text-slate-500 text-[11px] block">สูตรเคมี:</span> 
                        <strong className="font-mono text-[#149b5f] dark:text-emerald-400 font-bold">{chemical.formula}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[11px] block">CAS No.:</span> 
                        <strong className="font-mono text-slate-700 dark:text-slate-300">{chemical.cas_number || '-'}</strong>
                      </div>
                      {isLoggedIn && (
                        <>
                          <div>
                            <span className="text-slate-500 text-[11px] block">สต๊อกคงเหลือในแล็บ:</span>
                            <strong className="font-mono text-slate-900 dark:text-white">{remainingStock ?? chemical.quantity} {chemical.unit}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500 text-[11px] block">ตำแหน่งจัดเก็บ:</span> 
                            <strong className="text-amber-600 dark:text-amber-400 text-xs font-semibold">{chemical.storage_location}</strong>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Safety Guidance Accordion / Badges (Actual Chemical SDS Data) */}
                  <div className="space-y-2 text-xs">
                    {chemical.nfpa && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                        <span className="bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800/60">
                          NFPA สุขภาพ: {chemical.nfpa.health ?? 0}
                        </span>
                        <span className="bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 px-2 py-0.5 rounded border border-red-200 dark:border-red-800/60">
                          ไวไฟ: {chemical.nfpa.flammability ?? 0}
                        </span>
                        <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800/60">
                          ความไวปฏิกิริยา: {chemical.nfpa.instability ?? 0}
                        </span>
                        {chemical.nfpa.special && (
                          <span className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700">
                            พิเศษ: {chemical.nfpa.special}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="bg-slate-50 dark:bg-[#131722] p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                      <span className="font-bold text-blue-700 dark:text-blue-400 flex items-center gap-1.5 mb-0.5">
                        <BookOpen size={13} /> อุปกรณ์ป้องกันอันตรายส่วนบุคคล (PPE):
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                        {Array.isArray(chemical.ppe) && chemical.ppe.length > 0 ? chemical.ppe.join(' • ') : advice.ppe}
                      </p>
                    </div>

                    <div className="bg-slate-50 dark:bg-[#131722] p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                      <span className="font-bold text-purple-700 dark:text-purple-400 flex items-center gap-1.5 mb-0.5">
                        <Wind size={13} /> ข้อควรระวังและการจัดเก็บ:
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                        {chemical.storage_rules || advice.storage}
                      </p>
                    </div>

                    <div className="bg-slate-50 dark:bg-[#131722] p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                      <span className="font-bold text-teal-700 dark:text-teal-400 flex items-center gap-1.5 mb-0.5">
                        <Droplets size={13} /> การปฐมพยาบาลเบื้องต้น (First Aid):
                      </span>
                      {chemical.first_aid && typeof chemical.first_aid === 'object' ? (
                        <div className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed space-y-0.5">
                          <p><strong>ตา:</strong> {chemical.first_aid.eyes}</p>
                          <p><strong>ผิวหนัง:</strong> {chemical.first_aid.skin}</p>
                          <p><strong>สูดดม:</strong> {chemical.first_aid.inhalation}</p>
                        </div>
                      ) : (
                        <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">{advice.firstAid}</p>
                      )}
                    </div>
                  </div>

                  {/* STAFF ONLY (Assigned Lab): Stock Deduction Form */}
                  {canManageChemicalLab && (
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-emerald-500/10 dark:bg-emerald-950/20 p-3.5 rounded-xl border border-emerald-300 dark:border-emerald-900/50">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                          <Package size={15} /> สต็อกคงเหลือในคลัง:
                        </span>
                        <span className="text-base font-black font-mono text-slate-900 dark:text-white">
                          {remainingStock ?? chemical.quantity} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">{chemical.unit}</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            จำนวนที่เบิกใช้ ({chemical.unit})
                          </label>
                          <input
                            type="number"
                            placeholder="ระบุจำนวน"
                            value={useAmount}
                            onChange={(e) => setUseAmount(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-emerald-500 shadow-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            วัตถุประสงค์
                          </label>
                          <input
                            type="text"
                            value={purpose}
                            onChange={(e) => setPurpose(e.target.value)}
                            className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-emerald-500 shadow-xs"
                          />
                        </div>
                      </div>

                      <button
                        onClick={handleDeductStock}
                        disabled={isDeducting || !useAmount || Number(useAmount) <= 0}
                        className="w-full bg-[#149b5f] hover:bg-emerald-600 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl transition-all shadow-md shadow-emerald-600/25 flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                      >
                        {isDeducting ? (
                          <>
                            <Loader2 className="animate-spin" size={15} />
                            กำลังตัดยอด...
                          </>
                        ) : (
                          <>
                            <CheckCircle size={15} />
                            ยืนยันการตัดสต็อกสารเคมี
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {isStaff && !canManageChemicalLab && (
                    <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-3 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
                      <Lock size={14} className="shrink-0" />
                      <span>สารเคมีนี้อยู่ในห้องปฏิบัติการอื่นที่ท่านไม่ได้เป็นผู้ดูแล (ดูข้อมูลความปลอดภัยได้อย่างเดียว)</span>
                    </div>
                  )}

                  {/* NON-STAFF: Friendly Requisition Notice */}
                  {!isStaff && (
                    <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3 rounded-xl flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>ต้องการเบิกใช้สารเคมีนี้?</span>
                      {isLoggedIn ? (
                        <Link
                          href="/requisitions"
                          className="text-[#149b5f] dark:text-emerald-400 hover:underline font-bold flex items-center gap-1"
                        >
                          ยื่นคำขอเบิก <ArrowRight size={13} />
                        </Link>
                      ) : (
                        <Link
                          href="/login"
                          className="text-[#149b5f] dark:text-emerald-400 hover:underline font-bold flex items-center gap-1"
                        >
                          เข้าสู่ระบบเพื่อขอเบิก <ArrowRight size={13} />
                        </Link>
                      )}
                    </div>
                  )}

                  {/* Success Alert */}
                  {deductSuccess && (
                    <div className="bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-600 p-3 rounded-xl text-emerald-900 dark:text-emerald-200 animate-in fade-in duration-300 text-xs shadow-xs">
                      <div className="flex items-center gap-1.5 font-bold mb-0.5">
                        <CheckCircle size={15} className="text-[#149b5f] dark:text-emerald-400" />
                        ตัดยอดสำเร็จ! ({useAmount} {chemical.unit})
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 text-[11px]">บันทึกประวัติการเบิกใช้เข้าระบบ Audit Trail เรียบร้อย</p>
                    </div>
                  )}

                </div>
              ) : (
                <div className="text-center py-16 text-slate-400 text-xs">
                  สแกน QR Code บนขวดสารเคมี หรือแตะเลือกสารตัวอย่างด้านบนเพื่อดูข้อมูล
                </div>
              )}
            </div>

            {chemical && isStaff && (
              <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <Link
                  href={`/print/${chemical.id || chemical.cas_number}`}
                  target="_blank"
                  className="bg-slate-100 hover:bg-slate-200 dark:bg-[#131722] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 transition-colors shadow-xs"
                >
                  <Printer size={13} className="text-[#149b5f] dark:text-emerald-400" /> พิมพ์ฉลาก GHS
                </Link>
              </div>
            )}

          </div>

        </div>

      </div>
    </main>
  );
}