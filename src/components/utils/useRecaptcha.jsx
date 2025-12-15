import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { toast } from "sonner";

export const useRecaptcha = () => {
  const { executeRecaptcha } = useGoogleReCaptcha();

  const verifyRecaptcha = async (action) => {
    if (!executeRecaptcha) {
      console.warn("reCAPTCHA not ready");
      return false;
    }

    try {
      const token = await executeRecaptcha(action);
      
      // Aqui você pode enviar o token para seu backend validar
      // Por enquanto, apenas geramos o token (validação no frontend)
      if (token) {
        return true;
      }
      
      toast.error("Falha na verificação de segurança");
      return false;
    } catch (error) {
      console.error("reCAPTCHA error:", error);
      toast.error("Erro na verificação de segurança");
      return false;
    }
  };

  return { verifyRecaptcha };
};