import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Calendar,
  Clock,
  User,
  DollarSign,
  TrendingUp,
  Scissors,
  Settings,
  Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, parseISO, isToday, isFuture } from "date-fns";
import { ptBR } from "date-fns/locale";
import AppointmentCard from "@/components/ui/AppointmentCard";
import StatCard from "@/components/ui/StatCard";
import { goToLogin } from '@/lib/goToLogin';

export default function BarberDashboard() {
  const [user, setUser] = useState(null);
  const [barber, setBarber] = useState(null);
  const [barbershop, setBarbershop] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
      if (userError || !currentUser) {
        goToLogin();
        return;
      }
      setUser(currentUser);

      // Buscar perfil de barbeiro do usuário
      const { data: barbers, error: barberError } = await supabase
        .from('barbers')
        .select('*')
        .eq('email', currentUser.email);
      if (barberError) throw barberError;
      if (barbers && barbers.length > 0) {
        setBarber(barbers[0]);
        const { data: shop, error: shopError } = await supabase
          .from('barbershops')
          .select('*')
          .eq('id', barbers[0].barbershop_id)
          .single();
        if (shopError) throw shopError;
        setBarbershop(shop);
      }
    } catch (error) {
      console.error('Erro ao carregar dados do barbeiro:', error);
      toast.error('Erro ao carregar dados');
      goToLogin();
    }
  }; 

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ["barberAppointments", barber?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          service:services(id, name, price),
          barber:barbers(id, name, commission_percentage),
          user:users(id, full_name, email)
        `)
        .eq('barber_id', barber.id)
        .order('start_time', { ascending: false });
      if (error) throw error;
      return (data || []).map(apt => ({
        ...apt,
        date: apt.start_time ? apt.start_time.split('T')[0] : apt.date,
        time: apt.start_time ? new Date(apt.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : apt.time,
        client_name: apt.user?.full_name || 'Cliente',
        service_price: apt.price || apt.service?.price || 0,
      }));
    },
    enabled: !!barber?.id,
  });

  const todayAppointments = appointments.filter(apt => 
    isToday(parseISO(apt.date)) && apt.status !== "cancelled"
  );

  const upcomingAppointments = appointments.filter(apt =>
    isFuture(parseISO(apt.date)) && apt.status !== "cancelled"
  );

  const completedAppointments = appointments.filter(apt => apt.status === "completed");

  const monthRevenue = completedAppointments
    .filter(apt => {
      const date = parseISO(apt.date);
      const now = new Date();
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    })
    .reduce((sum, apt) => sum + (apt.service_price || 0) * (barber?.commission_percentage || 50) / 100, 0);

  if (!user || !barber) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Meu Painel</h1>
              <p className="text-gray-500 mt-1">
                Bem-vindo, {barber.name}
              </p>
            </div>
            <div className="flex gap-3">
              <Link to={createPageUrl("BarberAvailability")}>
                <Button variant="outline">
                  <Clock className="w-4 h-4 mr-2" />
                  Minha Disponibilidade
                </Button>
              </Link>
              <Link to={createPageUrl("BarberServices")}>
                <Button className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
                  <Settings className="w-4 h-4 mr-2" />
                  Meus Serviços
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
            title="Atendimentos Hoje"
            value={todayAppointments.length}
            icon={Calendar}
          />
          <StatCard
            title="Faturamento Mês"
            value={`R$ ${monthRevenue.toFixed(2)}`}
            icon={DollarSign}
          />
          <StatCard
            title="Total Atendimentos"
            value={barber.total_appointments || 0}
            icon={TrendingUp}
          />
          <StatCard
            title="Avaliação"
            value={barber.rating?.toFixed(1) || "N/A"}
            icon={Scissors}
          />
        </div>

        {/* Appointments Tabs */}
        <Tabs defaultValue="today" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="today">
              Hoje ({todayAppointments.length})
            </TabsTrigger>
            <TabsTrigger value="upcoming">
              Próximos ({upcomingAppointments.length})
            </TabsTrigger>
            <TabsTrigger value="history">
              Histórico
            </TabsTrigger>
          </TabsList>

          <TabsContent value="today">
            <div className="space-y-4">
              {todayAppointments.length > 0 ? (
                todayAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    barber={barber}
                    isAdmin={false}
                  />
                ))
              ) : (
                <Card className="p-12 text-center">
                  <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-500">Nenhum atendimento agendado para hoje</p>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="upcoming">
            <div className="space-y-4">
              {upcomingAppointments.length > 0 ? (
                upcomingAppointments.slice(0, 10).map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    barber={barber}
                    isAdmin={false}
                  />
                ))
              ) : (
                <Card className="p-12 text-center">
                  <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-500">Nenhum atendimento futuro agendado</p>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="history">
            <div className="space-y-4">
              {completedAppointments.length > 0 ? (
                completedAppointments.slice(0, 20).map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    barber={barber}
                    isAdmin={false}
                    showActions={false}
                  />
                ))
              ) : (
                <Card className="p-12 text-center">
                  <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-500">Nenhum histórico de atendimentos</p>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}