import { base44 } from "@/api/base44Client";

export class SmartNotifications {
  // Lembrete inteligente para clientes
  static async scheduleSmartReminder(client, barbershop) {
    try {
      const appointments = await base44.entities.Appointment.filter({
        client_id: client.id,
        barbershop_id: barbershop.id,
        status: "completed"
      });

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
        
        await base44.integrations.Core.SendEmail({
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
      const barber = await base44.entities.Barber.filter({ id: barberId });
      if (!barber[0]?.email) return;

      const todayAppointments = await base44.entities.Appointment.filter({
        barber_id: barberId,
        date: new Date().toISOString().split('T')[0],
        status: ["pending", "confirmed"]
      });

      if (todayAppointments.length > 0) {
        const message = `
Olá ${barber[0].name}!

Você tem ${todayAppointments.length} agendamento(s) hoje:

${todayAppointments.map(apt => 
  `• ${apt.time} - ${apt.client_name} (${apt.service_name})`
).join('\n')}

Boa jornada de trabalho!
        `;

        await base44.integrations.Core.SendEmail({
          to: barber[0].email,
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

      const barbers = await base44.entities.Barber.filter({
        barbershop_id: barbershopId,
        is_active: true
      });

      const alerts = [];

      for (const barber of barbers) {
        const appointments = await base44.entities.Appointment.filter({
          barber_id: barber.id,
          status: ["pending", "confirmed"]
        });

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
        const response = await base44.integrations.Core.InvokeLLM({
          prompt: `Crie um alerta para o administrador sobre baixa utilização:

ALERTAS:
${JSON.stringify(alerts.slice(0, 10), null, 2)}

Crie um email profissional com:
- Resumo da situação
- Dias/barbeiros mais afetados
- 3 sugestões de ação imediata
- Tom construtivo e orientado a solução

Máximo 200 palavras.`,
        });

        await base44.integrations.Core.SendEmail({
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
      const products = await base44.entities.Product.filter({
        barbershop_id: barbershopId,
        is_active: true
      });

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

        await base44.integrations.Core.SendEmail({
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

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Crie um lembrete de agendamento personalizado e amigável:

CLIENTE: ${client.full_name || "Cliente"}
BARBEARIA: ${barbershop.name}
SERVIÇO FAVORITO: ${topService?.[0] || "Corte"}
TOTAL DE VISITAS: ${appointments.length}

Crie uma mensagem de email:
- Tom amigável e pessoal
- Mencione que sentiu a falta dele
- Destaque seu serviço favorito
- Inclua incentivo (mencione qualidade/profissionais)
- Call-to-action claro para agendar
- Máximo 150 palavras

Sem formatação markdown.`,
      });

      return response;
    } catch (error) {
      return `Olá! Sentimos sua falta na ${barbershop.name}. Que tal agendar seu próximo ${topService?.[0] || "corte"}? Estamos te esperando!`;
    }
  }
}