import React, { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { InvokeLLM } from "@/api/integrations";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Sparkles, 
  Loader2, 
  Clock, 
  TrendingUp,
  Calendar,
  Zap
} from "lucide-react";
import { toast } from "sonner";
import { format, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function SmartBooking({ 
  barbershopId, 
  serviceId, 
  serviceDuration,
  onSelectSlot 
}) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [suggestions, setSuggestions] = useState(null);

  const findBestSlots = async () => {
    setIsAnalyzing(true);
    const loadingToast = toast.loading("🤖 IA encontrando melhores horários...");

    try {
      // Buscar agendamentos dos próximos 7 dias
      const next7Days = Array.from({ length: 7 }, (_, i) => 
        format(addDays(new Date(), i), "yyyy-MM-dd")
      );

      const { data: appointments = [], error: aptError } = await supabase
        .from('appointments')
        .select('*')
        .eq('barbershop_id', barbershopId)
        .in('status', ['confirmed', 'pending']);
      if (aptError) throw aptError;

      const { data: barbers = [], error: barbersError } = await supabase
        .from('barbers')
        .select('*')
        .eq('barbershop_id', barbershopId)
        .eq('is_active', true);
      if (barbersError) throw barbersError;

      // Agrupar agendamentos por dia
      const appointmentsByDay = {};
      appointments.forEach(apt => {
        if (!appointmentsByDay[apt.date]) {
          appointmentsByDay[apt.date] = [];
        }
        appointmentsByDay[apt.date].push(apt);
      });

      const response = await InvokeLLM({
        prompt: `Analise os horários disponíveis e sugira os 5 MELHORES slots para agendamento:

CONTEXTO:
- Duração do serviço: ${serviceDuration} minutos
- Barbeiros disponíveis: ${barbers.length}
- Próximos 7 dias

AGENDAMENTOS EXISTENTES:
${JSON.stringify(appointmentsByDay, null, 2)}

CRITÉRIOS PARA "MELHOR HORÁRIO":
1. Evitar horários de pico (muito cheios)
2. Preferir horários com barbeiros disponíveis
3. Considerar horários populares (meio da manhã, final da tarde)
4. Balancear entre conveniência e disponibilidade

Retorne exatamente 5 sugestões no formato JSON:
{
  "suggestions": [
    {
      "date": "YYYY-MM-DD",
      "time": "HH:MM",
      "barber_name": "Nome do barbeiro",
      "reason": "Por que é uma boa escolha (máximo 80 caracteres)",
      "score": 1-10
    }
  ]
}

IMPORTANTE: Retorne apenas JSON válido, sem markdown ou explicações.`,
        response_json_schema: {
          type: "object",
          properties: {
            suggestions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  date: { type: "string" },
                  time: { type: "string" },
                  barber_name: { type: "string" },
                  reason: { type: "string" },
                  score: { type: "number" }
                }
              }
            }
          }
        }
      });

      setSuggestions(response.suggestions || []);
      toast.success("✅ Horários sugeridos!", { id: loadingToast });
    } catch (error) {
      console.error(error);
      toast.error("Erro ao buscar horários", { id: loadingToast });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <Card className="p-4 sm:p-6 border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <div>
          <h3 className="font-semibold text-lg">Agendamento Inteligente</h3>
          <p className="text-sm text-gray-600">IA encontra os melhores horários para você</p>
        </div>
      </div>

      {!suggestions ? (
        <Button
          onClick={findBestSlots}
          disabled={isAnalyzing}
          className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              Analisando horários...
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 mr-2" />
              Encontrar Melhor Horário
            </>
          )}
        </Button>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-medium text-gray-700 mb-3">
            Top 5 horários recomendados:
          </p>
          {suggestions.slice(0, 5).map((suggestion, idx) => (
            <Card 
              key={idx}
              className="p-4 hover:shadow-md transition-shadow cursor-pointer border-2 hover:border-purple-300"
              onClick={() => onSelectSlot(suggestion.date, suggestion.time, suggestion.barber_name)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge className="bg-purple-100 text-purple-800">
                      #{idx + 1}
                    </Badge>
                    <div className="flex items-center gap-1 text-sm">
                      <TrendingUp className="w-3 h-3 text-green-600" />
                      <span className="font-medium">{suggestion.score}/10</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                    <Calendar className="w-4 h-4" />
                    {format(new Date(suggestion.date), "EEEE, d 'de' MMMM", { locale: ptBR })}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                    <Clock className="w-4 h-4" />
                    {suggestion.time} - {suggestion.barber_name}
                  </div>
                  <p className="text-xs text-gray-500 italic">
                    {suggestion.reason}
                  </p>
                </div>
                <Button size="sm" variant="outline">
                  Selecionar
                </Button>
              </div>
            </Card>
          ))}

          <Button
            variant="outline"
            onClick={() => setSuggestions(null)}
            className="w-full mt-4"
          >
            Buscar novamente
          </Button>
        </div>
      )}
    </Card>
  );
}