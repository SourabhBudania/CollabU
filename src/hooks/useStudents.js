import { useEffect, useState } from 'react';
import { isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import { students as fallbackStudents } from '../data';

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export function useStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setStudents(fallbackStudents);
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const sb = requireSupabase();
        const { data: profiles, error } = await sb
          .from('profiles')
          .select('id, name, bio, campus, role, availability');

        if (error) throw error;
        if (!profiles?.length) { setStudents(fallbackStudents); setLoading(false); return; }

        const ids = profiles.map(p => p.id);

        const [{ data: userSkills }, { data: projectCounts }] = await Promise.all([
          sb.from('user_skills')
            .select('user_id, skill:skill_id(name)')
            .in('user_id', ids),
          sb.from('project_members')
            .select('user_id')
            .in('user_id', ids),
        ]);

        const skillsMap = {};
        (userSkills || []).forEach(us => { (skillsMap[us.user_id] ??= []).push(us.skill?.name || 'Unknown'); });

        const countMap = {};
        (projectCounts || []).forEach(pm => { countMap[pm.user_id] = (countMap[pm.user_id] || 0) + 1; });

        const transformed = profiles.map((p, idx) => ({
          id: p.id,
          name: p.name,
          role: p.role || 'Student',
          level: LEVELS[idx % LEVELS.length],
          availability: p.availability || 'Open to collaborate',
          campus: p.campus || '',
          skills: skillsMap[p.id] || [],
          bio: p.bio || '',
          projects: countMap[p.id] || 0,
        }));

        setStudents(transformed);
      } catch (err) {
        console.warn('Supabase students fetch failed, using fallback:', err.message);
        setStudents(fallbackStudents);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return { students, loading };
}
