import React, { useState, useEffect, useMemo } from "react";
import { supabase } from "@/api/supabaseClient";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Search, 
  MapPin, 
  Star, 
  Scissors, 
  ChevronRight,
  Sparkles,
  Clock,
  Users,
  Award,
  Trash2,
  Navigation,
  Heart,
  Loader2 as LoaderIcon
} from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import BarbershopCard from "@/components/ui/BarbershopCard";
import { useGeolocation, calculateDistance } from "@/components/utils/useGeolocation";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, barbershop: null });
  const queryClient = useQueryClient();
  const { location, error: geoError, loading: geoLoading } = useGeolocation();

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
      setUser(null);
    }
  };

  const { data: barbershops = [], isLoading } = useQuery({
    queryKey: ["barbershops"],
    queryFn: async () => {
        const { data: shops, error } = await supabase.from('barbershops').select('*').eq('is_active', true).order('name');
      if (error) throw error;
      // Adicionar coordenadas mockadas para demonstração (latitude/longitude)
      return (shops || []).map(shop => ({
        ...shop,
        coordinates: shop.coordinates || {
          latitude: -23.5505 + (Math.random() - 0.5) * 0.5,
          longitude: -46.6333 + (Math.random() - 0.5) * 0.5
        }
      }));
    },
  });

  const { data: favorites = [] } = useQuery({
    queryKey: ["favorites", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('favorite_barbershops').select('*').eq('user_id', user.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const deleteMutation = useMutation({
    mutationFn: async (barbershopId) => {
      const { error } = await supabase.from('barbershops').delete().eq('id', barbershopId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["barbershops"] });
      toast.success("Barbearia excluída com sucesso!");
      setDeleteDialog({ open: false, barbershop: null });
    },
    onError: () => {
      toast.error("Erro ao excluir barbearia");
    },
  });

  const handleDelete = (barbershop) => {
    setDeleteDialog({ open: true, barbershop });
  };

  const confirmDelete = () => {
    if (deleteDialog.barbershop) {
      deleteMutation.mutate(deleteDialog.barbershop.id);
    }
  };

  // Calcular distâncias e ordenar por proximidade
  const barbershopsWithDistance = useMemo(() => {
    if (!location) return barbershops;
    
    return barbershops.map(b => ({
      ...b,
      distance: calculateDistance(
        location.latitude,
        location.longitude,
        b.coordinates?.latitude || 0,
        b.coordinates?.longitude || 0
      )
    })).sort((a, b) => a.distance - b.distance);
  }, [barbershops, location]);

  const filteredBarbershops = barbershopsWithDistance.filter(b => 
    b.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.city?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const nearbyBarbershops = filteredBarbershops.filter(b => b.distance && b.distance <= 10);
  const favoriteBarbershops = barbershops.filter(b => 
    favorites.some(f => f.barbershop_id === b.id)
  );

  const stats = [
    { icon: Scissors, value: "500+", label: "Barbearias" },
    { icon: Users, value: "50k+", label: "Clientes" },
    { icon: Star, value: "4.9", label: "Avaliação Média" },
    { icon: Award, value: "100k+", label: "Agendamentos" },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-[#0A0A0B] overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23C9A227' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }} />
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-[#C9A227]/20 text-[#C9A227] px-4 py-2 rounded-full text-sm font-medium mb-6">
                <Sparkles className="w-4 h-4" />
                Plataforma #1 de Agendamentos
              </div>
              
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight">
                Agende seu corte com{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C9A227] to-[#E8D48A]">
                  estilo
                </span>
              </h1>
              
              <p className="mt-6 text-lg text-gray-400 max-w-xl mx-auto lg:mx-0">
                Encontre as melhores barbearias da sua cidade, escolha seu barbeiro favorito e agende em segundos.
              </p>
              
              {/* Search Bar */}
              <div className="mt-8 flex flex-col sm:flex-row gap-3 max-w-lg mx-auto lg:mx-0">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    placeholder="Buscar barbearia ou cidade..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-12 h-14 bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-[#C9A227] focus:ring-[#C9A227]"
                  />
                </div>
                {geoLoading ? (
                  <Button disabled className="h-14 px-8 bg-[#C9A227] text-[#0A0A0B]">
                    <LoaderIcon className="w-5 h-5 mr-2 animate-spin" />
                    Localizando...
                  </Button>
                ) : location ? (
                  <Badge className="h-14 px-6 bg-green-500 hover:bg-green-600 text-white border-0 flex items-center gap-2">
                    <Navigation className="w-5 h-5" />
                    Localização ativada
                  </Badge>
                ) : (
                  <Button className="h-14 px-8 bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] font-semibold" onClick={() => window.location.reload()}>
                    <MapPin className="w-5 h-5 mr-2" />
                    Ativar Localização
                  </Button>
                )}
              </div>
              
              {/* Stats */}
              <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-6">
                {stats.map((stat, idx) => (
                  <div key={idx} className="text-center">
                    <stat.icon className="w-6 h-6 text-[#C9A227] mx-auto mb-2" />
                    <p className="text-2xl font-bold text-white">{stat.value}</p>
                    <p className="text-sm text-gray-400">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Hero Image */}
            <div className="hidden lg:block relative">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl">
                <img
                  src="https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=800"
                  alt="Barbearia"
                  className="w-full h-[500px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B] via-transparent to-transparent" />
              </div>
              
              {/* Floating Cards */}
              <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl p-4 shadow-xl animate-bounce">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center">
                    <Clock className="w-6 h-6 text-[#0A0A0B]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Agendamento rápido</p>
                    <p className="text-xs text-gray-500">Em menos de 1 minuto</p>
                  </div>
                </div>
              </div>
              
              <div className="absolute -top-6 -right-6 bg-white rounded-2xl p-4 shadow-xl">
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-[#C9A227] fill-[#C9A227]" />
                  <Star className="w-5 h-5 text-[#C9A227] fill-[#C9A227]" />
                  <Star className="w-5 h-5 text-[#C9A227] fill-[#C9A227]" />
                  <Star className="w-5 h-5 text-[#C9A227] fill-[#C9A227]" />
                  <Star className="w-5 h-5 text-[#C9A227] fill-[#C9A227]" />
                </div>
                <p className="text-sm font-semibold mt-1">+50.000 avaliações</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Favorites Section */}
      {user && favoriteBarbershops.length > 0 && (
        <section className="py-16 bg-white border-y">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-8">
              <Heart className="w-6 h-6 text-red-500 fill-red-500" />
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0A0A0B]">
                  Suas Favoritas
                </h2>
                <p className="text-gray-500 mt-1">
                  Barbearias que você marcou como favoritas
                </p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {favoriteBarbershops.map((barbershop) => (
                <div key={barbershop.id} className="relative group">
                  <BarbershopCard 
                    barbershop={barbershop} 
                    distance={barbershop.distance}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Nearby Barbershops Section */}
      {location && nearbyBarbershops.length > 0 && (
        <section className="py-16 lg:py-24 bg-[#FAFAFA]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-8">
              <Navigation className="w-6 h-6 text-[#C9A227]" />
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0A0A0B]">
                  Perto de Você
                </h2>
                <p className="text-gray-500 mt-1">
                  Barbearias a menos de 10km da sua localização
                </p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {nearbyBarbershops.slice(0, 6).map((barbershop) => (
                <div key={barbershop.id} className="relative group">
                  <BarbershopCard 
                    barbershop={barbershop} 
                    distance={barbershop.distance}
                  />
                  {user?.is_super_admin && (
                    <button
                      onClick={() => handleDelete(barbershop)}
                      className="absolute top-2 right-2 p-2 bg-red-600 hover:bg-red-700 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-lg z-10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Barbershops Section */}
      <section className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0A0A0B]">
                {location ? "Todas as Barbearias" : "Barbearias em Destaque"}
              </h2>
              <p className="text-gray-500 mt-1">
                {location ? "Ordenadas por distância" : "As melhores barbearias avaliadas pelos nossos clientes"}
              </p>
            </div>
            <Link to={createPageUrl("AllBarbershops")}>
              <Button variant="ghost" className="hidden sm:flex text-[#C9A227] hover:text-[#C9A227] hover:bg-[#C9A227]/10">
                Ver todas
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>

          {isLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl overflow-hidden">
                  <Skeleton className="h-48 w-full" />
                  <div className="p-4 space-y-3">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredBarbershops.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredBarbershops.slice(0, 9).map((barbershop) => (
                <div key={barbershop.id} className="relative group">
                  <BarbershopCard 
                    barbershop={barbershop} 
                    distance={barbershop.distance}
                  />
                  {user?.is_super_admin && (
                    <button
                      onClick={() => handleDelete(barbershop)}
                      className="absolute top-2 right-2 p-2 bg-red-600 hover:bg-red-700 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-lg z-10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Scissors className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600">
                Nenhuma barbearia encontrada
              </h3>
              <p className="text-gray-500 mt-2">
                Tente buscar por outro termo ou cidade
              </p>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 lg:py-24 bg-[#0A0A0B]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white">
            Tem uma barbearia?
          </h2>
          <p className="mt-4 text-lg text-gray-400">
            Cadastre sua barbearia e comece a receber agendamentos online hoje mesmo
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Link to={createPageUrl("CreateBarbershop")}>
              <Button size="lg" className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] font-semibold px-8">
                <Scissors className="w-5 h-5 mr-2" />
                Cadastrar Barbearia
              </Button>
            </Link>
            <Link to={createPageUrl("Pricing")}>
              <Button size="lg" variant="outline" className="border-white/20 text-white hover:bg-white/10 px-8">
                Ver Planos
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0A0A0B] border-t border-[#2A2A2B] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center">
                <Scissors className="w-5 h-5 text-[#0A0A0B]" />
              </div>
              <span className="text-white font-bold text-xl">BarberPro</span>
            </div>
            <div className="flex items-center gap-6">
              <Link to={createPageUrl("InstalacaoExterna")} className="text-gray-400 hover:text-[#C9A227] text-sm transition-colors">
                📖 Instalar em VPS
              </Link>
              <Link to={createPageUrl("MigracaoSupabase")} className="text-gray-400 hover:text-[#C9A227] text-sm transition-colors">
                🔄 Migrar para Supabase
              </Link>
              <Link to={createPageUrl("InitializeDemo")} className="text-gray-400 hover:text-[#C9A227] text-sm transition-colors">
                🚀 Inicializar Demo
              </Link>
              <p className="text-gray-500 text-sm">
                © 2024 BarberPro. Todos os direitos reservados.
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialog.open} onOpenChange={(open) => !open && setDeleteDialog({ open: false, barbershop: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Barbearia</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir "{deleteDialog.barbershop?.name}"? 
              Esta ação não pode ser desfeita e todos os dados relacionados (barbeiros, serviços, agendamentos) serão perdidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </div>
      );
      }