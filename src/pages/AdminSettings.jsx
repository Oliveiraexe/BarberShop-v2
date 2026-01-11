import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { UploadFile } from "@/api/integrations";
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Camera,
  Clock,
  Save,
  Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import PhoneInput from "@/components/utils/PhoneInput";
import { goToLogin } from "@/lib/goToLogin";

const defaultHours = {
  monday: { open: "09:00", close: "20:00", enabled: true },
  tuesday: { open: "09:00", close: "20:00", enabled: true },
  wednesday: { open: "09:00", close: "20:00", enabled: true },
  thursday: { open: "09:00", close: "20:00", enabled: true },
  friday: { open: "09:00", close: "20:00", enabled: true },
  saturday: { open: "09:00", close: "18:00", enabled: true },
  sunday: { open: "09:00", close: "13:00", enabled: false },
};

const dayNames = {
  monday: "Segunda-feira",
  tuesday: "Terça-feira",
  wednesday: "Quarta-feira",
  thursday: "Quinta-feira",
  friday: "Sexta-feira",
  saturday: "Sábado",
  sunday: "Domingo"
};

export default function AdminSettings() {
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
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
        goToLogin(window.location.pathname);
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
      goToLogin(window.location.pathname);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = async (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const { file_url } = await UploadFile({ file });
      setFormData(prev => ({ ...prev, [field]: file_url }));
      toast.success("Imagem carregada!");
    } catch (error) {
      console.error('Upload error', error);
      toast.error("Erro ao carregar imagem");
    }
  };

  const handleSaveInfo = async () => {
    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from('barbershops')
        .update(formData)
        .eq('id', barbershop.id);
      if (error) throw error;
      toast.success("Informações atualizadas!");
    } catch (error) {
      console.error('Erro ao salvar info:', error);
      toast.error("Erro ao salvar");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveHours = async () => {
    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from('barbershops')
        .update({ opening_hours: hours })
        .eq('id', barbershop.id);
      if (error) throw error;
      toast.success("Horários atualizados!");
    } catch (error) {
      console.error('Erro ao salvar horários:', error);
      toast.error("Erro ao salvar");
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

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-2xl font-bold text-[#0A0A0B]">Configurações</h1>
          <p className="text-gray-500 mt-1">Gerencie as informações da sua barbearia</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="info" className="w-full">
          <TabsList className="w-full justify-start bg-transparent border-b rounded-none p-0 h-auto mb-6">
            <TabsTrigger 
              value="info" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#C9A227] data-[state=active]:text-[#C9A227] px-6 py-3"
            >
              <Building2 className="w-4 h-4 mr-2" />
              Informações
            </TabsTrigger>
            <TabsTrigger 
              value="hours"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#C9A227] data-[state=active]:text-[#C9A227] px-6 py-3"
            >
              <Clock className="w-4 h-4 mr-2" />
              Horários
            </TabsTrigger>
          </TabsList>

          <TabsContent value="info">
            <Card className="p-6 border-0 shadow-sm">
              <form className="space-y-6">
                {/* Images */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Logo</Label>
                    <div className="mt-2 relative">
                      <div className="w-full h-32 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden bg-gray-50">
                        {formData.logo_url ? (
                          <img src={formData.logo_url} alt="Logo" className="w-full h-full object-cover" />
                        ) : (
                          <Camera className="w-8 h-8 text-gray-400" />
                        )}
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, "logo_url")}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Capa</Label>
                    <div className="mt-2 relative">
                      <div className="w-full h-32 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden bg-gray-50">
                        {formData.cover_url ? (
                          <img src={formData.cover_url} alt="Capa" className="w-full h-full object-cover" />
                        ) : (
                          <Camera className="w-8 h-8 text-gray-400" />
                        )}
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, "cover_url")}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <Label htmlFor="name">Nome da Barbearia</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="description">Descrição</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    className="mt-1"
                  />
                </div>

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

                <div>
                  <Label htmlFor="address">Endereço</Label>
                  <div className="relative mt-1">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="address"
                      value={formData.address}
                      onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="city">Cidade</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">Estado</Label>
                    <Input
                      id="state"
                      value={formData.state}
                      onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="zip_code">CEP</Label>
                    <Input
                      id="zip_code"
                      value={formData.zip_code}
                      onChange={(e) => setFormData(prev => ({ ...prev, zip_code: e.target.value }))}
                      className="mt-1"
                    />
                  </div>
                </div>

                <Button
                  type="button"
                  onClick={handleSaveInfo}
                  disabled={isSaving}
                  className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                  Salvar Informações
                </Button>
              </form>
            </Card>
          </TabsContent>

          <TabsContent value="hours">
            <Card className="p-6 border-0 shadow-sm">
              <div className="space-y-4">
                {Object.entries(hours).map(([day, config]) => (
                  <div key={day} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-4">
                      <Switch
                        checked={config.enabled}
                        onCheckedChange={(checked) => setHours(prev => ({
                          ...prev,
                          [day]: { ...prev[day], enabled: checked }
                        }))}
                      />
                      <span className={`font-medium ${config.enabled ? "" : "text-gray-400"}`}>
                        {dayNames[day]}
                      </span>
                    </div>
                    {config.enabled ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          value={config.open}
                          onChange={(e) => setHours(prev => ({
                            ...prev,
                            [day]: { ...prev[day], open: e.target.value }
                          }))}
                          className="w-32"
                        />
                        <span className="text-gray-500">às</span>
                        <Input
                          type="time"
                          value={config.close}
                          onChange={(e) => setHours(prev => ({
                            ...prev,
                            [day]: { ...prev[day], close: e.target.value }
                          }))}
                          className="w-32"
                        />
                      </div>
                    ) : (
                      <span className="text-gray-400">Fechado</span>
                    )}
                  </div>
                ))}

                <Button
                  type="button"
                  onClick={handleSaveHours}
                  disabled={isSaving}
                  className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] mt-4"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                  Salvar Horários
                </Button>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}