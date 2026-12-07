import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

const api = axios.create({ baseURL: `${API_BASE_URL}/api/survey` });

export type SurveyResponse = {
  id: string;
  survey: string;
  name: string;
  phone: string;
  phone_number: string | null;
  result_type: string | null;
  level: string | null;
  recommended: string[];
  answers: { q: string; a: string[] }[];
  source: Record<string, string>;
  pressed_count: number;
  created_at: string;
  updated_at: string;
  customer: {
    id: string;
    name: string | null;
    total_purchase_count: number | null;
    total_amount_spent: number | null;
    last_order_date: string | null;
  } | null;
};

export async function getSurveyResponses(params: { offset: number; limit: number; search?: string }) {
  const { data } = await api.get<{ data: SurveyResponse[]; total: number }>('/responses', { params });
  return data;
}
