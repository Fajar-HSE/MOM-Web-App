import { supabase } from "./client";

export async function fetchMeetings(userId: string) {
  const { data, error } = await supabase
    .from("meetings")
    .select("*, meeting_participants(count)")
    .or(`created_by.eq.${userId}`)
    .order("date", { ascending: false });
  if (error) throw error;
  return data;
}

export async function fetchMeetingDetail(meetingId: string) {
  const { data: meeting, error: meetingError } = await supabase
    .from("meetings")
    .select("*, meeting_participants(profiles(id, name))")
    .eq("id", meetingId)
    .single();
  if (meetingError) throw meetingError;

  const { data: notes } = await supabase
    .from("notes")
    .select("*")
    .eq("meeting_id", meetingId)
    .order("sort_order", { ascending: true });

  const { data: action_items } = await supabase
    .from("action_items")
    .select("*, profiles(name)")
    .eq("meeting_id", meetingId)
    .order("created_at", { ascending: true });

  return { meeting, notes: notes || [], action_items: action_items || [] };
}

export async function createMeeting(data: {
  title: string;
  date: string;
  created_by: string;
  participant_ids: string[];
}) {
  const { data: meeting, error } = await supabase
    .from("meetings")
    .insert({ title: data.title, date: data.date, created_by: data.created_by })
    .select()
    .single();
  if (error) throw error;

  if (data.participant_ids.length > 0) {
    const { error: participantError } = await supabase
      .from("meeting_participants")
      .insert(
        data.participant_ids.map((user_id) => ({
          meeting_id: meeting.id,
          user_id,
        }))
      );
    if (participantError) throw participantError;
  }

  return meeting;
}

export async function fetchActionItems(userId: string) {
  const { data, error } = await supabase
    .from("action_items")
    .select("*, meetings(title), profiles(name)")
    .or(`assignee_id.eq.${userId}`)
    .order("due_date", { ascending: true });
  if (error) throw error;
  return data;
}

export async function updateActionItemStatus(id: string, status: string) {
  const { error } = await supabase
    .from("action_items")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function fetchTeamMembers() {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("name", { ascending: true });
  if (error) throw error;
  return data;
}

export async function fetchDashboardStats(userId: string) {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const { count: totalMeetings } = await supabase
    .from("meetings")
    .select("id", { count: "exact", head: true })
    .or(`created_by.eq.${userId}`)
    .gte("date", startOfMonth);

  const { count: openActions } = await supabase
    .from("action_items")
    .select("id", { count: "exact", head: true })
    .or(`assignee_id.eq.${userId}`)
    .in("status", ["open", "in_progress"]);

  const { count: overdueTasks } = await supabase
    .from("action_items")
    .select("id", { count: "exact", head: true })
    .or(`assignee_id.eq.${userId}`)
    .eq("status", "overdue");

  return {
    totalMeetings: totalMeetings || 0,
    openActions: openActions || 0,
    overdueTasks: overdueTasks || 0,
  };
}
