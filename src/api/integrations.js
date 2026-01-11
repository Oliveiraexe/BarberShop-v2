import { base44 } from './base44Client';
import { supabase } from './supabaseClient';

export const Core = base44.integrations.Core;

export const InvokeLLM = base44.integrations.Core.InvokeLLM;

export const SendEmail = base44.integrations.Core.SendEmail;

export const SendSMS = base44.integrations.Core.SendSMS;

// UploadFile - fallback to Supabase Storage. Prefer Supabase for file hosting.
export const UploadFile = async ({ file, folder = 'uploads' }) => {
  const filePath = `${folder}/${Date.now()}_${file.name}`;
  const bucket = 'uploads';
  // Upload file (file can be a File/Blob)
  const { data, error } = await supabase.storage.from(bucket).upload(filePath, file, { upsert: true });
  if (error) throw error;

  // Try to get public URL. If the bucket is private, fall back to a signed URL.
  const publicResult = supabase.storage.from(bucket).getPublicUrl(filePath);
  const publicUrl = publicResult?.data?.publicUrl;
  if (publicUrl) return { file_url: publicUrl };

  // Fallback: create signed URL (valid for 1 hour)
  const expiresIn = 60 * 60;
  const { data: signedData, error: signedError } = await supabase.storage.from(bucket).createSignedUrl(filePath, expiresIn);
  if (signedError) throw signedError;
  return { file_url: signedData?.signedUrl };
};

export const GenerateImage = base44.integrations.Core.GenerateImage;

export const ExtractDataFromUploadedFile = base44.integrations.Core.ExtractDataFromUploadedFile;






