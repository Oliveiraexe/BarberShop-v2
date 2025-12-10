import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "./utils";
import {
  Scissors,
  Calendar,
  Home,
  User,
  LogOut,
  Menu,
  X,
  Settings,
  LayoutDashboard,
  Users,
  Clock,
  Star,
  CreditCard,
  Bell
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Layout({ children, currentPageName }) {
  const [user, setUser] = useState(null);
  const [userBarbershop, setUserBarbershop] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      // Check if user owns a barbershop
      const barbershops = await base44.entities.Barbershop.filter({ owner_id: currentUser.id });
      if (barbershops.length > 0) {
        setUserBarbershop(barbershops[0]);
      }
    } catch (error) {
      setUser(null);
    }
  };

  const handleLogout = async () => {
    await base44.auth.logout();
  };

  const isAdminPage = currentPageName?.startsWith("Admin");
  const isPublicPage = ["Home", "BarbershopDetails", "Booking"].includes(currentPageName);

  // Admin Navigation Items
  const adminNavItems = [
    { name: "Dashboard", icon: LayoutDashboard, page: "AdminDashboard" },
    { name: "Agenda", icon: Calendar, page: "AdminCalendar" },
    { name: "Barbeiros", icon: Users, page: "AdminBarbers" },
    { name: "Serviços", icon: Scissors, page: "AdminServices" },
    { name: "Vouchers", icon: Star, page: "AdminVouchers" },
    { name: "Relatórios", icon: CreditCard, page: "AdminReports" },
    { name: "Bloqueios", icon: Clock, page: "AdminBlockedTimes" },
    { name: "Fidelidade", icon: Star, page: "AdminLoyalty" },
    { name: "Pagamentos", icon: CreditCard, page: "AdminPayments" },
    { name: "Notificações", icon: Bell, page: "AdminNotifications" },
    { name: "Avaliações", icon: Star, page: "AdminReviews" },
    { name: "Assinatura", icon: CreditCard, page: "AdminSubscription" },
    { name: "Configurações", icon: Settings, page: "AdminSettings" },
  ];

  // Client Navigation Items
  const clientNavItems = [
    { name: "Início", icon: Home, page: "Home" },
    { name: "Meus Agendamentos", icon: Calendar, page: "MyAppointments" },
    { name: "Meu Perfil", icon: User, page: "Profile" },
  ];

  const navItems = isAdminPage ? adminNavItems : clientNavItems;

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <style>{`
        :root {
          --gold: #C9A227;
          --gold-light: #E8D48A;
          --dark: #0A0A0B;
          --dark-light: #1A1A1B;
        }
        
        .gold-gradient {
          background: linear-gradient(135deg, #C9A227 0%, #E8D48A 50%, #C9A227 100%);
        }
        
        .dark-gradient {
          background: linear-gradient(180deg, #0A0A0B 0%, #1A1A1B 100%);
        }
      `}</style>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#0A0A0B] border-b border-[#2A2A2B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to={createPageUrl(isAdminPage ? "AdminDashboard" : "Home")} className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center">
                <Scissors className="w-5 h-5 text-[#0A0A0B]" />
              </div>
              <span className="text-white font-bold text-xl hidden sm:block">
                {isAdminPage && userBarbershop ? userBarbershop.name : "BarberPro"}
              </span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    currentPageName === item.page
                      ? "bg-[#C9A227] text-[#0A0A0B]"
                      : "text-gray-400 hover:text-white hover:bg-[#1A1A1B]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <item.icon className="w-4 h-4" />
                    {item.name}
                  </span>
                </Link>
              ))}
            </nav>

            {/* Right Side */}
            <div className="flex items-center gap-3">
              {user ? (
                <>
                  {!isAdminPage && userBarbershop && (
                    <Link to={createPageUrl("AdminDashboard")}>
                      <Button variant="outline" size="sm" className="hidden sm:flex border-[#C9A227] text-[#C9A227] hover:bg-[#C9A227] hover:text-[#0A0A0B]">
                        <LayoutDashboard className="w-4 h-4 mr-2" />
                        Painel Admin
                      </Button>
                    </Link>
                  )}
                  {isAdminPage && (
                    <Link to={createPageUrl("Home")}>
                      <Button variant="outline" size="sm" className="hidden sm:flex border-[#C9A227] text-[#C9A227] hover:bg-[#C9A227] hover:text-[#0A0A0B]">
                        <Home className="w-4 h-4 mr-2" />
                        Ver como Cliente
                      </Button>
                    </Link>
                  )}
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                        <Avatar className="h-10 w-10 border-2 border-[#C9A227]">
                          <AvatarImage src={user.avatar_url} />
                          <AvatarFallback className="bg-[#1A1A1B] text-[#C9A227]">
                            {user.full_name?.charAt(0) || user.email?.charAt(0) || "U"}
                          </AvatarFallback>
                        </Avatar>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="end">
                      <div className="px-2 py-1.5">
                        <p className="text-sm font-medium">{user.full_name || "Usuário"}</p>
                        <p className="text-xs text-gray-500">{user.email}</p>
                      </div>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl("Profile")} className="cursor-pointer">
                          <User className="w-4 h-4 mr-2" />
                          Meu Perfil
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl("MyAppointments")} className="cursor-pointer">
                          <Calendar className="w-4 h-4 mr-2" />
                          Meus Agendamentos
                        </Link>
                      </DropdownMenuItem>
                      {!userBarbershop && (
                        <DropdownMenuItem asChild>
                          <Link to={createPageUrl("CreateBarbershop")} className="cursor-pointer">
                            <Scissors className="w-4 h-4 mr-2" />
                            Cadastrar Barbearia
                          </Link>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={handleLogout} className="text-red-600 cursor-pointer">
                        <LogOut className="w-4 h-4 mr-2" />
                        Sair
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : (
                <Button
                  onClick={() => base44.auth.redirectToLogin()}
                  className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] font-semibold"
                >
                  Entrar
                </Button>
              )}

              {/* Mobile Menu */}
              <Sheet open={isOpen} onOpenChange={setIsOpen}>
                <SheetTrigger asChild className="md:hidden">
                  <Button variant="ghost" size="icon" className="text-white">
                    <Menu className="w-6 h-6" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="bg-[#0A0A0B] border-[#2A2A2B] w-72">
                  <div className="flex flex-col gap-4 mt-8">
                    {navItems.map((item) => (
                      <Link
                        key={item.page}
                        to={createPageUrl(item.page)}
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                          currentPageName === item.page
                            ? "bg-[#C9A227] text-[#0A0A0B]"
                            : "text-gray-400 hover:text-white hover:bg-[#1A1A1B]"
                        }`}
                      >
                        <item.icon className="w-5 h-5" />
                        {item.name}
                      </Link>
                    ))}
                    
                    {user && !isAdminPage && userBarbershop && (
                      <Link
                        to={createPageUrl("AdminDashboard")}
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-[#C9A227] hover:bg-[#1A1A1B]"
                      >
                        <LayoutDashboard className="w-5 h-5" />
                        Painel Admin
                      </Link>
                    )}
                    
                    {user && isAdminPage && (
                      <Link
                        to={createPageUrl("Home")}
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-[#C9A227] hover:bg-[#1A1A1B]"
                      >
                        <Home className="w-5 h-5" />
                        Ver como Cliente
                      </Link>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="min-h-[calc(100vh-64px)]">
        {children}
      </main>
    </div>
  );
}