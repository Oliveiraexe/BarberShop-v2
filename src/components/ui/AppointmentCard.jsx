import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  Scissors,
  X,
  CheckCircle,
  AlertCircle,
  MoreVertical
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format, parseISO, isAfter } from "date-fns";
import { ptBR } from "date-fns/locale";

const statusConfig = {
  pending: { label: "Pendente", color: "bg-yellow-100 text-yellow-800", icon: Clock },
  confirmed: { label: "Confirmado", color: "bg-blue-100 text-blue-800", icon: CheckCircle },
  completed: { label: "Concluído", color: "bg-green-100 text-green-800", icon: CheckCircle },
  cancelled: { label: "Cancelado", color: "bg-red-100 text-red-800", icon: X },
  no_show: { label: "Não compareceu", color: "bg-gray-100 text-gray-800", icon: AlertCircle },
};

export default function AppointmentCard({ 
  appointment, 
  barbershop,
  barber,
  showActions = true,
  onCancel,
  onReschedule,
  onConfirm,
  onComplete,
  isAdmin = false
}) {
  const status = statusConfig[appointment.status] || statusConfig.pending;
  const StatusIcon = status.icon;
  const appointmentDate = parseISO(appointment.date);
  const canModify = appointment.status === "pending" || appointment.status === "confirmed";
  const isFuture = isAfter(appointmentDate, new Date());

  return (
    <Card className="overflow-hidden border-0 shadow-sm hover:shadow-md transition-shadow">
      <div className="p-4 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4 flex-1">
            {/* Service Icon */}
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0A0A0B] to-[#1A1A1B] flex items-center justify-center flex-shrink-0">
              <Scissors className="w-6 h-6 text-[#C9A227]" />
            </div>
            
            <div className="flex-1 min-w-0">
              {/* Service & Price */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-[#0A0A0B]">
                    {appointment.service_name}
                  </h3>
                  <Badge className={`${status.color} border-0 mt-1`}>
                    <StatusIcon className="w-3 h-3 mr-1" />
                    {status.label}
                  </Badge>
                </div>
                <p className="text-lg font-bold text-[#C9A227]">
                  R$ {appointment.service_price?.toFixed(2)}
                </p>
              </div>
              
              {/* Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span>{format(appointmentDate, "EEEE, d 'de' MMMM", { locale: ptBR })}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-gray-400" />
                  <span>{appointment.time} - {appointment.end_time} ({appointment.service_duration}min)</span>
                </div>
                {barbershop && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <span className="truncate">{barbershop.name}</span>
                  </div>
                )}
                {barber && (
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span>{barber.name}</span>
                  </div>
                )}
                {isAdmin && appointment.client_name && (
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span>Cliente: {appointment.client_name}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Actions */}
          {showActions && canModify && isFuture && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="flex-shrink-0">
                  <MoreVertical className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {isAdmin && appointment.status === "pending" && onConfirm && (
                  <DropdownMenuItem onClick={() => onConfirm(appointment)}>
                    <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                    Confirmar
                  </DropdownMenuItem>
                )}
                {isAdmin && appointment.status === "confirmed" && onComplete && (
                  <DropdownMenuItem onClick={() => onComplete(appointment)}>
                    <CheckCircle className="w-4 h-4 mr-2 text-blue-600" />
                    Marcar como Concluído
                  </DropdownMenuItem>
                )}
                {onReschedule && (
                  <DropdownMenuItem onClick={() => onReschedule(appointment)}>
                    <Calendar className="w-4 h-4 mr-2" />
                    Reagendar
                  </DropdownMenuItem>
                )}
                {onCancel && (
                  <DropdownMenuItem 
                    onClick={() => onCancel(appointment)}
                    className="text-red-600"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancelar
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </Card>
  );
}