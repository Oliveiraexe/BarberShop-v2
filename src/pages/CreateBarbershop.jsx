import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Scissors,
  Building2,
  MapPin,
  Phone,
  Mail,
  Camera,
  Loader2,
  CheckCircle,
  ArrowRight,
  Shield,
  Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import PhoneInput from "@/components/utils/PhoneInput";
import { useRecaptcha } from "@/components/utils/useRecaptcha";

export default function CreateBarbershop() {
  const navigate = useNavigate();
  const { verifyRecaptcha } = useRecaptcha();
  const [user, setUser] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingWithAI, setIsGeneratingWithAI] = useState(false);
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

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      // VERIFICAÇÃO 1: Verificar se tem permissão para criar barbearia
      if (!currentUser.can_create_barbershop && !currentUser.is_super_admin) {
        toast.error("❌ Você precisa adquirir um plano primeiro");
        navigate(createPageUrl("Pricing"));
        return;
      }
      
      // VERIFICAÇÃO 2: Verificar se já tem barbearia cadastrada
      const existingBarbershops = await base44.entities.Barbershop.filter({ owner_id: currentUser.id });
      if (existingBarbershops.length > 0) {
        toast.error("❌ Você já possui uma barbearia cadastrada");
        navigate(createPageUrl("AdminDashboard"));
        return;
      }
      
      setFormData(prev => ({ ...prev, email: currentUser.email }));
    } catch (error) {
      console.error("Erro ao carregar usuário:", error);
      toast.error("❌ Erro ao carregar seus dados. Faça login novamente.");
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const handleGenerateWithAI = async () => {
    if (!formData.name || formData.name.trim().length < 3) {
      toast.error("❌ Digite o nome da barbearia primeiro para gerar com IA");
      return;
    }

    setIsGeneratingWithAI(true);
    const loadingToast = toast.loading("🤖 IA gerando conteúdo profissional...");

    try {
      // 1. Gerar descrição com IA
      toast.loading("🤖 Gerando descrição...", { id: loadingToast });
      const descriptionResponse = await base44.integrations.Core.InvokeLLM({
        prompt: `Crie uma descrição profissional e atraente para uma barbearia chamada "${formData.name}". 
        A descrição deve ter 2-3 frases, ser convidativa e destacar qualidade, profissionalismo e atendimento.
        Seja criativo mas profissional. Não use emojis.`,
      });

      setFormData(prev => ({ 
        ...prev, 
        description: descriptionResponse 
      }));

      // 2. Gerar Logo com IA
      toast.loading("🤖 Gerando logo profissional...", { id: loadingToast });
      const logoResponse = await base44.integrations.Core.GenerateImage({
        prompt: `Professional modern barber shop logo for "${formData.name}", minimalist design, sharp scissors and comb icon, gold and black colors, clean background, high quality, business logo style`,
      });

      setFormData(prev => ({ 
        ...prev, 
        logo_url: logoResponse.url 
      }));

      // 3. Gerar Capa com IA
      toast.loading("🤖 Gerando foto de capa...", { id: loadingToast });
      const coverResponse = await base44.integrations.Core.GenerateImage({
        prompt: `Professional barber shop interior photo, modern and elegant barbershop, leather chairs, mirrors, professional lighting, clean and organized space, premium atmosphere, realistic photography style`,
      });

      setFormData(prev => ({ 
        ...prev, 
        cover_url: coverResponse.url 
      }));

      toast.success("✅ Conteúdo gerado com sucesso pela IA!", { id: loadingToast });
      toast.info("💡 Revise as informações e adicione endereço e contato");
    } catch (error) {
      console.error("Erro ao gerar com IA:", error);
      toast.error("❌ Erro ao gerar conteúdo. Tente novamente.", { id: loadingToast });
    } finally {
      setIsGeneratingWithAI(false);
    }
  };

  const handleImageUpload = async (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      toast.error("❌ Por favor, selecione um arquivo de imagem válido");
      return;
    }

    // Validar tamanho (máximo 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("❌ Imagem muito grande - tamanho máximo 5MB");
      return;
    }

    const loadingToast = toast.loading("Enviando imagem...");

    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, [field]: file_url }));
      toast.success("✅ Imagem carregada com sucesso!", { id: loadingToast });
    } catch (error) {
      console.error("Erro ao carregar imagem:", error);
      toast.error("❌ Erro ao carregar imagem. Tente novamente.", { id: loadingToast });
    }
  };

  const validateForm = () => {
    // Nome obrigatório
    if (!formData.name || formData.name.trim().length < 3) {
      toast.error("❌ Nome da barbearia deve ter no mínimo 3 caracteres");
      return false;
    }

    // Telefone - validação básica
    if (formData.phone && formData.phone.replace(/\D/g, '').length < 10) {
      toast.error("❌ Telefone inválido - deve ter 10 ou 11 dígitos");
      return false;
    }

    // Email - validação
    if (formData.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        toast.error("❌ E-mail inválido");
        return false;
      }
    }

    // CEP - validação básica
    if (formData.zip_code && formData.zip_code.replace(/\D/g, '').length !== 8) {
      toast.error("❌ CEP inválido - deve ter 8 dígitos");
      return false;
    }

    // Estado - 2 caracteres
    if (formData.state && formData.state.length !== 2) {
      toast.error("❌ Estado deve ter 2 caracteres (Ex: SP, RJ)");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validar formulário
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // VERIFICAÇÃO DE CAPTCHA
      const captchaValid = await verifyRecaptcha("create_barbershop");
      if (!captchaValid) {
        toast.error("❌ Verificação de segurança falhou. Tente novamente.");
        setIsSubmitting(false);
        return;
      }

      const slug = formData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

      const barbershopData = {
        ...formData,
        slug,
        owner_id: user.id,
        subscription_plan: "free",
        subscription_status: "trial",
        is_active: true,
        rating: 0,
        total_reviews: 0
      };

      await base44.entities.Barbershop.create(barbershopData);
      
      // Atualizar tipo de conta do usuário para dono de barbearia
      await base44.auth.updateMe({ 
        account_type: "barbershop_owner"
      });
      
      toast.success("✅ Barbearia criada com sucesso!");
      
      // Dar tempo para ver a mensagem antes de navegar
      setTimeout(() => {
        navigate(createPageUrl("AdminDashboard"));
      }, 1000);
    } catch (error) {
      console.error("Erro ao criar barbearia:", error);
      const errorMsg = error?.message || "Erro desconhecido";
      toast.error(`❌ Não foi possível criar sua barbearia: ${errorMsg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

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
      <div className="bg-[#0A0A0B] py-12">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center mx-auto mb-4">
            <Scissors className="w-8 h-8 text-[#0A0A0B]" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Cadastre sua Barbearia
          </h1>
          <p className="text-gray-400 mt-2">
            Comece a receber agendamentos online hoje mesmo
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 -mt-4">
        <Card className="p-6 sm:p-8 border-0 shadow-lg">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Images */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Camera className="w-5 h-5 text-[#C9A227]" />
                Imagens
              </h2>
              
              <div className="grid sm:grid-cols-2 gap-4">
                {/* Logo */}
                <div>
                  <Label>Logo da Barbearia</Label>
                  <div className="mt-2 relative">
                    <div className="w-full h-32 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden bg-gray-50">
                      {formData.logo_url ? (
                        <img src={formData.logo_url} alt="Logo" className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center">
                          <Camera className="w-8 h-8 text-gray-400 mx-auto" />
                          <p className="text-sm text-gray-500 mt-1">Clique para enviar</p>
                        </div>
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

                {/* Cover */}
                <div>
                  <Label>Foto de Capa</Label>
                  <div className="mt-2 relative">
                    <div className="w-full h-32 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden bg-gray-50">
                      {formData.cover_url ? (
                        <img src={formData.cover_url} alt="Capa" className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center">
                          <Camera className="w-8 h-8 text-gray-400 mx-auto" />
                          <p className="text-sm text-gray-500 mt-1">Clique para enviar</p>
                        </div>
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
            </div>

            {/* Basic Info */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#C9A227]" />
                  Informações Básicas
                </h2>
                <Button
                  type="button"
                  onClick={handleGenerateWithAI}
                  disabled={isGeneratingWithAI || !formData.name}
                  variant="outline"
                  className="border-[#C9A227] text-[#C9A227] hover:bg-[#C9A227] hover:text-[#0A0A0B]"
                >
                  {isGeneratingWithAI ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Gerando...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Gerar com IA
                    </>
                  )}
                </Button>
              </div>

              <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-3 text-sm">
                <p className="text-purple-900 font-medium flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Dica: Digite o nome e clique em "Gerar com IA"
                </p>
                <p className="text-purple-700 text-xs mt-1">
                  A IA criará descrição profissional, logo e foto de capa automaticamente!
                </p>
              </div>
              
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
                  placeholder="Conte um pouco sobre sua barbearia..."
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Telefone</Label>
                  <div className="relative mt-1">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 z-10" />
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
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="contato@barbearia.com"
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#C9A227]" />
                Endereço
              </h2>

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

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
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
                  />
                </div>

                <div>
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

            {/* Features */}
            <div className="bg-[#C9A227]/10 rounded-xl p-4">
              <h3 className="font-semibold text-[#0A0A0B] mb-3">
                Você terá acesso a:
              </h3>
              <div className="grid sm:grid-cols-2 gap-2">
                {[
                  "Agenda online 24h",
                  "Gestão de barbeiros",
                  "Controle de serviços",
                  "Dashboard com métricas",
                  "Notificações automáticas",
                  "Avaliações de clientes"
                ].map((feature) => (
                  <div key={feature} className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-[#C9A227]" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Submit */}
            <Button
              type="submit"
              disabled={isSubmitting || isGeneratingWithAI}
              className="w-full h-12 bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] font-semibold text-lg"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  Criando...
                </>
              ) : (
                <>
                  Criar Minha Barbearia
                  <ArrowRight className="w-5 h-5 ml-2" />
                </>
              )}
            </Button>

            {/* reCAPTCHA Badge Info */}
            <p className="text-xs text-gray-500 text-center flex items-center justify-center gap-1">
              <Shield className="w-3 h-3" />
              Protegido por reCAPTCHA v3
            </p>
          </form>
        </Card>
      </div>
    </div>
  );
}