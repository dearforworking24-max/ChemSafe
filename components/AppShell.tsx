"use client";

import { Suspense, useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import FirstLoginSetupModal from './FirstLoginSetupModal';
import LineDemoToast from './LineDemoToast';
import { usePathname } from 'next/navigation';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  // If viewing a print page, we can render without navigation
  const isPrintPage = pathname?.startsWith('/print/');

  if (isPrintPage) {
    return (
      <Suspense fallback={null}>
        <main>{children}</main>
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex transition-colors duration-200">
      {/* Left Sidebar */}
      <Suspense fallback={<div className="hidden lg:block w-72 shrink-0" />}>
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </Suspense>

      {/* Main Content Area (Offset by 72 / 18rem on desktop) */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-72 transition-all">
        <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1">
          <Suspense fallback={null}>
            {children}
          </Suspense>
        </main>
      </div>

      {/* Enforce password change & profile completion on first login with temporary password */}
      <FirstLoginSetupModal />

      {/* Floating LINE OA Flex Message Simulator Toast (Active in Demo/Simulated runs) */}
      <LineDemoToast />
    </div>
  );
}
