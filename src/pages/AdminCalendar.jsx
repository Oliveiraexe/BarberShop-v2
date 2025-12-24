import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Filter,
  CheckCircle,
  X,
  Clock,
  User,
  Loader2,
  Scissors
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { format, addDays, parseISO, startOfDay, endOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";

const statusColors = {
  pending: "bg-yellow-100 border-yellow-300",
  confirmed: "bg-blue-100 border-blue-300",
  completed: "bg-green-100 border-green-300",
  cancelled: "bg-red-100 border-red-300",
};

export default function AdminCalendar() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedBarber, setSelectedBarber] = useState("all");
  const [actionDialog, setActionDialog] = useState({ open: false, type: null, appointment: null });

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

  // Query para buscar agendamentos do dia
  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ["calendarAppointments", barbershop?.id, format(selectedDate, "yyyy-MM-dd")],
    queryFn: async () => {
      const startOfDayTime = startOfDay(selectedDate).toISOString();
      const endOfDayTime = endOfDay(selectedDate).toISOString();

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
        .gte('start_time', startOfDayTime)
        .lte('start_time', endOfDayTime)
        .order('start_time');

      if (error) throw error;
      
      // Adiciona campos extras para compatibilidade
      return (data || []).map(apt => ({
        ...apt,
        client_name: apt.user?.full_name || 'Cliente',
        client_email: apt.user?.email || '',
        service_name: apt.service?.name || 'Serviço',
        service_duration: apt.service?.duration_minutes || 30,
        service_price: apt.price || apt.service?.price || 0,
        time: format(parseISO(apt.start_time), 'HH:mm'),
      }));
    },
    enabled: !!barbershop?.id,
  });

  // Query para buscar barbeiros
  const { data: barbers = [] } = useQuery({
    queryKey: ["calendarBarbers", barbershop?.id],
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

  // Mutation para atualizar agendamento
  const updateMutation = useMutation({
    /** @param {{id: string|number, data: any}} param */
    mutationFn: async ({ id, data }) => {
      const { error } = await supabase
        .from('appointments')
        .update(data)
        .eq('id', id);

      if (error) throw error;

      // Se completando, conceder pontos de fidelidade
      if (data.status === "completed") {
        const appointment = appointments.find(a => a.id === id);
        if (appointment) {
          await awardLoyaltyPoints(appointment);
        }
      }

      return { id, data };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["calendarAppointments"] });
      toast.success("Agendamento atualizado!");
      setActionDialog({ open: false, type: null, appointment: null });
    },
    onError: (error) => {
      console.error('Erro ao atualizar agendamento:', error);
      toast.error("Erro ao atualizar agendamento");
    },
  });

  const awardLoyaltyPoints = async (appointment) => {
    try {
      // Verifica se há programa de fidelidade ativo
      const { data: programs, error: programError } = await supabase
        .from('loyalty_programs')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .limit(1);

      if (programError || !programs || programs.length === 0) return;

      const program = programs[0];
      const pointsPerService = program.points_per_service || 10;

      // Busca ou cria registro de fidelidade do cliente
      const { data: existingLoyalty, error: loyaltyError } = await supabase
        .from('customer_loyalty')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .eq('user_id', appointment.user_id)
        .limit(1);

      if (loyaltyError) throw loyaltyError;

      const isFirstAppointment = !existingLoyalty || existingLoyalty.length === 0;

      if (isFirstAppointment) {
        // Cria novo registro
        const { error: createError } = await supabase
          .from('customer_loyalty')
          .insert({
            user_id: appointment.user_id,
            barbershop_id: barbershop.id,
            points: pointsPerService
          });

        if (createError) throw createError;
      } else {
        // Atualiza pontos
        const current = existingLoyalty[0];
        const { error: updateError } = await supabase
          .from('customer_loyalty')
          .update({
            points: (current.points || 0) + pointsPerService
          })
          .eq('id', current.id);

        if (updateError) throw updateError;
      }

      // Registra transação de pontos
      const { error: transactionError } = await supabase
        .from('loyalty_transactions')
        .insert({
          user_id: appointment.user_id,
          points: pointsPerService,
          type: 'earned'
        });

      if (transactionError) throw transactionError;

      toast.success(`Cliente ganhou ${pointsPerService} pontos! 🎉`, { duration: 3000 });
    } catch (error) {
      console.error("Erro ao conceder pontos:", error);
      // Não bloqueia a conclusão do agendamento se houver erro nos pontos
    }
  };

  const handleAction = (type, appointment) => {
    setActionDialog({ open: true, type, appointment });
  };

  const confirmAction = () => {
    const { type, appointment } = actionDialog;
    let data = {};

    switch (type) {
      case "confirm":
        data = { status: "confirmed" };
        break;
      case "complete":
        data = { status: "completed" };
        break;
      case "cancel":
        data = { status: "cancelled" };
        break;
    }

    updateMutation.mutate({ id: appointment.id, data });
  };

  const filteredAppointments = appointments.filter(apt => 
    selectedBarber === "all" || apt.barber_id === selectedBarber
  );

  const getBarber = (id) => barbers.find(b => b.id === id);

  // Slots de horário (8h às 21h, intervalos de 30min)
  const timeSlots = [];
  for (let hour = 8; hour < 21; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      timeSlots.push(`${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`);
    }
  }

  const getAppointmentsForSlot = (time) => {
    return filteredAppointments.filter(apt => apt.time === time);
  };

  const dialogTitles = {
    confirm: "Confirmar Agendamento",
    complete: "Marcar como Concluído",
    cancel: "Cancelar Agendamento",
  };

  const dialogDescriptions = {
    confirm: "Deseja confirmar este agendamento?",
    complete: "Deseja marcar este agendamento como concluído? O cliente receberá pontos de fidelidade.",
    cancel: "Tem certeza que deseja cancelar este agendamento?",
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
          <CalendarIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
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
      <div className="bg-white border-b sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setSelectedDate(addDays(selectedDate, -1))}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="text-center">
                <h1 className="text-xl font-bold text-[#0A0A0B]">
                  {format(selectedDate, "EEEE", { locale: ptBR })}
                </h1>
                <p className="text-sm text-gray-500">
                  {format(selectedDate, "d 'de' MMMM 'de' yyyy", { locale: ptBR })}
                </p>
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setSelectedDate(addDays(selectedDate, 1))}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedDate(new Date())}
                className="text-[#C9A227]"
              >
                Hoje
              </Button>
            </div>

            <div className="flex items-center gap-3">
              <Select value={selectedBarber} onValueChange={setSelectedBarber}>
                <SelectTrigger className="w-48">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filtrar barbeiro" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os barbeiros</SelectItem>
                  {barbers.map((barber) => (
                    <SelectItem key={barber.id} value={barber.id}>
                      {barber.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Calendar Sidebar */}
          <div className="lg:col-span-1">
            <Card className="p-4 border-0 shadow-sm sticky top-40">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(date)}
                locale={ptBR}
                className="rounded-md"
              />

              {/* Legend */}
              <div className="mt-4 pt-4 border-t space-y-2">
                <p className="text-sm font-medium text-gray-700">Legenda</p>
                {[
                  { status: "pending", label: "Pendente" },
                  { status: "confirmed", label: "Confirmado" },
                  { status: "completed", label: "Concluído" },
                  { status: "cancelled", label: "Cancelado" },
                ].map((item) => (
                  <div key={item.status} className="flex items-center gap-2 text-sm">
                    <div className={`w-3 h-3 rounded-full border ${statusColors[item.status]}`} />
                    <span className="text-gray-600">{item.label}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Appointments List */}
          <div className="lg:col-span-3">
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-16 bg-gray-100 animate-pulse rounded" />
                ))}
              </div>
            ) : filteredAppointments.length === 0 ? (
              <Card className="p-12 text-center border-0 shadow-sm">
                <CalendarIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-600 mb-2">
                  Nenhum agendamento
                </h3>
                <p className="text-gray-500">
                  Não há agendamentos para esta data
                </p>
              </Card>
            ) : (
              <Card className="border-0 shadow-sm overflow-hidden">
                <div className="divide-y">
                  {timeSlots.map((time) => {
                    const slotAppointments = getAppointmentsForSlot(time);
                    
                    return (
                      <div key={time} className="flex">
                        <div className="w-20 flex-shrink-0 py-4 px-3 bg-gray-50 border-r text-sm font-medium text-gray-600">
                          {time}
                        </div>
                        <div className="flex-1 p-2 min-h-[60px]">
                          {slotAppointments.length > 0 ? (
                            <div className="space-y-2">
                              {slotAppointments.map((apt) => {
                                const barber = getBarber(apt.barber_id);
                                return (
                                  <div
                                    key={apt.id}
                                    className={`p-3 rounded-lg border ${statusColors[apt.status]} cursor-pointer hover:shadow-sm transition-shadow`}
                                  >
                                    <div className="flex items-start justify-between">
                                      <div>
                                        <p className="font-medium text-sm">{apt.client_name}</p>
                                        <p className="text-xs text-gray-600">{apt.service_name}</p>
                                        <div className="flex items-center gap-2 mt-1">
                                          <Badge variant="secondary" className="text-xs">
                                            <User className="w-3 h-3 mr-1" />
                                            {barber?.name || "Barbeiro"}
                                          </Badge>
                                          <Badge variant="secondary" className="text-xs">
                                            <Clock className="w-3 h-3 mr-1" />
                                            {apt.service_duration}min
                                          </Badge>
                                        </div>
                                      </div>
                                      <div className="flex gap-1">
                                        {apt.status === "pending" && (
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            className="h-7 w-7 text-green-600 hover:bg-green-100"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleAction("confirm", apt);
                                            }}
                                          >
                                            <CheckCircle className="w-4 h-4" />
                                          </Button>
                                        )}
                                        {apt.status === "confirmed" && (
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            className="h-7 w-7 text-blue-600 hover:bg-blue-100"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleAction("complete", apt);
                                            }}
                                          >
                                            <CheckCircle className="w-4 h-4" />
                                          </Button>
                                        )}
                                        {(apt.status === "pending" || apt.status === "confirmed") && (
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            className="h-7 w-7 text-red-600 hover:bg-red-100"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleAction("cancel", apt);
                                            }}
                                          >
                                            <X className="w-4 h-4" />
                                          </Button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Action Dialog */}
      <AlertDialog open={actionDialog.open} onOpenChange={(open) => !open && setActionDialog({ open: false, type: null, appointment: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{dialogTitles[actionDialog.type]}</AlertDialogTitle>
            <AlertDialogDescription>
              {dialogDescriptions[actionDialog.type]}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmAction}
              className={actionDialog.type === "cancel" ? "bg-red-600 hover:bg-red-700" : "bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"}
            >
              {updateMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
} 