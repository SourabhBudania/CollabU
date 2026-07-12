import { NavLink, Route, Routes, useSearchParams } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { categories } from './data.js';
import { isSupabaseConfigured, supabase, requireSupabase } from './lib/supabase.js';
import { useProjects } from './hooks/useProjects.js';
import { useStudents } from './hooks/useStudents.js';
import { useDashboard } from './hooks/useDashboard.js';
import { useProfile } from './hooks/useProfile.js';

const PRESET_SKILLS = [
  'React', 'Next.js', 'Vue', 'Angular', 'Node.js', 'Express', 'Python', 'Django', 'Flask',
  'TypeScript', 'JavaScript', 'HTML', 'CSS', 'Tailwind', 'Bootstrap', 'Supabase', 'PostgreSQL',
  'MongoDB', 'Firebase', 'GraphQL', 'REST API', 'Git', 'Docker', 'AWS', 'Vercel', 'Netlify',
  'Figma', 'UI Design', 'UX Research', 'Prototyping', 'Wireframing', 'Branding', 'Logo Design',
  'Illustrator', 'Photoshop', 'Canva', 'Video Editing', 'Premiere Pro', 'After Effects', 'DaVinci',
  'Motion Graphics', 'Animation', '3D Modeling', 'Blender', 'Copywriting', 'Content Writing',
  'SEO', 'Social Media', 'Growth Marketing', 'Analytics', 'Product Management', 'Agile',
  'Machine Learning', 'Data Science', 'AI', 'Blockchain', 'Mobile Dev', 'React Native', 'Flutter',
];

function App() {
  const [authMode, setAuthMode] = useState(null);
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const openAuth = (mode) => setAuthMode(mode);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return undefined;
    }

    const syncUser = async (sessionUser) => {
      if (!sessionUser) {
        setUser(null);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('name, campus, role, avatar_url')
        .eq('id', sessionUser.id)
        .maybeSingle();

      setUser({
        id: sessionUser.id,
        email: sessionUser.email,
        name: profile?.name || sessionUser.user_metadata?.name || sessionUser.email?.split('@')[0] || 'Student',
        campus: profile?.campus || '',
        role: profile?.role || '',
      });
    };

    supabase.auth.getSession().then(({ data }) => syncUser(data.session?.user));

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      syncUser(session?.user);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const handleAuthSubmit = async ({ mode, name, email, password }) => {
    setAuthError('');

    if (!isSupabaseConfigured) {
      setUser({ name: mode === 'signup' ? name : email.split('@')[0], email });
      setAuthMode(null);
      return;
    }

    setAuthLoading(true);

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name },
          },
        });

        if (error) throw error;

        if (!data.session) {
          setAuthError('Account created! Check your email for a confirmation link before logging in.');
          setAuthLoading(false);
          return;
        }

        if (data.user) {
          const { error: profileError } = await supabase.from('profiles').upsert({
            id: data.user.id,
            name,
            campus: '',
            role: 'Student builder',
          });

          if (profileError) throw profileError;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }

      setAuthMode(null);
    } catch (error) {
      const msg = error.message || 'Authentication failed. Please try again.';
      if (msg.toLowerCase().includes('email not confirmed') || msg.toLowerCase().includes('email not verified')) {
        setAuthError('Email not confirmed. Check your inbox for the confirmation link, or sign up again to resend it.');
      } else if (msg.toLowerCase().includes('invalid login credentials')) {
        setAuthError('Invalid email or password. If you just signed up, check your email for a confirmation link first. Otherwise, try signing up again.');
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }

    setUser(null);
  };

  return (
    <div className="app-shell">
      <Navbar user={user} onLogin={() => openAuth('login')} onSignup={() => openAuth('signup')} onLogout={handleLogout} />
      <main>
        <Routes>
          <Route path="/" element={<LandingPage user={user} />} />
          <Route
            path="/discover"
            element={(
              <AuthGate user={user} onLogin={() => openAuth('login')} onSignup={() => openAuth('signup')} title="Discover projects">
                <DiscoverPage user={user} />
              </AuthGate>
            )}
          />
          <Route
            path="/find-skills"
            element={(
              <AuthGate user={user} onLogin={() => openAuth('login')} onSignup={() => openAuth('signup')} title="Find collaborators">
                <FindSkillsPage user={user} />
              </AuthGate>
            )}
          />
          <Route
            path="/dashboard"
            element={(
              <AuthGate user={user} onLogin={() => openAuth('login')} onSignup={() => openAuth('signup')} title="Open your dashboard">
                <DashboardPage user={user} />
              </AuthGate>
            )}
          />
          <Route
            path="/profile"
            element={(
              <AuthGate user={user} onLogin={() => openAuth('login')} onSignup={() => openAuth('signup')} title="Your profile">
                <ProfilePage user={user} />
              </AuthGate>
            )}
          />
        </Routes>
      </main>
      <Footer />
      {authMode && (
        <AuthModal
          mode={authMode}
          error={authError}
          loading={authLoading}
          onModeChange={setAuthMode}
          onClose={() => {
            setAuthMode(null);
            setAuthError('');
          }}
          onSubmit={handleAuthSubmit}
        />
      )}
    </div>
  );
}

function Navbar({ user, onLogin, onSignup, onLogout }) {
  return (
    <header className="navbar">
      <NavLink className="brand" to="/" aria-label="CollabU home">
        <span>CollabU</span>
      </NavLink>
      <nav className="nav-links" aria-label="Main navigation">
        <NavLink to="/discover">Discover</NavLink>
        <NavLink to="/find-skills">Find Skills</NavLink>
        <NavLink to="/dashboard">Dashboard</NavLink>
        {user && <NavLink to="/profile">Profile</NavLink>}
      </nav>
      <div className="nav-actions">
        {user ? (
          <div className="user-menu-pill">
            <NavLink to="/profile" className="user-avatar-mini" style={{ textDecoration: 'none' }}>{user.name.slice(0, 1).toUpperCase()}</NavLink>
            <NavLink to="/profile" style={{ textDecoration: 'none', color: 'inherit' }}><span>{user.name}</span></NavLink>
            <button onClick={onLogout}>Logout</button>
          </div>
        ) : (
          <>
            <button className="login-pill" onClick={onLogin}>Login</button>
            <button className="signup-pill" onClick={onSignup}>Sign up</button>
          </>
        )}
      </div>
    </header>
  );
}

function AuthGate({ user, onLogin, onSignup, title, children }) {
  if (user) {
    return children;
  }

  return (
    <section className="auth-required-page">
      <div className="auth-required-card">
        <span className="auth-lock-icon">🔒</span>
        <p className="eyebrow">Members only</p>
        <h1>{title}</h1>
        <p>
          Log in or create an account to view student project details, collaborator profiles, applications,
          messages, and dashboard data.
        </p>
        <div className="auth-required-actions">
          <button className="primary-button" onClick={onSignup}>Create account</button>
          <button className="ghost-button" onClick={onLogin}>Login</button>
        </div>
      </div>
    </section>
  );
}

function AuthModal({ mode, error, loading, onModeChange, onClose, onSubmit }) {
  const [name, setName] = useState('Sourabh');
  const [email, setEmail] = useState('student@collabu.app');
  const [password, setPassword] = useState('student123');
  const isSignup = mode === 'signup';
  const isEmailError = error && (error.toLowerCase().includes('email') || error.toLowerCase().includes('confirm'));

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({
      mode,
      name: isSignup ? name.trim() || 'Student' : email.split('@')[0] || 'Student',
      email,
      password,
    });
  };

  const handleResendConfirmation = async () => {
    if (!isSupabaseConfigured || !email) return;
    try {
      await supabase.auth.resend({ type: 'signup', email });
      alert('Confirmation email resent! Check your inbox.');
    } catch (err) {
      alert('Failed to resend: ' + err.message);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="auth-modal-card">
        <button className="modal-close-btn" onClick={onClose} aria-label="Close auth form">✕</button>
        <p className="eyebrow">CollabU account</p>
        <h2>{isSignup ? 'Create your student profile' : 'Welcome back'}</h2>
        <p className="modal-sub">
          {isSignup
            ? 'Sign up to post ideas, apply to projects, and message collaborators.'
            : 'Login to continue to your project board and dashboard.'}
        </p>
        {!isSupabaseConfigured && (
          <div className="auth-config-note">
            {isSignup
              ? 'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your Vercel/Hostinger environment variables to save real users.'
              : 'Login requires Supabase keys. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your hosting environment variables.'}
          </div>
        )}
        {error && (
          <div className="auth-error-message">
            {error}
            {isEmailError && !isSignup && (
              <button className="link-button-inline" onClick={handleResendConfirmation} style={{ display: 'block', marginTop: '8px', background: 'none', border: 'none', color: 'var(--accent-blue)', cursor: 'pointer', textDecoration: 'underline', fontSize: '0.85rem' }}>
                Resend confirmation email
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {isSignup && (
            <label>
              <span>Full name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" required />
            </label>
          )}
          <label>
            <span>Email</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="student@email.com" required />
          </label>
          <label>
            <span>Password</span>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" required minLength={6} />
          </label>
          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? 'Please wait...' : isSignup ? 'Sign up' : 'Login'}
          </button>
        </form>

        <div className="auth-switch-row">
          <span>{isSignup ? 'Already have an account?' : 'New to CollabU?'}</span>
          <button onClick={() => onModeChange(isSignup ? 'login' : 'signup')}>
            {isSignup ? 'Login' : 'Create account'}
          </button>
        </div>
      </div>
    </div>
  );
}

function LandingPage() {
  const { projects } = useProjects();
  const featured = projects.slice(0, 3);

  return (
    <div className="landing-page">
      <section className="landing-hero texture-grid">
        <div className="landing-wrap landing-hero-grid">
          <div>
            <span className="landing-eyebrow">the campus board, but it actually works</span>
            <h1>
              Got an idea?<br />Find who's <span className="landing-underline">building</span> it with you.
            </h1>
            <p className="landing-lede">
              CollabU is where students pin project ideas, browse what others are building, and put together a team that actually ships.
            </p>
            <div className="landing-ctas">
              <NavLink className="landing-btn landing-btn-primary" to="/dashboard">Post your idea -&gt;</NavLink>
              <NavLink className="landing-btn landing-btn-ghost" to="/discover">Browse the board</NavLink>
            </div>
            <div className="landing-stats">
              <div><strong>1,200+</strong><span>ideas pinned</span></div>
              <div><strong>340</strong><span>teams formed</span></div>
              <div><strong>60+</strong><span>campuses</span></div>
            </div>
          </div>

          <div className="pin-board" aria-hidden="true">
            <article className="pin-card pin-card-one">
              <span className="pin-head" />
              <span className="pin-tag">need: designer</span>
              <h4>Campus food-waste tracker app</h4>
              <p>React Native + a Sunday afternoon. Half-built, needs UI love.</p>
              <div className="pin-meta"><span className="mini-avatar-stack"><i /><i /><i /></span>2 collaborators</div>
            </article>
            <article className="pin-card pin-card-two">
              <span className="pin-head" />
              <span className="pin-tag">need: backend</span>
              <h4>Peer-tutoring booking tool</h4>
              <p>Figma's done. Need someone who actually likes Postgres.</p>
              <div className="pin-meta"><span className="mini-avatar-stack"><i /><i /></span>1 collaborator</div>
            </article>
            <article className="pin-card pin-card-three">
              <span className="pin-head" />
              <span className="pin-tag">shipped</span>
              <h4>Dorm laundry-machine tracker</h4>
              <p>Live on 4 campuses. Started as a CollabU pin in March.</p>
              <div className="pin-meta"><span className="mini-avatar-stack"><i /><i /><i /></span>3 collaborators</div>
            </article>
            <article className="pin-card pin-card-four">
              <span className="pin-head" />
              <span className="pin-tag">need: editor</span>
              <h4>Short-form dept. recruiting videos</h4>
              <p>Premiere/AE skills wanted. Real brief, real deadline.</p>
              <div className="pin-meta"><span className="mini-avatar-stack"><i /></span>1 collaborator</div>
            </article>
          </div>
        </div>
      </section>

      <section className="landing-strip">
        <div className="landing-wrap">
          Trusted by builders at <strong>NIT Trichy</strong> · <strong>MBM University</strong> · <strong>IIT Bombay</strong> · <strong>BITS Pilani</strong> · <strong>Christ University</strong>
        </div>
      </section>

      <section className="landing-section" id="how">
        <div className="landing-wrap">
          <div className="landing-section-head">
            <span className="landing-kicker">how it works</span>
            <h2>Three steps. No group project horror stories.</h2>
            <p>Post what you're building, see who's around, and pick a crew that's actually committed.</p>
          </div>
          <div className="landing-steps">
            <article><span>01</span><h3>Pin your idea</h3><p>Write what you're building, what skills you need, and how much time it'll take.</p></article>
            <article><span>02</span><h3>Browse the board</h3><p>Filter by skill, campus, or time commitment. See profiles and past work.</p></article>
            <article><span>03</span><h3>Build, then show it off</h3><p>Match, kick off, and ship. Finished projects become proof for your next team.</p></article>
          </div>
        </div>
      </section>

      <section className="landing-section texture-grid" id="board">
        <div className="landing-wrap">
          <div className="landing-section-head">
            <span className="landing-kicker">live on the board right now</span>
            <h2>Ideas looking for a crew</h2>
            <p>A small sample of what's currently pinned. New ideas go up every day.</p>
          </div>
          <div className="landing-board-grid">
            {featured.map((project) => (
              <article className="landing-project-note" key={project.id}>
                <span className="pin-head" />
                <span className="pin-tag">need: {project.needs[0] || 'teammate'}</span>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <div className="note-meta"><span>{project.category} · {project.stage}</span><span>{project.posted}</span></div>
              </article>
            ))}
          </div>
          <div className="landing-center-cta">
            <NavLink className="landing-btn landing-btn-ghost" to="/discover">Browse all active boards -&gt;</NavLink>
          </div>
        </div>
      </section>

      <section className="landing-quote" id="stories">
        <div>
          <p>"I pinned a half-finished idea on a Tuesday night. By Friday I had two collaborators and an actual roadmap. We shipped six weeks later."</p>
          <cite>- Third-year CS student, pinned on CollabU</cite>
        </div>
      </section>

      <section className="landing-cta" id="join">
        <div className="landing-wrap">
          <span className="landing-kicker">ready when you are</span>
          <h2>Your idea doesn't need to be finished.<br />It just needs a pin.</h2>
          <p>Post it in two minutes. The board does the rest.</p>
          <NavLink className="landing-btn landing-btn-primary" to="/dashboard">Post your idea -&gt;</NavLink>
        </div>
      </section>
    </div>
  );
}

function DiscoverPage({ user }) {
  const { projects: projectsList, setProjects: setProjectsList, loading: projectsLoading } = useProjects();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState('All');
  const [selectedCampus, setSelectedCampus] = useState('All');
  const [selectedStage, setSelectedStage] = useState('All');
  const [activeApplicationProject, setActiveApplicationProject] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [applyRole, setApplyRole] = useState('');
  const [applyMessage, setApplyMessage] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState('');

  useEffect(() => {
    const search = searchParams.get('search');
    if (search) setQuery(search);
  }, [searchParams]);

  const campuses = useMemo(() => {
    const list = new Set(projectsList.map(p => p.owner.campus).filter(Boolean));
    return ['All', ...Array.from(list)];
  }, [projectsList]);

  const campusCounts = useMemo(() => {
    const counts = {};
    projectsList.forEach(p => {
      const c = p.owner.campus;
      if (c) counts[c] = (counts[c] || 0) + 1;
    });
    return counts;
  }, [projectsList]);

  const stages = useMemo(() => {
    const list = new Set(projectsList.map(p => p.stage).filter(Boolean));
    return ['All', ...Array.from(list)];
  }, [projectsList]);

  const filteredProjects = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return projectsList.filter((project) => {
      const categoryMatch = category === 'All' || project.category === category;
      const campusMatch = selectedCampus === 'All' || project.owner.campus === selectedCampus;
      const stageMatch = selectedStage === 'All' || project.stage === selectedStage;
      const searchable = [
        project.title, 
        project.description, 
        project.owner.name, 
        project.owner.role,
        ...project.needs
      ].join(' ').toLowerCase();
      const queryMatch = searchable.includes(normalized);
      return categoryMatch && campusMatch && stageMatch && queryMatch;
    });
  }, [projectsList, category, selectedCampus, selectedStage, query]);

  const toggleBookmark = (id) => {
    setProjectsList(prev => prev.map(p => {
      if (p.id === id) return { ...p, bookmarked: !p.bookmarked };
      return p;
    }));
  };

  const handleOpenApplyModal = (project) => {
    setActiveApplicationProject(project);
    setApplyRole(project.needs[0] || 'General Collaborator');
    setApplyMessage('');
    setSubmittedMessage('');
  };

  const handleSubmitApplication = async (event) => {
    event.preventDefault();
    if (!activeApplicationProject) return;

    if (isSupabaseConfigured && user?.id) {
      setSubmitting(true);
      try {
        const sb = requireSupabase();
        const { error } = await sb.from('applications').insert({
          project_id: activeApplicationProject.id,
          applicant_id: user.id,
          role: applyRole,
          message: applyMessage,
        });
        if (error) throw error;
      } catch (err) {
        console.warn('Application save failed:', err.message);
      } finally {
        setSubmitting(false);
      }
    }

    setProjectsList(prev => prev.map(p => {
      if (p.id === activeApplicationProject.id) {
        return { ...p, applicantsCount: p.applicantsCount + 1 };
      }
      return p;
    }));

    setSubmittedMessage(`Awesome! Your application for "${activeApplicationProject.title}" as a ${applyRole} was sent to ${activeApplicationProject.owner.name}.`);
    setTimeout(() => {
      setActiveApplicationProject(null);
      setSubmittedMessage('');
    }, 3500);
  };

  if (projectsLoading) {
    return <section className="page-layout"><div className="content-area"><p className="muted-copy">Loading projects...</p></div></section>;
  }

  return (
    <section className="page-layout">
      <aside className="sidebar">
        <div className="sidebar-widget">
          <h3 className="widget-title">Active Campuses</h3>
          <ul className="campus-list">
            {Object.entries(campusCounts).map(([campus, count]) => (
              <li key={campus}>
                <span>{campus}</span>
                <span className="count-badge">{count} project{count !== 1 ? 's' : ''}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="sidebar-widget">
          <h3 className="widget-title">Filter by Campus</h3>
          <select 
            value={selectedCampus} 
            onChange={(e) => setSelectedCampus(e.target.value)}
            className="filter-dropdown"
          >
            {campuses.map(campus => (
              <option key={campus} value={campus}>{campus}</option>
            ))}
          </select>
        </div>

        <div className="sidebar-widget">
          <h3 className="widget-title">Filter by Stage</h3>
          <select 
            value={selectedStage} 
            onChange={(e) => setSelectedStage(e.target.value)}
            className="filter-dropdown"
          >
            {stages.map(stage => (
              <option key={stage} value={stage}>{stage}</option>
            ))}
          </select>
        </div>

        <div className="sidebar-widget primary-widget">
          <h4>Have a project idea?</h4>
          <p>Draft a profile for your project, state your missing skills, and recruit your team.</p>
          <NavLink to="/dashboard" className="primary-button link-button small-button">
            Pitch Project
          </NavLink>
        </div>
      </aside>

      <div className="content-area">
        <div className="discovery-header-strip">
          <p className="eyebrow">Discover Boards</p>
          <h1>Find student projects seeking your skills</h1>
          <p className="subtext">Browse drafts, view teammates, and apply to co-build.</p>
          
          <div className="search-pill-container">
            <div className="search-bar-wrapper">
              <span className="search-icon">🔍</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search tech, design, marketing, founder..."
                aria-label="Search projects"
              />
              {query && (
                <button className="clear-search-btn" onClick={() => setQuery('')}>✕</button>
              )}
            </div>
            <ChipGroup items={categories} active={category} onSelect={setCategory} />
          </div>
        </div>

        <div className="results-meta-row">
          <span>
            Showing <strong>{filteredProjects.length}</strong> active collab{filteredProjects.length !== 1 ? 's' : ''}
            {(category !== 'All' || selectedCampus !== 'All' || selectedStage !== 'All' || query) && " matching your filters"}
          </span>
          {(category !== 'All' || selectedCampus !== 'All' || selectedStage !== 'All' || query) && (
            <button 
              className="clear-all-text-btn" 
              onClick={() => {
                setCategory('All');
                setSelectedCampus('All');
                setSelectedStage('All');
                setQuery('');
              }}
            >
              Clear filters
            </button>
          )}
        </div>

        {filteredProjects.length > 0 ? (
          <div className="project-grid">
            {filteredProjects.map((project) => (
              <ProjectCard 
                key={project.id} 
                project={project} 
                onBookmark={() => toggleBookmark(project.id)}
                onApply={() => handleOpenApplyModal(project)}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state elevated-card">
            <span className="empty-emoji">🌱</span>
            <h3>No matching drafts found</h3>
            <p>Try clearing your search query or selecting a different category to see other student ideas.</p>
            <button 
              className="primary-button" 
              onClick={() => {
                setCategory('All');
                setSelectedCampus('All');
                setSelectedStage('All');
                setQuery('');
              }}
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {activeApplicationProject && (
        <div className="modal-backdrop">
          <div className="modal-content elevated-card">
            <button 
              className="modal-close-btn" 
              onClick={() => setActiveApplicationProject(null)}
              aria-label="Close form"
            >
              ✕
            </button>

            {!submittedMessage ? (
              <form onSubmit={handleSubmitApplication}>
                <h2>Collaborate on {activeApplicationProject.title}</h2>
                <p className="modal-sub">
                  Pitching to <strong>{activeApplicationProject.owner.name}</strong> • {activeApplicationProject.owner.campus}
                </p>

                <div className="form-group">
                  <label htmlFor="role-select">Select the role you're interested in:</label>
                  <select 
                    id="role-select"
                    value={applyRole} 
                    onChange={(e) => setApplyRole(e.target.value)}
                    className="modal-input"
                  >
                    {activeApplicationProject.needs.map(need => (
                      <option key={need} value={need}>{need}</option>
                    ))}
                    <option value="General Teammate">General Teammate / Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="pitch-msg">Write a short pitch or intro (1-2 sentences):</label>
                  <textarea 
                    id="pitch-msg"
                    value={applyMessage} 
                    onChange={(e) => setApplyMessage(e.target.value)}
                    placeholder="Hey! I can help with this because..." 
                    className="modal-textarea"
                    required
                  />
                </div>

                <div className="modal-actions">
                  <button 
                    type="button" 
                    className="ghost-button" 
                    onClick={() => setActiveApplicationProject(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="primary-button" disabled={submitting}>
                    {submitting ? 'Submitting...' : 'Submit Pitch'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="modal-success-pane">
                <span className="success-check">🎉</span>
                <h3>Pitch sent!</h3>
                <p>{submittedMessage}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function FindSkillsPage({ user }) {
  const { students, loading } = useStudents();
  const [query, setQuery] = useState('');
  const [availability, setAvailability] = useState('All');
  const [skillFilter, setSkillFilter] = useState('All');
  const [connectedStudents, setConnectedStudents] = useState([]);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const [popularSkills] = useState(() => PRESET_SKILLS.slice(0, 20));
  const [viewingProfile, setViewingProfile] = useState(null);

  const skillOptions = useMemo(() => {
    const fromStudents = students.flatMap((student) => student.skills);
    const fromPreset = PRESET_SKILLS;
    const all = new Set([...fromPreset, ...fromStudents]);
    return ['All', ...Array.from(all).sort()];
  }, [students]);

  useEffect(() => {
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      setFilteredSuggestions(PRESET_SKILLS.filter(s => s.toLowerCase().includes(q)).slice(0, 10));
    } else {
      setFilteredSuggestions([]);
    }
  }, [query]);

  const filteredStudents = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return students
      .filter((student) => availability === 'All' || student.availability === availability)
      .filter((student) => skillFilter === 'All' || student.skills.includes(skillFilter))
      .filter((student) => {
        const searchable = [student.name, student.role, student.bio, student.level, student.campus, ...student.skills]
          .join(' ')
          .toLowerCase();
        return searchable.includes(normalized);
      });
  }, [availability, query, skillFilter, students]);

  const toggleConnect = (id) => {
    setConnectedStudents((previous) =>
      previous.includes(id) ? previous.filter((studentId) => studentId !== id) : [...previous, id],
    );
  };

  if (loading) {
    return <section className="skills-page-shell"><div className="skills-hero-panel"><p className="muted-copy">Loading collaborators...</p></div></section>;
  }

  return (
    <section className="skills-page-shell">
      <div className="skills-hero-panel">
        <div>
          <p className="eyebrow">Find Skills</p>
          <h1>Meet students who can help you ship.</h1>
          <p className="subtext">Search by skill, availability, or campus and invite the right collaborator to your project.</p>
        </div>
        <div className="skills-hero-stats" aria-label="Skill directory summary">
          <span><strong>{students.length}</strong> builders</span>
          <span><strong>{skillOptions.length - 1}</strong> skill tags</span>
        </div>
      </div>

      {/* Popular skills strip */}
      <div className="popular-skills-strip">
        <span className="trusted-text">Popular:</span>
        {popularSkills.map(s => (
          <button key={s} className="pill-badge" onClick={() => { setQuery(s); setSkillFilter(s); }}>
            {s}
          </button>
        ))}
      </div>

      <div className="skills-filter-card">
        <div className="search-bar-wrapper skills-search-field" style={{ position: 'relative' }}>
          <span className="search-icon">🔎</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search Figma, Supabase, editing, growth..."
            aria-label="Search skills"
          />
          {query && (
            <button className="clear-search-btn" onClick={() => setQuery('')} aria-label="Clear search">✕</button>
          )}
          {filteredSuggestions.length > 0 && (
            <div className="suggestions-dropdown">
              {filteredSuggestions.map(s => (
                <button key={s} type="button" className="suggestion-item" onClick={() => { setQuery(s); setFilteredSuggestions([]); }}>{s}</button>
              ))}
            </div>
          )}
        </div>

        <div className="skills-filter-row">
          <label>
            <span>Availability</span>
            <select value={availability} onChange={(event) => setAvailability(event.target.value)}>
              <option>All</option>
              <option>Weekends</option>
              <option>Evenings</option>
              <option>Open this week</option>
              <option>Flexible</option>
            </select>
          </label>
          <label>
            <span>Skill</span>
            <select value={skillFilter} onChange={(event) => setSkillFilter(event.target.value)}>
              {skillOptions.map((skill) => (
                <option key={skill}>{skill}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="results-meta-row compact-results-row">
          <span>Showing <strong>{filteredStudents.length}</strong> available collaborator{filteredStudents.length !== 1 ? 's' : ''}</span>
          {(query || availability !== 'All' || skillFilter !== 'All') && (
            <button className="clear-all-text-btn" onClick={() => { setQuery(''); setAvailability('All'); setSkillFilter('All'); }}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="skills-grid">
        {filteredStudents.length > 0 ? (
          filteredStudents.map((student) => (
            <SkillCard
              key={student.id}
              student={student}
              isConnected={connectedStudents.includes(student.id)}
              onConnect={() => toggleConnect(student.id)}
              onViewProfile={() => setViewingProfile(student.id)}
            />
          ))
        ) : (
          <div className="empty-state skills-empty-state">
            <span className="empty-emoji">🧭</span>
            <h3>No matching collaborators</h3>
            <p>Try another skill, campus keyword, or availability window.</p>
          </div>
        )}
      </div>
      {viewingProfile && <UserProfileModal userId={viewingProfile} onClose={() => setViewingProfile(null)} />}
    </section>
  );
}

function DashboardPage({ user }) {
  const { dashboard, loading, refresh } = useDashboard(user);
  const tabItems = ['My Projects', 'Messages', 'Notifications'];
  const [activeTab, setActiveTab] = useState('My Projects');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProject, setNewProject] = useState({ title: '', description: '', category: 'Tech', skills: '' });
  const [creating, setCreating] = useState(false);
  const [createSuccess, setCreateSuccess] = useState('');

  const handleCreateProject = async (event) => {
    event.preventDefault();
    if (!isSupabaseConfigured || !user?.id) {
      setCreateSuccess('Project idea noted! (Supabase needed to persist)');
      setTimeout(() => { setShowCreateModal(false); setCreateSuccess(''); }, 2000);
      return;
    }
    setCreating(true);
    try {
      const sb = requireSupabase();
      const { data: project, error } = await sb.from('projects').insert({
        owner_id: user.id, title: newProject.title, description: newProject.description,
        category: newProject.category, status: 'recruiting', stage: 'Idea',
      }).select('id').single();
      if (error) throw error;
      await sb.from('project_members').insert({ project_id: project.id, user_id: user.id, role: 'owner' });
      const skillNames = newProject.skills.split(',').map(s => s.trim()).filter(Boolean);
      for (const name of skillNames) {
        const { data: skill } = await sb.from('skills').upsert({ name, category: 'other' }, { onConflict: 'name' }).select('id').single();
        if (skill) await sb.from('project_skills_needed').insert({ project_id: project.id, skill_id: skill.id });
      }
      setCreateSuccess(`"${newProject.title}" created!`);
      setTimeout(() => { setShowCreateModal(false); setCreateSuccess(''); setNewProject({ title: '', description: '', category: 'Tech', skills: '' }); refresh(); }, 2000);
    } catch (err) {
      console.warn('Create project failed:', err.message);
      setCreateSuccess('Failed to create project. Try again.');
    } finally { setCreating(false); }
  };

  if (loading) {
    return <section className="dashboard-shell section-block"><p className="muted-copy">Loading dashboard...</p></section>;
  }

  return (
    <section className="dashboard-shell section-block">
      <div className="dashboard-header elevated-card">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1>Your CollabU command center.</h1>
          <p>Track project momentum, manage skill tags, and keep team conversations moving.</p>
        </div>
        <button className="primary-button" onClick={() => setShowCreateModal(true)}>Create Project</button>
      </div>

      <div className="tabs" role="tablist">
        {tabItems.map(item => (
          <button key={item} className={activeTab === item ? 'tab active-tab' : 'tab'} onClick={() => setActiveTab(item)}>{item}</button>
        ))}
      </div>

      <div className="dashboard-panel elevated-card">
        {activeTab === 'My Projects' && <ProjectsSection dashboard={dashboard} user={user} onRefresh={refresh} />}
        {activeTab === 'Messages' && <MessagesSection dashboard={dashboard} user={user} onRefresh={refresh} />}
        {activeTab === 'Notifications' && <NotificationsSection dashboard={dashboard} user={user} />}
      </div>

      {showCreateModal && (
        <div className="modal-backdrop">
          <div className="modal-content elevated-card">
            <button className="modal-close-btn" onClick={() => setShowCreateModal(false)} aria-label="Close">✕</button>
            {createSuccess ? (
              <div className="modal-success-pane"><span className="success-check">🎉</span><h3>{createSuccess}</h3></div>
            ) : (
              <form onSubmit={handleCreateProject}>
                <h2>Create a new project</h2>
                <p className="modal-sub">Share your idea and find teammates who match your needs.</p>
                <div className="form-group"><label>Project title</label><input className="modal-input" value={newProject.title} onChange={e => setNewProject(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Campus Lost & Found App" required /></div>
                <div className="form-group"><label>Description</label><textarea className="modal-textarea" value={newProject.description} onChange={e => setNewProject(p => ({ ...p, description: e.target.value }))} placeholder="What problem are you solving?" required /></div>
                <div className="form-group"><label>Category</label><select className="modal-input" value={newProject.category} onChange={e => setNewProject(p => ({ ...p, category: e.target.value }))}>{categories.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label>Skills needed (comma separated)</label><input className="modal-input" value={newProject.skills} onChange={e => setNewProject(p => ({ ...p, skills: e.target.value }))} placeholder="e.g. React, Supabase, UI Design" /></div>
                <div className="modal-actions">
                  <button type="button" className="ghost-button" onClick={() => setShowCreateModal(false)}>Cancel</button>
                  <button type="submit" className="primary-button" disabled={creating}>{creating ? 'Creating...' : 'Create Project'}</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/* ─── Projects Section (main content + skills inline) ─── */
function ProjectsSection({ dashboard, user, onRefresh }) {
  const [editingProject, setEditingProject] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', description: '', category: 'Tech', stage: 'Idea', status: 'recruiting', skills: '' });
  const [allSkills, setAllSkills] = useState([]);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [deleteProjectId, setDeleteProjectId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (isSupabaseConfigured) {
      requireSupabase().from('skills').select('name').then(({ data }) => {
        if (data) setAllSkills(data.map(s => s.name));
      });
    }
  }, []);

  const handleDelete = async () => {
    if (!isSupabaseConfigured || !deleteProjectId) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await requireSupabase().from('projects').delete().eq('id', deleteProjectId);
      setDeleteProjectId(null);
      onRefresh();
    } catch (err) {
      setDeleteError(err.message);
    } finally { setDeleting(false); }
  };

  const openEdit = async (project) => {
    setEditError('');
    try {
      const sb = requireSupabase();
      const { data: fullProject, error } = await sb
        .from('projects')
        .select('id, title, description, category, stage, status')
        .eq('id', project.id)
        .single();

      if (error) throw error;

      const { data: skillRows } = await sb
        .from('project_skills_needed')
        .select('skill:skill_id(name)')
        .eq('project_id', project.id);

      const skills = (skillRows || []).map(s => s.skill?.name).filter(Boolean).join(', ');

      setEditForm({
        id: fullProject.id,
        title: fullProject.title || '',
        description: fullProject.description || '',
        category: fullProject.category || 'Tech',
        stage: fullProject.stage || 'Idea',
        status: fullProject.status || 'recruiting',
        skills,
      });
      setEditingProject(project.id);
    } catch (err) {
      setEditError('Failed to load project details: ' + err.message);
    }
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!isSupabaseConfigured || !user?.id) return;
    setSaving(true);
    setEditError('');
    try {
      const sb = requireSupabase();
      await sb.from('projects').update({
        title: editForm.title, description: editForm.description,
        category: editForm.category, stage: editForm.stage, status: editForm.status,
      }).eq('id', editForm.id);

      await sb.from('project_skills_needed').delete().eq('project_id', editForm.id);
      const skillNames = editForm.skills.split(',').map(s => s.trim()).filter(Boolean);
      for (const name of skillNames) {
        const { data: skill } = await sb.from('skills').upsert({ name, category: 'other' }, { onConflict: 'name' }).select('id').single();
        if (skill) await sb.from('project_skills_needed').insert({ project_id: editForm.id, skill_id: skill.id });
      }

      setEditingProject(null);
      onRefresh();
    } catch (err) {
      setEditError(err.message);
    } finally { setSaving(false); }
  };

  return (
    <>
      <section className="dashboard-section-inner">
        <h2>My Projects</h2>
        {(dashboard.myProjects || []).length === 0 && <p className="muted-copy">No projects yet. Create one above!</p>}
        <div className="panel-grid">
          {(dashboard.myProjects || []).map((project) => (
            <article className="progress-card" key={project.id || project.title}>
              <span className="status-pill">{project.status}</span>
              <h3>{project.title}</h3>
              <div className="progress-track"><div style={{ width: `${project.progress}%` }} /></div>
              <p>{project.progress}% complete</p>
              <div className="card-action-row project-actions">
                <button className="ghost-button small-button" onClick={() => openEdit(project)}>Edit</button>
                <button className="ghost-button small-button danger" onClick={() => { setDeleteProjectId(project.id); setDeleteError(''); }}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <SkillsInline dashboard={dashboard} user={user} onRefresh={onRefresh} allSkills={allSkills} />

      {/* Delete Confirmation Modal */}
      {deleteProjectId && (
        <div className="modal-backdrop">
          <div className="modal-content elevated-card" style={{ maxWidth: '420px' }}>
            <h3>Delete project?</h3>
            <p>This action cannot be undone. All project data including members and applications will be permanently removed.</p>
            {deleteError && <div className="auth-error-message">{deleteError}</div>}
            <div className="modal-actions">
              <button className="ghost-button" onClick={() => setDeleteProjectId(null)} disabled={deleting}>Cancel</button>
              <button className="primary-button danger-button" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Project Modal */}
      {editingProject && (
        <div className="modal-backdrop">
          <div className="modal-content elevated-card">
            <button className="modal-close-btn" onClick={() => setEditingProject(null)}>✕</button>
            <form onSubmit={handleSaveEdit}>
              <h2>Edit Project</h2>
              {editError && <div className="auth-error-message">{editError}</div>}
              <div className="form-group"><label>Title</label><input className="modal-input" value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} required /></div>
              <div className="form-group"><label>Description / Aim</label><textarea className="modal-textarea" value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} required /></div>
              <div className="form-group"><label>Category</label><select className="modal-input" value={editForm.category} onChange={e => setEditForm(f => ({ ...f, category: e.target.value }))}>{categories.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label>Stage</label><select className="modal-input" value={editForm.stage} onChange={e => setEditForm(f => ({ ...f, stage: e.target.value }))}>{['Idea', 'Prototype', 'Validation', 'MVP Stage', 'Content Sprint'].map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label>Status</label><select className="modal-input" value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}>{['recruiting', 'open', 'ongoing', 'pending', 'completed'].map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label>Skills needed</label><input className="modal-input" value={editForm.skills} onChange={e => setEditForm(f => ({ ...f, skills: e.target.value }))} placeholder="Comma-separated, e.g. React, Supabase" list="edit-skills-list" /></div>
              <datalist id="edit-skills-list">{allSkills.map(s => <option key={s} value={s} />)}</datalist>
              <div className="modal-actions">
                <button type="button" className="ghost-button" onClick={() => setEditingProject(null)}>Cancel</button>
                <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

/* ─── Skills Inline ─── */
function SkillsInline({ dashboard, user, onRefresh, allSkills }) {
  const [newSkill, setNewSkill] = useState('');
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);

  const allSuggestions = useMemo(() => {
    const combined = new Set([...PRESET_SKILLS, ...allSkills]);
    return [...combined].sort();
  }, [allSkills]);

  useEffect(() => {
    if (newSkill.trim()) {
      const q = newSkill.trim().toLowerCase();
      setFilteredSuggestions(allSuggestions.filter(s => s.toLowerCase().includes(q) && !(dashboard.mySkills || []).includes(s)).slice(0, 10));
    } else {
      setFilteredSuggestions([]);
    }
  }, [newSkill, allSuggestions, dashboard.mySkills]);

  const handleAddSkill = async () => {
    const name = newSkill.trim();
    if (!name || !isSupabaseConfigured || !user?.id) return;
    try {
      const sb = requireSupabase();
      const { data: skill } = await sb.from('skills').upsert({ name, category: 'other' }, { onConflict: 'name' }).select('id').single();
      if (skill) await sb.from('user_skills').upsert({ user_id: user.id, skill_id: skill.id, level: 'intermediate' }, { onConflict: 'user_id, skill_id' });
      setNewSkill(''); onRefresh();
    } catch (err) { console.warn('Add skill failed:', err.message); }
  };

  const handleRemoveSkill = async (name) => {
    if (!isSupabaseConfigured || !user?.id) return;
    try {
      const sb = requireSupabase();
      const { data: skill } = await sb.from('skills').select('id').eq('name', name).maybeSingle();
      if (skill) {
        await sb.from('user_skills').delete().eq('user_id', user.id).eq('skill_id', skill.id);
        onRefresh();
      }
    } catch (err) { console.warn('Remove skill failed:', err.message); }
  };

  return (
    <section className="dashboard-section-inner">
      <h2>My Skills</h2>
      {(dashboard.mySkills || []).length === 0 && <p className="muted-copy">No skills added yet. Type below to add your first skill.</p>}
      <div className="mini-stack large-stack">
        {(dashboard.mySkills || []).map((skill) => (
          <span key={skill} className="need-tag removable-tag">
            {skill}
            <button className="tag-remove-btn" onClick={() => handleRemoveSkill(skill)}>✕</button>
          </span>
        ))}
      </div>
      <div className="inline-add-row" style={{ position: 'relative' }}>
        <input value={newSkill} onChange={e => setNewSkill(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddSkill(); } }} placeholder="Type a skill..." className="modal-input" />
        <button className="primary-button small-button" onClick={handleAddSkill} disabled={!newSkill.trim()}>Add</button>
        {filteredSuggestions.length > 0 && (
          <div className="suggestions-dropdown">
            {filteredSuggestions.map(s => (
              <button key={s} type="button" className="suggestion-item" onClick={() => { setNewSkill(s); setFilteredSuggestions([]); }}>{s}</button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ─── Messages Section ─── */
function MessagesSection({ dashboard, user, onRefresh }) {
  const conversations = dashboard.conversations || [];
  const [selectedConv, setSelectedConv] = useState(null);
  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);
  const [showNewMsgModal, setShowNewMsgModal] = useState(false);
  const [newMsgUserId, setNewMsgUserId] = useState('');
  const [newMsgError, setNewMsgError] = useState('');
  const [newMsgLoading, setNewMsgLoading] = useState(false);

  const openConversation = async (conv) => {
    setSelectedConv(conv);
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    if (!msgText.trim() || !isSupabaseConfigured || !user?.id || !selectedConv) return;
    setSending(true);
    try {
      const sb = requireSupabase();
      await sb.from('messages').insert({
        conversation_id: selectedConv.id,
        sender_id: user.id,
        body: msgText.trim(),
      });
      setMsgText('');
      const { data: msgs } = await sb.from('messages')
        .select('id, conversation_id, body, created_at, sender:sender_id(id, name)')
        .eq('conversation_id', selectedConv.id)
        .order('created_at', { ascending: true });
      if (msgs) setSelectedConv(prev => ({ ...prev, messages: msgs }));
    } catch (err) {
      console.warn('Send failed:', err.message);
    } finally { setSending(false); }
  };

  const startNewConversation = async (event) => {
    event.preventDefault();
    const otherId = newMsgUserId.trim();
    if (!otherId || !isSupabaseConfigured || !user?.id) return;
    setNewMsgLoading(true);
    setNewMsgError('');
    try {
      const sb = requireSupabase();
      const { data: conv, error } = await sb.from('conversations').insert({ project_id: null }).select('id').single();
      if (error) throw error;
      await sb.from('messages').insert({ conversation_id: conv.id, sender_id: user.id, body: 'Hi! I would like to connect.' });
      const { data: profile } = await sb.from('profiles').select('name').eq('id', otherId).single();
      setSelectedConv({
        id: conv.id,
        otherName: profile?.name || 'User',
        otherId,
        messages: [{ id: 'new', body: 'Hi! I would like to connect.', created_at: new Date().toISOString(), sender: { id: user.id, name: user.name } }],
        lastMessage: 'Hi! I would like to connect.',
        lastTime: new Date().toISOString(),
      });
      setShowNewMsgModal(false);
      setNewMsgUserId('');
      onRefresh();
    } catch (err) {
      setNewMsgError(err.message);
    } finally { setNewMsgLoading(false); }
  };

  if (selectedConv) {
    return (
      <div className="chat-view">
        <div className="chat-header">
          <button className="ghost-button" onClick={() => setSelectedConv(null)}>← Back</button>
          <h3>{selectedConv.otherName}</h3>
        </div>
        <div className="chat-messages">
          {(selectedConv.messages || []).map((m, idx) => {
            const isMe = m.sender?.id === user?.id || m.sender?.id === user?.id;
            return (
              <div key={m.id || idx} className={`chat-msg ${isMe ? 'chat-msg-me' : 'chat-msg-other'}`}>
                <div className="chat-bubble">{m.body}</div>
                <span className="chat-time">{m.created_at ? new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
              </div>
            );
          })}
        </div>
        <form className="chat-input-row" onSubmit={handleSendMessage}>
          <input value={msgText} onChange={e => setMsgText(e.target.value)} placeholder="Type a message..." className="modal-input" />
          <button type="submit" className="primary-button" disabled={sending || !msgText.trim()}>Send</button>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div className="messages-header-row">
        <h2>Messages</h2>
        <button className="primary-button small-button" onClick={() => setShowNewMsgModal(true)}>New Message</button>
      </div>
      {conversations.length === 0 ? (
        <p className="muted-copy">No conversations yet. Click "New Message" to start one.</p>
      ) : (
        <div className="conversation-list">
          {conversations.map((conv) => (
            <article key={conv.id} className="conversation-row" onClick={() => openConversation(conv)}>
              <div className="avatar">{conv.otherName.slice(0, 1)}</div>
              <div className="conversation-preview">
                <strong>{conv.otherName}</strong>
                <p className="muted-copy">{conv.lastMessage}</p>
              </div>
              <span className="time-ago-lbl">{conv.lastTime ? new Date(conv.lastTime).toLocaleDateString() : ''}</span>
            </article>
          ))}
        </div>
      )}

      {/* New Message Modal */}
      {showNewMsgModal && (
        <div className="modal-backdrop">
          <div className="modal-content elevated-card" style={{ maxWidth: '420px' }}>
            <button className="modal-close-btn" onClick={() => { setShowNewMsgModal(false); setNewMsgError(''); }}>✕</button>
            <form onSubmit={startNewConversation}>
              <h2>New Message</h2>
              <p className="modal-sub">Enter the user ID of the person you want to message.</p>
              {newMsgError && <div className="auth-error-message">{newMsgError}</div>}
              <div className="form-group">
                <label>User ID</label>
                <input className="modal-input" value={newMsgUserId} onChange={e => setNewMsgUserId(e.target.value)} placeholder="Paste the user ID here" required />
              </div>
              <div className="modal-actions">
                <button type="button" className="ghost-button" onClick={() => { setShowNewMsgModal(false); setNewMsgError(''); }}>Cancel</button>
                <button type="submit" className="primary-button" disabled={newMsgLoading || !newMsgUserId.trim()}>
                  {newMsgLoading ? 'Starting...' : 'Start Conversation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Notifications Section ─── */
function NotificationsSection({ dashboard, user }) {
  const notifications = dashboard.notifications || [];
  const [selectedNotif, setSelectedNotif] = useState(null);

  const handleMarkRead = async (n) => {
    if (!isSupabaseConfigured || !n.id) return;
    try {
      await requireSupabase().from('notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id);
    } catch (err) { console.warn('Mark read failed:', err.message); }
  };

  const openNotification = (n) => {
    setSelectedNotif(n);
    handleMarkRead(n);
  };

  if (selectedNotif) {
    return (
      <div className="notif-detail-view">
        <button className="ghost-button" onClick={() => setSelectedNotif(null)}>← Back</button>
        <div className="notif-detail-card">
          <h3>Notification</h3>
          <p>{selectedNotif.message}</p>
          {selectedNotif.type === 'new_application' && selectedNotif.payload?.project_id && (
            <p className="muted-copy">Related project ID: {selectedNotif.payload.project_id}</p>
          )}
          <p className="muted-copy">{selectedNotif.created_at ? new Date(selectedNotif.created_at).toLocaleString() : ''}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2>Notifications</h2>
      {notifications.length === 0 ? (
        <p className="muted-copy">No notifications yet.</p>
      ) : (
        <div className="notification-list">
          {notifications.map((n, idx) => (
            <article className="notification-row" key={n.id || idx} onClick={() => openNotification(n)}>
              <span className="pulse" />
              <div className="notif-content">
                <p>{n.message}</p>
                <span className="time-ago-lbl">{n.created_at ? new Date(n.created_at).toLocaleDateString() : ''}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Profile Page ─── */
function ProfilePage({ user }) {
  const { profile, projects, skills, loading, refresh } = useProfile(user?.id);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', bio: '', campus: '', role: '', availability: 'Open to collaborate', portfolio: '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [allDbSkills, setAllDbSkills] = useState([]);

  useEffect(() => {
    setForm({
      name: profile?.name || user?.name || '',
      bio: profile?.bio || '',
      campus: profile?.campus || user?.campus || '',
      role: profile?.role || user?.role || '',
      availability: profile?.availability || 'Open to collaborate',
      portfolio: (profile?.portfolio_links || []).join(', '),
    });
  }, [profile, user]);

  useEffect(() => {
    if (isSupabaseConfigured) {
      requireSupabase().from('skills').select('name').then(({ data }) => {
        if (data) setAllDbSkills(data.map(s => s.name));
      });
    }
  }, []);

  const handleSave = async (event) => {
    event.preventDefault();
    if (!isSupabaseConfigured) {
      setMessage('Error: Supabase is not connected, so profile details cannot be saved.');
      return;
    }
    if (!user?.id) {
      setMessage('Error: Please log in again before saving your profile.');
      return;
    }
    setSaving(true);
    setMessage('');
    try {
      const sb = requireSupabase();
      const { error } = await sb.from('profiles').upsert({
        id: user.id,
        name: form.name.trim() || user.name || user.email?.split('@')[0] || 'Student',
        bio: form.bio,
        campus: form.campus,
        role: form.role,
        availability: form.availability,
        portfolio_links: form.portfolio.split(',').map(s => s.trim()).filter(Boolean),
      }, { onConflict: 'id' });
      if (error) throw error;
      setMessage('Profile saved!');
      setEditing(false);
      await refresh();
    } catch (err) { setMessage('Error: ' + err.message); }
    finally { setSaving(false); }
  };

  const handleAddSkill = async (name) => {
    if (!name || !isSupabaseConfigured || !user?.id) return;
    try {
      const sb = requireSupabase();
      const { data: skill } = await sb.from('skills').upsert({ name, category: 'other' }, { onConflict: 'name' }).select('id').single();
      if (skill) await sb.from('user_skills').upsert({ user_id: user.id, skill_id: skill.id, level: 'intermediate' }, { onConflict: 'user_id, skill_id' });
      refresh();
    } catch (err) { console.warn('Add skill failed:', err.message); }
  };

  const handleRemoveSkill = async (name) => {
    if (!isSupabaseConfigured || !user?.id) return;
    try {
      const sb = requireSupabase();
      const { data: skill } = await sb.from('skills').select('id').eq('name', name).maybeSingle();
      if (skill) { await sb.from('user_skills').delete().eq('user_id', user.id).eq('skill_id', skill.id); refresh(); }
    } catch (err) { console.warn('Remove skill failed:', err.message); }
  };

  if (loading) {
    return <section className="section-block"><p className="muted-copy">Loading profile...</p></section>;
  }

  const currentProjects = projects.filter(p => p.isCurrent);
  const pastProjects = projects.filter(p => !p.isCurrent);
  const initials = profile?.name ? profile.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?';
  const skillNames = skills.map(s => s.name);

  return (
    <section className="section-block" style={{ paddingTop: '40px' }}>
      <div className="profile-card elevated-card">
        <div className="card-header-profile">
          <div className="profile-badge-circle" style={{ backgroundColor: '#8f7cff', width: '56px', height: '56px', fontSize: '1.3rem' }}>
            {initials}
          </div>
          <div className="profile-meta-text">
            <h1 className="profile-name">{profile?.name || user.name}</h1>
            <span className="owner-meta-sub">{profile?.role || user.role}{profile?.campus ? ` • ${profile.campus}` : ''}</span>
          </div>
          <button className="ghost-button" onClick={() => { setEditing(!editing); setMessage(''); }}>
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        {message && (
          <div className={`profile-message ${message.includes('Error') ? 'profile-message-error' : 'profile-message-success'}`}>
            {message}
          </div>
        )}

        {editing ? (
          <form onSubmit={handleSave} className="profile-edit-form">
            <div className="form-group"><label>Name</label><input className="modal-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required /></div>
            <div className="form-group"><label>Bio</label><textarea className="modal-textarea" value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} placeholder="Tell others about yourself..." rows={3} /></div>
            <div className="profile-form-row">
              <div className="form-group"><label>Campus</label><input className="modal-input" value={form.campus} onChange={e => setForm(f => ({ ...f, campus: e.target.value }))} placeholder="e.g. MBM Jodhpur" /></div>
              <div className="form-group"><label>Role</label><input className="modal-input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} placeholder="e.g. Sophomore, CS" /></div>
            </div>
            <div className="form-group"><label>Availability</label>
              <select className="modal-input" value={form.availability} onChange={e => setForm(f => ({ ...f, availability: e.target.value }))}>
                {['Open to collaborate', 'Weekends', 'Evenings', 'Open this week', 'Flexible', 'Not available'].map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className="form-group"><label>Portfolio links (comma separated)</label>
              <input className="modal-input" value={form.portfolio} onChange={e => setForm(f => ({ ...f, portfolio: e.target.value }))} placeholder="e.g. https://github.com/yourname" />
            </div>
            <div className="modal-actions"><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving...' : 'Save Profile'}</button></div>
          </form>
        ) : (
          <>
            {profile?.bio && (
              <div className="profile-section">
                <h3>About</h3>
                <p>{profile.bio}</p>
              </div>
            )}

            <div className="profile-info-grid">
              <div className="profile-info-item">
                <span className="profile-info-label">Campus</span>
                <span>{profile?.campus || 'Not set'}</span>
              </div>
              <div className="profile-info-item">
                <span className="profile-info-label">Role</span>
                <span>{profile?.role || 'Not set'}</span>
              </div>
              <div className="profile-info-item">
                <span className="profile-info-label">Availability</span>
                <span className={`availability-badge ${profile?.availability === 'Not available' ? 'unavailable' : ''}`}>
                  {profile?.availability || 'Open to collaborate'}
                </span>
              </div>
              {profile?.portfolio_links?.length > 0 && (
                <div className="profile-info-item">
                  <span className="profile-info-label">Portfolio</span>
                  <span>{profile.portfolio_links.join(', ')}</span>
                </div>
              )}
            </div>

            <div className="profile-section">
              <h3>Skills</h3>
              <div className="mini-stack large-stack">
                {skillNames.length === 0 ? <p className="muted-copy">No skills added yet.</p> : (
                  skillNames.map(s => (
                    <span key={s} className="need-tag removable-tag">
                      {s}
                      <button className="tag-remove-btn" onClick={() => handleRemoveSkill(s)}>✕</button>
                    </span>
                  ))
                )}
              </div>
              <SkillAddInline onAdd={handleAddSkill} existingSkills={skillNames} allDbSkills={allDbSkills} />
            </div>

            <div className="profile-section">
              <h3>Current Projects</h3>
              {currentProjects.length === 0 ? <p className="muted-copy">Not working on any projects right now.</p> : (
                <div className="panel-grid">
                  {currentProjects.map(p => (
                    <article key={p.id} className="progress-card">
                      <span className="status-pill">{p.status}</span>
                      <h4>{p.title}</h4>
                      {p.role && <p className="muted-copy">Role: {p.role}</p>}
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="profile-section">
              <h3>Past Projects</h3>
              {pastProjects.length === 0 ? <p className="muted-copy">No past projects.</p> : (
                <div className="panel-grid">
                  {pastProjects.map(p => (
                    <article key={p.id} className="progress-card">
                      <span className="status-pill">{p.status}</span>
                      <h4>{p.title}</h4>
                      {p.role && <p className="muted-copy">Role: {p.role}</p>}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function SkillAddInline({ onAdd, existingSkills, allDbSkills }) {
  const [value, setValue] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const allSuggestions = useMemo(() => {
    const combined = new Set([...PRESET_SKILLS, ...allDbSkills]);
    return [...combined].sort();
  }, [allDbSkills]);

  useEffect(() => {
    if (value.trim()) {
      const q = value.trim().toLowerCase();
      setSuggestions(allSuggestions.filter(s => s.toLowerCase().includes(q) && !existingSkills.includes(s)).slice(0, 10));
    } else { setSuggestions([]); }
  }, [value, allSuggestions, existingSkills]);

  const submit = () => {
    if (value.trim()) { onAdd(value.trim()); setValue(''); setSuggestions([]); }
  };

  return (
    <div className="inline-add-row" style={{ position: 'relative', marginTop: '12px' }}>
      <input value={value} onChange={e => setValue(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }} placeholder="Add a skill..." className="modal-input" />
      <button className="primary-button small-button" onClick={submit} disabled={!value.trim()}>Add</button>
      {suggestions.length > 0 && (
        <div className="suggestions-dropdown">
          {suggestions.map(s => (
            <button key={s} type="button" className="suggestion-item" onClick={() => { setValue(s); setSuggestions([]); }}>{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── User Profile Modal (for viewing other users) ─── */
function UserProfileModal({ userId, onClose }) {
  const { profile, projects, skills, loading } = useProfile(userId);

  if (loading) return <div className="modal-backdrop"><div className="modal-content elevated-card"><p className="muted-copy">Loading...</p></div></div>;
  if (!profile) return <div className="modal-backdrop"><div className="modal-content elevated-card"><p>User not found.</p><button className="primary-button" onClick={onClose}>Close</button></div></div>;

  const initials = profile.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const currentProjects = projects.filter(p => p.isCurrent);
  const pastProjects = projects.filter(p => !p.isCurrent);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content elevated-card" style={{ maxWidth: '600px', maxHeight: '80vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose}>✕</button>

        <div className="card-header-profile" style={{ marginBottom: '20px' }}>
          <div className="profile-badge-circle" style={{ backgroundColor: '#8f7cff', width: '56px', height: '56px', fontSize: '1.3rem' }}>{initials}</div>
          <div className="profile-meta-text">
            <h2 style={{ margin: 0 }}>{profile.name}</h2>
            <span className="owner-meta-sub">{profile.role} • {profile.campus}</span>
          </div>
          <span className={`availability-badge ${profile.availability === 'Not available' ? 'unavailable' : ''}`}>{profile.availability}</span>
        </div>

        {profile.bio && <div className="profile-bio-section"><h4>About</h4><p>{profile.bio}</p></div>}

        <div className="profile-info-grid">
          <div><strong>Campus</strong><p>{profile.campus || 'Not set'}</p></div>
          <div><strong>Role</strong><p>{profile.role || 'Not set'}</p></div>
          {profile.portfolio_links?.length > 0 && <div><strong>Portfolio</strong><p>{profile.portfolio_links.join(', ')}</p></div>}
        </div>

        <div className="dashboard-section-inner"><h4>Skills</h4>
          {skills.length === 0 ? <p className="muted-copy">No skills listed.</p> : (
            <div className="mini-stack">{skills.map(s => <span key={s.name} className="need-tag">{s.name}</span>)}</div>
          )}
        </div>

        <div className="dashboard-section-inner"><h4>Current Projects</h4>
          {currentProjects.length === 0 ? <p className="muted-copy">Not currently working on any projects.</p> : (
            <div className="panel-grid">{currentProjects.map(p => (
              <article key={p.id} className="progress-card"><span className="status-pill">{p.status}</span><h3>{p.title}</h3>{p.role && <p className="muted-copy">Role: {p.role}</p>}</article>
            ))}</div>
          )}
        </div>

        <div className="dashboard-section-inner"><h4>Past Projects</h4>
          {pastProjects.length === 0 ? <p className="muted-copy">No past projects.</p> : (
            <div className="panel-grid">{pastProjects.map(p => (
              <article key={p.id} className="progress-card"><span className="status-pill">{p.status}</span><h3>{p.title}</h3>{p.role && <p className="muted-copy">Role: {p.role}</p>}</article>
            ))}</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Project Card ─── */
function ProjectCard({ project, compact = false, onBookmark, onApply }) {
  return (
    <article className={`project-card elevated-card ${compact ? 'compact-card' : ''}`}>
      {/* Human design: Rounded owner avatar with metadata on the right */}
      <div className="card-header-profile">
        <div className="profile-badge-circle" style={{ backgroundColor: project.owner.avatarColor }}>
          {project.owner.avatar}
        </div>
        <div className="profile-meta-text">
          <h4 className="owner-name">{project.owner.name}</h4>
          <span className="owner-meta-sub">{project.owner.role} • {project.owner.campus}</span>
        </div>
        {!compact && (
          <button 
            className={`bookmark-toggle-btn ${project.bookmarked ? 'is-active' : ''}`}
            onClick={onBookmark}
            aria-label="Bookmark project"
          >
            {project.bookmarked ? '❤️' : '🤍'}
          </button>
        )}
      </div>

      <div className="card-topline">
        <span className="category-tag-pill">{project.category}</span>
        <span className="stage-tag-pill">{project.stage}</span>
      </div>

      <h3>{project.title}</h3>
      <p className="card-description">{project.description}</p>
      
      <div className="needs-section-box">
        <span className="needs-title-label">Looking for teampartners in:</span>
        <div className="mini-stack">
          {project.needs.map((need) => (
            <span key={need} className="need-tag">{need}</span>
          ))}
        </div>
      </div>

      {/* Human design: Display overlap member avatar circle stack */}
      <div className="card-footer-members-row">
        <div className="members-avatars-cluster">
          {project.members.map((member, idx) => (
            <div 
              key={idx} 
              className="stacked-member-avatar" 
              style={{ backgroundColor: member.color, zIndex: 5 - idx }}
              title={member.name}
            >
              {member.avatar}
            </div>
          ))}
          <span className="members-count-text">
            <strong>{project.members.length}</strong> joined • <strong>{project.applicantsCount}</strong> applied
          </span>
        </div>
        <span className="time-ago-lbl">{project.posted}</span>
      </div>

      {/* Interactive Action buttons at bottom */}
      {!compact && (
        <div className="card-action-row">
          <span className="fit-rate-label">⚡ {project.match}% Fit</span>
          <button className="primary-button card-apply-btn" onClick={onApply}>
            Collaborate
          </button>
        </div>
      )}
    </article>
  );
}

function SkillCard({ student, isConnected, onConnect, onViewProfile }) {
  const accentColors = ['#8f7cff', '#2ecc71', '#ff7675', '#3b82f6'];
  const accentColor = accentColors[(student.id - 1) % accentColors.length];

  return (
    <article className="skill-card collaborator-card" style={{ cursor: 'pointer' }} onClick={onViewProfile}>
      <div className="student-row collaborator-top-row">
        <div className="skill-avatar" style={{ backgroundColor: accentColor }}>{student.name.slice(0, 1)}</div>
        <div>
          <h3>{student.name}</h3>
          <p>{student.role}</p>
        </div>
        <span className="availability-badge">{student.availability}</span>
      </div>

      <p className="collaborator-bio">{student.bio}</p>

      <div className="skill-pill-stack">
        {student.skills.map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
      </div>

      <div className="collaborator-meta-row">
        <span>{student.level}</span>
        <span>{student.campus}</span>
        <span>{student.projects} projects</span>
      </div>

      <div className="collaborator-action-row" onClick={e => e.stopPropagation()}>
        <button className={isConnected ? 'ghost-button connected-button' : 'primary-button'} onClick={onConnect}>
          {isConnected ? 'Connected' : 'Connect'}
        </button>
        <button className="ghost-button" onClick={onViewProfile}>View Profile</button>
      </div>
    </article>
  );
}

function ChipGroup({ items, active, onSelect }) {
  return (
    <div className="chip-group" aria-label="Category filters">
      {items.map((item) => (
        <button 
          className={`chip ${active === item ? 'active-chip' : ''}`} 
          key={item} 
          onClick={() => onSelect(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

function Step({ number, title, text }) {
  return (
    <article className="step-card elevated-card">
      <span className="step-icon">{number}</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <span>CollabU</span>
      <p>Built for student side-projects, campus hackathons, and local teams.</p>
    </footer>
  );
}

export default App;
