import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { PersonProfile } from "@/types/astrology";

interface PersonRow {
  id: string;
  name: string;
  relationship_label: string | null;
  birth_date: string;
  birth_time: string | null;
  birth_time_known: boolean;
  birth_city: string;
  birth_lat: number;
  birth_lng: number;
  birth_tz: string;
  chart: PersonProfile["chart"];
  created_at: string;
}

function toPersonProfile(row: PersonRow): PersonProfile {
  return {
    id: row.id,
    name: row.name,
    relationshipLabel: row.relationship_label,
    birthDate: row.birth_date,
    birthTime: row.birth_time_known ? row.birth_time : null,
    birthCity: row.birth_city,
    birthLat: row.birth_lat,
    birthLng: row.birth_lng,
    birthTz: row.birth_tz,
    chart: row.chart,
    createdAt: row.created_at,
  };
}

export function usePeople() {
  const [people, setPeople] = useState<PersonProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from("people").select("*").order("created_at", { ascending: false });
    if (!error && data) setPeople((data as PersonRow[]).map(toPersonProfile));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { people, loading, refresh };
}
