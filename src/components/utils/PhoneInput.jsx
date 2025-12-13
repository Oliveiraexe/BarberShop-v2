import React from "react";
import { Input } from "@/components/ui/input";

export default function PhoneInput({ value, onChange, ...props }) {
  const formatPhone = (val) => {
    if (!val) return "";
    const cleaned = val.replace(/\D/g, "");
    
    if (cleaned.length <= 2) {
      return cleaned;
    } else if (cleaned.length <= 7) {
      return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2)}`;
    } else if (cleaned.length <= 11) {
      return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
    }
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7, 11)}`;
  };

  const handleChange = (e) => {
    const formatted = formatPhone(e.target.value);
    onChange({ target: { value: formatted } });
  };

  return (
    <Input
      {...props}
      value={value}
      onChange={handleChange}
      placeholder="(00) 00000-0000"
      maxLength={15}
    />
  );
}