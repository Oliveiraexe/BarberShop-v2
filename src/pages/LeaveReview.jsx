import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Star, Loader2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { goToLogin } from '@/lib/goToLogin';

export default function LeaveReview() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [appointment, setAppointment] = useState(null);
  const [barber, setBarber] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user: currentUser }, error: authError } = await supabase.auth.getUser();
      if (authError || !currentUser) {
        goToLogin();
        return;
      }
      setUser(currentUser);

      // Get appointment ID from URL
      const params = new URLSearchParams(window.location.search);
      const appointmentId = params.get("appointment_id");

      if (!appointmentId) {
        toast.error("Agendamento não encontrado");
        navigate(createPageUrl("MyAppointments"));
        return;
      }

      const { data: appointments, error: aptError } = await supabase
        .from('appointments')
        .select('*')
        .eq('id', appointmentId);

      if (aptError || !appointments || appointments.length === 0) {
        toast.error("Agendamento não encontrado");
        navigate(createPageUrl("MyAppointments"));
        return;
      }

      const apt = appointments[0];

      if (apt.client_id !== currentUser.id) {
        toast.error("Agendamento não encontrado");
        navigate(createPageUrl("MyAppointments"));
        return;
      }

      setAppointment(apt);

      const { data: barberData } = await supabase.from('barbers').select('*').eq('id', apt.barber_id).limit(1).single();
      setBarber(barberData || null);

      const { data: shop } = await supabase.from('barbershops').select('*').eq('id', apt.barbershop_id).limit(1).single();
      setBarbershop(shop || null);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      goToLogin();
    }
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error("Por favor, selecione uma nota");
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: createdReviews, error: createError } = await supabase
        .from('reviews')
        .insert({
          barbershop_id: appointment.barbershop_id,
          barber_id: appointment.barber_id,
          client_id: user.id,
          client_name: user.user_metadata?.full_name || user.email,
          appointment_id: appointment.id,
          rating,
          comment: comment.trim()
        })
        .select();

      if (createError) throw createError;

      // Update barber and barbershop ratings
      const { data: reviews } = await supabase
        .from('reviews')
        .select('*')
        .eq('barbershop_id', appointment.barbershop_id);

      const avgRating = (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) || 0;

      const { error: shopUpdateError } = await supabase
        .from('barbershops')
        .update({ rating: avgRating, total_reviews: reviews.length })
        .eq('id', appointment.barbershop_id);

      if (shopUpdateError) throw shopUpdateError;

      const barberReviews = reviews.filter(r => r.barber_id === appointment.barber_id);
      const barberAvg = (barberReviews.reduce((sum, r) => sum + r.rating, 0) / barberReviews.length) || 0;

      const { error: barberUpdateError } = await supabase
        .from('barbers')
        .update({ rating: barberAvg, total_reviews: barberReviews.length })
        .eq('id', appointment.barber_id);

      if (barberUpdateError) throw barberUpdateError;

      toast.success("Avaliação enviada com sucesso!");
      navigate(createPageUrl("MyAppointments"));
    } catch (error) {
      console.error('Erro ao enviar avaliação:', error);
      toast.error("Erro ao enviar avaliação");
      setIsSubmitting(false);
    }
  };

  if (!user || !appointment) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <div className="bg-[#0A0A0B] py-12">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Avalie seu Atendimento
          </h1>
          <p className="text-gray-400 mt-2">
            Sua opinião é muito importante para nós
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 -mt-4">
        <Card className="p-6 sm:p-8 border-0 shadow-lg">
          {/* Appointment Info */}
          <div className="mb-8 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500 mb-1">Você foi atendido por</p>
            <p className="font-semibold text-lg">{barber?.name}</p>
            <p className="text-sm text-gray-600">{barbershop?.name}</p>
            <p className="text-sm text-gray-600 mt-2">{appointment.service_name}</p>
          </div>

          {/* Rating */}
          <div className="mb-8">
            <label className="block text-sm font-medium mb-3">
              Como foi seu atendimento? *
            </label>
            <div className="flex items-center justify-center gap-3">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-12 h-12 ${
                      star <= (hoverRating || rating)
                        ? "text-[#C9A227] fill-[#C9A227]"
                        : "text-gray-300"
                    }`}
                  />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <p className="text-center mt-3 text-sm text-gray-600">
                {rating === 1 && "Muito ruim"}
                {rating === 2 && "Ruim"}
                {rating === 3 && "Regular"}
                {rating === 4 && "Bom"}
                {rating === 5 && "Excelente"}
              </p>
            )}
          </div>

          {/* Comment */}
          <div className="mb-8">
            <label className="block text-sm font-medium mb-2">
              Conte-nos mais sobre sua experiência (opcional)
            </label>
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="O que você achou do atendimento? Como foi o ambiente? O barbeiro foi atencioso?"
              rows={5}
              className="resize-none"
            />
          </div>

          {/* Submit */}
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || rating === 0}
            className="w-full h-12 bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] font-semibold"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                Enviando...
              </>
            ) : (
              "Enviar Avaliação"
            )}
          </Button>
        </Card>
      </div>
    </div>
  );
}