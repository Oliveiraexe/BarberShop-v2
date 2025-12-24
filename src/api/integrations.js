import { base44 } from './base44Client';
import { supabase } from './supabaseClient';

export const Core = base44.integrations.Core;

export const InvokeLLM = base44.integrations.Core.InvokeLLM;

export const SendEmail = base44.integrations.Core.SendEmail;

export const SendSMS = base44.integrations.Core.SendSMS;

// UploadFile - fallback to Supabase Storage. Prefer Supabase for file hosting.
export const UploadFile = async ({ file, folder = 'uploads' }) => {
  const filePath = `${folder}/${Date.now()}_${file.name}`;
  const { data, error } = await supabase.storage.from('uploads').upload(filePath, file, { upsert: true });
  if (error) throw error;
  const { data: urlData } = supabase.storage.from('uploads').getPublicUrl(filePath);
  return { file_url: urlData.publicUrl };
};

export const GenerateImage = base44.integrations.Core.GenerateImage;

export const ExtractDataFromUploadedFile = base44.integrations.Core.ExtractDataFromUploadedFile;






