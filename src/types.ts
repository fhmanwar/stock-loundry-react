export interface Setting {
  key: string;
  value: string;
}

export interface Vendor {
  id?: number;
  name: string;
  address: string;
  phone: string;
  email: string;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
  updated_by?: string;
  status?: 'active' | 'deleted';
}

export interface Product {
  id?: number;
  name: string;
  default_unit: string;
  default_price: number;
  vendor_id?: number;
  vendor_name?: string;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
  updated_by?: string;
  status?: 'active' | 'deleted';
}

export interface TransactionItem {
  id?: number;
  transaction_id?: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit: string;
  price: number;
  total: number;
}

export interface Transaction {
  id?: number;
  type: 'IN' | 'OUT';
  sj_number: string;
  items: TransactionItem[];
  total_amount: number;
  vendor_id?: number;
  vendor_name?: string;
  shift: 1 | 2 | 3;
  pic_name: string;
  receiver_name: string;
  vehicle_number: string;
  photo_url?: string;
  notes?: string;
  date: string;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
  updated_by?: string;
  status?: 'active' | 'deleted';
}
