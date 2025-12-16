import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Check,
  X,
  Zap,
  Crown,
  Star,
  Scissors,
  Users,
  Calendar,
  BarChart,
  Bell,
  Headphones
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const plans = [
  {
    id: "free",
    name: "Gratuito",
    price: 0,
    description: "Perfeito para testar a plataforma",
    features: [
      { text: "1 barbeiro cadastrado", included: true },
      { text: "Até 5 serviços", included: true },
      { text: "Agendamento online 24h", included: true },
      { text: "Dashboard básico", included: true },
      { text: "Notificações por email", included: false },
      { text: "Relatórios de vendas", included: false },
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
      { text: "Agendamento online 24h", included: true },
      { text: "Dashboard completo", included: true },
      { text: "Notificações por email", included: true },
      { text: "Relatórios básicos", included: true },
      { text: "Gestão de avaliações", included: true },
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
      { text: "Agendamento online 24h", included: true },
      { text: "Dashboard avançado", included: true },
      { text: "Notificações email + SMS", included: true },
      { text: "Relatórios avançados", included: true },
      { text: "Gestão completa", included: true },
      { text: "Suporte prioritário 24/7", included: true },
    ]
  }
];

const benefits = [
  { icon: Calendar, title: "Agenda Online 24h", description: "Seus clientes podem agendar a qualquer hora do dia" },
  { icon: Users, title: "Gestão de Equipe", description: "Gerencie todos os barbeiros em um só lugar" },
  { icon: BarChart, title: "Relatórios Completos", description: "Acompanhe o crescimento do seu negócio" },
  { icon: Bell, title: "Notificações Automáticas", description: "Lembre seus clientes dos agendamentos" },
  { icon: Star, title: "Avaliações", description: "Colete e gerencie avaliações dos clientes" },
  { icon: Headphones, title: "Suporte Dedicado", description: "Time pronto para ajudar você" },
];

export default function Pricing() {
  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Hero */}
      <div className="bg-[#0A0A0B] py-16 lg:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Badge className="bg-[#C9A227]/20 text-[#C9A227] border-0 mb-4">
            <Zap className="w-3 h-3 mr-1" />
            Planos flexíveis
          </Badge>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
            Escolha o plano ideal para sua{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C9A227] to-[#E8D48A]">
              barbearia
            </span>
          </h1>
          <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">
            Comece gratuitamente e faça upgrade quando precisar. Sem contratos, cancele quando quiser.
          </p>
        </div>
      </div>

      {/* Plans */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12">
        <div className="grid md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <Card 
              key={plan.id} 
              className={`relative p-6 border-2 transition-all ${
                plan.popular 
                  ? "border-[#C9A227] shadow-xl scale-105 z-10" 
                  : "border-transparent shadow-lg"
              }`}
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

              {plan.price === 0 ? (
                <Link to={createPageUrl("CreateBarbershop")}>
                  <Button className="w-full bg-[#0A0A0B] hover:bg-[#1A1A1B] text-white">
                    Começar Grátis
                  </Button>
                </Link>
              ) : (
                <Link to={createPageUrl(`Checkout?plan=${plan.id}`)}>
                  <Button
                    className={`w-full ${
                      plan.popular
                        ? "bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
                        : "bg-[#0A0A0B] hover:bg-[#1A1A1B] text-white"
                    }`}
                  >
                    Assinar Agora
                  </Button>
                </Link>
              )}
            </Card>
          ))}
        </div>
      </div>

      {/* Benefits */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-[#0A0A0B]">
            Tudo que você precisa para gerenciar sua barbearia
          </h2>
          <p className="text-gray-500 mt-2">
            Recursos poderosos para impulsionar seu negócio
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {benefits.map((benefit, idx) => (
            <div key={idx} className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center mx-auto mb-4">
                <benefit.icon className="w-7 h-7 text-[#0A0A0B]" />
              </div>
              <h3 className="font-semibold text-lg">{benefit.title}</h3>
              <p className="text-gray-500 mt-1">{benefit.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="bg-[#0A0A0B] py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center mx-auto mb-6">
            <Scissors className="w-8 h-8 text-[#0A0A0B]" />
          </div>
          <h2 className="text-3xl font-bold text-white">
            Pronto para transformar sua barbearia?
          </h2>
          <p className="text-gray-400 mt-2 mb-8">
            Comece hoje mesmo e veja a diferença no seu negócio
          </p>
          <Link to={createPageUrl("CreateBarbershop")}>
            <Button size="lg" className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] font-semibold px-8">
              Criar Minha Barbearia Grátis
            </Button>
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-[#0A0A0B] border-t border-[#2A2A2B] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center">
                <Scissors className="w-4 h-4 text-[#0A0A0B]" />
              </div>
              <span className="text-white font-bold">BarberPro</span>
            </div>
            <p className="text-gray-500 text-sm">
              © 2024 BarberPro. Todos os direitos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}