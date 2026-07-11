import { useEffect, useState } from 'react';
import { isSupabaseConfigured, requireSupabase } from '../lib/supabase';

export function useProfile(userId) {
  const [profile, setProfile] = useState(null);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    if (!isSupabaseConfigured || !userId) { setLoading(false); return; }

    try {
      const sb = requireSupabase();

      const [profileRes, memberRes, skillsRes] = await Promise.all([
        sb.from('profiles').select('*').eq('id', userId).maybeSingle(),
        sb.from('project_members')
          .select('project:project_id(id, title, status, description, category, created_at), role, joined_at')
          .eq('user_id', userId),
        sb.from('user_skills')
          .select('skill:skill_id(name, category), level')
          .eq('user_id', userId),
      ]);

      if (profileRes.data) {
        setProfile({
          id: profileRes.data.id,
          name: profileRes.data.name,
          bio: profileRes.data.bio || '',
          avatar_url: profileRes.data.avatar_url,
          campus: profileRes.data.campus || '',
          role: profileRes.data.role || '',
          availability: profileRes.data.availability || 'Open to collaborate',
          portfolio_links: profileRes.data.portfolio_links || [],
          created_at: profileRes.data.created_at,
        });
      }

      setProjects((memberRes.data || []).map(pm => {
        const p = pm.project;
        if (!p) return null;
        const isCurrent = p.status === 'ongoing' || p.status === 'recruiting' || p.status === 'open';
        return {
          id: p.id,
          title: p.title,
          description: p.description,
          category: p.category,
          status: p.status,
          role: pm.role,
          joined_at: pm.joined_at,
          isCurrent,
        };
      }).filter(Boolean));

      setSkills((skillsRes.data || []).map(us => ({
        name: us.skill?.name || 'Unknown',
        category: us.skill?.category || 'other',
        level: us.level,
      })));
    } catch (err) {
      console.warn('Profile fetch failed:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProfile(); }, [userId]);

  return { profile, projects, skills, loading, refresh: fetchProfile };
}
