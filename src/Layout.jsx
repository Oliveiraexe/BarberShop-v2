import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/api/supabaseClient";
import { createPageUrl } from "@/utils";
import {
  Scissors,
  Calendar,
  Home,
  User,
  LogOut,
  Menu,
  Settings,
  LayoutDashboard,
  Users,
  Clock,
  Star,
  CreditCard,
  Bell,
  ChevronDown,
  BarChart3,
  Ticket,
  Shield,
  Building2,
  Sparkles,
  Package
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
      // Buscar usuário atual via Supabase
      const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
      if (userError || !currentUser) {
        setUser(null);
        return;
      }
      setUser(currentUser);

      // Buscar barbearia do usuário
      const { data: barbershops, error: bsError } = await supabase.from('barbershops').select('*').eq('owner_id', currentUser.id).limit(1);
      if (!bsError && barbershops && barbershops.length > 0) {
        setUserBarbershop(barbershops[0]);
      }
    } catch (error) {
      setUser(null);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    navigate('/');
  };

  const isAdminPage = currentPageName?.startsWith("Admin");

  // Client Navigation Items
  const clientNavItems = [
    { name: "Início", icon: Home, page: "Home" },
    { name: "Meus Agendamentos", icon: Calendar, page: "MyAppointments" },
    { name: "Meu Perfil", icon: User, page: "Profile" },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <style>{`
        :root {
          --gold: #C9A227;
          --gold-light: #E8D48A;
          --dark: #0A0A0B;
          --dark-light: #1A1A1B;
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

            {/* Desktop Navigation - Admin */}
            {isAdminPage && (
              <nav className="hidden lg:flex items-center gap-1">
                <Link
                  to={createPageUrl("AdminDashboard")}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    currentPageName === "AdminDashboard"
                      ? "bg-[#C9A227] text-[#0A0A0B]"
                      : "text-gray-400 hover:text-white hover:bg-[#1A1A1B]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </span>
                </Link>

                <Link
                  to={createPageUrl("AdminCalendar")}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    currentPageName === "AdminCalendar"
                      ? "bg-[#C9A227] text-[#0A0A0B]"
                      : "text-gray-400 hover:text-white hover:bg-[#1A1A1B]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Agenda
                  </span>
                </Link>

                {/* Gestão Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                      ["AdminBarbers", "AdminServices", "AdminBlockedTimes", "AdminBarberInsights"].includes(currentPageName)
                        ? "bg-[#C9A227] text-[#0A0A0B]"
                        : "text-gray-400 hover:text-white hover:bg-[#1A1A1B]"
                    }`}>
                      <Settings className="w-4 h-4" />
                      Gestão
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-48">
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminBarbers")} className="cursor-pointer">
                        <Users className="w-4 h-4 mr-2" />
                        Barbeiros
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminBarberInsights")} className="cursor-pointer">
                        <Sparkles className="w-4 h-4 mr-2" />
                        Insights de IA
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminStaff")} className="cursor-pointer">
                        <Users className="w-4 h-4 mr-2" />
                        Equipe
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminServices")} className="cursor-pointer">
                        <Scissors className="w-4 h-4 mr-2" />
                        Serviços
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminBlockedTimes")} className="cursor-pointer">
                        <Clock className="w-4 h-4 mr-2" />
                        Bloqueios
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* Marketing Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                      ["AdminMarketing", "AdminVouchers", "AdminLoyalty", "AdminReviewAnalysis", "AdminProducts"].includes(currentPageName)
                        ? "bg-[#C9A227] text-[#0A0A0B]"
                        : "text-gray-400 hover:text-white hover:bg-[#1A1A1B]"
                    }`}>
                      <Star className="w-4 h-4" />
                      Marketing
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-48">
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminMarketing")} className="cursor-pointer">
                        <Sparkles className="w-4 h-4 mr-2" />
                        IA Marketing
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminVouchers")} className="cursor-pointer">
                        <Ticket className="w-4 h-4 mr-2" />
                        Vouchers
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminLoyalty")} className="cursor-pointer">
                        <Star className="w-4 h-4 mr-2" />
                        Fidelidade
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* Financeiro Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                      ["AdminPayments", "AdminReports"].includes(currentPageName)
                        ? "bg-[#C9A227] text-[#0A0A0B]"
                        : "text-gray-400 hover:text-white hover:bg-[#1A1A1B]"
                    }`}>
                      <CreditCard className="w-4 h-4" />
                      Financeiro
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-48">
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminPayments")} className="cursor-pointer">
                        <CreditCard className="w-4 h-4 mr-2" />
                        Pagamentos
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminReports")} className="cursor-pointer">
                        <BarChart3 className="w-4 h-4 mr-2" />
                        Relatórios
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Link
                  to={createPageUrl("AdminNotifications")}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    currentPageName === "AdminNotifications"
                      ? "bg-[#C9A227] text-[#0A0A0B]"
                      : "text-gray-400 hover:text-white hover:bg-[#1A1A1B]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Bell className="w-4 h-4" />
                    Notificações
                  </span>
                </Link>

                {/* Avaliações Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                      ["AdminReviews", "AdminReviewAnalysis", "AdminProducts"].includes(currentPageName)
                        ? "bg-[#C9A227] text-[#0A0A0B]"
                        : "text-gray-400 hover:text-white hover:bg-[#1A1A1B]"
                    }`}>
                      <Star className="w-4 h-4" />
                      Mais
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-48">
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminReviews")} className="cursor-pointer">
                        <Star className="w-4 h-4 mr-2" />
                        Avaliações
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminReviewAnalysis")} className="cursor-pointer">
                        <Sparkles className="w-4 h-4 mr-2" />
                        Análise IA
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminProducts")} className="cursor-pointer">
                        <Package className="w-4 h-4 mr-2" />
                        Produtos
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* Configurações Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                      ["AdminProfile", "AdminSettings"].includes(currentPageName)
                        ? "bg-[#C9A227] text-[#0A0A0B]"
                        : "text-gray-400 hover:text-white hover:bg-[#1A1A1B]"
                    }`}>
                      <Settings className="w-4 h-4" />
                      Configurações
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-48">
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminProfile")} className="cursor-pointer">
                        <Building2 className="w-4 h-4 mr-2" />
                        Perfil
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl("AdminSettings")} className="cursor-pointer">
                        <Settings className="w-4 h-4 mr-2" />
                        Configurações
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </nav>
            )}

            {/* Desktop Navigation - Client */}
            {!isAdminPage && (
              <nav className="hidden md:flex items-center gap-1">
                {clientNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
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
                        <Icon className="w-4 h-4" />
                        {item.name}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            )}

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
                      {!userBarbershop && user?.can_create_barbershop && (
                        <DropdownMenuItem asChild>
                          <Link to={createPageUrl("CreateBarbershop")} className="cursor-pointer">
                            <Scissors className="w-4 h-4 mr-2" />
                            Cadastrar Barbearia
                          </Link>
                        </DropdownMenuItem>
                      )}
                      {user?.is_super_admin && (
                        <DropdownMenuItem asChild>
                          <Link to={createPageUrl("SuperAdminDashboard")} className="cursor-pointer">
                            <Shield className="w-4 h-4 mr-2" />
                            Super Admin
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
                  onClick={() => navigate('/login')}
                  className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] font-semibold"
                >
                  Entrar
                </Button>
              )}

              {/* Mobile Menu */}
              <Sheet open={isOpen} onOpenChange={setIsOpen}>
                <SheetTrigger asChild className="lg:hidden">
                  <Button variant="ghost" size="icon" className="text-white">
                    <Menu className="w-6 h-6" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="bg-[#0A0A0B] border-[#2A2A2B] w-72 overflow-y-auto">
                  <div className="flex flex-col gap-2 mt-8">
                    {isAdminPage ? (
                      <>
                        <Link to={createPageUrl("AdminDashboard")} onClick={() => setIsOpen(false)}
                          className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${
                            currentPageName === "AdminDashboard" ? "bg-[#C9A227] text-[#0A0A0B]" : "text-gray-400 hover:bg-[#1A1A1B]"
                          }`}>
                          <LayoutDashboard className="w-5 h-5" />Dashboard
                        </Link>
                        <Link to={createPageUrl("AdminCalendar")} onClick={() => setIsOpen(false)}
                          className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${
                            currentPageName === "AdminCalendar" ? "bg-[#C9A227] text-[#0A0A0B]" : "text-gray-400 hover:bg-[#1A1A1B]"
                          }`}>
                          <Calendar className="w-5 h-5" />Agenda
                        </Link>
                        
                        <div className="px-2 py-2 text-xs font-semibold text-gray-500 uppercase">Gestão</div>
                        <Link to={createPageUrl("AdminBarbers")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Users className="w-5 h-5" />Barbeiros
                        </Link>
                        <Link to={createPageUrl("AdminBarberInsights")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Sparkles className="w-5 h-5" />Insights de IA
                        </Link>
                        <Link to={createPageUrl("AdminStaff")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Users className="w-5 h-5" />Equipe
                        </Link>
                        <Link to={createPageUrl("AdminServices")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Scissors className="w-5 h-5" />Serviços
                        </Link>
                        <Link to={createPageUrl("AdminBlockedTimes")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Clock className="w-5 h-5" />Bloqueios
                        </Link>
                        
                        <div className="px-2 py-2 text-xs font-semibold text-gray-500 uppercase">Marketing</div>
                        <Link to={createPageUrl("AdminMarketing")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Sparkles className="w-5 h-5" />IA Marketing
                        </Link>
                        <Link to={createPageUrl("AdminVouchers")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Ticket className="w-5 h-5" />Vouchers
                        </Link>
                        <Link to={createPageUrl("AdminLoyalty")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Star className="w-5 h-5" />Fidelidade
                        </Link>
                        
                        <div className="px-2 py-2 text-xs font-semibold text-gray-500 uppercase">Financeiro</div>
                        <Link to={createPageUrl("AdminPayments")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <CreditCard className="w-5 h-5" />Pagamentos
                        </Link>
                        <Link to={createPageUrl("AdminReports")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <BarChart3 className="w-5 h-5" />Relatórios
                        </Link>
                        
                        <div className="px-2 py-2 text-xs font-semibold text-gray-500 uppercase">Outros</div>
                        <Link to={createPageUrl("AdminNotifications")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Bell className="w-5 h-5" />Notificações
                        </Link>
                        <Link to={createPageUrl("AdminReviews")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Star className="w-5 h-5" />Avaliações
                        </Link>
                        <Link to={createPageUrl("AdminReviewAnalysis")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Sparkles className="w-5 h-5" />Análise IA
                        </Link>
                        <Link to={createPageUrl("AdminProducts")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Package className="w-5 h-5" />Produtos
                        </Link>

                        <div className="px-2 py-2 text-xs font-semibold text-gray-500 uppercase">Configurações</div>
                        <Link to={createPageUrl("AdminProfile")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Building2 className="w-5 h-5" />Perfil
                        </Link>
                        <Link to={createPageUrl("AdminSettings")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-[#1A1A1B]">
                          <Settings className="w-5 h-5" />Configurações
                        </Link>
                        
                        <Link to={createPageUrl("Home")} onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-[#C9A227] hover:bg-[#1A1A1B] mt-4">
                          <Home className="w-5 h-5" />Ver como Cliente
                        </Link>
                      </>
                    ) : (
                      <>
                        {clientNavItems.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.page}
                              to={createPageUrl(item.page)}
                              onClick={() => setIsOpen(false)}
                              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${
                                currentPageName === item.page
                                  ? "bg-[#C9A227] text-[#0A0A0B]"
                                  : "text-gray-400 hover:bg-[#1A1A1B]"
                              }`}
                            >
                              <Icon className="w-5 h-5" />
                              {item.name}
                            </Link>
                          );
                        })}
                        
                        {userBarbershop && (
                          <Link to={createPageUrl("AdminDashboard")} onClick={() => setIsOpen(false)}
                            className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-[#C9A227] hover:bg-[#1A1A1B] mt-4">
                            <LayoutDashboard className="w-5 h-5" />Painel Admin
                          </Link>
                        )}
                      </>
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