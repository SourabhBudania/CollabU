import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase, requireSupabase } from '../lib/supabase';
import { projects as fallbackProjects } from '../data';

const COLORS = ['#ff7675', '#74b9ff', '#55efc4', '#ffeaa7', '#a29bfe', '#81ecec', '#fd79a8', '#fab1a0', '#6c5ce7', '#00b894'];

function initials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : parts[0][0].toUpperCase();
}

function colorFrom(name) {
  if (!name) return COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return COLORS[Math.abs(hash) % COLORS.length];
}

function timeAgo(dateStr) {
  if (!dateStr) return 'Recently';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d ago` : `${Math.floor(days / 7)}w ago`;
}

function transformProject(p, skillsMap, membersMap, appsCountMap) {
  const ownerName = p.owner?.name || 'Unknown';
  return {
    id: p.id,
    owner_id: p.owner_id,
    title: p.title,
    category: p.category,
    owner: {
      name: ownerName,
      avatar: initials(ownerName),
      avatarColor: colorFrom(ownerName),
      campus: p.owner?.campus || '',
      role: p.owner?.role || '',
    },
    status: p.status,
    stage: p.stage,
    description: p.description,
    needs: skillsMap[p.id] || [],
    members: (membersMap[p.id] || []).map(m => ({
      name: m.name,
      avatar: initials(m.name),
      color: colorFrom(m.name),
    })),
    applicantsCount: appsCountMap[p.id] || 0,
    posted: timeAgo(p.created_at),
    match: Math.floor(Math.random() * 15) + 80,
    bookmarked: false,
  };
}

export function useProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setProjects(fallbackProjects);
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const sb = requireSupabase();
        const { data, error } = await sb
          .from('projects')
          .select('id, owner_id, title, description, category, status, stage, created_at, owner:owner_id(name, campus, role)')
          .order('created_at', { ascending: false });

        if (error) throw error;
        if (!data?.length) { setProjects(fallbackProjects); setLoading(false); return; }

        const ids = data.map(p => p.id);

        const [{ data: skills }, { data: members }, { data: apps }] = await Promise.all([
          sb.from('project_skills_needed').select('project_id, skill:skill_id(name)').in('project_id', ids),
          sb.from('project_members').select('project_id, user:user_id(name)').in('project_id', ids),
          sb.from('applications').select('project_id').in('project_id', ids),
        ]);

        const skillsMap = {};
        (skills || []).forEach(s => { (skillsMap[s.project_id] ??= []).push(s.skill?.name || 'Unknown'); });

        const membersMap = {};
        (members || []).forEach(m => { (membersMap[m.project_id] ??= []).push({ name: m.user?.name || 'Unknown' }); });

        const appsCountMap = {};
        (apps || []).forEach(a => { appsCountMap[a.project_id] = (appsCountMap[a.project_id] || 0) + 1; });

        setProjects(data.map(p => transformProject(p, skillsMap, membersMap, appsCountMap)));
      } catch (err) {
        console.warn('Supabase projects fetch failed, using fallback:', err.message);
        setProjects(fallbackProjects);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return { projects, setProjects, loading };
}
