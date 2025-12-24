import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useQuery } from "@tanstack/react-query";
import {
  Scissors,
  User,
  Calendar as CalendarIcon,
  Clock,
  ChevronLeft,
  ChevronRight,
  Check,
  Loader2,
  MapPin
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { format, addDays, isBefore, startOfDay, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import ServiceCard from "@/components/ui/ServiceCard";
import BarberCard from "@/components/ui/BarberCard";
import TimeSlotPicker from "@/components/ui/TimeSlotPicker";
import PaymentStep from "@/components/booking/PaymentStep";
import NotificationService from "@/components/utils/NotificationService";
import VoucherInput from "@/components/booking/VoucherInput";
import SmartBooking from "@/components/booking/SmartBooking";
import WaitlistFeature from "@/components/booking/WaitlistFeature";
import { hasFeature } from "@/components/utils/PlanFeatures";


const steps = [
  { id: 1, title: "Serviço", icon: Scissors },
  { id: 2, title: "Barbeiro", icon: User },
  { id: 3, title: "Data e Hora", icon: CalendarIcon },
  { id: 4, title: "Confirmação", icon: Check },
];

export default function Booking() {
  const navigate = useNavigate();
  const urlParams = new URLSearchParams(window.location.search);
  const barbershopId = urlParams.get("barbershop");

  const [currentStep, setCurrentStep] = useState(1);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [user, setUser] = useState(null);
  const [paymentData, setPaymentData] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [appliedVoucher, setAppliedVoucher] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const { data: { user: currentUser }, error } = await supabase.auth.getUser();
      if (error || !currentUser) {
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.href)}`;
        return;
      }
      setUser(currentUser);
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      window.location.href = `/login?redirect=${encodeURIComponent(window.location.href)}`;
    }
  };

  const { data: barbershop } = useQuery({
    queryKey: ["barbershop", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase.from('barbershops').select('*').eq('id', barbershopId).limit(1).single();
      if (error) throw error;
      return data;
    },
    enabled: !!barbershopId,
  });

  const { data: services = [] } = useQuery({
    queryKey: ["services", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase.from('services').select('*').eq('barbershop_id', barbershopId).eq('is_active', true).order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershopId,
  });

  const { data: packages = [] } = useQuery({
    queryKey: ["packages", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase.from('service_packages').select('*').eq('barbershop_id', barbershopId).eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershopId,
  });

  const allServices = [...services, ...packages.map(pkg => ({
    ...pkg,
    price: pkg.package_price,
    duration: pkg.total_duration,
    isPackage: true,
    category: 'combo'
  }))];

  const { data: barbers = [] } = useQuery({
    queryKey: ["barbers", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase.from('barbers').select('*').eq('barbershop_id', barbershopId).eq('is_active', true).order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershopId,
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments", barbershopId, selectedBarber?.id, selectedDate],
    queryFn: async () => {
      const { data, error } = await supabase.from('appointments').select('*').eq('barbershop_id', barbershopId).eq('barber_id', selectedBarber?.id).eq('date', format(selectedDate, "yyyy-MM-dd")).in('status', ["pending", "confirmed"]);
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedBarber && !!selectedDate,
  });

  const { data: blockedTimes = [] } = useQuery({
    queryKey: ["blockedTimes", barbershopId, selectedBarber?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('blocked_times').select('*').eq('barbershop_id', barbershopId).eq('barber_id', selectedBarber?.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedBarber,
  });

  const { data: paymentSettings } = useQuery({
    queryKey: ["paymentSettings", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase.from('payment_settings').select('*').eq('barbershop_id', barbershopId).eq('enabled', true);
      if (error) throw error;
      return data && data.length > 0 ? data[0] : null;
    },
    enabled: !!barbershopId,
  });

  // Generate time slots
  const generateTimeSlots = () => {
    if (!selectedDate || !selectedBarber) return [];
    
    const slots = [];
    const startHour = 9;
    const endHour = 20;
    
    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        slots.push(`${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`);
      }
    }
    
    return slots;
  };

  const getBookedSlots = () => {
    return appointments.map(apt => apt.time);
  };

  const calculateEndTime = (startTime, duration) => {
    const [hours, minutes] = startTime.split(":").map(Number);
    const totalMinutes = hours * 60 + minutes + duration;
    const endHours = Math.floor(totalMinutes / 60);
    const endMinutes = totalMinutes % 60;
    return `${endHours.toString().padStart(2, "0")}:${endMinutes.toString().padStart(2, "0")}`;
  };

  const handlePaymentComplete = (payment) => {
    setPaymentData(payment);
    handleSubmit(payment);
  };

  const handlePaymentSkip = (payment) => {
    setPaymentData(payment);
    handleSubmit(payment);
  };

  const handleSubmit = async (payment = null) => {
    if (!user) {
      window.location.href = `/login?next=${window.location.href}`;
      return;
    }

    setIsSubmitting(true);
    
    try {
      const appointmentData = {
        barbershop_id: barbershopId,
        barber_id: selectedBarber.id,
        client_id: user.id,
        client_name: user.user_metadata?.full_name || user.email,
        client_phone: user.user_metadata?.phone || user.phone || "",
        client_email: user.email,
        service_id: selectedService.id,
        service_name: selectedService.name,
        service_price: selectedService.price,
        service_duration: selectedService.duration,
        date: format(selectedDate, "yyyy-MM-dd"),
        time: selectedTime,
        end_time: calculateEndTime(selectedTime, selectedService.duration),
        notes: notes,
        status: "confirmed",
        ...(payment || {})
      };

      const { data: created, error: createError } = await supabase.from('appointments').insert(appointmentData).select().single();
      if (createError) throw createError;

      // Atualizar uso do voucher
      if (appliedVoucher) {
        const { error: vError } = await supabase.from('vouchers').update({ current_uses: (appliedVoucher.current_uses || 0) + 1 }).eq('id', appliedVoucher.id);
        if (vError) throw vError;

        const { error: vuError } = await supabase.from('voucher_usages').insert({
          barbershop_id: barbershopId,
          voucher_id: appliedVoucher.id,
          appointment_id: created.id,
          client_id: user.id,
          client_name: user.user_metadata?.full_name || user.email,
          discount_applied: appliedVoucher.discount
        });
        if (vuError) throw vuError;
      }

      // Enviar notificações
      NotificationService.sendNotification({
        barbershop_id: barbershopId,
        appointment: { ...appointmentData, id: created.id },
        recipient: { id: user.id, email: user.email, phone: user.user_metadata?.phone || user.phone },
        notification_type: "booking_confirmation"
      });
      
      toast.success("Agendamento realizado com sucesso!");
      navigate(createPageUrl("MyAppointments"));
    } catch (error) {
      console.error('Erro ao criar agendamento:', error);
      toast.error("Erro ao realizar agendamento. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1: return !!selectedService;
      case 2: return !!selectedBarber;
      case 3: return !!selectedDate && !!selectedTime;
      case 4: return true;
      default: return false;
    }
  };

  if (!barbershopId) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-gray-600 mb-4">ID da barbearia não encontrado</p>
          <Button onClick={() => navigate(createPageUrl("Home"))}>
            Voltar ao Início
          </Button>
        </div>
      </div>
    );
  }

  if (!barbershop) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <div className="bg-[#0A0A0B] py-4 sm:py-6 sticky top-0 z-50 shadow-lg">
        <div className="max-w-4xl mx-auto px-3 sm:px-4">
          <div className="flex items-center gap-2 sm:gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-white hover:bg-white/10 h-9 w-9 sm:h-10 sm:w-10"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </Button>
            <div className="flex-1 min-w-0">
              <h1 className="text-base sm:text-xl font-bold text-white truncate">Agendar Horário</h1>
              <p className="text-gray-400 text-xs sm:text-sm truncate">{barbershop.name}</p>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center justify-between mt-4 sm:mt-8">
            {steps.map((step, idx) => (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center">
                  <div
                    className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all ${
                      currentStep >= step.id
                        ? "bg-[#C9A227] text-[#0A0A0B]"
                        : "bg-[#2A2A2B] text-gray-500"
                    }`}
                  >
                    <step.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <span className={`text-[10px] sm:text-xs mt-1 sm:mt-2 hidden xs:block text-center leading-tight ${
                    currentStep >= step.id ? "text-[#C9A227]" : "text-gray-500"
                  }`}>
                    {step.title}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-1 sm:mx-2 ${
                    currentStep > step.id ? "bg-[#C9A227]" : "bg-[#2A2A2B]"
                  }`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4 sm:py-8 pb-24">
        {/* Step 1: Service Selection */}
        {currentStep === 1 && (
          <div className="space-y-4 sm:space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0A0A0B]">Escolha o Serviço</h2>
              <p className="text-sm sm:text-base text-gray-500 mt-1">Selecione o serviço que deseja agendar</p>
            </div>
            <div className="space-y-4">
              {allServices.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  selected={selectedService?.id === service.id}
                  onClick={() => setSelectedService(service)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Barber Selection */}
        {currentStep === 2 && (
          <div className="space-y-4 sm:space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0A0A0B]">Escolha o Barbeiro</h2>
              <p className="text-sm sm:text-base text-gray-500 mt-1">Selecione o profissional de sua preferência</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
              {barbers.map((barber) => (
                <BarberCard
                  key={barber.id}
                  barber={barber}
                  selected={selectedBarber?.id === barber.id}
                  onClick={() => setSelectedBarber(barber)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Date and Time */}
        {currentStep === 3 && (
          <div className="space-y-4 sm:space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0A0A0B]">Escolha Data e Horário</h2>
              <p className="text-sm sm:text-base text-gray-500 mt-1">Selecione quando deseja ser atendido</p>
            </div>

            {/* Smart Booking - AI Feature */}
            {hasFeature(barbershop?.subscription_plan, "ai_smart_booking") && (
              <SmartBooking
                barbershopId={barbershopId}
                serviceId={selectedService?.id}
                serviceDuration={selectedService?.duration}
                onSelectSlot={(date, time, barberName) => {
                  const barber = barbers.find(b => b.name === barberName);
                  if (barber) {
                    setSelectedBarber(barber);
                    setSelectedDate(new Date(date));
                    setSelectedTime(time);
                    toast.success("Horário selecionado!");
                  }
                }}
              />
            )}

            {/* Waitlist Feature */}
            {selectedDate && selectedTime && getBookedSlots().includes(selectedTime) && (
              <WaitlistFeature
                barbershopId={barbershopId}
                userId={user?.id}
                serviceId={selectedService?.id}
                serviceName={selectedService?.name}
                preferredDate={format(selectedDate, "yyyy-MM-dd")}
                preferredTime={selectedTime}
              />
            )}
            
            <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
              <Card className="p-4 border-0 shadow-sm">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    setSelectedDate(date);
                    setSelectedTime(null);
                  }}
                  disabled={(date) => isBefore(date, startOfDay(new Date()))}
                  locale={ptBR}
                  className="rounded-md"
                />
              </Card>

              <Card className="p-4 border-0 shadow-sm">
                {selectedDate ? (
                  <>
                    <p className="font-semibold mb-4">
                      {format(selectedDate, "EEEE, d 'de' MMMM", { locale: ptBR })}
                    </p>
                    <TimeSlotPicker
                      slots={generateTimeSlots()}
                      selectedTime={selectedTime}
                      onSelect={setSelectedTime}
                      bookedSlots={getBookedSlots()}
                    />
                  </>
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-500">
                    <p>Selecione uma data primeiro</p>
                  </div>
                )}
              </Card>
            </div>
          </div>
        )}

        {/* Step 4: Confirmation */}
        {currentStep === 4 && !showPayment && (
          <div className="space-y-4 sm:space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0A0A0B]">Confirmar Agendamento</h2>
              <p className="text-sm sm:text-base text-gray-500 mt-1">Revise os detalhes do seu agendamento</p>
            </div>

            <Card className="p-4 sm:p-6 border-0 shadow-sm">
              <div className="space-y-6">
                {/* Barbershop */}
                <div className="flex items-center gap-4 pb-4 border-b">
                  <div className="w-14 h-14 rounded-xl overflow-hidden">
                    <img
                      src={barbershop.logo_url || "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=200"}
                      alt={barbershop.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h3 className="font-semibold">{barbershop.name}</h3>
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {barbershop.city || barbershop.address}
                    </p>
                  </div>
                </div>

                {/* Details */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#C9A227]/10 flex items-center justify-center">
                      <Scissors className="w-5 h-5 text-[#C9A227]" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Serviço</p>
                      <p className="font-semibold">{selectedService?.name}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#C9A227]/10 flex items-center justify-center">
                      <User className="w-5 h-5 text-[#C9A227]" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Barbeiro</p>
                      <p className="font-semibold">{selectedBarber?.name}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#C9A227]/10 flex items-center justify-center">
                      <CalendarIcon className="w-5 h-5 text-[#C9A227]" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Data</p>
                      <p className="font-semibold">
                        {selectedDate && format(selectedDate, "d 'de' MMMM 'de' yyyy", { locale: ptBR })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#C9A227]/10 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-[#C9A227]" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Horário</p>
                      <p className="font-semibold">
                        {selectedTime} ({selectedService?.duration} min)
                      </p>
                    </div>
                  </div>
                </div>

                {/* Voucher */}
                <VoucherInput
                  barbershopId={barbershopId}
                  serviceId={selectedService?.id}
                  servicePrice={selectedService?.price}
                  onVoucherApply={setAppliedVoucher}
                />

                {/* Notes */}
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Observações (opcional)
                  </label>
                  <Textarea
                    placeholder="Alguma observação especial?"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                  />
                </div>

                {/* Total */}
                <div className="pt-4 border-t space-y-2">
                  {appliedVoucher && (
                    <>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Valor original</span>
                        <span className="text-gray-500 line-through">
                          R$ {selectedService?.price?.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-green-600">Desconto ({appliedVoucher.code})</span>
                        <span className="text-green-600">
                          - R$ {appliedVoucher.discount?.toFixed(2)}
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-medium">Total</span>
                    <span className="text-2xl font-bold text-[#C9A227]">
                      R$ {(appliedVoucher 
                        ? Math.max(0, selectedService?.price - appliedVoucher.discount)
                        : selectedService?.price
                      )?.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </Card>


          </div>
        )}

        {/* Payment Step */}
        {currentStep === 4 && showPayment && paymentSettings && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-[#0A0A0B]">Pagamento</h2>
              <p className="text-gray-500 mt-1">Escolha como deseja pagar</p>
            </div>

            <PaymentStep
              paymentSettings={paymentSettings}
              servicePrice={selectedService?.price || 0}
              onPaymentComplete={handlePaymentComplete}
              onSkip={handlePaymentSkip}
            />
          </div>
        )}

        {/* Navigation */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg p-3 sm:p-4 z-40 sm:relative sm:border-0 sm:shadow-none sm:mt-8">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
            <Button
              variant="outline"
              onClick={() => setCurrentStep(currentStep - 1)}
              disabled={currentStep === 1}
              size="sm"
              className="gap-1 sm:gap-2 flex-1 sm:flex-none h-10 sm:h-11"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="text-xs sm:text-sm">Voltar</span>
            </Button>

            {currentStep < 4 ? (
              <Button
                onClick={() => setCurrentStep(currentStep + 1)}
                disabled={!canProceed()}
                size="sm"
                className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] gap-1 sm:gap-2 flex-1 sm:flex-none h-10 sm:h-11 active:scale-95 transition-transform"
              >
                <span className="text-xs sm:text-sm">Próximo</span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            ) : !showPayment ? (
              <Button
                onClick={() => {
                  if (paymentSettings) {
                    setShowPayment(true);
                  } else {
                    handleSubmit();
                  }
                }}
                disabled={isSubmitting}
                size="sm"
                className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] gap-1 sm:gap-2 flex-1 sm:flex-none h-10 sm:h-11 active:scale-95 transition-transform"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-xs sm:text-sm">Agendando...</span>
                  </>
                ) : (
                  <>
                    <span className="text-xs sm:text-sm">{paymentSettings ? "Pagamento" : "Confirmar"}</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}