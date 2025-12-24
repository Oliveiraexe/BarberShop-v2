import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  TrendingUp,
  DollarSign,
  Calendar,
  Users,
  Scissors,
  Download,
  Loader2,
  BarChart3,
  PieChart,
  User
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { format, subDays, startOfDay, endOfDay, isWithinInterval, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function AdminReports() {
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [period, setPeriod] = useState("month");
  const [dateRange, setDateRange] = useState({
    start: subDays(new Date(), 30),
    end: new Date()
  });

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    // Update date range based on period
    const end = new Date();
    let start;
    switch (period) {
      case "today":
        start = startOfDay(new Date());
        break;
      case "week":
        start = subDays(end, 7);
        break;
      case "month":
        start = subDays(end, 30);
        break;
      case "year":
        start = subDays(end, 365);
        break;
      default:
        start = subDays(end, 30);
    }
    setDateRange({ start, end });
  }, [period]);

  const loadUser = async () => {
    try {
      const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
      if (userError || !currentUser) {
        window.location.href = '/login';
        return;
      }
      setUser(currentUser);

      const { data: shops, error: shopsError } = await supabase
        .from('barbershops')
        .select('*')
        .eq('owner_id', currentUser.id);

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
    queryKey: ["reportAppointments", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          service:services(id, name, price),
          barber:barbers(id, name),
          user:users(id, full_name, email)
        `)
        .eq('barbershop_id', barbershop.id)
        .order('start_time', { ascending: false });

      if (error) throw error;

      return (data || []).map(apt => ({
        ...apt,
        date: apt.start_time ? apt.start_time.split('T')[0] : apt.date,
        time: apt.start_time ? new Date(apt.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : apt.time,
        client_name: apt.user?.full_name || 'Cliente',
        client_email: apt.user?.email || '',
        service_name: apt.service?.name || 'Serviço',
        service_price: apt.price || apt.service?.price || 0,
        client_id: apt.user?.id || apt.user_id,
      }));
    },
    enabled: !!barbershop?.id,
  });

  const { data: services = [] } = useQuery({
    queryKey: ["services", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  const { data: barbers = [] } = useQuery({
    queryKey: ["barbers", barbershop?.id],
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

  // Filter appointments by date range
  const filteredAppointments = appointments.filter(apt => {
    const aptDate = parseISO(apt.date);
    return isWithinInterval(aptDate, { start: dateRange.start, end: dateRange.end });
  });

  const completedAppointments = filteredAppointments.filter(apt => apt.status === "completed");

  // Calculate metrics
  const totalRevenue = completedAppointments.reduce((sum, apt) => sum + (apt.service_price || 0), 0);
  const totalAppointments = filteredAppointments.length;
  const completedCount = completedAppointments.length;
  const cancelledCount = filteredAppointments.filter(apt => apt.status === "cancelled").length;
  const completionRate = totalAppointments > 0 ? (completedCount / totalAppointments) * 100 : 0;

  // Service statistics
  const serviceStats = services.map(service => {
    const serviceAppointments = completedAppointments.filter(apt => apt.service_id === service.id);
    return {
      ...service,
      count: serviceAppointments.length,
      revenue: serviceAppointments.reduce((sum, apt) => sum + (apt.service_price || 0), 0)
    };
  }).sort((a, b) => b.count - a.count);

  // Barber statistics
  const barberStats = barbers.map(barber => {
    const barberAppointments = completedAppointments.filter(apt => apt.barber_id === barber.id);
    return {
      ...barber,
      count: barberAppointments.length,
      revenue: barberAppointments.reduce((sum, apt) => sum + (apt.service_price || 0), 0)
    };
  }).sort((a, b) => b.revenue - a.revenue);

  // Recurring clients
  const clientAppointments = {};
  completedAppointments.forEach(apt => {
    if (apt.client_id) {
      clientAppointments[apt.client_id] = (clientAppointments[apt.client_id] || 0) + 1;
    }
  });
  const recurringClients = Object.values(clientAppointments).filter(count => count > 1).length;

  // Export data
  const exportData = () => {
    const csv = [
      ["Relatório de Vendas", barbershop.name],
      ["Período", `${format(dateRange.start, "dd/MM/yyyy")} - ${format(dateRange.end, "dd/MM/yyyy")}`],
      [""],
      ["Resumo"],
      ["Receita Total", `R$ ${totalRevenue.toFixed(2)}`],
      ["Total de Agendamentos", totalAppointments],
      ["Concluídos", completedCount],
      ["Cancelados", cancelledCount],
      ["Taxa de Conclusão", `${completionRate.toFixed(1)}%`],
      [""],
      ["Serviços Mais Populares"],
      ["Serviço", "Quantidade", "Receita"],
      ...serviceStats.map(s => [s.name, s.count, `R$ ${s.revenue.toFixed(2)}`]),
      [""],
      ["Desempenho por Barbeiro"],
      ["Barbeiro", "Atendimentos", "Faturamento"],
      ...barberStats.map(b => [b.name, b.count, `R$ ${b.revenue.toFixed(2)}`])
    ];

    const csvContent = csv.map(row => row.join(";")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio-${format(new Date(), "yyyy-MM-dd")}.csv`;
    link.click();
    toast.success("Relatório exportado!");
  };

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
          <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Nenhuma Barbearia Encontrada</h2>
          <p className="text-gray-500 mb-6">Você precisa ter uma barbearia cadastrada.</p>
          <Link to={createPageUrl("CreateBarbershop")}>
            <Button className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Relatórios e Análises</h1>
              <p className="text-gray-500 mt-1">Métricas e estatísticas do seu negócio</p>
            </div>
            <div className="flex items-center gap-3">
              <Select value={period} onValueChange={setPeriod}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Hoje</SelectItem>
                  <SelectItem value="week">7 Dias</SelectItem>
                  <SelectItem value="month">30 Dias</SelectItem>
                  <SelectItem value="year">1 Ano</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={exportData} variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Exportar
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Key Metrics */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Receita Total</p>
                <p className="text-2xl font-bold">R$ {totalRevenue.toFixed(2)}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Agendamentos</p>
                <p className="text-2xl font-bold">{totalAppointments}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#C9A227]/20 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-[#C9A227]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Taxa de Conclusão</p>
                <p className="text-2xl font-bold">{completionRate.toFixed(1)}%</p>
              </div>
            </div>
          </Card>

          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Clientes Recorrentes</p>
                <p className="text-2xl font-bold">{recurringClients}</p>
              </div>
            </div>
          </Card>
        </div>

        <Tabs defaultValue="services" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="services">
              <Scissors className="w-4 h-4 mr-2" />
              Serviços
            </TabsTrigger>
            <TabsTrigger value="barbers">
              <User className="w-4 h-4 mr-2" />
              Barbeiros
            </TabsTrigger>
            <TabsTrigger value="overview">
              <BarChart3 className="w-4 h-4 mr-2" />
              Visão Geral
            </TabsTrigger>
          </TabsList>

          {/* Services Report */}
          <TabsContent value="services">
            <Card className="border-0 shadow-sm overflow-hidden">
              <div className="p-6 border-b">
                <h3 className="font-semibold flex items-center gap-2">
                  <PieChart className="w-5 h-5 text-[#C9A227]" />
                  Serviços Mais Populares
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Serviço</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantidade</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Receita</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">% do Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {serviceStats.map((service) => (
                      <tr key={service.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0A0A0B] to-[#1A1A1B] flex items-center justify-center text-sm">
                              {service.icon || "✂️"}
                            </div>
                            <span className="font-medium">{service.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-600">{service.count}</td>
                        <td className="px-6 py-4 font-semibold text-[#C9A227]">
                          R$ {service.revenue.toFixed(2)}
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant="secondary">
                            {totalRevenue > 0 ? ((service.revenue / totalRevenue) * 100).toFixed(1) : 0}%
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* Barbers Report */}
          <TabsContent value="barbers">
            <Card className="border-0 shadow-sm overflow-hidden">
              <div className="p-6 border-b">
                <h3 className="font-semibold flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-[#C9A227]" />
                  Desempenho por Barbeiro
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Barbeiro</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Atendimentos</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Faturamento</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Média</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {barberStats.map((barber) => (
                      <tr key={barber.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center text-white font-semibold">
                              {barber.name?.charAt(0)}
                            </div>
                            <span className="font-medium">{barber.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-600">{barber.count}</td>
                        <td className="px-6 py-4 font-semibold text-[#C9A227]">
                          R$ {barber.revenue.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          R$ {barber.count > 0 ? (barber.revenue / barber.count).toFixed(2) : "0.00"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* Overview */}
          <TabsContent value="overview">
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="p-6 border-0 shadow-sm">
                <h3 className="font-semibold mb-4">Status dos Agendamentos</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Concluídos</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-green-500 rounded-full"
                          style={{ width: `${(completedCount / totalAppointments) * 100}%` }}
                        />
                      </div>
                      <span className="font-semibold">{completedCount}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Cancelados</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-red-500 rounded-full"
                          style={{ width: `${(cancelledCount / totalAppointments) * 100}%` }}
                        />
                      </div>
                      <span className="font-semibold">{cancelledCount}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Outros</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-yellow-500 rounded-full"
                          style={{ width: `${((totalAppointments - completedCount - cancelledCount) / totalAppointments) * 100}%` }}
                        />
                      </div>
                      <span className="font-semibold">{totalAppointments - completedCount - cancelledCount}</span>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6 border-0 shadow-sm">
                <h3 className="font-semibold mb-4">Métricas Adicionais</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Ticket Médio</span>
                    <span className="text-xl font-bold text-[#C9A227]">
                      R$ {completedCount > 0 ? (totalRevenue / completedCount).toFixed(2) : "0.00"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Clientes Únicos</span>
                    <span className="text-xl font-bold text-[#C9A227]">
                      {Object.keys(clientAppointments).length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Taxa de Cancelamento</span>
                    <span className="text-xl font-bold text-red-600">
                      {totalAppointments > 0 ? ((cancelledCount / totalAppointments) * 100).toFixed(1) : 0}%
                    </span>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}