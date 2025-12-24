import { supabase } from "@/api/supabaseClient";
import { SendEmail, SendSMS } from "@/api/integrations";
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
      const { data: settingsResult, error: settingsError } = await supabase.from('notification_settings').select('*').eq('barbershop_id', barbershop_id).limit(1);
      if (settingsError) {
        console.error('Erro ao buscar configuração de notificações:', settingsError);
        return;
      }
      if (!settingsResult || settingsResult.length === 0) {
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
      
      // EMAIL
      if (channel === "email" && recipient.email) {
        await SendEmail({
          to: recipient.email,
          subject,
          body: message
        });
        status = "sent";
      }
      
      // WhatsApp
      if (channel === "whatsapp" && recipient.phone) {
        const cleanPhone = recipient.phone.replace(/\D/g, '');
        const whatsappMessage = `${subject}\n\n${message}`;
        
        await this.sendWhatsAppMessage(cleanPhone, whatsappMessage, barbershop_id);
        status = "sent";
      }
      
      // SMS
      if (channel === "sms" && recipient.phone) {
        const cleanPhone = recipient.phone.replace(/\D/g, '');
        const smsMessage = `${subject}\n${message}`.substring(0, 160); // Limite SMS
        
        // Usar serviço de SMS (Twilio, AWS SNS, etc)
        await SendSMS({ to: cleanPhone, body: smsMessage });
        status = "sent";
      }
      
      // PUSH
      if (channel === "push" && recipient.id) {
        // Enviar notificação push (Firebase, OneSignal, etc)
        await this.sendPushNotification(recipient.id, subject, message);
        status = "sent";
      }
      
      // Registrar log
      await supabase.from('notification_log').insert({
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
      await supabase.from('notification_log').insert({
        barbershop_id,
        appointment_id: appointment?.id,
        recipient_id: recipient.id,
        recipient_email: recipient.email,
        recipient_phone: recipient.phone,
        notification_type,
        channel,
        status: "failed",
        subject,
        message,
        error_message: error.message
      });
    }
  }
  
  // WhatsApp via API - Integração Real
  static async sendWhatsAppMessage(phone, message, barbershop_id) {
    try {
      // Buscar configuração do WhatsApp via Supabase
      const { data: configResult, error: configError } = await supabase.from('whatsapp_configs').select('*').eq('barbershop_id', barbershop_id).eq('enabled', true).limit(1);
      if (configError) {
        console.error('Erro ao buscar configuração do WhatsApp:', configError);
        throw configError;
      }
      if (!configResult || configResult.length === 0) {
        throw new Error('WhatsApp não configurado');
      }

      const config = configResult[0];
      const cleanPhone = phone.replace(/\D/g, '');
      
      // Enviar baseado no provedor
      if (config.provider === 'twilio') {
        return await this.sendViaTwilio(config, cleanPhone, message);
      } else if (config.provider === '360dialog') {
        return await this.sendVia360Dialog(config, cleanPhone, message);
      } else if (config.provider === 'whatsapp_cloud') {
        return await this.sendViaWhatsAppCloud(config, cleanPhone, message);
      }
      
      throw new Error('Provedor não suportado');
    } catch (error) {
      console.error('WhatsApp error:', error);
      throw error;
    }
  }
  
  // Twilio WhatsApp
  static async sendViaTwilio(config, phone, message) {
    const auth = btoa(`${config.business_account_id}:${config.api_key}`);
    
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${config.business_account_id}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${auth}`
        },
        body: new URLSearchParams({
          From: `whatsapp:${config.from_number}`,
          To: `whatsapp:+55${phone}`,
          Body: message
        })
      }
    );
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Twilio error: ${error.message}`);
    }
    
    return await response.json();
  }
  
  // 360Dialog WhatsApp
  static async sendVia360Dialog(config, phone, message) {
    const response = await fetch('https://waba.360dialog.io/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'D360-API-KEY': config.api_key
      },
      body: JSON.stringify({
        to: `55${phone}`,
        type: 'text',
        text: { body: message }
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`360Dialog error: ${error.message}`);
    }
    
    return await response.json();
  }
  
  // WhatsApp Cloud API (Meta)
  static async sendViaWhatsAppCloud(config, phone, message) {
    const response = await fetch(
      `https://graph.facebook.com/v18.0/${config.phone_number_id}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.api_key}`
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: `55${phone}`,
          type: 'text',
          text: { body: message }
        })
      }
    );
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`WhatsApp Cloud error: ${error.error?.message}`);
    }
    
    return await response.json();
  }
  
  // SMS via API (integrar com provedor real)
  static async sendSMSMessage(phone, message) {
    try {
      // EXEMPLO: Integração com Twilio, AWS SNS, etc
      
      const response = await fetch('https://api.sms-provider.com/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer YOUR_SMS_API_KEY' // Configure via secrets
        },
        body: JSON.stringify({
          to: `+55${phone}`,
          message: message
        })
      });
      
      if (!response.ok) throw new Error('SMS send failed');
      return await response.json();
    } catch (error) {
      console.error('SMS error:', error);
      return { status: 'pending' };
    }
  }
  
  // Push Notification (integrar com Firebase/OneSignal)
  static async sendPushNotification(userId, title, body) {
    try {
      // EXEMPLO: Integração com Firebase Cloud Messaging ou OneSignal
      
      const response = await fetch('https://api.push-provider.com/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer YOUR_PUSH_API_KEY' // Configure via secrets
        },
        body: JSON.stringify({
          user_id: userId,
          notification: {
            title: title,
            body: body,
            icon: '/logo.png'
          }
        })
      });
      
      if (!response.ok) throw new Error('Push send failed');
      return await response.json();
    } catch (error) {
      console.error('Push error:', error);
      return { status: 'pending' };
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