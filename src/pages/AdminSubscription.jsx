import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import {
  Check,
  X,
  Zap,
  Crown,
  Star,
  Loader2,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { goToLogin } from '@/lib/goToLogin';
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const plans = [
  {
    id: "free",
    name: "Gratuito",
    price: 0,
    description: "Para começar",
    features: [
      { text: "1 barbeiro", included: true },
      { text: "5 serviços", included: true },
      { text: "Agendamento online", included: true },
      { text: "Dashboard básico", included: true },
      { text: "Notificações por email", included: false },
      { text: "Relatórios avançados", included: false },
      { text: "Múltiplos barbeiros", included: false },
      { text: "Suporte prioritário", included: false },
    ]
  },
  {
    id: "basic",
    name: "Básico",
    price: 49.90,
    description: "Para barbearias em crescimento",
    popular: true,
    features: [
      { text: "Até 5 barbeiros", included: true },
      { text: "Serviços ilimitados", included: true },
      { text: "Agendamento online", included: true },
      { text: "Dashboard completo", included: true },
      { text: "Notificações por email", included: true },
      { text: "Relatórios básicos", included: true },
      { text: "Avaliações de clientes", included: true },
      { text: "Suporte prioritário", included: false },
    ]
  },
  {
    id: "pro",
    name: "Profissional",
    price: 99.90,
    description: "Para barbearias estabelecidas",
    features: [
      { text: "Barbeiros ilimitados", included: true },
      { text: "Serviços ilimitados", included: true },
      { text: "Agendamento online", included: true },
      { text: "Dashboard completo", included: true },
      { text: "Notificações por email e SMS", included: true },
      { text: "Relatórios avançados", included: true },
      { text: "Avaliações de clientes", included: true },
      { text: "Suporte prioritário 24/7", included: true },
    ]
  }
];

export default function AdminSubscription() {
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const { data: { user: currentUser }, error } = await supabase.auth.getUser();
      if (error || !currentUser) {
        goToLogin();
        return;
      }
      setUser(currentUser);
      
      const { data: barbershops, error: bError } = await supabase.from('barbershops').select('*').eq('owner_id', currentUser.id);
      if (!bError && barbershops && barbershops.length > 0) {
        setBarbershop(barbershops[0]);
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      goToLogin();
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectPlan = async (planId) => {
    if (planId === barbershop?.subscription_plan) {
      toast.info("Você já está neste plano");
      return;
    }

    // Here you would integrate with a payment provider like Stripe
    toast.info("Integração com pagamento será implementada em breve!");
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
      <div className="bg-[#0A0A0B] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl font-bold text-white">Planos e Assinatura</h1>
          <p className="text-gray-400 mt-2">
            Escolha o plano ideal para sua barbearia
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Current Plan Status */}
        {barbershop && (
          <Card className="p-6 border-0 shadow-sm mb-8 bg-gradient-to-r from-[#0A0A0B] to-[#1A1A1B] text-white">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#C9A227] flex items-center justify-center">
                  <Crown className="w-6 h-6 text-[#0A0A0B]" />
                </div>
                <div>
                  <p className="text-sm text-gray-400">Plano Atual</p>
                  <p className="text-xl font-bold capitalize">
                    {plans.find(p => p.id === barbershop.subscription_plan)?.name || "Gratuito"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Badge variant={barbershop.subscription_status === "active" ? "default" : "secondary"} className="bg-[#C9A227] text-[#0A0A0B]">
                  {barbershop.subscription_status === "trial" ? "Período de Teste" : 
                   barbershop.subscription_status === "active" ? "Ativo" : "Inativo"}
                </Badge>
                {barbershop.subscription_expires_at && (
                  <p className="text-sm text-gray-400">
                    Expira em: {format(new Date(barbershop.subscription_expires_at), "dd/MM/yyyy", { locale: ptBR })}
                  </p>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* Plans Grid */}
        <div className="grid md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isCurrentPlan = barbershop?.subscription_plan === plan.id;
            
            return (
              <Card 
                key={plan.id} 
                className={`relative p-6 border-2 transition-all ${
                  plan.popular 
                    ? "border-[#C9A227] shadow-lg scale-105" 
                    : "border-transparent shadow-sm hover:border-gray-200"
                } ${isCurrentPlan ? "ring-2 ring-[#C9A227] ring-offset-2" : ""}`}
              >
                {plan.popular && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#C9A227] text-[#0A0A0B]">
                    <Star className="w-3 h-3 mr-1 fill-current" />
                    Mais Popular
                  </Badge>
                )}

                <div className="text-center mb-6">
                  <h3 className="text-xl font-bold">{plan.name}</h3>
                  <p className="text-sm text-gray-500 mt-1">{plan.description}</p>
                  <div className="mt-4">
                    <span className="text-4xl font-bold">
                      {plan.price === 0 ? "Grátis" : `R$ ${plan.price.toFixed(2)}`}
                    </span>
                    {plan.price > 0 && <span className="text-gray-500">/mês</span>}
                  </div>
                </div>

                <ul className="space-y-3 mb-6">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      {feature.included ? (
                        <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                      ) : (
                        <X className="w-5 h-5 text-gray-300 flex-shrink-0" />
                      )}
                      <span className={feature.included ? "text-gray-700" : "text-gray-400"}>
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>

                <Button
                  onClick={() => handleSelectPlan(plan.id)}
                  disabled={isCurrentPlan}
                  className={`w-full ${
                    plan.popular
                      ? "bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
                      : isCurrentPlan
                      ? "bg-gray-100 text-gray-500"
                      : "bg-[#0A0A0B] hover:bg-[#1A1A1B] text-white"
                  }`}
                >
                  {isCurrentPlan ? (
                    "Plano Atual"
                  ) : plan.price === 0 ? (
                    "Selecionar"
                  ) : (
                    <>
                      <Zap className="w-4 h-4 mr-2" />
                      Fazer Upgrade
                    </>
                  )}
                </Button>
              </Card>
            );
          })}
        </div>

        {/* FAQ or Additional Info */}
        <Card className="p-6 border-0 shadow-sm mt-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#C9A227] flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold">Precisa de ajuda para escolher?</h4>
              <p className="text-sm text-gray-500 mt-1">
                Entre em contato conosco pelo email contato@barberpro.com ou pelo WhatsApp (11) 99999-9999. 
                Nossa equipe terá prazer em ajudá-lo a encontrar o plano ideal para sua barbearia.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}