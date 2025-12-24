import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { InvokeLLM } from "@/api/integrations";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Sparkles, 
  Mail, 
  Share2, 
  Target,
  Loader2,
  Send,
  Copy,
  Check,
  Gift,
  TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { hasFeature } from "@/components/utils/PlanFeatures";

export default function AdminMarketing() {
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [emailCampaign, setEmailCampaign] = useState(null);
  const [socialPost, setSocialPost] = useState(null);
  const [promoSuggestions, setPromoSuggestions] = useState(null);
  const [copied, setCopied] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user: currentUser }, error } = await supabase.auth.getUser();
      if (error || !currentUser) {
        window.location.href = `/login?next=${window.location.pathname}`;
        return;
      }
      setUser(currentUser);

      const { data: shops, error: shopsError } = await supabase.from('barbershops').select('*').eq('owner_id', currentUser.id);
      if (shopsError) throw shopsError;
      if (shops && shops.length > 0) {
        setBarbershop(shops[0]);
      }
    } catch (error) {
      window.location.href = `/login?next=${window.location.pathname}`;
    }
  };

  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .eq('status', 'completed');

n      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop,
  });

  const { data: services = [] } = useQuery({
    queryKey: ["services", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .eq('is_active', true)
        .order('name');

n      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop,
  });

  const canUseAI = barbershop && hasFeature(barbershop.subscription_plan, "ai_marketing");

  const generateEmailCampaign = async () => {
    if (!canUseAI) {
      toast.error("Upgrade para o plano PRO para usar IA de Marketing");
      return;
    }

    setIsGenerating(true);
    const loadingToast = toast.loading("🤖 IA criando campanha de email...");

    try {
      const clientSegments = {
        new_clients: appointments.filter(a => {
          const clientAppts = appointments.filter(x => x.client_id === a.client_id);
          return clientAppts.length === 1;
        }).length,
        regular_clients: appointments.filter(a => {
          const clientAppts = appointments.filter(x => x.client_id === a.client_id);
          return clientAppts.length >= 3;
        }).length,
        inactive_clients: 0 // Simplified
      };

      const response = await InvokeLLM({
        prompt: `Crie 3 campanhas de email marketing para a barbearia "${barbershop.name}":

Dados:
- Clientes novos: ${clientSegments.new_clients}
- Clientes regulares: ${clientSegments.regular_clients}
- Serviços: ${services.map(s => s.name).join(", ")}

Crie campanhas para:
1. NOVOS CLIENTES: Email de boas-vindas com desconto
2. CLIENTES REGULARES: Programa de fidelidade ou pacote
3. CLIENTES INATIVOS: Campanha de reativação

Para cada campanha, forneça:
- Assunto do email (criativo e atrativo)
- Corpo do email (profissional, persuasivo, 200-300 palavras)
- Call-to-action claro
- Segmento alvo

Formato: Markdown com seções claras.`,
      });

      setEmailCampaign(response);
      toast.success("✅ Campanhas geradas!", { id: loadingToast });
    } catch (error) {
      toast.error("Erro ao gerar campanhas", { id: loadingToast });
    } finally {
      setIsGenerating(false);
    }
  };

  const generateSocialPost = async () => {
    if (!canUseAI) {
      toast.error("Upgrade para o plano PRO para usar IA de Marketing");
      return;
    }

    setIsGenerating(true);
    const loadingToast = toast.loading("🤖 IA criando posts para redes sociais...");

    try {
      const response = await InvokeLLM({
        prompt: `Crie 5 posts para redes sociais (Instagram/Facebook) para a barbearia "${barbershop.name}":

Serviços oferecidos: ${services.map(s => s.name).join(", ")}

Crie posts sobre:
1. PROMOÇÃO FLASH: Desconto em serviço específico
2. DICA DE CUIDADOS: Dica profissional de cuidado com barba/cabelo
3. ANTES E DEPOIS: Post engajador sobre transformação
4. DEPOIMENTO: Template de depoimento de cliente satisfeito
5. AGENDAMENTO: Call-to-action para agendar horário

Para cada post:
- Texto cativante (100-150 caracteres)
- Hashtags relevantes
- Emoji adequado
- Call-to-action

Formato simples e direto.`,
      });

      setSocialPost(response);
      toast.success("✅ Posts gerados!", { id: loadingToast });
    } catch (error) {
      toast.error("Erro ao gerar posts", { id: loadingToast });
    } finally {
      setIsGenerating(false);
    }
  };

  const generatePromoSuggestions = async () => {
    if (!canUseAI) {
      toast.error("Upgrade para o plano PRO para usar IA de Marketing");
      return;
    }

    setIsGenerating(true);
    const loadingToast = toast.loading("🤖 IA sugerindo promoções personalizadas...");

    try {
      const serviceStats = services.map(s => ({
        name: s.name,
        price: s.price,
        bookings: appointments.filter(a => a.service_id === s.id).length
      }));

      const response = await InvokeLLM({
        prompt: `Analise os dados e sugira 5 pacotes/promoções para atrair mais clientes:

Serviços e desempenho:
${JSON.stringify(serviceStats, null, 2)}

Sugira promoções criativas:
1. PACOTE COMBO: Combine serviços complementares
2. HORÁRIO VAZIO: Promoção para horários com baixa demanda
3. FIDELIDADE: Promoção para clientes recorrentes
4. INDICAÇÃO: Programa de indicação com benefício
5. PRIMEIRA VISITA: Oferta especial para novos clientes

Para cada promoção:
- Nome criativo
- Descrição clara
- Valor/desconto sugerido
- Público-alvo
- Duração recomendada
- Previsão de impacto

Seja criativo e específico!`,
      });

      setPromoSuggestions(response);
      toast.success("✅ Promoções sugeridas!", { id: loadingToast });
    } catch (error) {
      toast.error("Erro ao gerar sugestões", { id: loadingToast });
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copiado!");
    setTimeout(() => setCopied(false), 2000);
  };

  if (!barbershop) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0B]">
                Marketing com IA
              </h1>
              <p className="text-gray-500 text-sm sm:text-base">
                Crie campanhas e conteúdos automaticamente
              </p>
            </div>
          </div>

          {!canUseAI && (
            <Card className="p-4 border-2 border-yellow-200 bg-yellow-50 mt-4">
              <div className="flex items-start gap-3">
                <TrendingUp className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-yellow-900">
                    Recurso Exclusivo do Plano PRO
                  </p>
                  <p className="text-sm text-yellow-700 mt-1">
                    Faça upgrade para usar IA de Marketing e aumentar seus clientes automaticamente
                  </p>
                  <Button size="sm" className="mt-3 bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
                    Fazer Upgrade
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* AI Actions */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 border-0 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                <Mail className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Email Marketing</h3>
                <Badge className="mt-1 bg-blue-100 text-blue-800 text-xs">IA Criativa</Badge>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Campanhas de email segmentadas por perfil de cliente com conteúdo persuasivo
            </p>
            <Button
              onClick={generateEmailCampaign}
              disabled={isGenerating || !canUseAI}
              className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Gerando...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Criar Campanhas
                </>
              )}
            </Button>
          </Card>

          <Card className="p-6 border-0 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <Share2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Posts Sociais</h3>
                <Badge className="mt-1 bg-purple-100 text-purple-800 text-xs">IA Criativa</Badge>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Conteúdo otimizado para Instagram e Facebook com hashtags e engajamento
            </p>
            <Button
              onClick={generateSocialPost}
              disabled={isGenerating || !canUseAI}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Gerando...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Gerar Posts
                </>
              )}
            </Button>
          </Card>

          <Card className="p-6 border-0 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center">
                <Gift className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Promoções</h3>
                <Badge className="mt-1 bg-orange-100 text-orange-800 text-xs">IA Estratégica</Badge>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Pacotes e promoções personalizadas baseadas em dados para atrair clientes
            </p>
            <Button
              onClick={generatePromoSuggestions}
              disabled={isGenerating || !canUseAI}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Gerando...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Sugerir Promoções
                </>
              )}
            </Button>
          </Card>
        </div>

        {/* Results */}
        {emailCampaign && (
          <Card className="p-6 border-0 shadow-sm mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-blue-600" />
                <h2 className="text-xl font-bold">Campanhas de Email</h2>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyToClipboard(emailCampaign)}
              >
                {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                Copiar
              </Button>
            </div>
            <div className="prose max-w-none">
              <div className="bg-blue-50 rounded-lg p-4 whitespace-pre-wrap text-sm">
                {emailCampaign}
              </div>
            </div>
          </Card>
        )}

        {socialPost && (
          <Card className="p-6 border-0 shadow-sm mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Share2 className="w-5 h-5 text-purple-600" />
                <h2 className="text-xl font-bold">Posts para Redes Sociais</h2>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyToClipboard(socialPost)}
              >
                {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                Copiar
              </Button>
            </div>
            <div className="prose max-w-none">
              <div className="bg-purple-50 rounded-lg p-4 whitespace-pre-wrap text-sm">
                {socialPost}
              </div>
            </div>
          </Card>
        )}

        {promoSuggestions && (
          <Card className="p-6 border-0 shadow-sm mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Gift className="w-5 h-5 text-orange-600" />
                <h2 className="text-xl font-bold">Sugestões de Promoções</h2>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyToClipboard(promoSuggestions)}
              >
                {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                Copiar
              </Button>
            </div>
            <div className="prose max-w-none">
              <div className="bg-orange-50 rounded-lg p-4 whitespace-pre-wrap text-sm">
                {promoSuggestions}
              </div>
            </div>
          </Card>
        )}

        {!emailCampaign && !socialPost && !promoSuggestions && canUseAI && (
          <Card className="p-12 border-0 shadow-sm text-center">
            <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600 mb-2">
              Comece a criar conteúdo com IA
            </h3>
            <p className="text-gray-500">
              Clique em um dos botões acima para gerar conteúdo automaticamente
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}