import React, { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Rocket,
  CheckCircle,
  Loader2,
  Package,
  Users,
  Scissors,
  Calendar
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

export default function InitializeDemo() {
  const navigate = useNavigate();
  const [isInitializing, setIsInitializing] = useState(false);
  const [progress, setProgress] = useState([]);

  const addProgress = (message) => {
    setProgress(prev => [...prev, message]);
  };

  const initializeDemo = async () => {
    setIsInitializing(true);
    setProgress([]);

    try {
      // 1. Criar planos de assinatura
      addProgress("Criando planos de assinatura...");
      const plans = [
        {
          name: "Gratuito",
          slug: "free",
          description: "Perfeito para testar a plataforma",
          price_monthly: 0,
          price_yearly: 0,
          features: [
            "1 barbeiro cadastrado",
            "Até 5 serviços",
            "Agendamento online 24h",
            "Dashboard básico"
          ],
          limits: {
            max_barbers: 1,
            max_services: 5,
            max_appointments_month: 50
          },
          is_active: true,
          is_featured: false,
          display_order: 1
        },
        {
          name: "Básico",
          slug: "basic",
          description: "Para barbearias em crescimento",
          price_monthly: 49.90,
          price_yearly: 499.00,
          features: [
            "Até 5 barbeiros",
            "Serviços ilimitados",
            "Agendamento online 24h",
            "Dashboard completo",
            "Notificações por email",
            "Relatórios básicos"
          ],
          limits: {
            max_barbers: 5,
            max_services: 999,
            max_appointments_month: 500
          },
          is_active: true,
          is_featured: true,
          display_order: 2
        },
        {
          name: "Profissional",
          slug: "pro",
          description: "Para barbearias estabelecidas",
          price_monthly: 99.90,
          price_yearly: 999.00,
          features: [
            "Barbeiros ilimitados",
            "Serviços ilimitados",
            "Agendamento online 24h",
            "Dashboard avançado",
            "Notificações email + SMS",
            "Relatórios avançados",
            "Suporte prioritário 24/7"
          ],
          limits: {
            max_barbers: 999,
            max_services: 999,
            max_appointments_month: 9999
          },
          is_active: true,
          is_featured: false,
          display_order: 3
        }
      ];

      // Inserir planos em lote
      const { data: createdPlans, error: plansError } = await supabase
        .from('subscription_plans')
        .insert(plans)
        .select();
      if (plansError) throw plansError;
      addProgress("✓ 3 planos criados com sucesso");

      // 2. Marcar usuário atual como super admin
      addProgress("Configurando permissões de super admin...");
      const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
      if (userError || !currentUser) throw new Error('Usuário não autenticado');
      const { data: updatedUser, error: updateUserError } = await supabase
        .from('users')
        .update({ is_super_admin: true })
        .eq('id', currentUser.id)
        .select()
        .single();
      if (updateUserError) throw updateUserError;
      addProgress("✓ Você agora é super admin!");

      // 3. Criar barbearias de exemplo
      addProgress("Criando barbearias de demonstração...");
      const demoBarbershops = [
        {
          name: "Barbearia Premium Center",
          slug: "premium-center",
          description: "Barbearia moderna com serviços premium e ambiente sofisticado",
          phone: "(11) 98765-4321",
          email: "contato@premiumcenter.com",
          address: "Rua das Flores, 123",
          city: "São Paulo",
          state: "SP",
          zip_code: "01310-100",
          owner_id: currentUser.id,
          subscription_plan: "pro",
          subscription_status: "active",
          is_active: true,
          rating: 4.8,
          total_reviews: 127
        },
        {
          name: "Barber Shop Tradicional",
          slug: "tradicional",
          description: "Tradição e qualidade há mais de 20 anos",
          phone: "(11) 97654-3210",
          email: "contato@tradicional.com",
          address: "Avenida Paulista, 456",
          city: "São Paulo",
          state: "SP",
          zip_code: "01310-200",
          owner_id: currentUser.id,
          subscription_plan: "basic",
          subscription_status: "active",
          is_active: true,
          rating: 4.5,
          total_reviews: 89
        },
        {
          name: "Studio Cortes",
          slug: "studio-cortes",
          description: "Cortes modernos e estilo único",
          phone: "(11) 96543-2109",
          email: "contato@studiocortes.com",
          address: "Rua Augusta, 789",
          city: "São Paulo",
          state: "SP",
          zip_code: "01305-100",
          owner_id: currentUser.id,
          subscription_plan: "free",
          subscription_status: "trial",
          is_active: true,
          rating: 4.3,
          total_reviews: 45
        }
      ];

      // Criar barbearias de exemplo em lote
      const { data: createdBarbershops, error: createdShopsError } = await supabase
        .from('barbershops')
        .insert(demoBarbershops)
        .select();
      if (createdShopsError) throw createdShopsError;
      addProgress("✓ 3 barbearias criadas");

      // 4. Criar barbeiros para cada barbearia
      addProgress("Criando barbeiros de exemplo...");
      const barberNames = [
        { name: "Carlos Silva", specialties: ["Corte Clássico", "Barba"] },
        { name: "Rafael Santos", specialties: ["Corte Moderno", "Design"] },
        { name: "Fernando Costa", specialties: ["Degradê", "Barba"] },
        { name: "Lucas Oliveira", specialties: ["Corte Social", "Sobrancelha"] }
      ];

      // Criar barbeiros para cada barbearia
      const barberInserts = [];
      for (const shop of createdBarbershops) {
        const numBarbers = shop.subscription_plan === "free" ? 1 : 3;
        for (let i = 0; i < numBarbers; i++) {
          const barberData = barberNames[i % barberNames.length];
          barberInserts.push({
            barbershop_id: shop.id,
            name: barberData.name,
            specialties: barberData.specialties,
            commission_percentage: 50,
            is_active: true,
            rating: 4.5 + Math.random() * 0.5,
            total_reviews: Math.floor(Math.random() * 50) + 10
          });
        }
      }
      if (barberInserts.length > 0) {
        const { data: createdBarbers, error: barbersError } = await supabase
          .from('barbers')
          .insert(barberInserts)
          .select();
        if (barbersError) throw barbersError;
      }
      addProgress("✓ Barbeiros criados");

      // 5. Criar serviços para cada barbearia
      addProgress("Criando serviços de exemplo...");
      const services = [
        { name: "Corte Masculino", price: 45, duration: 30, category: "corte" },
        { name: "Barba", price: 35, duration: 20, category: "barba" },
        { name: "Corte + Barba", price: 70, duration: 45, category: "combo" },
        { name: "Sobrancelha", price: 15, duration: 10, category: "sobrancelha" },
        { name: "Degradê", price: 50, duration: 35, category: "corte" }
      ];

      const serviceInserts = [];
      for (const shop of createdBarbershops) {
        for (const service of services) {
          serviceInserts.push({ barbershop_id: shop.id, ...service, is_active: true });
        }
      }
      if (serviceInserts.length > 0) {
        const { data: createdServices, error: servicesError } = await supabase
          .from('services')
          .insert(serviceInserts)
          .select();
        if (servicesError) throw servicesError;
      }
      addProgress("✓ Serviços criados");

      // 6. Criar alguns agendamentos de exemplo
      addProgress("Criando agendamentos de exemplo...");
      const today = new Date();
      const { data: allBarbers, error: barbersListError } = await supabase.from('barbers').select('*');
      if (barbersListError) throw barbersListError;
      const { data: allServices, error: servicesListError } = await supabase.from('services').select('*');
      if (servicesListError) throw servicesListError;

      const appointmentInserts = [];
      for (let i = 0; i < 10; i++) {
        const barber = allBarbers[Math.floor(Math.random() * allBarbers.length)];
        const service = allServices.find(s => s.barbershop_id === barber.barbershop_id) || allServices[0];
        const date = new Date(today);
        date.setDate(date.getDate() + Math.floor(Math.random() * 7) - 3);
        appointmentInserts.push({
          barbershop_id: barber.barbershop_id,
          barber_id: barber.id,
          client_id: currentUser.id,
          client_name: currentUser.full_name || "Cliente Demo",
          client_email: currentUser.email,
          client_phone: "(11) 99999-9999",
          service_id: service.id,
          service_name: service.name,
          service_price: service.price,
          service_duration: service.duration,
          date: date.toISOString().split('T')[0],
          time: `${9 + Math.floor(Math.random() * 8)}:00`,
          status: ["pending", "confirmed", "completed"][Math.floor(Math.random() * 3)]
        });
      }
      if (appointmentInserts.length > 0) {
        const { data: createdAppointments, error: appointmentsError } = await supabase
          .from('appointments')
          .insert(appointmentInserts)
          .select();
        if (appointmentsError) throw appointmentsError;
      }
      addProgress("✓ Agendamentos criados");

      addProgress("✓ Demonstração inicializada com sucesso!");
      toast.success("Sistema demo pronto para uso!");
      
      setTimeout(() => {
        navigate(createPageUrl("SuperAdminPlans"));
      }, 2000);

    } catch (error) {
      console.error("Error initializing demo:", error);
      toast.error("Erro ao inicializar demo: " + error.message);
      addProgress("✗ Erro: " + error.message);
    } finally {
      setIsInitializing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center mx-auto mb-4">
            <Rocket className="w-8 h-8 text-[#0A0A0B]" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Inicializar Conta Demo</h1>
          <p className="text-gray-500">
            Configure o sistema com dados de demonstração para testes
          </p>
        </div>

        <div className="space-y-4 mb-8">
          <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
            <Package className="w-5 h-5 text-[#C9A227] mt-0.5" />
            <div>
              <p className="font-medium">3 Planos de Assinatura</p>
              <p className="text-sm text-gray-500">Gratuito, Básico e Profissional</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
            <Users className="w-5 h-5 text-[#C9A227] mt-0.5" />
            <div>
              <p className="font-medium">3 Barbearias de Exemplo</p>
              <p className="text-sm text-gray-500">Com diferentes planos e configurações</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
            <Scissors className="w-5 h-5 text-[#C9A227] mt-0.5" />
            <div>
              <p className="font-medium">Barbeiros e Serviços</p>
              <p className="text-sm text-gray-500">Dados prontos para demonstração</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
            <Calendar className="w-5 h-5 text-[#C9A227] mt-0.5" />
            <div>
              <p className="font-medium">Agendamentos de Exemplo</p>
              <p className="text-sm text-gray-500">Histórico e agendamentos futuros</p>
            </div>
          </div>
        </div>

        {progress.length > 0 && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg max-h-48 overflow-y-auto">
            {progress.map((msg, idx) => (
              <div key={idx} className="flex items-center gap-2 text-sm mb-1">
                {msg.startsWith("✓") ? (
                  <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                ) : msg.startsWith("✗") ? (
                  <span className="text-red-600">✗</span>
                ) : (
                  <Loader2 className="w-4 h-4 animate-spin text-[#C9A227] flex-shrink-0" />
                )}
                <span className={msg.startsWith("✗") ? "text-red-600" : ""}>{msg}</span>
              </div>
            ))}
          </div>
        )}

        <Button
          onClick={initializeDemo}
          disabled={isInitializing}
          className="w-full h-12 bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] font-semibold"
        >
          {isInitializing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Inicializando...
            </>
          ) : (
            <>
              <Rocket className="w-5 h-5 mr-2" />
              Inicializar Demonstração
            </>
          )}
        </Button>

        <p className="text-xs text-gray-500 text-center mt-4">
          Esta ação irá criar dados de exemplo no sistema. Você poderá excluí-los depois.
        </p>
      </Card>
    </div>
  );
}