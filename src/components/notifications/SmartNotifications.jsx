import { supabase } from "@/api/supabaseClient";
import { SendEmail, InvokeLLM } from "@/api/integrations";

export class SmartNotifications {
  // Lembrete inteligente para clientes
  static async scheduleSmartReminder(client, barbershop) {
    try {
      const { data: appointments, error: aptError } = await supabase.from('appointments').select('*').eq('client_id', client.id).eq('barbershop_id', barbershop.id).eq('status', 'completed').order('date', { ascending: false });
      if (aptError) throw aptError;
      if (!appointments || appointments.length === 0) return;

      if (appointments.length === 0) return;

      // Calcular frequência média
      const avgDaysBetween = this.calculateAverageDays(appointments);
      const lastAppointment = appointments[0];
      const daysSinceLast = Math.floor(
        (new Date() - new Date(lastAppointment.date)) / (1000 * 60 * 60 * 24)
      );

      // Se passou o tempo médio, enviar lembrete inteligente
      if (daysSinceLast >= avgDaysBetween - 2) {
        const message = await this.generatePersonalizedReminder(client, appointments, barbershop);
        
        await SendEmail({
          to: client.email,
          subject: `${barbershop.name} - Que tal agendar seu próximo corte?`,
          body: message
        });
      }
    } catch (error) {
      console.error("Erro ao enviar lembrete:", error);
    }
  }

  // Alertas para barbeiros sobre agenda
  static async notifyBarberScheduleChanges(barberId, barbershopId) {
    try {
      const { data: barbers, error: barberError } = await supabase.from('barbers').select('*').eq('id', barberId).limit(1);
      if (barberError) throw barberError;
      const barber = barbers?.[0];
      if (!barber?.email) return;

      const today = new Date().toISOString().split('T')[0];
      const { data: todayAppointments, error: todayAptError } = await supabase.from('appointments').select('*').eq('barber_id', barberId).eq('date', today).in('status', ['pending', 'confirmed']);
      if (todayAptError) throw todayAptError;

      if (todayAppointments.length > 0) {
        const message = `
Olá ${barber[0].name}!

Você tem ${todayAppointments.length} agendamento(s) hoje:

${todayAppointments.map(apt => 
  `• ${apt.time} - ${apt.client_name} (${apt.service_name})`
).join('\n')}

Boa jornada de trabalho!
        `;

        await SendEmail({
          to: barber.email,
          subject: "Sua agenda de hoje",
          body: message
        });
      }
    } catch (error) {
      console.error("Erro ao notificar barbeiro:", error);
    }
  }

  // Alertas para admin sobre baixa utilização
  static async notifyAdminLowUtilization(barbershopId, ownerEmail) {
    try {
      const next7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() + i);
        return date.toISOString().split('T')[0];
      });

      const { data: barbers, error: barbersError } = await supabase.from('barbers').select('*').eq('barbershop_id', barbershopId).eq('is_active', true);
      if (barbersError) throw barbersError;

      const alerts = [];

      for (const barber of barbers) {
        const { data: appointments, error: aptError } = await supabase.from('appointments').select('*').eq('barber_id', barber.id).in('status', ['pending', 'confirmed']);
        if (aptError) throw aptError;

        const appointmentsByDay = {};
        appointments.forEach(apt => {
          appointmentsByDay[apt.date] = (appointmentsByDay[apt.date] || 0) + 1;
        });

        // Detectar dias com baixa ocupação (menos de 3 agendamentos)
        next7Days.forEach(day => {
          const count = appointmentsByDay[day] || 0;
          if (count < 3) {
            alerts.push({
              barber: barber.name,
              date: day,
              appointments: count
            });
          }
        });
      }

      if (alerts.length > 5) {
        const response = await InvokeLLM({
          prompt: `Crie um alerta para o administrador sobre baixa utilização:\n\nALERTAS:\n${JSON.stringify(alerts.slice(0, 10), null, 2)}\n\nCrie um email profissional com:\n- Resumo da situação\n- Dias/barbeiros mais afetados\n- 3 sugestões de ação imediata\n- Tom construtivo e orientado a solução\n\nMáximo 200 palavras.`,
        });

        await SendEmail({
          to: ownerEmail,
          subject: "⚠️ Alerta: Baixa ocupação detectada",
          body: response
        });
      }
    } catch (error) {
      console.error("Erro ao analisar utilização:", error);
    }
  }

  // Alertas de estoque baixo
  static async notifyLowStock(barbershopId, ownerEmail) {
    try {
      const { data: products, error: productsError } = await supabase.from('products').select('*').eq('barbershop_id', barbershopId).eq('is_active', true);
      if (productsError) throw productsError;

      const lowStockProducts = products.filter(p => p.stock_quantity <= p.min_stock);

      if (lowStockProducts.length > 0) {
        const message = `
⚠️ ALERTA DE ESTOQUE BAIXO

Os seguintes produtos precisam de reposição:

${lowStockProducts.map(p => 
  `• ${p.name}: ${p.stock_quantity} unidades (mínimo: ${p.min_stock})`
).join('\n')}

Recomendamos fazer pedido de reposição em breve.
        `;

        await SendEmail({
          to: ownerEmail,
          subject: "⚠️ Alerta: Produtos com estoque baixo",
          body: message
        });
      }
    } catch (error) {
      console.error("Erro ao verificar estoque:", error);
    }
  }

  // Helpers
  static calculateAverageDays(appointments) {
    if (appointments.length < 2) return 30;

    const sortedDates = appointments
      .map(a => new Date(a.date))
      .sort((a, b) => b - a);

    let totalDays = 0;
    for (let i = 0; i < sortedDates.length - 1; i++) {
      const diff = (sortedDates[i] - sortedDates[i + 1]) / (1000 * 60 * 60 * 24);
      totalDays += diff;
    }

    return Math.round(totalDays / (sortedDates.length - 1));
  }

  static async generatePersonalizedReminder(client, appointments, barbershop) {
    try {
      const favoriteServices = {};
      appointments.forEach(apt => {
        favoriteServices[apt.service_name] = (favoriteServices[apt.service_name] || 0) + 1;
      });

      const topService = Object.entries(favoriteServices).sort((a, b) => b[1] - a[1])[0];

      const response = await InvokeLLM({
        prompt: `Crie um lembrete de agendamento personalizado e amigável:\n\nCLIENTE: ${client.full_name || "Cliente"}\nBARBEARIA: ${barbershop.name}\nSERVIÇO FAVORITO: ${topService?.[0] || "Corte"}\nTOTAL DE VISITAS: ${appointments.length}\n\nCrie uma mensagem de email:\n- Tom amigável e pessoal\n- Mencione que sentiu a falta dele\n- Destaque seu serviço favorito\n- Inclua incentivo (mencione qualidade/profissionais)\n- Call-to-action claro para agendar\n- Máximo 150 palavras\n\nSem formatação markdown.`,
      });

      return response;
    } catch (error) {
      return `Olá! Sentimos sua falta na ${barbershop.name}. Que tal agendar seu próximo ${topService?.[0] || "corte"}? Estamos te esperando!`;
    }
  }
}