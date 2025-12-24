import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { createPageUrl } from "@/utils";
import { useQuery } from "@tanstack/react-query";
import {
  Calendar,
  DollarSign,
  Users,
  TrendingUp,
  Scissors,
  Clock,
  Star,
  ChevronRight,
  AlertCircle,
  CheckCircle,
  Plus,
  Loader2,
  Sparkles,
  MessageSquare,
  Package
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import StatCard from "@/components/ui/StatCard";
import AppointmentCard from "@/components/ui/AppointmentCard";
import { format, startOfMonth, endOfMonth, startOfToday, isToday, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
      if (userError || !currentUser) {
        window.location.href = '/login';
        return;
      }

      const { data: userData, error: userDataError } = await supabase
        .from('users')
        .select('*')
        .eq('id', currentUser.id)
        .single();

      if (userDataError) throw userDataError;
      setUser(userData);
      
      const { data: shops, error: shopsError } = await supabase
        .from('barbershops')
        .select('*')
        .eq('owner_id', currentUser.id)
        .eq('is_active', true);

      if (shopsError) throw shopsError;
      if (shops && shops.length > 0) {
        setBarbershop(shops[0]);
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      toast.error('Erro ao carregar dados');
      window.location.href = '/login';
    }
  };

  const { data: appointments = [], isLoading: loadingAppointments } = useQuery({
    queryKey: ["adminAppointments", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          service:services(
            id,
            name,
            duration_minutes,
            price
          ),
          barber:barbers(
            id,
            name
          ),
          user:users(
            id,
            full_name,
            email
          )
        `)
        .eq('barbershop_id', barbershop.id)
        .order('start_time', { ascending: false });

      if (error) throw error;

      return (data || []).map(apt => {
        const start = apt.start_time ? parseISO(apt.start_time) : null;
        return {
          ...apt,
          date: start ? format(start, 'yyyy-MM-dd') : apt.date,
          time: start ? format(start, 'HH:mm') : apt.time,
          client_name: apt.user?.full_name || 'Cliente',
          client_email: apt.user?.email || '',
          service_name: apt.service?.name || 'Serviço',
          service_duration: apt.service?.duration_minutes || 30,
          service_price: apt.price || apt.service?.price || 0,
          client_id: apt.user?.id || apt.user_id,
        };
      });
    },
    enabled: !!barbershop?.id,
  });

  const { data: barbers = [] } = useQuery({
    queryKey: ["adminBarbers", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('barbers')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  const { data: services = [] } = useQuery({
    queryKey: ["adminServices", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  // Calculate stats
  const todayAppointments = appointments.filter(apt => 
    apt.date === format(new Date(), "yyyy-MM-dd") &&
    (apt.status === "pending" || apt.status === "confirmed")
  );

  const monthAppointments = appointments.filter(apt => {
    const aptDate = parseISO(apt.date);
    return aptDate >= startOfMonth(new Date()) && 
           aptDate <= endOfMonth(new Date()) &&
           apt.status !== "cancelled";
  });

  const monthRevenue = monthAppointments
    .filter(apt => apt.status === "completed")
    .reduce((sum, apt) => sum + (apt.service_price || 0), 0);

  const pendingAppointments = appointments.filter(apt => apt.status === "pending");

  const getBarber = (id) => barbers.find(b => b.id === id);

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  if (!barbershop) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
        <Card className="max-w-md p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-[#C9A227]/10 flex items-center justify-center mx-auto mb-4">
            <Scissors className="w-8 h-8 text-[#C9A227]" />
          </div>
          <h2 className="text-xl font-bold mb-2">Nenhuma Barbearia Encontrada</h2>
          <p className="text-gray-500 mb-6">
            Você precisa ter uma barbearia cadastrada para acessar o painel administrativo.
          </p>
          <Link to={createPageUrl("CreateBarbershop")}>
            <Button className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] w-full">
              <Plus className="w-4 h-4 mr-2" />
              Cadastrar Barbearia
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Dashboard</h1>
              <p className="text-gray-500 mt-1">
                {format(new Date(), "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {barbershop.subscription_status === "trial" && (
                <Badge variant="outline" className="border-[#C9A227] text-[#C9A227]">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  Período de Teste
                </Badge>
              )}
              <Link to={createPageUrl("AdminCalendar")}>
                <Button className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
                  <Calendar className="w-4 h-4 mr-2" />
                  Ver Agenda
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            title="Agendamentos Hoje"
            value={todayAppointments.length}
            icon={Calendar}
          />
          <StatCard
            title="Faturamento do Mês"
            value={`R$ ${monthRevenue.toFixed(2)}`}
            icon={DollarSign}
            trend={12}
            trendLabel="vs mês anterior"
          />
          <StatCard
            title="Total de Clientes"
            value={new Set(appointments.map(a => a.client_id)).size}
            icon={Users}
          />
          <StatCard
            title="Avaliação Média"
            value={barbershop.rating?.toFixed(1) || "N/A"}
            icon={Star}
          />
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Today's Appointments */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6 border-0 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold">Agendamentos de Hoje</h2>
                <Link to={createPageUrl("AdminCalendar")}>
                  <Button variant="ghost" size="sm" className="text-[#C9A227]">
                    Ver todos
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </div>

              {loadingAppointments ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-xl" />
                  ))}
                </div>
              ) : todayAppointments.length > 0 ? (
                <div className="space-y-4">
                  {todayAppointments.slice(0, 5).map((appointment) => (
                    <AppointmentCard
                      key={appointment.id}
                      appointment={appointment}
                      barber={getBarber(appointment.barber_id)}
                      isAdmin
                      showActions={false}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>Nenhum agendamento para hoje</p>
                </div>
              )}
            </Card>

            {/* Pending Approvals */}
            {pendingAppointments.length > 0 && (
              <Card className="p-6 border-0 shadow-sm border-l-4 border-l-[#C9A227]">
                <div className="flex items-center gap-2 mb-4">
                  <AlertCircle className="w-5 h-5 text-[#C9A227]" />
                  <h2 className="text-lg font-semibold">Aguardando Confirmação</h2>
                  <Badge className="bg-[#C9A227] text-[#0A0A0B]">
                    {pendingAppointments.length}
                  </Badge>
                </div>
                <div className="space-y-3">
                  {pendingAppointments.slice(0, 3).map((apt) => (
                    <div key={apt.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">{apt.client_name}</p>
                        <p className="text-sm text-gray-500">
                          {apt.service_name} • {format(parseISO(apt.date), "dd/MM")} às {apt.time}
                        </p>
                      </div>
                      <Link to={createPageUrl("AdminCalendar")}>
                        <Button size="sm" className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
                          Confirmar
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Stats */}
            <Card className="p-6 border-0 shadow-sm">
              <h2 className="text-lg font-semibold mb-4">Resumo</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <Users className="w-5 h-5 text-blue-600" />
                    </div>
                    <span className="text-gray-600">Barbeiros</span>
                  </div>
                  <span className="font-semibold">{barbers.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                      <Scissors className="w-5 h-5 text-purple-600" />
                    </div>
                    <span className="text-gray-600">Serviços</span>
                  </div>
                  <span className="font-semibold">{services.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    </div>
                    <span className="text-gray-600">Este mês</span>
                  </div>
                  <span className="font-semibold">{monthAppointments.length} agend.</span>
                </div>
              </div>
            </Card>

            {/* IA Features - Quick Access */}
            <Card className="p-6 border-0 shadow-sm bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-200">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <h2 className="text-lg font-semibold text-purple-900">Recursos de IA</h2>
              </div>
              <div className="space-y-2">
                <Link to={createPageUrl("AdminMarketing")} className="flex items-center justify-between p-3 bg-white rounded-lg hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-purple-600" />
                    </div>
                    <span className="text-sm font-medium">Marketing Automático</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </Link>
                
                <Link to={createPageUrl("AdminReviewAnalysis")} className="flex items-center justify-between p-3 bg-white rounded-lg hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-pink-100 flex items-center justify-center">
                      <MessageSquare className="w-4 h-4 text-pink-600" />
                    </div>
                    <span className="text-sm font-medium">Análise de Avaliações</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </Link>
                
                <Link to={createPageUrl("AdminProducts")} className="flex items-center justify-between p-3 bg-white rounded-lg hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                      <Package className="w-4 h-4 text-blue-600" />
                    </div>
                    <span className="text-sm font-medium">Estoque Inteligente</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </Link>
                
                <Link to={createPageUrl("AdminBarberInsights")} className="flex items-center justify-between p-3 bg-white rounded-lg hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-indigo-600" />
                    </div>
                    <span className="text-sm font-medium">Insights de Barbeiros</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </Link>
              </div>
            </Card>

            {/* Quick Actions */}
            <Card className="p-6 border-0 shadow-sm">
              <h2 className="text-lg font-semibold mb-4">Ações Rápidas</h2>
              <div className="space-y-2">
                <Link to={createPageUrl("AdminBarbers")} className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Users className="w-4 h-4 mr-2" />
                    Gerenciar Barbeiros
                  </Button>
                </Link>
                <Link to={createPageUrl("AdminServices")} className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Scissors className="w-4 h-4 mr-2" />
                    Gerenciar Serviços
                  </Button>
                </Link>
                <Link to={createPageUrl("AdminBlockedTimes")} className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Clock className="w-4 h-4 mr-2" />
                    Bloquear Horários
                  </Button>
                </Link>
                <Link to={createPageUrl("AdminSettings")} className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Configurações
                  </Button>
                </Link>
              </div>
            </Card>

            {/* Subscription Banner */}
            {barbershop.subscription_plan === "free" && (
              <Card className="p-6 border-0 shadow-sm bg-gradient-to-br from-[#0A0A0B] to-[#1A1A1B] text-white">
                <h3 className="font-semibold mb-2">Upgrade para Pro</h3>
                <p className="text-sm text-gray-400 mb-4">
                  Desbloqueie recursos avançados e aumente suas vendas
                </p>
                <Link to={createPageUrl("AdminSubscription")}>
                  <Button className="w-full bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
                    Ver Planos
                  </Button>
                </Link>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}