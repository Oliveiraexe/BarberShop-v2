import React from "react";
import { Database, Table, Key, Link as LinkIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function EstruturaBancoDados() {
  const entities = [
    {
      category: "👤 Gestão de Usuários e Autenticação",
      tables: [
        {
          name: "User (Built-in)",
          description: "Usuários do sistema - clientes e donos de barbearias",
          fields: [
            { name: "id", type: "string", auto: true, description: "ID único" },
            { name: "email", type: "string", required: true, description: "Email do usuário" },
            { name: "full_name", type: "string", description: "Nome completo" },
            { name: "role", type: "enum", values: ["admin", "user"], description: "Papel do usuário" },
            { name: "is_super_admin", type: "boolean", description: "Se é super administrador" },
            { name: "can_create_barbershop", type: "boolean", description: "Permissão para criar barbearia" },
            { name: "account_type", type: "string", description: "Tipo de conta" },
            { name: "avatar_url", type: "string", description: "URL da foto de perfil" },
            { name: "phone", type: "string", description: "Telefone" },
            { name: "created_date", type: "datetime", auto: true, description: "Data de criação" },
            { name: "updated_date", type: "datetime", auto: true, description: "Data de atualização" }
          ],
          security: "Apenas admins podem listar/editar outros usuários. Usuários só veem seus próprios dados."
        }
      ]
    },
    {
      category: "🏢 Gestão de Barbearias",
      tables: [
        {
          name: "Barbershop",
          description: "Barbearias cadastradas na plataforma",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "name", type: "string", required: true, description: "Nome da barbearia" },
            { name: "slug", type: "string", description: "URL amigável única" },
            { name: "description", type: "string", description: "Descrição" },
            { name: "logo_url", type: "string", description: "URL do logo" },
            { name: "cover_url", type: "string", description: "URL da capa" },
            { name: "phone", type: "string" },
            { name: "email", type: "string" },
            { name: "address", type: "string", description: "Endereço completo" },
            { name: "city", type: "string" },
            { name: "state", type: "string" },
            { name: "zip_code", type: "string", description: "CEP" },
            { name: "coordinates", type: "object", description: "Latitude e longitude" },
            { name: "opening_hours", type: "object", description: "Horários por dia da semana" },
            { name: "subscription_plan", type: "enum", values: ["free", "basic", "pro"], description: "Plano atual" },
            { name: "subscription_status", type: "enum", values: ["active", "inactive", "trial", "cancelled"] },
            { name: "subscription_expires_at", type: "date", description: "Validade da assinatura" },
            { name: "owner_id", type: "string", required: true, description: "ID do dono (FK User)" },
            { name: "rating", type: "number", description: "Avaliação média" },
            { name: "total_reviews", type: "number", default: 0 },
            { name: "is_active", type: "boolean", default: true },
            { name: "created_date", type: "datetime", auto: true },
            { name: "updated_date", type: "datetime", auto: true },
            { name: "created_by", type: "string", auto: true }
          ],
          relationships: [
            { type: "1:N", to: "Barber", description: "Uma barbearia tem múltiplos barbeiros" },
            { type: "1:N", to: "Service", description: "Uma barbearia oferece múltiplos serviços" },
            { type: "1:N", to: "Appointment", description: "Uma barbearia tem múltiplos agendamentos" },
            { type: "N:1", to: "User", via: "owner_id", description: "Cada barbearia pertence a um usuário" }
          ]
        },
        {
          name: "FavoriteBarbershop",
          description: "Barbearias favoritadas pelos usuários",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "user_id", type: "string", required: true, description: "ID do usuário (FK)" },
            { name: "barbershop_id", type: "string", required: true, description: "ID da barbearia (FK)" },
            { name: "created_date", type: "datetime", auto: true }
          ],
          relationships: [
            { type: "N:1", to: "User", via: "user_id" },
            { type: "N:1", to: "Barbershop", via: "barbershop_id" }
          ]
        }
      ]
    },
    {
      category: "💈 Gestão de Barbeiros e Equipe",
      tables: [
        {
          name: "Barber",
          description: "Barbeiros que trabalham nas barbearias",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true, description: "ID da barbearia (FK)" },
            { name: "name", type: "string", required: true },
            { name: "photo_url", type: "string" },
            { name: "bio", type: "string", description: "Biografia" },
            { name: "phone", type: "string" },
            { name: "email", type: "string" },
            { name: "specialties", type: "array", description: "Lista de especialidades" },
            { name: "services_ids", type: "array", description: "IDs dos serviços que realiza" },
            { name: "working_hours", type: "object", description: "Horários de trabalho por dia" },
            { name: "commission_percentage", type: "number", default: 50, description: "% de comissão" },
            { name: "total_appointments", type: "number", default: 0 },
            { name: "total_revenue", type: "number", default: 0, description: "Faturamento total" },
            { name: "rating", type: "number", description: "Avaliação média" },
            { name: "total_reviews", type: "number", default: 0 },
            { name: "is_active", type: "boolean", default: true },
            { name: "created_date", type: "datetime", auto: true },
            { name: "updated_date", type: "datetime", auto: true }
          ],
          relationships: [
            { type: "N:1", to: "Barbershop", via: "barbershop_id" },
            { type: "1:N", to: "Appointment", description: "Um barbeiro tem múltiplos agendamentos" }
          ]
        },
        {
          name: "Staff",
          description: "Equipe adicional (recepcionistas, gerentes, etc)",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "name", type: "string", required: true },
            { name: "role", type: "string", description: "Função (recepcionista, gerente, etc)" },
            { name: "email", type: "string" },
            { name: "phone", type: "string" },
            { name: "is_active", type: "boolean", default: true },
            { name: "created_date", type: "datetime", auto: true }
          ]
        }
      ]
    },
    {
      category: "✂️ Gestão de Serviços",
      tables: [
        {
          name: "Service",
          description: "Serviços oferecidos pelas barbearias",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "name", type: "string", required: true, description: "Nome do serviço" },
            { name: "description", type: "string" },
            { name: "price", type: "number", required: true, description: "Preço em reais" },
            { name: "duration", type: "number", required: true, description: "Duração em minutos" },
            { name: "category", type: "enum", values: ["corte", "barba", "sobrancelha", "combo", "tratamento", "outros"] },
            { name: "icon", type: "string", description: "Ícone do serviço" },
            { name: "is_active", type: "boolean", default: true },
            { name: "created_date", type: "datetime", auto: true }
          ]
        },
        {
          name: "ServicePackage",
          description: "Pacotes de serviços com desconto",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "name", type: "string", required: true },
            { name: "description", type: "string" },
            { name: "service_ids", type: "array", required: true, description: "IDs dos serviços incluídos" },
            { name: "original_price", type: "number", description: "Soma dos preços individuais" },
            { name: "package_price", type: "number", required: true, description: "Preço com desconto" },
            { name: "discount_percentage", type: "number" },
            { name: "total_duration", type: "number", required: true, description: "Duração total em minutos" },
            { name: "icon", type: "string" },
            { name: "is_active", type: "boolean", default: true },
            { name: "created_date", type: "datetime", auto: true }
          ]
        }
      ]
    },
    {
      category: "📅 Gestão de Agendamentos",
      tables: [
        {
          name: "Appointment",
          description: "Agendamentos realizados pelos clientes",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "barber_id", type: "string", required: true },
            { name: "client_id", type: "string", required: true },
            { name: "client_name", type: "string" },
            { name: "client_phone", type: "string" },
            { name: "client_email", type: "string" },
            { name: "service_id", type: "string", required: true },
            { name: "service_name", type: "string" },
            { name: "service_price", type: "number" },
            { name: "service_duration", type: "number", description: "Duração em minutos" },
            { name: "date", type: "date", required: true },
            { name: "time", type: "string", required: true, description: "Horário (HH:MM)" },
            { name: "end_time", type: "string" },
            { name: "status", type: "enum", values: ["pending", "confirmed", "completed", "cancelled", "no_show"], default: "confirmed" },
            { name: "payment_status", type: "enum", values: ["pending", "paid", "partial", "refunded", "failed"], default: "pending" },
            { name: "payment_method", type: "enum", values: ["cash", "credit_card", "debit_card", "pix", "stripe"] },
            { name: "payment_amount", type: "number" },
            { name: "payment_id", type: "string" },
            { name: "payment_date", type: "datetime" },
            { name: "voucher_code", type: "string" },
            { name: "discount_applied", type: "number" },
            { name: "notes", type: "string" },
            { name: "cancelled_at", type: "datetime" },
            { name: "cancellation_reason", type: "string" },
            { name: "created_date", type: "datetime", auto: true }
          ],
          relationships: [
            { type: "N:1", to: "Barbershop", via: "barbershop_id" },
            { type: "N:1", to: "Barber", via: "barber_id" },
            { type: "N:1", to: "User", via: "client_id" },
            { type: "N:1", to: "Service", via: "service_id" }
          ],
          logic: "Status muda automaticamente para 'confirmed' após criação. Sistema gera notificações automáticas."
        },
        {
          name: "BlockedTime",
          description: "Horários bloqueados (férias, folgas, eventos)",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "barber_id", type: "string", description: "Se vazio, bloqueia para todos" },
            { name: "title", type: "string", required: true, description: "Ex: Férias, Folga" },
            { name: "start_date", type: "date", required: true },
            { name: "end_date", type: "date" },
            { name: "start_time", type: "string" },
            { name: "end_time", type: "string" },
            { name: "all_day", type: "boolean", default: true },
            { name: "recurring", type: "boolean", default: false },
            { name: "recurrence_type", type: "enum", values: ["daily", "weekly", "monthly"] },
            { name: "created_date", type: "datetime", auto: true }
          ]
        }
      ]
    },
    {
      category: "⭐ Sistema de Avaliações",
      tables: [
        {
          name: "Review",
          description: "Avaliações de clientes sobre barbeiros",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "barber_id", type: "string", required: true },
            { name: "client_id", type: "string", required: true },
            { name: "client_name", type: "string" },
            { name: "appointment_id", type: "string" },
            { name: "rating", type: "number", required: true, description: "Nota de 1 a 5" },
            { name: "comment", type: "string" },
            { name: "reply", type: "string", description: "Resposta da barbearia" },
            { name: "replied_at", type: "datetime" },
            { name: "created_date", type: "datetime", auto: true }
          ],
          logic: "IA analisa sentimento e pode gerar respostas automáticas"
        }
      ]
    },
    {
      category: "🎁 Sistema de Fidelidade",
      tables: [
        {
          name: "LoyaltyProgram",
          description: "Configuração do programa de fidelidade",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "enabled", type: "boolean", default: false },
            { name: "program_name", type: "string", default: "Programa de Fidelidade" },
            { name: "points_per_service", type: "number", default: 10 },
            { name: "points_per_real", type: "number", default: 1 },
            { name: "welcome_bonus", type: "number", default: 0 },
            { name: "created_date", type: "datetime", auto: true }
          ]
        },
        {
          name: "LoyaltyReward",
          description: "Recompensas disponíveis no programa",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "name", type: "string", required: true },
            { name: "description", type: "string" },
            { name: "points_required", type: "number", required: true },
            { name: "type", type: "enum", values: ["discount", "gift", "service"], required: true },
            { name: "discount_percentage", type: "number" },
            { name: "service_id", type: "string" },
            { name: "icon", type: "string" },
            { name: "is_active", type: "boolean", default: true },
            { name: "stock", type: "number", description: "Quantidade disponível" },
            { name: "created_date", type: "datetime", auto: true }
          ]
        },
        {
          name: "CustomerLoyalty",
          description: "Pontos de fidelidade por cliente",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "client_id", type: "string", required: true },
            { name: "client_name", type: "string" },
            { name: "client_email", type: "string" },
            { name: "points_balance", type: "number", default: 0, description: "Saldo atual" },
            { name: "total_points_earned", type: "number", default: 0 },
            { name: "total_points_redeemed", type: "number", default: 0 },
            { name: "appointments_count", type: "number", default: 0 },
            { name: "tier", type: "enum", values: ["bronze", "silver", "gold", "platinum"], default: "bronze" },
            { name: "created_date", type: "datetime", auto: true }
          ]
        },
        {
          name: "LoyaltyTransaction",
          description: "Histórico de ganho/gasto de pontos",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "client_id", type: "string", required: true },
            { name: "appointment_id", type: "string" },
            { name: "reward_id", type: "string" },
            { name: "points", type: "number", required: true, description: "Positivo=ganho, Negativo=gasto" },
            { name: "type", type: "enum", values: ["earned", "redeemed", "bonus", "adjustment"], required: true },
            { name: "description", type: "string" },
            { name: "balance_after", type: "number" },
            { name: "created_date", type: "datetime", auto: true }
          ]
        }
      ]
    },
    {
      category: "🎫 Sistema de Vouchers",
      tables: [
        {
          name: "Voucher",
          description: "Cupons de desconto",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "code", type: "string", required: true, description: "Código único" },
            { name: "description", type: "string" },
            { name: "discount_type", type: "enum", values: ["percentage", "fixed"], required: true },
            { name: "discount_value", type: "number", required: true },
            { name: "min_purchase", type: "number", description: "Valor mínimo de compra" },
            { name: "max_uses", type: "number" },
            { name: "uses_count", type: "number", default: 0 },
            { name: "valid_from", type: "date" },
            { name: "valid_until", type: "date" },
            { name: "is_active", type: "boolean", default: true },
            { name: "created_date", type: "datetime", auto: true }
          ]
        },
        {
          name: "VoucherUsage",
          description: "Registro de uso de vouchers",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "voucher_id", type: "string", required: true },
            { name: "appointment_id", type: "string", required: true },
            { name: "client_id", type: "string", required: true },
            { name: "discount_applied", type: "number" },
            { name: "created_date", type: "datetime", auto: true }
          ]
        }
      ]
    },
    {
      category: "💳 Sistema de Pagamentos e Assinaturas",
      tables: [
        {
          name: "PaymentSettings",
          description: "Configurações de pagamento da barbearia",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "enabled", type: "boolean", default: false },
            { name: "require_payment", type: "boolean", default: false },
            { name: "payment_type", type: "enum", values: ["full", "partial", "optional"], default: "optional" },
            { name: "partial_percentage", type: "number", default: 50 },
            { name: "pix_enabled", type: "boolean", default: false },
            { name: "pix_key", type: "string" },
            { name: "pix_key_type", type: "enum", values: ["cpf", "cnpj", "email", "phone", "random"] },
            { name: "stripe_enabled", type: "boolean", default: false },
            { name: "stripe_publishable_key", type: "string" },
            { name: "stripe_secret_key", type: "string" },
            { name: "refund_policy", type: "string" },
            { name: "created_date", type: "datetime", auto: true }
          ]
        },
        {
          name: "SubscriptionPlan",
          description: "Planos de assinatura disponíveis",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "name", type: "string", required: true },
            { name: "slug", type: "string", required: true, description: "Identificador único" },
            { name: "description", type: "string" },
            { name: "monthly_price", type: "number", required: true },
            { name: "yearly_price", type: "number" },
            { name: "features", type: "array", description: "Lista de funcionalidades" },
            { name: "max_barbers", type: "number" },
            { name: "is_active", type: "boolean", default: true },
            { name: "is_popular", type: "boolean", default: false },
            { name: "created_date", type: "datetime", auto: true }
          ]
        },
        {
          name: "Subscription",
          description: "Assinaturas ativas das barbearias",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "plan_slug", type: "string", required: true },
            { name: "billing_cycle", type: "enum", values: ["monthly", "yearly"], default: "monthly" },
            { name: "status", type: "enum", values: ["active", "cancelled", "past_due", "trialing", "pending"], default: "trialing" },
            { name: "current_period_start", type: "date" },
            { name: "current_period_end", type: "date" },
            { name: "cancel_at_period_end", type: "boolean", default: false },
            { name: "stripe_subscription_id", type: "string" },
            { name: "stripe_customer_id", type: "string" },
            { name: "stripe_payment_method_id", type: "string" },
            { name: "created_date", type: "datetime", auto: true }
          ]
        },
        {
          name: "PaymentConfig",
          description: "Configurações globais de pagamento (Admin)",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "stripe_enabled", type: "boolean", default: false },
            { name: "stripe_publishable_key", type: "string" },
            { name: "stripe_secret_key", type: "string" },
            { name: "boleto_enabled", type: "boolean", default: true },
            { name: "boleto_provider", type: "enum", values: ["pagar_me", "mercado_pago", "manual"], default: "manual" },
            { name: "boleto_api_key", type: "string" },
            { name: "created_date", type: "datetime", auto: true }
          ]
        }
      ]
    },
    {
      category: "🔔 Sistema de Notificações",
      tables: [
        {
          name: "NotificationSettings",
          description: "Configurações de notificações da barbearia",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "email_enabled", type: "boolean", default: true },
            { name: "sms_enabled", type: "boolean", default: false },
            { name: "whatsapp_enabled", type: "boolean", default: false },
            { name: "push_enabled", type: "boolean", default: false },
            { name: "client_booking_confirmation", type: "boolean", default: true },
            { name: "client_reminder_24h", type: "boolean", default: true },
            { name: "client_reminder_3h", type: "boolean", default: true },
            { name: "client_payment_status", type: "boolean", default: true },
            { name: "client_cancellation", type: "boolean", default: true },
            { name: "client_loyalty_points", type: "boolean", default: true },
            { name: "barber_new_booking", type: "boolean", default: true },
            { name: "barber_cancellation", type: "boolean", default: true },
            { name: "barber_reminder_1h", type: "boolean", default: true },
            { name: "admin_new_booking", type: "boolean", default: true },
            { name: "admin_cancellation", type: "boolean", default: true },
            { name: "created_date", type: "datetime", auto: true }
          ]
        },
        {
          name: "NotificationLog",
          description: "Registro de notificações enviadas",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string" },
            { name: "recipient_id", type: "string" },
            { name: "recipient_email", type: "string" },
            { name: "type", type: "enum", values: ["email", "sms", "whatsapp", "push"] },
            { name: "subject", type: "string" },
            { name: "message", type: "string" },
            { name: "status", type: "enum", values: ["sent", "failed", "pending"] },
            { name: "sent_at", type: "datetime" },
            { name: "created_date", type: "datetime", auto: true }
          ]
        }
      ]
    },
    {
      category: "💬 Chat e Suporte",
      tables: [
        {
          name: "ChatMessage",
          description: "Mensagens de chat entre cliente e barbearia",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "client_id", type: "string", required: true },
            { name: "sender_type", type: "enum", values: ["client", "admin", "ai"], required: true },
            { name: "message", type: "string", required: true },
            { name: "is_read", type: "boolean", default: false },
            { name: "ai_suggested_reply", type: "string", description: "Resposta sugerida pela IA" },
            { name: "created_date", type: "datetime", auto: true }
          ],
          logic: "IA analisa mensagens e sugere respostas automáticas"
        }
      ]
    },
    {
      category: "📦 Gestão de Produtos",
      tables: [
        {
          name: "Product",
          description: "Produtos vendidos pela barbearia",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "name", type: "string", required: true },
            { name: "description", type: "string" },
            { name: "category", type: "enum", values: ["pomada", "shampoo", "oleo_barba", "cera", "kit", "acessorio", "outro"] },
            { name: "price", type: "number", required: true },
            { name: "cost", type: "number" },
            { name: "stock_quantity", type: "number", default: 0 },
            { name: "min_stock", type: "number", default: 5 },
            { name: "image_url", type: "string" },
            { name: "is_active", type: "boolean", default: true },
            { name: "sales_count", type: "number", default: 0 },
            { name: "created_date", type: "datetime", auto: true }
          ],
          logic: "IA analisa demanda e sugere reposições, promoções e posts de marketing"
        }
      ]
    },
    {
      category: "📱 Integrações",
      tables: [
        {
          name: "WhatsAppConfig",
          description: "Configuração de integração WhatsApp",
          fields: [
            { name: "id", type: "string", auto: true },
            { name: "barbershop_id", type: "string", required: true },
            { name: "enabled", type: "boolean", default: false },
            { name: "provider", type: "enum", values: ["twilio", "360dialog", "whatsapp_cloud"], default: "twilio" },
            { name: "phone_number_id", type: "string" },
            { name: "business_account_id", type: "string" },
            { name: "api_key", type: "string" },
            { name: "api_secret", type: "string" },
            { name: "from_number", type: "string" },
            { name: "created_date", type: "datetime", auto: true }
          ]
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
              <Database className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-[#0A0A0B]">
                Estrutura do Banco de Dados
              </h1>
              <p className="text-gray-500">
                Documentação completa das entidades, relacionamentos e lógicas do sistema
              </p>
            </div>
          </div>
        </div>

        {/* Resumo */}
        <Card className="p-6 mb-8 border-0 shadow-sm bg-gradient-to-br from-blue-50 to-purple-50">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Database className="w-5 h-5 text-blue-600" />
            Visão Geral do Sistema
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg p-4">
              <p className="text-3xl font-bold text-blue-600">28</p>
              <p className="text-sm text-gray-600">Tabelas/Entidades</p>
            </div>
            <div className="bg-white rounded-lg p-4">
              <p className="text-3xl font-bold text-purple-600">11</p>
              <p className="text-sm text-gray-600">Módulos Funcionais</p>
            </div>
            <div className="bg-white rounded-lg p-4">
              <p className="text-3xl font-bold text-green-600">250+</p>
              <p className="text-sm text-gray-600">Campos Totais</p>
            </div>
            <div className="bg-white rounded-lg p-4">
              <p className="text-3xl font-bold text-orange-600">20+</p>
              <p className="text-sm text-gray-600">Relacionamentos</p>
            </div>
          </div>
          
          <div className="mt-6 p-4 bg-white rounded-lg">
            <h3 className="font-semibold mb-2 text-sm">🔑 Campos Automáticos em Todas as Entidades:</h3>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• <strong>id</strong> - Identificador único gerado automaticamente</li>
              <li>• <strong>created_date</strong> - Data/hora de criação do registro</li>
              <li>• <strong>updated_date</strong> - Data/hora da última atualização</li>
              <li>• <strong>created_by</strong> - Email do usuário que criou o registro</li>
            </ul>
          </div>
        </Card>

        {/* Entidades por Categoria */}
        <div className="space-y-8">
          {entities.map((category, catIdx) => (
            <div key={catIdx}>
              <h2 className="text-2xl font-bold mb-4 text-[#0A0A0B]">
                {category.category}
              </h2>
              
              <div className="space-y-6">
                {category.tables.map((table, tableIdx) => (
                  <Card key={tableIdx} className="border-0 shadow-md overflow-hidden">
                    {/* Table Header */}
                    <div className="bg-gradient-to-r from-gray-800 to-gray-900 p-6 text-white">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Table className="w-5 h-5" />
                            <h3 className="text-xl font-bold">{table.name}</h3>
                          </div>
                          <p className="text-gray-300 text-sm">{table.description}</p>
                        </div>
                      </div>
                    </div>

                    {/* Fields */}
                    <div className="p-6">
                      <h4 className="font-semibold mb-3 flex items-center gap-2 text-gray-700">
                        <Key className="w-4 h-4" />
                        Campos:
                      </h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="text-left p-2 font-semibold">Campo</th>
                              <th className="text-left p-2 font-semibold">Tipo</th>
                              <th className="text-left p-2 font-semibold">Obrigatório</th>
                              <th className="text-left p-2 font-semibold">Descrição</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {table.fields.map((field, fieldIdx) => (
                              <tr key={fieldIdx} className="hover:bg-gray-50">
                                <td className="p-2">
                                  <code className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-mono">
                                    {field.name}
                                  </code>
                                </td>
                                <td className="p-2">
                                  <span className="text-purple-600 font-medium">
                                    {field.type}
                                    {field.values && ` (${field.values.join(", ")})`}
                                  </span>
                                </td>
                                <td className="p-2">
                                  {field.required && <span className="text-red-600 font-semibold">★</span>}
                                  {field.auto && <span className="text-green-600 text-xs">AUTO</span>}
                                  {field.default !== undefined && <span className="text-gray-500 text-xs">Default: {String(field.default)}</span>}
                                </td>
                                <td className="p-2 text-gray-600">{field.description}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Relationships */}
                    {table.relationships && table.relationships.length > 0 && (
                      <div className="px-6 pb-6">
                        <h4 className="font-semibold mb-3 flex items-center gap-2 text-gray-700">
                          <LinkIcon className="w-4 h-4" />
                          Relacionamentos:
                        </h4>
                        <div className="space-y-2">
                          {table.relationships.map((rel, relIdx) => (
                            <div key={relIdx} className="flex items-center gap-2 text-sm bg-blue-50 p-3 rounded-lg">
                              <span className="font-mono bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">
                                {rel.type}
                              </span>
                              <LinkIcon className="w-3 h-3 text-blue-600" />
                              <span className="font-semibold text-blue-900">{rel.to}</span>
                              {rel.via && (
                                <span className="text-gray-600">via <code className="bg-white px-1 rounded">{rel.via}</code></span>
                              )}
                              <span className="text-gray-600">- {rel.description}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Security / Logic */}
                    {(table.security || table.logic) && (
                      <div className="px-6 pb-6">
                        {table.security && (
                          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-3">
                            <p className="text-sm">
                              <strong className="text-yellow-800">🔒 Segurança:</strong>{" "}
                              <span className="text-yellow-700">{table.security}</span>
                            </p>
                          </div>
                        )}
                        {table.logic && (
                          <div className="bg-purple-50 border-l-4 border-purple-400 p-4">
                            <p className="text-sm">
                              <strong className="text-purple-800">⚙️ Lógica:</strong>{" "}
                              <span className="text-purple-700">{table.logic}</span>
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Integrações IA */}
        <Card className="border-0 shadow-sm p-6 mt-8 bg-gradient-to-br from-purple-50 to-pink-50">
          <h2 className="text-xl font-bold mb-4 text-purple-900">
            🤖 Funcionalidades com IA Integrada
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Chat com IA (ChatMessage)</h3>
              <p className="text-sm text-gray-600">IA analisa mensagens e sugere respostas automáticas para admins</p>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Análise de Sentimento (Review)</h3>
              <p className="text-sm text-gray-600">IA analisa avaliações e gera insights sobre satisfação dos clientes</p>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Marketing Automático (Product)</h3>
              <p className="text-sm text-gray-600">IA sugere promoções e cria posts para redes sociais</p>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Insights de Barbeiros (Barber)</h3>
              <p className="text-sm text-gray-600">IA analisa performance e sugere melhorias operacionais</p>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Estoque Inteligente (Product)</h3>
              <p className="text-sm text-gray-600">IA prevê demanda e sugere reposições</p>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Notificações Proativas</h3>
              <p className="text-sm text-gray-600">IA identifica baixa utilização e envia alertas</p>
            </div>
          </div>
        </Card>

        {/* Fluxos Principais */}
        <Card className="border-0 shadow-sm p-6 mt-8">
          <h2 className="text-xl font-bold mb-4">🔄 Fluxos Principais do Sistema</h2>
          <div className="space-y-4">
            <div className="border-l-4 border-blue-500 pl-4">
              <h3 className="font-semibold text-blue-900">1. Fluxo de Agendamento</h3>
              <p className="text-sm text-gray-600 mt-1">
                Cliente → Seleciona Barbershop → Escolhe Service → Escolhe Barber → Seleciona Data/Hora → 
                Cria Appointment (status: confirmed) → Sistema envia NotificationLog → 
                Barber recebe notificação → Appointment é realizado → Cliente deixa Review → 
                Sistema atualiza CustomerLoyalty (ganha pontos)
              </p>
            </div>
            <div className="border-l-4 border-green-500 pl-4">
              <h3 className="font-semibold text-green-900">2. Fluxo de Fidelidade</h3>
              <p className="text-sm text-gray-600 mt-1">
                Appointment completado → Sistema cria LoyaltyTransaction (type: earned) → 
                Atualiza CustomerLoyalty.points_balance → Cliente acumula pontos → 
                Cliente escolhe LoyaltyReward → Resgata pontos → 
                Sistema cria LoyaltyTransaction (type: redeemed) → Desconto aplicado
              </p>
            </div>
            <div className="border-l-4 border-purple-500 pl-4">
              <h3 className="font-semibold text-purple-900">3. Fluxo de Assinatura</h3>
              <p className="text-sm text-gray-600 mt-1">
                Dono cria Barbershop → Escolhe SubscriptionPlan → Cria Subscription (status: trialing) → 
                Após trial, atualiza para active → Sistema cobra mensalmente → 
                Se vencido, status muda para past_due → Notifica dono → 
                Se cancelado, status = cancelled
              </p>
            </div>
            <div className="border-l-4 border-orange-500 pl-4">
              <h3 className="font-semibold text-orange-900">4. Fluxo de Produtos com IA</h3>
              <p className="text-sm text-gray-600 mt-1">
                Admin cadastra Product → Sistema monitora stock_quantity → 
                Quando stock ≤ min_stock → IA analisa demanda → 
                Envia notificação proativa → IA sugere promoções → 
                Admin aceita → IA gera posts marketing → Admin publica
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}