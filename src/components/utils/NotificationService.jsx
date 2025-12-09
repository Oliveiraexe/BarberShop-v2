import { base44 } from "@/api/base44Client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

/**
 * Serviço para envio de notificações
 * Verifica configurações e envia por canais habilitados
 */
export class NotificationService {
  
  static async sendNotification({
    barbershop_id,
    appointment,
    recipient,
    notification_type,
    customMessage
  }) {
    try {
      // Buscar configurações
      const settingsResult = await base44.entities.NotificationSettings.filter({ 
        barbershop_id 
      });
      
      if (settingsResult.length === 0) {
        console.log("Notificações não configuradas para esta barbearia");
        return;
      }
      
      const settings = settingsResult[0];
      
      // Verificar se tipo de notificação está habilitado
      const notificationEnabled = this.isNotificationEnabled(settings, notification_type);
      if (!notificationEnabled) {
        console.log(`Notificação ${notification_type} desabilitada`);
        return;
      }
      
      // Enviar por canais habilitados
      const channels = [];
      if (settings.email_enabled) channels.push("email");
      if (settings.sms_enabled) channels.push("sms");
      if (settings.whatsapp_enabled) channels.push("whatsapp");
      if (settings.push_enabled) channels.push("push");
      
      for (const channel of channels) {
        await this.sendByChannel({
          channel,
          barbershop_id,
          appointment,
          recipient,
          notification_type,
          customMessage
        });
      }
      
    } catch (error) {
      console.error("Erro ao enviar notificação:", error);
    }
  }
  
  static isNotificationEnabled(settings, type) {
    const typeMap = {
      "booking_confirmation": "client_booking_confirmation",
      "reminder_24h": "client_reminder_24h",
      "reminder_3h": "client_reminder_3h",
      "payment_confirmed": "client_payment_status",
      "cancellation": "client_cancellation",
      "loyalty_points": "client_loyalty_points",
      "new_booking_barber": "barber_new_booking",
      "cancellation_barber": "barber_cancellation"
    };
    
    return settings[typeMap[type]] !== false;
  }
  
  static async sendByChannel({
    channel,
    barbershop_id,
    appointment,
    recipient,
    notification_type,
    customMessage
  }) {
    const { subject, message } = customMessage || this.getMessageTemplate(notification_type, appointment);
    
    try {
      let status = "pending";
      
      // Enviar por email (único canal implementado)
      if (channel === "email" && recipient.email) {
        await base44.integrations.Core.SendEmail({
          to: recipient.email,
          subject,
          body: message
        });
        status = "sent";
      }
      
      // Registrar log
      await base44.entities.NotificationLog.create({
        barbershop_id,
        appointment_id: appointment?.id,
        recipient_id: recipient.id,
        recipient_email: recipient.email,
        recipient_phone: recipient.phone,
        notification_type,
        channel,
        status,
        subject,
        message,
        sent_at: new Date().toISOString()
      });
      
    } catch (error) {
      // Registrar falha
      await base44.entities.NotificationLog.create({
        barbershop_id,
        appointment_id: appointment?.id,
        recipient_id: recipient.id,
        recipient_email: recipient.email,
        notification_type,
        channel,
        status: "failed",
        subject,
        message,
        error_message: error.message
      });
    }
  }
  
  static getMessageTemplate(type, appointment) {
    const templates = {
      "booking_confirmation": {
        subject: "✅ Agendamento Confirmado",
        message: `
Olá ${appointment.client_name}!

Seu agendamento foi confirmado com sucesso! 🎉

📅 Data: ${format(new Date(appointment.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
🕐 Horário: ${appointment.time}
✂️ Serviço: ${appointment.service_name}
💰 Valor: R$ ${appointment.service_price?.toFixed(2)}

Obrigado por escolher nossos serviços!
        `
      },
      "reminder_24h": {
        subject: "🔔 Lembrete: Seu atendimento é amanhã",
        message: `
Olá ${appointment.client_name}!

Lembramos que seu atendimento é amanhã! ⏰

📅 Data: ${format(new Date(appointment.date), "dd 'de' MMMM", { locale: ptBR })}
🕐 Horário: ${appointment.time}
✂️ Serviço: ${appointment.service_name}

Aguardamos você!
        `
      },
      "reminder_3h": {
        subject: "⏰ Seu atendimento é daqui a 3 horas",
        message: `
Olá ${appointment.client_name}!

Seu atendimento é daqui a 3 horas! ⏰

🕐 Horário: ${appointment.time}
✂️ Serviço: ${appointment.service_name}

Nos vemos em breve!
        `
      },
      "payment_confirmed": {
        subject: "💳 Pagamento Confirmado",
        message: `
Olá ${appointment.client_name}!

Seu pagamento foi confirmado! ✅

💰 Valor: R$ ${appointment.payment_amount?.toFixed(2)}
📅 Agendamento: ${format(new Date(appointment.date), "dd/MM/yyyy", { locale: ptBR })} às ${appointment.time}

Obrigado!
        `
      },
      "cancellation": {
        subject: "❌ Cancelamento Confirmado",
        message: `
Olá ${appointment.client_name}!

Seu agendamento foi cancelado conforme solicitado.

📅 Data: ${format(new Date(appointment.date), "dd/MM/yyyy", { locale: ptBR })}
🕐 Horário: ${appointment.time}

Esperamos vê-lo em breve!
        `
      },
      "new_booking_barber": {
        subject: "🆕 Novo Agendamento Recebido",
        message: `
Novo agendamento confirmado! 📅

👤 Cliente: ${appointment.client_name}
📅 Data: ${format(new Date(appointment.date), "dd/MM/yyyy", { locale: ptBR })}
🕐 Horário: ${appointment.time}
✂️ Serviço: ${appointment.service_name}
        `
      },
      "cancellation_barber": {
        subject: "❌ Agendamento Cancelado",
        message: `
Um agendamento foi cancelado.

👤 Cliente: ${appointment.client_name}
📅 Data: ${format(new Date(appointment.date), "dd/MM/yyyy", { locale: ptBR })}
🕐 Horário: ${appointment.time}
        `
      }
    };
    
    return templates[type] || { subject: "Notificação", message: "Você tem uma nova notificação." };
  }
}

export default NotificationService;