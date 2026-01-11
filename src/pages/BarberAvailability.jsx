import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Clock, Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { goToLogin } from '@/lib/goToLogin';

const daysOfWeek = [
  { key: "monday", label: "Segunda-feira" },
  { key: "tuesday", label: "Terça-feira" },
  { key: "wednesday", label: "Quarta-feira" },
  { key: "thursday", label: "Quinta-feira" },
  { key: "friday", label: "Sexta-feira" },
  { key: "saturday", label: "Sábado" },
  { key: "sunday", label: "Domingo" },
];

export default function BarberAvailability() {
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [barber, setBarber] = useState(null);
  const [workingHours, setWorkingHours] = useState({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const { data: { user: currentUser }, error } = await supabase.auth.getUser();
      if (error || !currentUser) {
        goToLogin(window.location.pathname);
        return;
      }
      setUser(currentUser);

      const { data: barbers, error: bError } = await supabase.from('barbers').select('*').eq('email', currentUser.email);
      if (!bError && barbers && barbers.length > 0) {
        setBarber(barbers[0]);
        setWorkingHours(barbers[0].working_hours || {});
      }
    } catch (error) {
      console.error('Erro ao carregar barbeiro:', error);
      goToLogin(window.location.pathname);
    }
    finally {
      setIsLoading(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (!barber) throw new Error('Barber not loaded');
      const { error } = await supabase.from('barbers').update(data).eq('id', barber.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["barber"] });
      toast.success("Disponibilidade atualizada!");
    },
  });

  const handleSave = () => {
    saveMutation.mutate({ working_hours: workingHours });
  };

  const toggleDay = (day) => {
    setWorkingHours(prev => {
      const exists = !!prev[day];
      if (exists) {
        const copy = { ...prev };
        delete copy[day];
        return copy;
      }
      return { ...prev, [day]: { start: '09:00', end: '18:00' } };
    });
  };

  const updateTime = (day, field, value) => {
    setWorkingHours(prev => ({
      ...prev,
      [day]: { ...prev[day], [field]: value }
    }));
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
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Minha Disponibilidade</h1>
              <p className="text-gray-500 mt-1">Configure seus horários de trabalho</p>
            </div>
            <Button
              onClick={handleSave}
              disabled={saveMutation.isPending}
              className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
            >
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              Salvar
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="p-6">
          <div className="space-y-4">
            {daysOfWeek.map((day) => (
              <div key={day.key} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <Switch
                      checked={!!workingHours[day.key]}
                      onCheckedChange={() => toggleDay(day.key)}
                    />
                    <Label className="font-medium">{day.label}</Label>
                  </div>
                  {workingHours[day.key] && (
                    <div className="flex items-center gap-3 ml-11">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        <Input
                          type="time"
                          value={workingHours[day.key].start || "09:00"}
                          onChange={(e) => updateTime(day.key, "start", e.target.value)}
                          className="w-32"
                        />
                      </div>
                      <span className="text-gray-500">até</span>
                      <Input
                        type="time"
                        value={workingHours[day.key].end || "18:00"}
                        onChange={(e) => updateTime(day.key, "end", e.target.value)}
                        className="w-32"
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}