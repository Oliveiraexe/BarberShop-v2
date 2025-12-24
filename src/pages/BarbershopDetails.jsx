import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useQuery } from "@tanstack/react-query";
import {
  Star,
  MapPin,
  Phone,
  Mail,
  Clock,
  ChevronRight,
  Scissors,
  User,
  Calendar
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import BarberCard from "@/components/ui/BarberCard";
import ServiceCard from "@/components/ui/ServiceCard";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import AISupport from "@/components/chat/AISupport";

export default function BarbershopDetails() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const { data: { user: currentUser }, error } = await supabase.auth.getUser();
      if (error || !currentUser) {
        setUser(null);
        return;
      }
      setUser(currentUser);
    } catch (error) {
      console.error('Erro ao obter usuário:', error);
      setUser(null);
    }
  }; 
  const urlParams = new URLSearchParams(window.location.search);
  const barbershopId = urlParams.get("id");

  const { data: barbershop, isLoading: loadingBarbershop } = useQuery({
    queryKey: ["barbershop", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('barbershops')
        .select('*')
        .eq('id', barbershopId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!barbershopId,
  });

  const { data: barbers = [], isLoading: loadingBarbers } = useQuery({
    queryKey: ["barbers", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('barbers')
        .select('*')
        .eq('barbershop_id', barbershopId)
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershopId,
  });

  const { data: services = [], isLoading: loadingServices } = useQuery({
    queryKey: ["services", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('barbershop_id', barbershopId)
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershopId,
  });

  const { data: packages = [] } = useQuery({
    queryKey: ["packages", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('service_packages')
        .select('*')
        .eq('barbershop_id', barbershopId)
        .eq('is_active', true)
        .order('name');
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

  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('barbershop_id', barbershopId)
        .order('created_date', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershopId,
  });

  if (loadingBarbershop) {
    return (
      <div className="min-h-screen bg-[#FAFAFA]">
        <Skeleton className="h-64 w-full" />
        <div className="max-w-7xl mx-auto px-4 py-8 space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
      </div>
    );
  }

  if (!barbershop) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="text-center">
          <Scissors className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-600">Barbearia não encontrada</h2>
          <Link to={createPageUrl("Home")}>
            <Button className="mt-4">Voltar ao início</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Hero Cover */}
      <div className="relative h-64 sm:h-80 overflow-hidden">
        <img
          src={barbershop.cover_url || "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1200"}
          alt={barbershop.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
        
        {/* Barbershop Info Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
          <div className="max-w-7xl mx-auto flex items-end gap-4 sm:gap-6">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white p-1 shadow-xl flex-shrink-0">
              <img
                src={barbershop.logo_url || "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=200"}
                alt={barbershop.name}
                className="w-full h-full object-cover rounded-xl"
              />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-white">{barbershop.name}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                <div className="flex items-center gap-1">
                  <Star className="w-5 h-5 text-[#C9A227] fill-[#C9A227]" />
                  <span className="text-white font-semibold">
                    {barbershop.rating?.toFixed(1) || "Novo"}
                  </span>
                  <span className="text-gray-300">
                    ({barbershop.total_reviews || 0} avaliações)
                  </span>
                </div>
                {barbershop.city && (
                  <div className="flex items-center gap-1 text-gray-300">
                    <MapPin className="w-4 h-4" />
                    <span>{barbershop.city}, {barbershop.state}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Description */}
            {barbershop.description && (
              <Card className="p-6 border-0 shadow-sm">
                <h2 className="text-lg font-semibold mb-3">Sobre</h2>
                <p className="text-gray-600">{barbershop.description}</p>
              </Card>
            )}

            <Tabs defaultValue="services" className="w-full">
              <TabsList className="w-full justify-start bg-transparent border-b rounded-none p-0 h-auto">
                <TabsTrigger 
                  value="services" 
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#C9A227] data-[state=active]:text-[#C9A227] px-6 py-3"
                >
                  Serviços
                </TabsTrigger>
                <TabsTrigger 
                  value="barbers"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#C9A227] data-[state=active]:text-[#C9A227] px-6 py-3"
                >
                  Barbeiros
                </TabsTrigger>
                <TabsTrigger 
                  value="reviews"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#C9A227] data-[state=active]:text-[#C9A227] px-6 py-3"
                >
                  Avaliações
                </TabsTrigger>
              </TabsList>

              <TabsContent value="services" className="mt-6">
                {loadingServices ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-24 w-full rounded-xl" />
                    ))}
                  </div>
                ) : allServices.length > 0 ? (
                  <div className="space-y-4">
                    {allServices.map((service) => (
                      <ServiceCard key={service.id} service={service} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <Scissors className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>Nenhum serviço cadastrado</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="barbers" className="mt-6">
                {loadingBarbers ? (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {[1, 2].map((i) => (
                      <Skeleton key={i} className="h-24 w-full rounded-xl" />
                    ))}
                  </div>
                ) : barbers.length > 0 ? (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {barbers.map((barber) => (
                      <BarberCard key={barber.id} barber={barber} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <User className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>Nenhum barbeiro cadastrado</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="reviews" className="mt-6">
                {reviews.length > 0 ? (
                  <div className="space-y-4">
                    {reviews.map((review) => (
                      <Card key={review.id} className="p-4 border-0 shadow-sm">
                        <div className="flex items-start gap-3">
                          <Avatar>
                            <AvatarFallback className="bg-[#C9A227]/10 text-[#C9A227]">
                              {review.client_name?.charAt(0) || "U"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <p className="font-semibold">{review.client_name || "Cliente"}</p>
                              <span className="text-sm text-gray-500">
                                {format(new Date(review.created_date), "d MMM yyyy", { locale: ptBR })}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 mt-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`w-4 h-4 ${
                                    star <= review.rating
                                      ? "text-[#C9A227] fill-[#C9A227]"
                                      : "text-gray-300"
                                  }`}
                                />
                              ))}
                            </div>
                            {review.comment && (
                              <p className="text-gray-600 mt-2">{review.comment}</p>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <Star className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>Nenhuma avaliação ainda</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-6">
              {/* Book Now Card */}
              <Card className="p-6 border-0 shadow-lg bg-gradient-to-br from-[#0A0A0B] to-[#1A1A1B]">
                <h3 className="text-lg font-semibold text-white mb-4">
                  Agendar Horário
                </h3>
                <p className="text-gray-400 text-sm mb-6">
                  Escolha o serviço, barbeiro e horário de sua preferência
                </p>
                <Link to={createPageUrl(`Booking?barbershop=${barbershopId}`)}>
                  <Button className="w-full bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] font-semibold h-12">
                    <Calendar className="w-5 h-5 mr-2" />
                    Agendar Agora
                  </Button>
                </Link>
              </Card>

              {/* Contact Info */}
              <Card className="p-6 border-0 shadow-sm">
                <h3 className="text-lg font-semibold mb-4">Contato</h3>
                <div className="space-y-4">
                  {barbershop.address && (
                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 text-[#C9A227] flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-gray-600">{barbershop.address}</p>
                        <p className="text-sm text-gray-600">
                          {barbershop.city}, {barbershop.state} - {barbershop.zip_code}
                        </p>
                      </div>
                    </div>
                  )}
                  {barbershop.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-[#C9A227]" />
                      <a href={`tel:${barbershop.phone}`} className="text-sm text-gray-600 hover:text-[#C9A227]">
                        {barbershop.phone}
                      </a>
                    </div>
                  )}
                  {barbershop.email && (
                    <div className="flex items-center gap-3">
                      <Mail className="w-5 h-5 text-[#C9A227]" />
                      <a href={`mailto:${barbershop.email}`} className="text-sm text-gray-600 hover:text-[#C9A227]">
                        {barbershop.email}
                      </a>
                    </div>
                  )}
                </div>
              </Card>

              {/* Opening Hours */}
              <Card className="p-6 border-0 shadow-sm">
                <h3 className="text-lg font-semibold mb-4">Horários</h3>
                <div className="space-y-2">
                  {["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"].map((day, idx) => (
                    <div key={day} className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">{day}</span>
                      <span className="font-medium">
                        {idx < 6 ? "09:00 - 20:00" : "Fechado"}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Loyalty Program CTA */}
      <LoyaltyProgramBanner barbershopId={barbershopId} />

      {/* AI Support Chat */}
      {user && (
        <AISupport 
          barbershopId={barbershopId} 
          userId={user.id}
          userName={user.full_name || user.email}
        />
      )}
    </div>
  );
}

// Loyalty Program Banner Component
function LoyaltyProgramBanner({ barbershopId }) {
  const { data: program } = useQuery({
    queryKey: ["loyaltyProgramBanner", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase.from('loyalty_programs').select('*').eq('barbershop_id', barbershopId).limit(1).single();
      if (error) return null;
      return data || null;
    },
    enabled: !!barbershopId,
  });

  if (!program) return null;

  return (
    <div className="bg-gradient-to-br from-[#C9A227] to-[#E8D48A] py-12">
      <div className="max-w-4xl mx-auto px-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mx-auto mb-4">
          <Star className="w-8 h-8 text-white" />
        </div>
        <h3 className="text-2xl font-bold text-[#0A0A0B] mb-2">
          {program.program_name}
        </h3>
        <p className="text-[#0A0A0B]/80 mb-6">
          Ganhe pontos a cada serviço e troque por recompensas incríveis!
        </p>
        <Link to={createPageUrl(`LoyaltyRewards?barbershopId=${barbershopId}`)}>
          <Button size="lg" className="bg-[#0A0A0B] hover:bg-[#1A1A1B] text-white">
            Ver Recompensas
          </Button>
        </Link>
      </div>
    </div>
  );
}