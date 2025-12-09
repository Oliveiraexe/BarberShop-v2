import React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Clock } from "lucide-react";

export default function TimeSlotPicker({ 
  slots, 
  selectedTime, 
  onSelect,
  bookedSlots = [] 
}) {
  // Group slots by period
  const morning = slots.filter(s => {
    const hour = parseInt(s.split(":")[0]);
    return hour >= 6 && hour < 12;
  });
  
  const afternoon = slots.filter(s => {
    const hour = parseInt(s.split(":")[0]);
    return hour >= 12 && hour < 18;
  });
  
  const evening = slots.filter(s => {
    const hour = parseInt(s.split(":")[0]);
    return hour >= 18;
  });

  const renderPeriod = (title, periodSlots) => {
    if (periodSlots.length === 0) return null;
    
    return (
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-gray-500 flex items-center gap-2">
          <Clock className="w-4 h-4" />
          {title}
        </h4>
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {periodSlots.map((time) => {
            const isBooked = bookedSlots.includes(time);
            const isSelected = selectedTime === time;
            
            return (
              <Button
                key={time}
                variant="outline"
                size="sm"
                disabled={isBooked}
                onClick={() => onSelect(time)}
                className={cn(
                  "h-10 text-sm font-medium transition-all",
                  isSelected && "bg-[#C9A227] text-[#0A0A0B] border-[#C9A227] hover:bg-[#E8D48A]",
                  isBooked && "bg-gray-100 text-gray-400 cursor-not-allowed line-through",
                  !isSelected && !isBooked && "hover:border-[#C9A227] hover:text-[#C9A227]"
                )}
              >
                {time}
              </Button>
            );
          })}
        </div>
      </div>
    );
  };

  if (slots.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <Clock className="w-12 h-12 mx-auto mb-3 text-gray-300" />
        <p>Nenhum horário disponível para esta data</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {renderPeriod("Manhã", morning)}
      {renderPeriod("Tarde", afternoon)}
      {renderPeriod("Noite", evening)}
    </div>
  );
}