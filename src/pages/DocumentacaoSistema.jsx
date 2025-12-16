import React from "react";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

export default function DocumentacaoSistema() {
  const [copied, setCopied] = React.useState(false);

  const promptCompleto = `# SISTEMA COMPLETO - BARBERPRO
## Plataforma de Gestão de Barbearias com IA

Crie um sistema completo de gestão para barbearias com os seguintes recursos:

## 🗄️ ENTIDADES (criar em entities/)

1. **Barbershop**: name, slug, description, logo_url, cover_url, phone, email, address, city, state, zip_code, opening_hours, subscription_plan[free/basic/pro], subscription_status[active/inactive/trial/cancelled], owner_id, rating, total_reviews, is_active

2. **Barber**: barbershop_id, name, photo_url, bio, phone, email, specialties[], services_ids[], working_hours, commission_percentage, total_appointments, total_revenue, rating, total_reviews, is_active

3. **Service**: barbershop_id, name, description, price, duration, category[corte/barba/sobrancelha/combo/tratamento/outros], icon, is_active

4. **Appointment**: barbershop_id, barber_id, client_id, client_name, client_phone, client_email, service_id, service_name, service_price, service_duration, date, time, end_time, status[pending/confirmed/completed/cancelled/no_show], payment_status[pending/paid/partial/refunded/failed], payment_method, payment_amount, payment_id, voucher_code, discount_applied, notes, cancelled_at, cancellation_reason

5. **Review**: barbershop_id, barber_id, client_id, client_name, appointment_id, rating, comment, reply, replied_at

6. **Product**: barbershop_id, name, description, category[pomada/shampoo/oleo_barba/cera/kit/acessorio/outro], price, cost, stock_quantity, min_stock, image_url, is_active, sales_count

7. **ChatMessage**: barbershop_id, client_id, sender_type[client/admin/ai], message, is_read, ai_suggested_reply

8. **LoyaltyProgram**: barbershop_id, enabled, program_name, points_per_service, points_per_real, welcome_bonus

9. **LoyaltyReward**: barbershop_id, name, description, points_required, type[discount/gift/service], discount_percentage, service_id, icon, is_active, stock

10. **CustomerLoyalty**: barbershop_id, client_id, client_name, client_email, points_balance, total_points_earned, total_points_redeemed, appointments_count, tier[bronze/silver/gold/platinum]

11. **LoyaltyTransaction**: barbershop_id, client_id, appointment_id, reward_id, points, type[earned/redeemed/bonus/adjustment], description, balance_after

12. **Voucher**: barbershop_id, code, type[percentage/fixed/gift], discount, max_uses, current_uses, valid_from, valid_until, min_purchase, applicable_services[], is_active

13. **VoucherUsage**: barbershop_id, voucher_id, appointment_id, client_id, client_name, discount_applied

14. **SubscriptionPlan**: name, slug, description, monthly_price, yearly_price, features[], max_barbers, is_active, is_popular

15. **Subscription**: barbershop_id, plan_slug, billing_cycle[monthly/yearly], status[active/cancelled/past_due/trialing/pending], current_period_start, current_period_end, cancel_at_period_end, stripe_subscription_id, stripe_customer_id

16. **PaymentSettings**: barbershop_id, enabled, require_payment, payment_type[full/partial/optional], partial_percentage, pix_enabled, pix_key, pix_key_type, stripe_enabled, stripe_publishable_key, refund_policy

17. **ServicePackage**: barbershop_id, name, description, service_ids[], original_price, package_price, discount_percentage, total_duration, icon, is_active

18. **BlockedTime**: barbershop_id, barber_id, title, start_date, end_date, start_time, end_time, all_day, recurring, recurrence_type[daily/weekly/monthly]

19. **NotificationSettings**: barbershop_id, email_enabled, sms_enabled, whatsapp_enabled, push_enabled, client_booking_confirmation, client_reminder_24h, client_reminder_3h, client_payment_status, client_cancellation, client_loyalty_points, barber_new_booking, barber_cancellation, barber_reminder_1h, admin_new_booking, admin_cancellation

20. **NotificationLog**: barbershop_id, recipient_id, recipient_email, notification_type, channel[email/sms/whatsapp/push], subject, message, status[sent/failed/pending], sent_at

21. **WhatsAppConfig**: barbershop_id, enabled, provider[twilio/360dialog/whatsapp_cloud], phone_number_id, business_account_id, api_key, api_secret, from_number

22. **FavoriteBarbershop**: user_id, barbershop_id

23. **Staff**: barbershop_id, name, email, phone, role, permissions[], is_active

## 📱 PÁGINAS PÚBLICAS (pages/)

### Home.js
- Hero com busca de barbearias
- Stats do sistema (total barbearias, clientes, avaliação média)
- Grid de barbearias em destaque
- Seção "Perto de você" (geolocalização)
- Seção "Favoritas" (se logado)
- CTA para cadastrar barbearia
- Footer

### BarbershopDetails.js
- Cover image e logo
- Info: nome, avaliação, endereço
- Tabs: Serviços, Barbeiros, Avaliações
- Sidebar com botão "Agendar Agora", contato, horários
- Banner programa de fidelidade
- **Widget de Chat IA flutuante (AISupport)**

### Booking.js
- Stepper 4 etapas: Serviço → Barbeiro → Data/Hora → Confirmação
- Seleção de serviços (incluindo pacotes)
- Seleção de barbeiro (com foto, rating)
- Calendário + time slots
- Input para aplicar voucher
- Pagamento (Pix ou Stripe) se configurado
- Smart Booking com IA (sugestão de horários)
- Waitlist se horário ocupado

### MyAppointments.js
- Tabs: Próximos e Histórico
- Cards de agendamentos com info completa
- Botão cancelar (se futuro)
- Botão avaliar (se completed)

### Profile.js
- Dados do usuário
- Pontos de fidelidade
- Editar perfil

### LoyaltyRewards.js
- Recompensas disponíveis
- Pontos do cliente
- Histórico de transações
- Resgatar recompensas

### AllBarbershops.js
- Lista completa de barbearias
- Filtros e busca
- Ordenação

### LeaveReview.js
- Formulário de avaliação
- Rating + comentário

### Pricing.js
- 3 planos: Free, Basic, Pro
- Comparação de features
- CTAs

### CreateBarbershop.js
- Formulário completo
- Upload de logo e cover
- Geração de descrição com IA
- Geração de imagens com IA

## 📱 PÁGINAS ADMIN (pages/)

### AdminDashboard.js
- Cards: agendamentos hoje, receita dia/mês, próximos agendamentos
- Lista de agendamentos de hoje
- Agendamentos pendentes confirmação
- Quick actions
- **Notificações inteligentes** (baixa ocupação, estoque baixo)

### AdminCalendar.js
- Visualização de agenda semanal/diária
- Filtro por barbeiro
- Modal para criar/editar agendamento
- Cores por status

### AdminBarbers.js
- CRUD de barbeiros
- Lista com cards
- Modal de edição
- Horários de trabalho
- Serviços que realiza

### AdminBarberInsights.js
- **Análise IA**: Otimizar horários
- **Análise IA**: Relatório de performance
- **Análise IA**: Detectar conflitos
- Cards com insights acionáveis

### AdminServices.js
- CRUD de serviços
- Lista com cards
- Modal de edição

### AdminProducts.js
- CRUD de produtos
- Cards com estoque
- **IA: Análise de demanda e previsão**
- **IA: Gerar descrição de produto**
- Stats: total produtos, estoque baixo, valor estoque, receita

### AdminBlockedTimes.js
- CRUD de bloqueios de horário
- Calendário visual
- Bloqueios recorrentes

### AdminMarketing.js
- **IA: Gerar email de campanha**
- **IA: Gerar posts para redes sociais**
- **IA: Sugerir promoções**
- Copiar texto gerado

### AdminVouchers.js
- CRUD de vouchers
- Lista com stats de uso
- Modal de criação com tipos

### AdminLoyalty.js
- Configuração do programa
- CRUD de recompensas
- Lista de clientes com pontos
- Transações

### AdminReviews.js
- Lista de avaliações
- Responder avaliações
- Filtros por rating

### AdminReviewAnalysis.js
- **IA: Análise de sentimento completa**
- Stats: média geral, positivos, negativos
- **IA: Gerar resposta para cada review**
- Insights e ações recomendadas

### AdminPayments.js
- Configuração Pix
- Configuração Stripe
- Tipo de pagamento

### AdminNotifications.js
- Configuração de canais
- Tipos de notificações
- Histórico de envios

### AdminReports.js
- Gráficos: receita, agendamentos, barbeiros
- Filtros de data
- Exportar relatórios

### AdminSettings.js
- Dados da barbearia
- Horários de funcionamento
- Configurações gerais

### AdminProfile.js
- Editar dados da barbearia
- Upload de imagens

### AdminStaff.js
- CRUD de equipe
- Permissões

### AdminSubscription.js
- Plano atual
- Upgrade/downgrade
- Histórico de pagamentos

### ClientProfile.js
- Perfil detalhado de cliente
- Histórico de agendamentos
- Gastos totais
- **IA: Insights sobre cliente**

## 📱 PÁGINAS SUPER ADMIN (pages/)

### SuperAdminDashboard.js
- Tabs: Barbearias, Usuários, Agendamentos, Assinaturas, Planos, Dados
- Stats globais do sistema
- CRUD de tudo
- Gerenciar assinaturas
- Renovar assinaturas
- Criar/editar planos
- Análise financeira completa

## 🧩 COMPONENTES (components/)

### UI (components/ui/)
- BarbershopCard: card de barbearia com foto, nome, rating, cidade
- BarberCard: card de barbeiro com foto, nome, especialidades, rating
- ServiceCard: card de serviço com preço, duração, categoria
- TimeSlotPicker: seletor de horários com slots disponíveis/ocupados
- StatCard: card de estatística
- AppointmentCard: card de agendamento

### Booking (components/booking/)
- PaymentStep: pagamento Pix ou Stripe
- VoucherInput: aplicar voucher com validação
- SmartBooking: **IA sugere melhores horários**
- WaitlistFeature: entrar em lista de espera

### Chat (components/chat/)
- AISupport: **widget flutuante de chat com IA**, usa InvokeLLM com contexto da barbearia

### Admin (components/admin/)
- Sidebar: menu lateral admin responsivo

### Notifications (components/notifications/)
- SmartNotifications: **classe com métodos de IA para notificações proativas** (lembretes personalizados, alertas de baixa ocupação, alertas de estoque)

### Utils (components/utils/)
- NotificationService: enviar notificações por vários canais
- PlanFeatures: controlar features por plano (hasFeature)
- PhoneInput: input formatado de telefone
- useGeolocation: hook para obter localização do usuário

## 🎨 LAYOUT (Layout.js)

- Header fixo com logo, menu desktop/mobile
- Menu admin: Dashboard, Agenda, Gestão (dropdown), Marketing (dropdown), Financeiro (dropdown), Notificações, Mais (dropdown), Configurações (dropdown)
- Menu cliente: Início, Meus Agendamentos, Perfil
- Avatar com dropdown de usuário
- Mobile: Sheet com menu completo
- Botão "Ver como Cliente" / "Painel Admin"
- Responsivo total

## 🤖 RECURSOS DE IA

1. **Chat Suporte**: Widget flutuante, responde dúvidas sobre barbearia, usa InvokeLLM
2. **Análise Sentimento**: Analisa reviews, identifica padrões, gera respostas automáticas
3. **Marketing Auto**: Gera emails, posts sociais, promoções
4. **Gestão Estoque**: Prevê demanda, gera descrições, sugere marketing
5. **Insights Barbeiros**: Otimiza horários, detecta conflitos, relatórios
6. **Smart Booking**: Sugere melhores horários baseado em histórico
7. **Notificações Proativas**: Lembretes personalizados, alertas admin

## 💳 PLANOS

### Free
- 1 barbeiro, 5 serviços, 50 agendamentos/mês

### Basic (R$ 49,90/mês)
- 3 barbeiros, ilimitado serviços, 200 agendamentos/mês
- Fidelidade, Vouchers, Notificações

### Pro (R$ 99,90/mês)
- Ilimitado tudo
- **TODOS os recursos de IA**

## 🎯 FUNCIONALIDADES CHAVE

✅ Sistema completo de agendamento
✅ Gestão de barbeiros e serviços
✅ Pagamentos online (Pix + Stripe)
✅ Programa de fidelidade completo
✅ Sistema de vouchers
✅ Avaliações e reviews
✅ Multi-planos de assinatura
✅ Geolocalização de barbearias
✅ Notificações multi-canal
✅ **IA em 7 áreas diferentes**
✅ Dashboard completo
✅ Relatórios e analytics
✅ Gestão de estoque
✅ Super Admin com controle total
✅ Responsivo total (mobile-first)

## 🔧 INTEGRAÇÕES BASE44

- InvokeLLM (IA conversacional)
- SendEmail (notificações)
- UploadFile (imagens)
- GenerateImage (criar logos/covers)

## 🎨 DESIGN

- Paleta: Gold #C9A227, Dark #0A0A0B
- shadcn/ui components
- Lucide React icons
- Tailwind CSS
- Framer Motion animations
- Responsive (sm, md, lg, xl)

## 📊 FLUXO COMPLETO

Cliente: Home → Busca barbearia → Detalhes → Booking → Paga → Confirma → Recebe notificações → Avalia → Ganha pontos

Admin: Dashboard → Gerencia barbeiros/serviços → Usa IA (marketing, análises) → Gerencia estoque → Responde reviews com IA → Recebe alertas proativos

## ✨ DIFERENCIAIS

- IA integrada em TODO o sistema
- Notificações inteligentes e proativas
- Multi-tenant (várias barbearias)
- Sistema de planos completo
- Chat com IA para clientes
- Análise de sentimento automática
- Previsão de demanda
- Marketing automatizado

Crie TUDO isso seguindo exatamente essa estrutura!`;

  const handleCopy = () => {
    navigator.clipboard.writeText(promptCompleto);
    setCopied(true);
    toast.success("Prompt copiado para área de transferência!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#0A0A0B] mb-2">
            📋 Documentação Completa do Sistema
          </h1>
          <p className="text-gray-600">
            Copie o prompt abaixo para reproduzir todo o sistema BARBERPRO
          </p>
        </div>

        <Card className="p-6 border-0 shadow-sm mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Prompt Completo</h2>
            <Button
              onClick={handleCopy}
              className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  Copiado!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 mr-2" />
                  Copiar Prompt
                </>
              )}
            </Button>
          </div>

          <div className="bg-gray-50 rounded-lg p-6 max-h-[600px] overflow-y-auto">
            <pre className="text-sm whitespace-pre-wrap font-mono text-gray-800">
              {promptCompleto}
            </pre>
          </div>
        </Card>

        <Card className="p-6 border-0 shadow-sm">
          <h2 className="text-xl font-bold mb-4">🎯 Como Usar</h2>
          <ol className="space-y-3 text-gray-700">
            <li className="flex items-start gap-2">
              <span className="font-bold text-[#C9A227] min-w-[24px]">1.</span>
              <span>Clique no botão "Copiar Prompt" acima</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-[#C9A227] min-w-[24px]">2.</span>
              <span>Cole o prompt em uma nova conversa com uma IA (GPT, Claude, etc)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-[#C9A227] min-w-[24px]">3.</span>
              <span>A IA irá criar todo o sistema BARBERPRO do zero</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold text-[#C9A227] min-w-[24px]">4.</span>
              <span>Todas as features de IA, planos e funcionalidades serão replicadas</span>
            </li>
          </ol>
        </Card>

        <div className="grid sm:grid-cols-3 gap-4 mt-8">
          <Card className="p-6 border-0 shadow-sm text-center">
            <div className="text-3xl font-bold text-[#C9A227] mb-2">23</div>
            <p className="text-sm text-gray-600">Entidades</p>
          </Card>
          <Card className="p-6 border-0 shadow-sm text-center">
            <div className="text-3xl font-bold text-[#C9A227] mb-2">30+</div>
            <p className="text-sm text-gray-600">Páginas</p>
          </Card>
          <Card className="p-6 border-0 shadow-sm text-center">
            <div className="text-3xl font-bold text-[#C9A227] mb-2">7</div>
            <p className="text-sm text-gray-600">Recursos de IA</p>
          </Card>
        </div>
      </div>
    </div>
  );
}