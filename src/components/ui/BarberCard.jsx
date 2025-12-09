import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export default function BarberCard({ barber, selected, onClick }) {
  return (
    <Card 
      className={cn(
        "relative overflow-hidden p-4 cursor-pointer transition-all duration-200 border-2",
        selected 
          ? "border-[#C9A227] bg-[#C9A227]/5 shadow-lg" 
          : "border-transparent hover:border-gray-200 hover:shadow-md"
      )}
      onClick={onClick}
    >
      {selected && (
        <div className="absolute top-3 right-3">
          <CheckCircle className="w-5 h-5 text-[#C9A227] fill-[#C9A227]" />
        </div>
      )}
      
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full overflow-hidden flex-shrink-0 ring-2 ring-offset-2 ring-[#C9A227]/30">
          <img
            src={barber.photo_url || `https://api.dicebear.com/7.x/initials/svg?seed=${barber.name}`}
            alt={barber.name}
            className="w-full h-full object-cover"
          />
        </div>
        
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-[#0A0A0B] truncate">{barber.name}</h4>
          
          <div className="flex items-center gap-1 mt-1">
            <Star className="w-4 h-4 text-[#C9A227] fill-[#C9A227]" />
            <span className="text-sm font-medium">{barber.rating?.toFixed(1) || "Novo"}</span>
            <span className="text-xs text-gray-400">({barber.total_reviews || 0})</span>
          </div>
          
          {barber.specialties && barber.specialties.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {barber.specialties.slice(0, 3).map((specialty, idx) => (
                <Badge key={idx} variant="secondary" className="text-xs bg-gray-100 text-gray-600">
                  {specialty}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}