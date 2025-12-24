import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { supabase } from "@/api/supabaseClient";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, MapPin, Clock, Heart } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";

export default function BarbershopCard({ barbershop, distance = null, showFavorite = true }) {
  const queryClient = useQueryClient();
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
      setUser(null);
    }
  };

  const { data: favorites = [] } = useQuery({
    queryKey: ["favorites", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('favorite_barbershops').select('*').eq('user_id', user.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const isFavorite = favorites.some(f => f.barbershop_id === barbershop.id);

  const toggleFavoriteMutation = useMutation({
    mutationFn: async () => {
      if (isFavorite) {
        const fav = favorites.find(f => f.barbershop_id === barbershop.id);
        const { error } = await supabase.from('favorite_barbershops').delete().eq('id', fav.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('favorite_barbershops').insert({
          user_id: user.id,
          barbershop_id: barbershop.id,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      toast.success(isFavorite ? "Removido dos favoritos" : "Adicionado aos favoritos!");
    },
  });

  const handleFavorite = (e) => {
    e.preventDefault();
    if (!user) {
      toast.error("Faça login para favoritar");
      return;
    }
    toggleFavoriteMutation.mutate();
  };
  return (
    <Link to={createPageUrl(`BarbershopDetails?id=${barbershop.id}`)}>
      <Card className="group overflow-hidden border-0 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer">
        {/* Cover Image */}
        <div className="relative h-48 overflow-hidden">
          <img
            src={barbershop.cover_url || "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800"}
            alt={barbershop.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          
          {/* Logo */}
          <div className="absolute bottom-4 left-4 flex items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-white p-1 shadow-lg">
              <img
                src={barbershop.logo_url || "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=200"}
                alt={barbershop.name}
                className="w-full h-full object-cover rounded-lg"
              />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">{barbershop.name}</h3>
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 text-[#C9A227] fill-[#C9A227]" />
                <span className="text-sm text-white font-medium">
                  {barbershop.rating?.toFixed(1) || "Novo"}
                </span>
                <span className="text-sm text-gray-300">
                  ({barbershop.total_reviews || 0} avaliações)
                </span>
              </div>
            </div>
          </div>
          
          {/* Status and Favorite */}
          <div className="absolute top-4 right-4 flex gap-2">
            {showFavorite && user && (
              <Button
                size="icon"
                variant="secondary"
                className={`rounded-full w-10 h-10 ${isFavorite ? 'bg-red-500 hover:bg-red-600' : 'bg-white/90 hover:bg-white'}`}
                onClick={handleFavorite}
              >
                <Heart className={`w-5 h-5 ${isFavorite ? 'fill-white text-white' : 'text-gray-700'}`} />
              </Button>
            )}
            <Badge className="bg-green-500 text-white border-0">
              Aberto
            </Badge>
          </div>
        </div>
        
        {/* Content */}
        <div className="p-4 space-y-3">
          {barbershop.description && (
            <p className="text-sm text-gray-600 line-clamp-2">
              {barbershop.description}
            </p>
          )}
          
          <div className="flex items-center justify-between gap-4 text-sm text-gray-500">
            <div className="flex items-center gap-4">
              {barbershop.address && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span className="truncate max-w-[150px]">{barbershop.city || barbershop.address}</span>
                </div>
              )}
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>09:00 - 20:00</span>
              </div>
            </div>
            {distance && (
              <Badge variant="outline" className="text-[#C9A227] border-[#C9A227]">
                {distance.toFixed(1)} km
              </Badge>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
}