// Sistema de controle de funcionalidades por plano
export const PLAN_FEATURES = {
  free: {
    name: "Gratuito",
    max_barbers: 1,
    max_services: 5,
    max_appointments_per_month: 50,
    features: {
      basic_calendar: true,
      basic_appointments: true,
      client_notifications: false,
      whatsapp_integration: false,
      payment_integration: false,
      loyalty_program: false,
      vouchers: false,
      reports: false,
      ai_insights: false,
      ai_marketing: false,
      ai_smart_booking: false,
      ai_client_profiles: false,
      custom_branding: false,
      priority_support: false
    }
  },
  basic: {
    name: "Básico",
    max_barbers: 3,
    max_services: 20,
    max_appointments_per_month: 200,
    features: {
      basic_calendar: true,
      basic_appointments: true,
      client_notifications: true,
      whatsapp_integration: true,
      payment_integration: true,
      loyalty_program: true,
      vouchers: true,
      reports: true,
      ai_insights: false,
      ai_marketing: false,
      ai_smart_booking: true,
      ai_client_profiles: true,
      custom_branding: false,
      priority_support: false
    }
  },
  pro: {
    name: "Profissional",
    max_barbers: 999,
    max_services: 999,
    max_appointments_per_month: 999999,
    features: {
      basic_calendar: true,
      basic_appointments: true,
      client_notifications: true,
      whatsapp_integration: true,
      payment_integration: true,
      loyalty_program: true,
      vouchers: true,
      reports: true,
      ai_insights: true,
      ai_marketing: true,
      ai_smart_booking: true,
      ai_client_profiles: true,
      custom_branding: true,
      priority_support: true
    }
  }
};

export const hasFeature = (plan, feature) => {
  return PLAN_FEATURES[plan]?.features[feature] || false;
};

export const getPlanLimit = (plan, limit) => {
  return PLAN_FEATURES[plan]?.[limit] || 0;
};

export const FEATURE_DESCRIPTIONS = {
  ai_insights: "Insights de IA para otimização de horários e desempenho",
  ai_marketing: "Campanhas de marketing automatizadas com IA",
  ai_smart_booking: "Agendamento inteligente com IA",
  ai_client_profiles: "Perfis de cliente com IA e recomendações",
  reports: "Relatórios financeiros e de desempenho",
  loyalty_program: "Programa de fidelidade para clientes",
  vouchers: "Sistema de cupons e promoções",
  whatsapp_integration: "Notificações via WhatsApp",
  payment_integration: "Pagamento online integrado",
  custom_branding: "Personalização de marca",
  priority_support: "Suporte prioritário"
};