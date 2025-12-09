import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle, Scissors, Package } from "lucide-react";
import { cn } from "@/lib/utils";

const categoryIcons = {
  corte: "✂️",
  barba: "🪒",
  sobrancelha: "👁️",
  combo: "💈",
  tratamento: "💆",
  outros: "✨"
};

export default function ServiceCard({ service, selected, onClick }) {
  const isPackage = service.isPackage || false;
  const savings = isPackage && service.original_price ? service.original_price - service.price : 0;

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
      
      <div className="flex items-start gap-4">
        <div className={cn(
          "w-12 h-12 rounded-xl flex items-center justify-center text-xl",
          isPackage 
            ? "bg-gradient-to-br from-[#C9A227] to-[#E8D48A]" 
            : "bg-gradient-to-br from-[#0A0A0B] to-[#1A1A1B]"
        )}>
          {isPackage ? <Package className="w-6 h-6 text-[#0A0A0B]" /> : (categoryIcons[service.category] || "💈")}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-[#0A0A0B]">{service.name}</h4>
                {isPackage && (
                  <Badge className="bg-green-100 text-green-700 border-0 text-xs">
                    PACOTE
                  </Badge>
                )}
              </div>
              <Badge variant="secondary" className="text-xs mt-1 bg-gray-100">
                {service.category}
              </Badge>
            </div>
            <div className="text-right">
              {savings > 0 && (
                <p className="text-xs text-gray-400 line-through">
                  R$ {service.original_price?.toFixed(2)}
                </p>
              )}
              <p className="text-lg font-bold text-[#C9A227]">
                R$ {service.price?.toFixed(2)}
              </p>
            </div>
          </div>
          
          {service.description && (
            <p className="text-sm text-gray-500 mt-2 line-clamp-2">
              {service.description}
            </p>
          )}
          
          <div className="flex items-center gap-1 mt-2 text-sm text-gray-400">
            <Clock className="w-4 h-4" />
            <span>{service.duration} min</span>
          </div>
        </div>
      </div>
    </Card>
  );
}