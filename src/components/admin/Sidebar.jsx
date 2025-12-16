import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  LayoutDashboard,
  Building2,
  Users,
  Calendar,
  Settings,
  X,
  Shield,
  Database,
  CreditCard,
  Package,
  FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", page: "SuperAdminDashboard" },
  { icon: Building2, label: "Barbearias", page: "SuperAdminDashboard", tab: "barbershops" },
  { icon: Users, label: "Usuários", page: "SuperAdminDashboard", tab: "users" },
  { icon: Calendar, label: "Agendamentos", page: "SuperAdminDashboard", tab: "bookings" },
  { icon: CreditCard, label: "Assinaturas", page: "SuperAdminDashboard", tab: "subscriptions" },
  { icon: Package, label: "Planos", page: "SuperAdminDashboard", tab: "plans" },
  { icon: Database, label: "Dados", page: "SuperAdminDashboard", tab: "data" },
  { icon: CreditCard, label: "Pagamentos", page: "SuperAdminPaymentSettings", isPage: true },
  { icon: Shield, label: "Segurança", page: "SecuritySettings", isPage: true },
  { icon: FileText, label: "Instalação", page: "InstalacaoExterna", isPage: true },
];

export default function Sidebar({ isOpen, onClose, currentTab, onTabChange }) {
  const location = useLocation();

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-50 h-screen w-64 bg-[#0A0A0B] border-r border-[#2A2A2B] transition-transform duration-300 lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#2A2A2B]">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-white font-bold text-lg">Super Admin</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden text-white"
            onClick={onClose}
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2">
          {menuItems.map((item) => {
            const isActive = item.tab ? currentTab === item.tab : false;
            
            if (item.isPage) {
              return (
                <Link
                  key={item.label}
                  to={createPageUrl(item.page)}
                  onClick={onClose}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all text-gray-400 hover:bg-[#1A1A1B] hover:text-white"
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </Link>
              );
            }
            
            return (
              <button
                key={item.label}
                onClick={() => {
                  if (item.tab) {
                    onTabChange(item.tab);
                  }
                  onClose();
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all",
                  isActive
                    ? "bg-[#C9A227] text-[#0A0A0B]"
                    : "text-gray-400 hover:bg-[#1A1A1B] hover:text-white"
                )}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-[#2A2A2B]">
          <div className="text-xs text-gray-500 text-center">
            BarberPro v1.0
          </div>
        </div>
      </aside>
    </>
  );
}