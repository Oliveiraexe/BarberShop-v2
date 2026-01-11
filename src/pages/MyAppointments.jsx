import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Calendar, 
  Clock, 
  Scissors, 
  Filter,
  Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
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
import { goToLogin } from '@/lib/goToLogin';
import AppointmentCard from "@/components/ui/AppointmentCard";
import { format, isAfter, parseISO } from "date-fns";

export default function MyAppointments() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [cancelingAppointment, setCancelingAppointment] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const { data: { user: currentUser }, error } = await supabase.auth.getUser();
      if (error || !currentUser) {
        goToLogin();
        return;
      }
      setUser(currentUser);
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      goToLogin();
    }
  }; 

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ["myAppointments", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          service:services(id, name, price),
          barber:barbers(id, name),
          barbershop:barbershops(id, name)
        `)
        .eq('client_id', user.id)
        .order('start_time', { ascending: false });
      if (error) throw error;
      return (data || []).map(apt => ({
        ...apt,
        date: apt.start_time ? apt.start_time.split('T')[0] : apt.date,
        time: apt.start_time ? new Date(apt.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : apt.time,
        client_name: apt.user?.full_name || apt.client_name || 'Cliente'
      }));
    },
    enabled: !!user?.id,
  });

  const { data: barbershops = [] } = useQuery({
    queryKey: ["barbershops"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('barbershops')
        .select('*')
        .order('name');
      if (error) throw error;
      return data || [];
    },
  });

  const { data: barbers = [] } = useQuery({
    queryKey: ["barbers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('barbers')
        .select('*')
        .order('name');
      if (error) throw error;
      return data || [];
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (appointment) => {
      const { data, error } = await supabase
        .from('appointments')
        .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
        .eq('id', appointment.id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myAppointments"] });
      toast.success("Agendamento cancelado com sucesso");
      setCancelingAppointment(null);
    },
    onError: () => {
      toast.error("Erro ao cancelar agendamento");
    },
  });

  const getBarbershop = (id) => barbershops.find(b => b.id === id);
  const getBarber = (id) => barbers.find(b => b.id === id);

  const upcomingAppointments = appointments.filter(apt => 
    (apt.status === "pending" || apt.status === "confirmed") &&
    isAfter(parseISO(apt.date), new Date())
  );

  const pastAppointments = appointments.filter(apt => 
    apt.status === "completed" || 
    apt.status === "cancelled" ||
    apt.status === "no_show" ||
    !isAfter(parseISO(apt.date), new Date())
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <div className="bg-[#0A0A0B] py-8">
        <div className="max-w-5xl mx-auto px-4">
          <h1 className="text-2xl font-bold text-white">Meus Agendamentos</h1>
          <p className="text-gray-400 mt-1">Gerencie todos os seus horários</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <Tabs defaultValue="upcoming" className="w-full">
          <TabsList className="w-full justify-start bg-transparent border-b rounded-none p-0 h-auto mb-6">
            <TabsTrigger 
              value="upcoming" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#C9A227] data-[state=active]:text-[#C9A227] px-6 py-3"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Próximos ({upcomingAppointments.length})
            </TabsTrigger>
            <TabsTrigger 
              value="history"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#C9A227] data-[state=active]:text-[#C9A227] px-6 py-3"
            >
              <Clock className="w-4 h-4 mr-2" />
              Histórico ({pastAppointments.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-32 w-full rounded-xl" />
                ))}
              </div>
            ) : upcomingAppointments.length > 0 ? (
              <div className="space-y-4">
                {upcomingAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    barbershop={getBarbershop(appointment.barbershop_id)}
                    barber={getBarber(appointment.barber_id)}
                    onCancel={(apt) => setCancelingAppointment(apt)}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-600">
                  Nenhum agendamento próximo
                </h3>
                <p className="text-gray-500 mt-2">
                  Que tal agendar um corte agora?
                </p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="history">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-32 w-full rounded-xl" />
                ))}
              </div>
            ) : pastAppointments.length > 0 ? (
              <div className="space-y-4">
                {pastAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    barbershop={getBarbershop(appointment.barbershop_id)}
                    barber={getBarber(appointment.barber_id)}
                    showActions={false}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-600">
                  Nenhum histórico
                </h3>
                <p className="text-gray-500 mt-2">
                  Seus agendamentos anteriores aparecerão aqui
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={!!cancelingAppointment} onOpenChange={() => setCancelingAppointment(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar Agendamento?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja cancelar este agendamento? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Não, manter</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => cancelMutation.mutate(cancelingAppointment)}
              className="bg-red-600 hover:bg-red-700"
            >
              {cancelMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              Sim, cancelar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}