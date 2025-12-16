import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  Brain, 
  TrendingUp, 
  AlertTriangle, 
  Calendar,
  Clock,
  Users,
  Loader2,
  Sparkles,
  BarChart3,
  Target,
  Award
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { format, subDays, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function AdminBarberInsights() {
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scheduleInsights, setScheduleInsights] = useState(null);
  const [performanceReports, setPerformanceReports] = useState(null);
  const [conflictAlerts, setConflictAlerts] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);

      const shops = await base44.entities.Barbershop.filter({ owner_id: currentUser.id });
      if (shops.length > 0) {
        setBarbershop(shops[0]);
      }
    } catch (error) {
      base44.auth.redirectToLogin();
    }
  };

  const { data: barbers = [] } = useQuery({
    queryKey: ["barbers", barbershop?.id],
    queryFn: () => base44.entities.Barber.filter({ barbershop_id: barbershop.id, is_active: true }),
    enabled: !!barbershop,
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments", barbershop?.id],
    queryFn: async () => {
      const thirtyDaysAgo = format(subDays(new Date(), 30), "yyyy-MM-dd");
      return base44.entities.Appointment.filter({
        barbershop_id: barbershop.id,
        status: ["completed", "confirmed"]
      });
    },
    enabled: !!barbershop,
  });

  const analyzeSchedules = async () => {
    if (barbers.length === 0 || appointments.length === 0) {
      toast.error("Dados insuficientes para análise");
      return;
    }

    setIsAnalyzing(true);
    const loadingToast = toast.loading("🤖 IA analisando padrões de agendamento...");

    try {
      const barberData = barbers.map(barber => {
        const barberAppointments = appointments.filter(a => a.barber_id === barber.id);
        return {
          name: barber.name,
          total_appointments: barberAppointments.length,
          working_hours: barber.working_hours,
          appointments_by_day: barberAppointments.reduce((acc, apt) => {
            const day = new Date(apt.date).getDay();
            acc[day] = (acc[day] || 0) + 1;
            return acc;
          }, {}),
          appointments_by_hour: barberAppointments.reduce((acc, apt) => {
            const hour = parseInt(apt.time.split(':')[0]);
            acc[hour] = (acc[hour] || 0) + 1;
            return acc;
          }, {})
        };
      });

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Analise os dados de agendamento e sugira horários otimizados para cada barbeiro:

${JSON.stringify(barberData, null, 2)}

Para cada barbeiro, forneça:
1. Dias/horários com maior demanda
2. Sugestão de horário de trabalho otimizado
3. Previsão de aumento de receita com a otimização

Retorne em formato estruturado e prático.`,
      });

      setScheduleInsights(response);
      toast.success("✅ Análise concluída!", { id: loadingToast });
    } catch (error) {
      toast.error("Erro ao analisar dados", { id: loadingToast });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generatePerformanceReports = async () => {
    if (barbers.length === 0 || appointments.length === 0) {
      toast.error("Dados insuficientes para análise");
      return;
    }

    setIsAnalyzing(true);
    const loadingToast = toast.loading("🤖 IA gerando relatórios de desempenho...");

    try {
      const barberStats = barbers.map(barber => {
        const barberAppointments = appointments.filter(a => a.barber_id === barber.id);
        const completedAppts = barberAppointments.filter(a => a.status === "completed");
        const totalRevenue = completedAppts.reduce((sum, a) => sum + (a.service_price || 0), 0);
        
        return {
          name: barber.name,
          total_appointments: barberAppointments.length,
          completed_appointments: completedAppts.length,
          completion_rate: completedAppts.length / barberAppointments.length * 100,
          total_revenue: totalRevenue,
          avg_rating: barber.rating || 0,
          specialties: barber.specialties || []
        };
      });

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Analise o desempenho de cada barbeiro e gere um relatório detalhado:

${JSON.stringify(barberStats, null, 2)}

Para cada barbeiro, identifique:
1. Pontos fortes (o que está indo bem)
2. Áreas de melhoria (onde pode melhorar)
3. Recomendações específicas de ação
4. Comparação com a média da equipe

Seja específico e construtivo.`,
      });

      setPerformanceReports(response);
      toast.success("✅ Relatórios gerados!", { id: loadingToast });
    } catch (error) {
      toast.error("Erro ao gerar relatórios", { id: loadingToast });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const identifyConflicts = async () => {
    if (barbers.length === 0) {
      toast.error("Dados insuficientes para análise");
      return;
    }

    setIsAnalyzing(true);
    const loadingToast = toast.loading("🤖 IA identificando conflitos e subutilização...");

    try {
      const today = new Date();
      const next7Days = Array.from({ length: 7 }, (_, i) => 
        format(addDays(today, i), "yyyy-MM-dd")
      );

      const upcomingAppointments = await base44.entities.Appointment.filter({
        barbershop_id: barbershop.id,
        status: ["pending", "confirmed"]
      });

      const barberSchedules = barbers.map(barber => {
        const barberAppts = upcomingAppointments.filter(a => a.barber_id === barber.id);
        const appointmentsByDay = {};
        
        barberAppts.forEach(apt => {
          if (!appointmentsByDay[apt.date]) {
            appointmentsByDay[apt.date] = [];
          }
          appointmentsByDay[apt.date].push({
            time: apt.time,
            end_time: apt.end_time,
            duration: apt.service_duration
          });
        });

        return {
          name: barber.name,
          working_hours: barber.working_hours,
          upcoming_appointments: barberAppts.length,
          appointments_by_day: appointmentsByDay,
          total_hours_booked: barberAppts.reduce((sum, a) => sum + (a.service_duration || 0), 0) / 60
        };
      });

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Analise os horários dos barbeiros e identifique problemas:

${JSON.stringify(barberSchedules, null, 2)}

Identifique:
1. CONFLITOS: Horários sobrepostos ou muito próximos
2. SUBUTILIZAÇÃO: Barbeiros com poucos agendamentos
3. SOBRECARGA: Barbeiros com agenda muito cheia
4. RECOMENDAÇÕES: Ações para otimizar a agenda

Seja específico e prático nas recomendações.`,
      });

      setConflictAlerts(response);
      toast.success("✅ Análise concluída!", { id: loadingToast });
    } catch (error) {
      toast.error("Erro ao identificar conflitos", { id: loadingToast });
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!barbershop) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0B]">
                Insights de IA
              </h1>
              <p className="text-gray-500 text-sm sm:text-base">
                Análise inteligente para otimizar sua equipe
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{barbers.length}</p>
                <p className="text-sm text-gray-500">Barbeiros Ativos</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{appointments.length}</p>
                <p className="text-sm text-gray-500">Agendamentos (30d)</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {barbers.length > 0 ? Math.round(appointments.length / barbers.length) : 0}
                </p>
                <p className="text-sm text-gray-500">Média por Barbeiro</p>
              </div>
            </div>
          </Card>
        </div>

        {/* AI Actions */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 border-0 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Otimizar Horários</h3>
                <Badge className="mt-1 bg-blue-100 text-blue-800 text-xs">IA Preditiva</Badge>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Analisa padrões históricos e sugere os melhores horários de trabalho para cada barbeiro
            </p>
            <Button
              onClick={analyzeSchedules}
              disabled={isAnalyzing}
              className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Analisando...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Analisar Horários
                </>
              )}
            </Button>
          </Card>

          <Card className="p-6 border-0 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <Award className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Relatórios de Desempenho</h3>
                <Badge className="mt-1 bg-purple-100 text-purple-800 text-xs">IA Analítica</Badge>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Gera análise detalhada de performance com pontos fortes e áreas de melhoria
            </p>
            <Button
              onClick={generatePerformanceReports}
              disabled={isAnalyzing}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Gerando...
                </>
              ) : (
                <>
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Gerar Relatórios
                </>
              )}
            </Button>
          </Card>

          <Card className="p-6 border-0 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Detectar Conflitos</h3>
                <Badge className="mt-1 bg-orange-100 text-orange-800 text-xs">IA Preditiva</Badge>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Identifica conflitos de horário e subutilização proativamente
            </p>
            <Button
              onClick={identifyConflicts}
              disabled={isAnalyzing}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Detectando...
                </>
              ) : (
                <>
                  <Target className="w-4 h-4 mr-2" />
                  Detectar Problemas
                </>
              )}
            </Button>
          </Card>
        </div>

        {/* Results */}
        {scheduleInsights && (
          <Card className="p-6 border-0 shadow-sm mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-blue-600" />
              <h2 className="text-xl font-bold">Sugestões de Horários Otimizados</h2>
            </div>
            <div className="prose max-w-none">
              <div className="bg-blue-50 rounded-lg p-4 whitespace-pre-wrap text-sm">
                {scheduleInsights}
              </div>
            </div>
          </Card>
        )}

        {performanceReports && (
          <Card className="p-6 border-0 shadow-sm mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Award className="w-5 h-5 text-purple-600" />
              <h2 className="text-xl font-bold">Relatórios de Desempenho</h2>
            </div>
            <div className="prose max-w-none">
              <div className="bg-purple-50 rounded-lg p-4 whitespace-pre-wrap text-sm">
                {performanceReports}
              </div>
            </div>
          </Card>
        )}

        {conflictAlerts && (
          <Card className="p-6 border-0 shadow-sm mb-6">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
              <h2 className="text-xl font-bold">Alertas e Conflitos</h2>
            </div>
            <div className="prose max-w-none">
              <div className="bg-orange-50 rounded-lg p-4 whitespace-pre-wrap text-sm">
                {conflictAlerts}
              </div>
            </div>
          </Card>
        )}

        {!scheduleInsights && !performanceReports && !conflictAlerts && (
          <Card className="p-12 border-0 shadow-sm text-center">
            <Brain className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600 mb-2">
              Nenhuma análise gerada ainda
            </h3>
            <p className="text-gray-500">
              Clique em um dos botões acima para começar a análise com IA
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}