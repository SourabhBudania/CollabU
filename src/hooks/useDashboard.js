import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase, requireSupabase } from '../lib/supabase';
import { dashboard as fallbackDashboard } from '../data';

export function useDashboard(user) {
  const [dashboard, setDashboard] = useState(fallbackDashboard);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    if (!isSupabaseConfigured || !user?.id) {
      setLoading(false);
      return;
    }

    try {
      const sb = requireSupabase();

      const [projectsRes, skillsRes, notificationsRes, myMsgRes] = await Promise.all([
        sb.from('project_members')
          .select('project:project_id(id, title, status)')
          .eq('user_id', user.id),

        sb.from('user_skills')
          .select('skill:skill_id(name)')
          .eq('user_id', user.id),

        sb.from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .is('read_at', null)
          .order('created_at', { ascending: false })
          .limit(20),

        sb.from('messages')
          .select('conversation_id, sender:sender_id(id, name), body, created_at')
          .eq('sender_id', user.id)
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

      const myProjects = (projectsRes.data || []).map(pm => {
        const p = pm.project;
        if (!p) return null;
        const progress = p.status === 'completed' ? 100 : p.status === 'ongoing' ? 68 : p.status === 'recruiting' ? 15 : 0;
        return { id: p.id, title: p.title, status: p.status, progress };
      }).filter(Boolean);

      const mySkills = (skillsRes.data || []).map(us => us.skill?.name).filter(Boolean);

      const notifications = (notificationsRes.data || []).map(n => ({
        id: n.id,
        type: n.type,
        payload: n.payload,
        message: typeof n.payload?.message === 'string' ? n.payload.message : n.type,
        read_at: n.read_at,
        created_at: n.created_at,
      }));

      // Build conversations from messages the user sent/received
      const conversationIds = [...new Set((myMsgRes.data || []).map(m => m.conversation_id).filter(Boolean))];

      let conversations = [];
      let messages = fallbackDashboard.messages;

      if (conversationIds.length > 0) {
        const { data: allMsgs } = await sb
          .from('messages')
          .select('id, conversation_id, body, created_at, sender:sender_id(id, name)')
          .in('conversation_id', conversationIds)
          .order('created_at', { ascending: false })
          .limit(100);

        // Group by conversation
        const grouped = {};
        (allMsgs || []).forEach(m => {
          if (!grouped[m.conversation_id]) grouped[m.conversation_id] = [];
          grouped[m.conversation_id].push(m);
        });

        conversations = Object.entries(grouped).map(([convId, msgs]) => {
          const other = msgs.find(m => m.sender.id !== user.id)?.sender || msgs[0]?.sender;
          return {
            id: convId,
            otherName: other?.name || 'Unknown',
            otherId: other?.id,
            lastMessage: msgs[0]?.body || '',
            lastTime: msgs[0]?.created_at,
            messages: msgs.reverse(),
          };
        });

        // Flatten latest messages from all conversations for the message list
        messages = conversations.map(c => ({
          from: c.otherName,
          body: c.lastMessage,
        })).slice(0, 10);
      }

      setDashboard({
        myProjects: myProjects.length ? myProjects : fallbackDashboard.myProjects,
        mySkills: mySkills.length ? mySkills : fallbackDashboard.mySkills,
        conversations,
        messages: messages.length ? messages : fallbackDashboard.messages,
        notifications: notifications.length ? notifications : fallbackDashboard.notifications.map(n => ({ id: null, type: 'info', payload: {}, message: n, read_at: null, created_at: null })),
      });
    } catch (err) {
      console.warn('Supabase dashboard fetch failed, using fallback:', err.message);
      setDashboard(fallbackDashboard);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [user?.id]);

  return { dashboard, loading, refresh: fetchDashboard };
}
