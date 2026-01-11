import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { UploadFile } from "@/api/integrations";
import {
  Building2,
  Camera,
  Save,
  Loader2,
  MapPin,
  Phone,
  Mail,
  Clock,
  Globe,
  Image as ImageIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import PhoneInput from "@/components/utils/PhoneInput";
import { goToLogin } from '@/lib/goToLogin';

const dayNames = {
  monday: "Segunda",
  tuesday: "Terça",
  wednesday: "Quarta",
  thursday: "Quinta",
  friday: "Sexta",
  saturday: "Sábado",
  sunday: "Domingo"
};

const defaultHours = {
  monday: { open: "09:00", close: "20:00", enabled: true },
  tuesday: { open: "09:00", close: "20:00", enabled: true },
  wednesday: { open: "09:00", close: "20:00", enabled: true },
  thursday: { open: "09:00", close: "20:00", enabled: true },
  friday: { open: "09:00", close: "20:00", enabled: true },
  saturday: { open: "09:00", close: "18:00", enabled: true },
  sunday: { open: "09:00", close: "13:00", enabled: false },
};

export default function AdminProfile() {
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    zip_code: "",
    logo_url: "",
    cover_url: ""
  });
  
  const [hours, setHours] = useState(defaultHours);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
      if (userError || !currentUser) {
        goToLogin();
        return;
      }
      setUser(currentUser);

      const { data: shops, error: shopsError } = await supabase
        .from('barbershops')
        .select('*')
        .eq('owner_id', currentUser.id);

      if (shopsError) throw shopsError;

      if (shops && shops.length > 0) {
        const shop = shops[0];
        setBarbershop(shop);
        setFormData({
          name: shop.name || "",
          description: shop.description || "",
          phone: shop.phone || "",
          email: shop.email || "",
          address: shop.address || "",
          city: shop.city || "",
          state: shop.state || "",
          zip_code: shop.zip_code || "",
          logo_url: shop.logo_url || "",
          cover_url: shop.cover_url || ""
        });
        if (shop.opening_hours) {
          setHours({ ...defaultHours, ...shop.opening_hours });
        }
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      toast.error('Erro ao carregar dados');
      goToLogin();
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = async (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isLogo = field === "logo_url";
    if (isLogo) setUploadingLogo(true);
    else setUploadingCover(true);

    try {
      const { file_url } = await UploadFile({ file });
      setFormData(prev => ({ ...prev, [field]: file_url }));
      toast.success("Imagem carregada!");
    } catch (error) {
      console.error('Upload error', error);
      toast.error("Erro ao carregar imagem");
    } finally {
      if (isLogo) setUploadingLogo(false);
      else setUploadingCover(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name) {
      toast.error("O nome da barbearia é obrigatório");
      return;
    }

    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from('barbershops')
        .update({
          ...formData,
          opening_hours: hours
        })
        .eq('id', barbershop.id);

      if (error) throw error;

      toast.success("Perfil atualizado com sucesso!");
      await loadUser();
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      toast.error("Erro ao salvar perfil");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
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
          <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Nenhuma Barbearia Encontrada</h2>
          <p className="text-gray-500">Você precisa ter uma barbearia cadastrada.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <div className="bg-white border-b sticky top-16 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Perfil da Barbearia</h1>
              <p className="text-gray-500 mt-1">Gerencie como sua barbearia aparece para os clientes</p>
            </div>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Salvar Alterações
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          {/* Cover and Logo */}
          <Card className="p-6 border-0 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#C9A227]" />
              Imagens do Perfil
            </h2>
            
            {/* Cover Image */}
            <div className="mb-6">
              <Label>Foto de Capa</Label>
              <p className="text-sm text-gray-500 mb-2">Imagem principal que aparece no topo do perfil (1200x400px recomendado)</p>
              <div className="relative">
                <div className="w-full h-48 rounded-xl overflow-hidden bg-gray-100 border-2 border-dashed border-gray-200">
                  {formData.cover_url ? (
                    <img 
                      src={formData.cover_url} 
                      alt="Capa" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="text-center">
                        <Camera className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">Clique para adicionar uma foto de capa</p>
                      </div>
                    </div>
                  )}
                  {uploadingCover && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <Loader2 className="w-8 h-8 animate-spin text-white" />
                    </div>
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, "cover_url")}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  disabled={uploadingCover}
                />
              </div>
            </div>

            {/* Logo */}
            <div>
              <Label>Logo da Barbearia</Label>
              <p className="text-sm text-gray-500 mb-2">Sua logo aparece ao lado do nome (400x400px recomendado)</p>
              <div className="flex items-center gap-6">
                <div className="relative">
                  <div className="w-32 h-32 rounded-xl overflow-hidden bg-gray-100 border-2 border-dashed border-gray-200">
                    {formData.logo_url ? (
                      <img 
                        src={formData.logo_url} 
                        alt="Logo" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Camera className="w-8 h-8 text-gray-400" />
                      </div>
                    )}
                    {uploadingLogo && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-white" />
                      </div>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, "logo_url")}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    disabled={uploadingLogo}
                  />
                </div>
                <div className="flex-1">
                  <Button
                    variant="outline"
                    onClick={() => document.querySelector('input[type="file"]').click()}
                    disabled={uploadingLogo}
                    className="w-full sm:w-auto"
                  >
                    <Camera className="w-4 h-4 mr-2" />
                    {formData.logo_url ? "Alterar Logo" : "Adicionar Logo"}
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          {/* Basic Information */}
          <Card className="p-6 border-0 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#C9A227]" />
              Informações Básicas
            </h2>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Nome da Barbearia *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: Barbearia Premium"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Conte aos seus clientes sobre sua barbearia, seus diferenciais e especialidades..."
                  rows={4}
                  className="mt-1"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Esta descrição aparece na página pública da sua barbearia
                </p>
              </div>
            </div>
          </Card>

          {/* Contact Information */}
          <Card className="p-6 border-0 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#C9A227]" />
              Informações de Contato
            </h2>
            
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Telefone</Label>
                <div className="relative mt-1">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 z-10" />
                  <PhoneInput
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="email">E-mail</Label>
                <div className="relative mt-1">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </Card>

          {/* Address */}
          <Card className="p-6 border-0 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#C9A227]" />
              Localização
            </h2>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="address">Endereço Completo</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Rua, número, bairro"
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2 sm:col-span-1">
                  <Label htmlFor="city">Cidade</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="São Paulo"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="state">Estado</Label>
                  <Input
                    id="state"
                    value={formData.state}
                    onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))}
                    placeholder="SP"
                    className="mt-1"
                    maxLength={2}
                  />
                </div>

                <div className="col-span-3 sm:col-span-1">
                  <Label htmlFor="zip_code">CEP</Label>
                  <Input
                    id="zip_code"
                    value={formData.zip_code}
                    onChange={(e) => setFormData(prev => ({ ...prev, zip_code: e.target.value }))}
                    placeholder="00000-000"
                    className="mt-1"
                  />
                </div>
              </div>
            </div>
          </Card>

          {/* Opening Hours */}
          <Card className="p-6 border-0 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#C9A227]" />
              Horário de Funcionamento
            </h2>
            
            <div className="space-y-3">
              {Object.entries(hours).map(([day, config]) => (
                <div key={day} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={config.enabled}
                      onCheckedChange={(checked) => setHours(prev => ({
                        ...prev,
                        [day]: { ...prev[day], enabled: checked }
                      }))}
                    />
                    <span className={`font-medium min-w-[80px] ${config.enabled ? "" : "text-gray-400"}`}>
                      {dayNames[day]}
                    </span>
                  </div>
                  {config.enabled ? (
                    <div className="flex items-center gap-2 ml-12 sm:ml-0">
                      <Input
                        type="time"
                        value={config.open}
                        onChange={(e) => setHours(prev => ({
                          ...prev,
                          [day]: { ...prev[day], open: e.target.value }
                        }))}
                        className="w-28"
                      />
                      <span className="text-gray-500">às</span>
                      <Input
                        type="time"
                        value={config.close}
                        onChange={(e) => setHours(prev => ({
                          ...prev,
                          [day]: { ...prev[day], close: e.target.value }
                        }))}
                        className="w-28"
                      />
                    </div>
                  ) : (
                    <span className="text-gray-400 ml-12 sm:ml-0">Fechado</span>
                  )}
                </div>
              ))}
            </div>
          </Card>

          {/* Save Button (mobile) */}
          <div className="sm:hidden">
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Salvar Alterações
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}