import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { InvokeLLM } from "@/api/integrations";
import { useQuery } from "@tanstack/react-query";
import { 
  User, 
  Calendar, 
  Scissors,
  TrendingUp,
  Sparkles,
  Loader2,
  Clock,
  Star,
  Gift,
  Bell
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function ClientProfile() {
  const urlParams = new URLSearchParams(window.location.search);
  const clientId = urlParams.get("id");
  const barbershopId = urlParams.get("barbershop");

  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiInsights, setAiInsights] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user: currentUser }, error } = await supabase.auth.getUser();
      if (error || !currentUser) {
        window.location.href = '/login';
        return;
      }
      setUser(currentUser);

      if (barbershopId) {
        const { data: shops, error: shopError } = await supabase.from('barbershops').select('*').eq('id', barbershopId).limit(1).single();
        if (!shopError && shops) {
          setBarbershop(shops);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      window.location.href = '/login';
    }
  };

  const { data: client } = useQuery({
    queryKey: ["client", clientId],
    queryFn: async () => {
      const { data, error } = await supabase.from('users').select('*').eq('id', clientId).limit(1).single();
      if (error) throw error;
      return data;
    },
    enabled: !!clientId,
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ["clientAppointments", clientId, barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase.from('appointments').select('*').eq('client_id', clientId).eq('barbershop_id', barbershopId).in('status', ['completed', 'confirmed', 'pending']).order('date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!clientId && !!barbershopId,
  });

  const { data: services = [] } = useQuery({
    queryKey: ["services", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase.from('services').select('*').eq('barbershop_id', barbershopId).order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershopId,
  });

  const generateAIInsights = async () => {
    setIsAnalyzing(true);
    const loadingToast = toast.loading("🤖 IA analisando perfil do cliente...");

    try {
      const completedAppts = appointments.filter(a => a.status === "completed");
      const serviceFrequency = {};
      completedAppts.forEach(apt => {
        serviceFrequency[apt.service_name] = (serviceFrequency[apt.service_name] || 0) + 1;
      });

      const totalSpent = completedAppts.reduce((sum, a) => sum + (a.service_price || 0), 0);
      const avgDaysBetween = completedAppts.length > 1 ? 30 : 0; // Simplified

      const response = await InvokeLLM({
        prompt: `Analise o perfil do cliente e gere insights acionáveis:

DADOS DO CLIENTE:
- Nome: ${client?.full_name || "Cliente"}
- Total de visitas: ${completedAppts.length}
- Gasto total: R$ ${totalSpent.toFixed(2)}
- Ticket médio: R$ ${completedAppts.length > 0 ? (totalSpent / completedAppts.length).toFixed(2) : 0}
- Serviços mais utilizados: ${JSON.stringify(serviceFrequency)}
- Frequência média: ${avgDaysBetween} dias entre visitas

SERVIÇOS DISPONÍVEIS:
${services.map(s => `- ${s.name}: R$ ${s.price}`).join('\n')}

Forneça:
1. PERFIL DO CLIENTE: Descreva o perfil e comportamento
2. SERVIÇOS RECOMENDADOS: Sugira 3 serviços complementares que ele ainda não usa frequentemente
3. UPSELL INTELIGENTE: Sugira upgrades ou pacotes personalizados
4. PROMOÇÃO PERSONALIZADA: Crie uma oferta específica para engajar
5. PREVISÃO: Preveja quando ele deve agendar próxima visita
6. NOTIFICAÇÃO SUGERIDA: Redija mensagem personalizada para enviar

Seja específico e prático!`,
      });

      setAiInsights(response);
      toast.success("✅ Análise concluída!", { id: loadingToast });
    } catch (error) {
      toast.error("Erro ao analisar cliente", { id: loadingToast });
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!client || !barbershop) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  const completedAppointments = appointments.filter(a => a.status === "completed");
  const totalSpent = completedAppointments.reduce((sum, a) => sum + (a.service_price || 0), 0);
  const favoriteServices = {};
  completedAppointments.forEach(apt => {
    favoriteServices[apt.service_name] = (favoriteServices[apt.service_name] || 0) + 1;
  });
  const topService = Object.entries(favoriteServices).sort((a, b) => b[1] - a[1])[0];

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center">
              <User className="w-8 h-8 text-[#0A0A0B]" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0B]">
                {client.full_name || "Cliente"}
              </h1>
              <p className="text-gray-500">{client.email}</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid sm:grid-cols-4 gap-4 mb-8">
          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{completedAppointments.length}</p>
                <p className="text-sm text-gray-500">Visitas</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">R$ {totalSpent.toFixed(0)}</p>
                <p className="text-sm text-gray-500">Total Gasto</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <Scissors className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-lg font-bold">{topService?.[0] || "-"}</p>
                <p className="text-sm text-gray-500">Favorito</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                <Clock className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {completedAppointments.length > 0 ? 
                    Math.round(totalSpent / completedAppointments.length) : 0}
                </p>
                <p className="text-sm text-gray-500">Ticket Médio</p>
              </div>
            </div>
          </Card>
        </div>

        {/* AI Analysis */}
        <Card className="p-6 border-0 shadow-sm mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Análise com IA</h2>
                <p className="text-sm text-gray-500">
                  Insights e recomendações personalizadas
                </p>
              </div>
            </div>
            <Button
              onClick={generateAIInsights}
              disabled={isAnalyzing}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Analisando...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Gerar Insights
                </>
              )}
            </Button>
          </div>

          {aiInsights && (
            <div className="prose max-w-none">
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4 whitespace-pre-wrap text-sm">
                {aiInsights}
              </div>
            </div>
          )}

          {!aiInsights && (
            <div className="text-center py-8 text-gray-500">
              Clique em "Gerar Insights" para análise detalhada com IA
            </div>
          )}
        </Card>

        {/* Appointment History */}
        <Card className="p-6 border-0 shadow-sm">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#C9A227]" />
            Histórico de Agendamentos
          </h2>
          <div className="space-y-3">
            {appointments.slice(0, 10).map((apt) => (
              <div key={apt.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Scissors className="w-5 h-5 text-[#C9A227]" />
                  <div>
                    <p className="font-semibold">{apt.service_name}</p>
                    <p className="text-sm text-gray-500">
                      {format(new Date(apt.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })} às {apt.time}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-[#C9A227]">R$ {apt.service_price?.toFixed(2)}</p>
                  <Badge className={
                    apt.status === "completed" ? "bg-green-100 text-green-800" :
                    apt.status === "confirmed" ? "bg-blue-100 text-blue-800" :
                    "bg-yellow-100 text-yellow-800"
                  }>
                    {apt.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}