import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { UploadFile } from "@/api/integrations";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useQuery } from "@tanstack/react-query";
import { 
  User, 
  Mail, 
  Phone, 
  Camera,
  Save,
  Loader2,
  LogOut,
  Scissors,
  Star,
  MapPin
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import BarbershopCard from "@/components/ui/BarbershopCard";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    avatar_url: ""
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
      if (authError || !authUser) {
        // Redirect to login with return URL
        window.location.href = `/login?next=${window.location.pathname}`;
        return;
      }
      const { data: profile, error: profileError } = await supabase.from('users').select('*').eq('id', authUser.id).single();
      if (profileError) throw profileError;
      const currentUser = { ...authUser, ...profile };
      setUser(currentUser);
      setFormData({
        full_name: currentUser.full_name || "",
        phone: currentUser.phone || "",
        avatar_url: currentUser.avatar_url || ""
      });
    } catch (error) {
      window.location.href = `/login?next=${window.location.pathname}`;
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) throw new Error('Not authenticated');
      const { error } = await supabase.from('users').update({
        full_name: formData.full_name,
        phone: formData.phone,
        avatar_url: formData.avatar_url
      }).eq('id', authUser.id);
      // Note: if you store profile in auth metadata instead, modify accordingly
      if (error) throw error;
      toast.success("Perfil atualizado com sucesso!");
      loadUser();
    } catch (error) {
      toast.error("Erro ao atualizar perfil");
    } finally {
      setIsSaving(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const { file_url } = await UploadFile({ file });
      setFormData(prev => ({ ...prev, avatar_url: file_url }));
      toast.success("Imagem carregada!");
    } catch (error) {
      toast.error("Erro ao carregar imagem");
    }
  };

  // Fetch all active barbershops
  const { data: barbershops = [] } = useQuery({
    queryKey: ["allBarbershops"],
    queryFn: async () => {
      const { data, error } = await supabase.from('barbershops').select('*').eq('is_active', true).order('created_date', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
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
        <div className="max-w-2xl mx-auto px-4">
          <h1 className="text-2xl font-bold text-white">Meu Perfil</h1>
          <p className="text-gray-400 mt-1">Gerencie suas informações pessoais</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <Card className="p-6 border-0 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Avatar */}
            <div className="flex flex-col items-center">
              <div className="relative">
                <Avatar className="w-24 h-24 border-4 border-[#C9A227]">
                  <AvatarImage src={formData.avatar_url} />
                  <AvatarFallback className="bg-[#0A0A0B] text-[#C9A227] text-2xl">
                    {formData.full_name?.charAt(0) || user?.email?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
                <label className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#C9A227] flex items-center justify-center cursor-pointer hover:bg-[#E8D48A] transition-colors">
                  <Camera className="w-4 h-4 text-[#0A0A0B]" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <p className="text-sm text-gray-500 mt-2">{user?.email}</p>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="full_name">Nome Completo</Label>
                <div className="relative mt-1">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    id="full_name"
                    value={formData.full_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                    placeholder="Seu nome completo"
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="email">E-mail</Label>
                <div className="relative mt-1">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    id="email"
                    value={user?.email || ""}
                    disabled
                    className="pl-10 bg-gray-50"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">O e-mail não pode ser alterado</p>
              </div>

              <div>
                <Label htmlFor="phone">Telefone</Label>
                <div className="relative mt-1">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="(00) 00000-0000"
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Button
                type="submit"
                disabled={isSaving}
                className="flex-1 bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Salvar Alterações
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={async () => { await supabase.auth.signOut(); window.location.href = '/'; }}
                className="text-red-600 border-red-200 hover:bg-red-50"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sair
              </Button>
            </div>
          </form>
        </Card>

        {/* Barbearias em Destaque */}
        {barbershops.length > 0 && (
          <Card className="p-6 border-0 shadow-sm mt-8">
            <h2 className="text-xl font-bold mb-4">Barbearias em Destaque</h2>
            <p className="text-gray-500 mb-6">
              Confira as melhores barbearias cadastradas na plataforma
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {barbershops.slice(0, 6).map((barbershop) => (
                <BarbershopCard key={barbershop.id} barbershop={barbershop} />
              ))}
            </div>
            {barbershops.length > 6 && (
              <div className="mt-6 text-center">
                <Link to={createPageUrl("AllBarbershops")}>
                  <Button variant="outline" className="border-[#C9A227] text-[#C9A227] hover:bg-[#C9A227] hover:text-[#0A0A0B]">
                    Ver todas as barbearias
                  </Button>
                </Link>
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}