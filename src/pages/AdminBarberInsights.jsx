import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient"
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
import { format, subDays, parseISO } from "date-fns";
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
      // Pega o usuário autenticado do Supabase
      const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
      
      if (userError || !currentUser) {
        window.location.href = '/login';
        return;
      }

      // Busca dados completos do usuário na tabela public.users
      const { data: userData, error: userDataError } = await supabase
        .from('users')
        .select('*')
        .eq('id', currentUser.id)
        .single();

      if (userDataError) throw userDataError;
      setUser(userData);

      // Busca as barbearias do usuário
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
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados');
      window.location.href = '/login';
    }
  };

  // Query para buscar barbeiros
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
    enabled: !!barbershop,
  });

  // Query para buscar agendamentos dos últimos 30 dias
  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments", barbershop?.id],
    queryFn: async () => {
      const thirtyDaysAgo = subDays(new Date(), 30);
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          service:services(
            id,
            name,
            price,
            duration_minutes
          ),
          barber:barbers(
            id,
            name
          ),
          user:users(
            id,
            full_name
          )
        `)
        .eq('barbershop_id', barbershop.id)
        .in('status', ['completed', 'confirmed'])
        .gte('start_time', thirtyDaysAgo.toISOString())
        .order('start_time', { ascending: false });

      if (error) throw error;
      return data || [];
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
            const day = parseISO(apt.start_time).getDay();
            acc[day] = (acc[day] || 0) + 1;
            return acc;
          }, {}),
          appointments_by_hour: barberAppointments.reduce((acc, apt) => {
            const hour = parseISO(apt.start_time).getHours();
            acc[hour] = (acc[hour] || 0) + 1;
            return acc;
          }, {})
        };
      });

      // Chama a API da Anthropic (Claude) para análise
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.REACT_APP_ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 2000,
          messages: [{
            role: "user",
            content: `Analise os dados de agendamento e sugira horários otimizados para cada barbeiro:

${JSON.stringify(barberData, null, 2)}

Para cada barbeiro, forneça:
1. Dias/horários com maior demanda
2. Sugestão de horário de trabalho otimizado
3. Previsão de aumento de receita com a otimização

Retorne em formato estruturado e prático.`
          }]
        })
      });

      const data = await response.json();
      const insights = data.content[0].text;

      setScheduleInsights(insights);
      toast.success("✅ Análise concluída!", { id: loadingToast });
    } catch (error) {
      console.error('Erro ao analisar:', error);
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
      const barberStats = await Promise.all(barbers.map(async (barber) => {
        const barberAppointments = appointments.filter(a => a.barber_id === barber.id);
        const completedAppts = barberAppointments.filter(a => a.status === "completed");
        
        // Calcula receita total
        const totalRevenue = completedAppts.reduce((sum, a) => {
          const price = a.price || a.service?.price || 0;
          return sum + Number(price);
        }, 0);
        
        // Busca avaliações do barbeiro
        const { data: reviews } = await supabase
          .from('reviews')
          .select('rating')
          .eq('barber_id', barber.id);

        const avgRating = reviews && reviews.length > 0
          ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          : 0;

        return {
          name: barber.name,
          total_appointments: barberAppointments.length,
          completed_appointments: completedAppts.length,
          completion_rate: barberAppointments.length > 0 
            ? (completedAppts.length / barberAppointments.length * 100).toFixed(1)
            : 0,
          total_revenue: totalRevenue.toFixed(2),
          avg_rating: avgRating.toFixed(1),
          specialties: barber.specialties || [],
          // Dados extras do schema
          total_appointments_all_time: barber.total_appointments || 0,
          total_revenue_all_time: barber.total_revenue || 0
        };
      }));

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.REACT_APP_ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 2000,
          messages: [{
            role: "user",
            content: `Analise o desempenho de cada barbeiro e gere um relatório detalhado:

${JSON.stringify(barberStats, null, 2)}

Para cada barbeiro, identifique:
1. Pontos fortes (o que está indo bem)
2. Áreas de melhoria (onde pode melhorar)
3. Recomendações específicas de ação
4. Comparação com a média da equipe

Seja específico e construtivo.`
          }]
        })
      });

      const data = await response.json();
      const report = data.content[0].text;

      setPerformanceReports(report);
      toast.success("✅ Relatórios gerados!", { id: loadingToast });
    } catch (error) {
      console.error('Erro ao gerar relatórios:', error);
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

      // Busca agendamentos futuros
      const { data: upcomingAppointments, error } = await supabase
        .from('appointments')
        .select(`
          *,
          service:services(
            name,
            duration_minutes
          ),
          barber:barbers(
            name
          )
        `)
        .eq('barbershop_id', barbershop.id)
        .in('status', ['pending', 'confirmed'])
        .gte('start_time', today.toISOString())
        .order('start_time');

      if (error) throw error;

      // Busca também tempos bloqueados
      const { data: blockedTimes } = await supabase
        .from('blocked_times')
        .select(`
          *,
          barber:barbers(name)
        `)
        .gte('start_time', today.toISOString());

      const barberSchedules = barbers.map(barber => {
        const barberAppts = (upcomingAppointments || []).filter(a => a.barber_id === barber.id);
        const barberBlocked = (blockedTimes || []).filter(b => b.barber_id === barber.id);
        
        const appointmentsByDay = {};
        
        barberAppts.forEach(apt => {
          const date = format(parseISO(apt.start_time), 'yyyy-MM-dd');
          if (!appointmentsByDay[date]) {
            appointmentsByDay[date] = [];
          }
          appointmentsByDay[date].push({
            start: format(parseISO(apt.start_time), 'HH:mm'),
            end: format(parseISO(apt.end_time), 'HH:mm'),
            duration: apt.service?.duration_minutes || 30
          });
        });

        const totalHoursBooked = barberAppts.reduce((sum, a) => {
          const duration = a.service?.duration_minutes || 30;
          return sum + duration;
        }, 0) / 60;

        return {
          name: barber.name,
          working_hours: barber.working_hours,
          upcoming_appointments: barberAppts.length,
          appointments_by_day: appointmentsByDay,
          blocked_times: barberBlocked.length,
          total_hours_booked: totalHoursBooked.toFixed(1)
        };
      });

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.REACT_APP_ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 2000,
          messages: [{
            role: "user",
            content: `Analise os horários dos barbeiros e identifique problemas:

${JSON.stringify(barberSchedules, null, 2)}

Identifique:
1. CONFLITOS: Horários sobrepostos ou muito próximos
2. SUBUTILIZAÇÃO: Barbeiros com poucos agendamentos
3. SOBRECARGA: Barbeiros com agenda muito cheia
4. RECOMENDAÇÕES: Ações para otimizar a agenda

Seja específico e prático nas recomendações.`
          }]
        })
      });

      const data = await response.json();
      const alerts = data.content[0].text;

      setConflictAlerts(alerts);
      toast.success("✅ Análise concluída!", { id: loadingToast });
    } catch (error) {
      console.error('Erro ao identificar conflitos:', error);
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