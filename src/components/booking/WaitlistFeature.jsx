import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Bell, 
  Loader2, 
  Calendar,
  Clock,
  User,
  Check
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function WaitlistFeature({ 
  barbershopId, 
  userId,
  serviceId,
  serviceName,
  preferredDate,
  preferredTime 
}) {
  const [isJoining, setIsJoining] = useState(false);
  const queryClient = useQueryClient();

  const joinWaitlist = async () => {
    setIsJoining(true);
    
    try {
      await base44.entities.Appointment.create({
        barbershop_id: barbershopId,
        client_id: userId,
        service_id: serviceId,
        service_name: serviceName,
        date: preferredDate,
        time: preferredTime,
        status: "waitlist",
        notes: "Lista de espera - aguardando vaga"
      });

      toast.success("✅ Você entrou na lista de espera! Notificaremos quando houver vaga.");
      queryClient.invalidateQueries(["appointments"]);
    } catch (error) {
      toast.error("Erro ao entrar na lista de espera");
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <Card className="p-4 sm:p-6 border-2 border-orange-200 bg-gradient-to-br from-orange-50 to-yellow-50">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-yellow-500 flex items-center justify-center">
          <Bell className="w-6 h-6 text-white" />
        </div>
        <div>
          <h3 className="font-semibold text-lg">Lista de Espera Inteligente</h3>
          <p className="text-sm text-gray-600">Seja notificado quando houver vaga</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="bg-white rounded-lg p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="w-4 h-4 text-gray-500" />
            <span className="font-medium">Data desejada:</span>
            <span className="text-gray-600">
              {format(new Date(preferredDate), "dd/MM/yyyy", { locale: ptBR })}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-gray-500" />
            <span className="font-medium">Horário desejado:</span>
            <span className="text-gray-600">{preferredTime}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <User className="w-4 h-4 text-gray-500" />
            <span className="font-medium">Serviço:</span>
            <span className="text-gray-600">{serviceName}</span>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm">
          <div className="flex items-start gap-2">
            <Check className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-blue-900">
              <p className="font-medium">Como funciona:</p>
              <ul className="mt-1 space-y-1 text-xs text-blue-700">
                <li>• Monitora cancelamentos e reagendamentos</li>
                <li>• Notifica você por email/WhatsApp quando vagar</li>
                <li>• Você tem 30 minutos para confirmar a vaga</li>
              </ul>
            </div>
          </div>
        </div>

        <Button
          onClick={joinWaitlist}
          disabled={isJoining}
          className="w-full bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600"
        >
          {isJoining ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              Entrando...
            </>
          ) : (
            <>
              <Bell className="w-4 h-4 mr-2" />
              Entrar na Lista de Espera
            </>
          )}
        </Button>
      </div>
    </Card>
  );
}