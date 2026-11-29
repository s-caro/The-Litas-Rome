/** Shared domain types (mirror of supabase/migrations/0001_init.sql). */
export type Role = 'member' | 'founder';
export type MemberStatus = 'pending' | 'active' | 'disabled';
export type EventType = 'aperilitas' | 'ride';
export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed';
export type StopKind = 'start' | 'pass' | 'coffee' | 'photo' | 'lunch' | 'finish';
export type IntermediateKind = Exclude<StopKind, 'start' | 'finish'>;
export type SignupStatus = 'confirmed' | 'waitlist' | 'cancelled';

export interface Place { name: string; address?: string; lat?: number | null; lng?: number | null; placeId?: string | null }

export interface Stop extends Place { id?: string; position: number; kind: StopKind; time?: string | null; note?: string }

export interface Profile {
  id: string; email: string; full_name: string; nickname: string; avatar_path: string | null; bike_model: string;
  phone: string | null; role: Role; status: MemberStatus; photo_consent: boolean; email_notifications: boolean; created_at: string;
}

export interface EventRow {
  id: string; type: EventType; status: EventStatus; title: string; description: string; starts_at: string;
  place: Place | null; meeting_point: string; difficulty: string | null; max_participants: number | null;
  signup_deadline: string | null; avoid_highways: boolean; distance_m: number | null; duration_s: number | null;
  route_path: [number, number][] | null; cover_photo_id: string | null; is_example: boolean; created_at: string;
}

export interface Participant {
  id: string; event_id: string; user_id: string; status: SignupStatus; guest_name: string | null; lunch: boolean;
  guest_lunch: boolean; notes: string; queued_at: string | null; full_name: string; nickname: string;
  avatar_path: string | null; bike_model: string;
}

export interface PhotoRow { id: string; event_id: string; user_id: string; path: string; thumb_path: string; width: number; height: number; bytes: number; created_at: string }
