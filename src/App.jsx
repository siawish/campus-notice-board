import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import './App.css';

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notices, setNotices] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showPostForm, setShowPostForm] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  
  // Auth form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  
  // Post form state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('general');
  const [postLoading, setPostLoading] = useState(false);

  const categories = ['all', 'academic', 'event', 'urgent', 'general'];

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        setShowAuthModal(false);
        setAuthError('');
      }
    });

    fetchNotices();
    
    // Setup realtime subscription
    const cleanup = setupRealtimeSubscription();

    return () => {
      subscription.unsubscribe();
      cleanup();
    };
  }, []);

  const fetchNotices = async () => {
    try {
      const { data, error } = await supabase
        .from('notices')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setNotices(data || []);
    } catch (error) {
      console.error('Error fetching notices:', error);
    }
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase.channel('notices-channel');
    
    channel
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notices' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setNotices((current) => [payload.new, ...current]);
        } else if (payload.eventType === 'DELETE') {
          setNotices((current) => current.filter((notice) => notice.id !== payload.old.id));
        }
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        alert('Account created! You can now sign in.');
        setIsSignUp(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      setEmail('');
      setPassword('');
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePostNotice = async (e) => {
    e.preventDefault();
    setPostLoading(true);

    try {
      const { error } = await supabase.from('notices').insert([{
        user_id: session.user.id,
        title: title.trim(),
        body: body.trim(),
        category
      }]);
      if (error) throw error;
      
      setTitle('');
      setBody('');
      setCategory('general');
      setShowPostForm(false);
    } catch (error) {
      alert('Error posting notice: ' + error.message);
    } finally {
      setPostLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this notice?')) return;
    try {
      const { error } = await supabase.from('notices').delete().eq('id', id);
      if (error) throw error;
    } catch (error) {
      alert('Error deleting notice: ' + error.message);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const filteredNotices = selectedCategory === 'all' 
    ? notices 
    : notices.filter(n => n.category === selectedCategory);

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="container">
          <h1>Campus Notice Board</h1>
          <div className="header-actions">
            {session ? (
              <>
                <span className="user-email">{session.user.email}</span>
                <button onClick={() => setShowPostForm(!showPostForm)} className="btn">
                  {showPostForm ? 'Cancel' : 'Post Notice'}
                </button>
                <button onClick={() => supabase.auth.signOut()} className="btn btn-secondary">
                  Sign Out
                </button>
              </>
            ) : (
              <button onClick={() => setShowAuthModal(true)} className="btn">
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="container">
        {/* Post Form */}
        {showPostForm && session && (
          <div className="post-form">
            <h3>Post a Notice</h3>
            <form onSubmit={handlePostNotice}>
              <input
                type="text"
                placeholder="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={100}
              />
              <select value={category} onChange={(e) => setCategory(e.target.value)} required>
                <option value="general">General</option>
                <option value="academic">Academic</option>
                <option value="event">Event</option>
                <option value="urgent">Urgent</option>
              </select>
              <textarea
                placeholder="Notice details"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                rows={4}
                maxLength={1000}
              />
              <button type="submit" disabled={postLoading} className="btn">
                {postLoading ? 'Posting...' : 'Post Notice'}
              </button>
            </form>
          </div>
        )}

        {/* Category Filter */}
        <div className="filter-bar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`filter-btn ${selectedCategory === cat ? 'active' : ''}`}
            >
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>

        {/* Notices List */}
        <div className="notices">
          {filteredNotices.length === 0 ? (
            <div className="empty">No notices found</div>
          ) : (
            filteredNotices.map((notice) => (
              <div key={notice.id} className="notice-card">
                <div className="notice-header">
                  <span className={`badge badge-${notice.category}`}>
                    {notice.category}
                  </span>
                  <span className="notice-time">{formatDate(notice.created_at)}</span>
                </div>
                <h3>{notice.title}</h3>
                <p>{notice.body}</p>
                {session && session.user.id === notice.user_id && (
                  <button onClick={() => handleDelete(notice.id)} className="btn-delete">
                    Delete
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="modal-overlay" onClick={() => setShowAuthModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{isSignUp ? 'Sign Up' : 'Sign In'}</h2>
            <form onSubmit={handleAuth}>
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
              {authError && <div className="error">{authError}</div>}
              <button type="submit" disabled={authLoading} className="btn">
                {authLoading ? 'Loading...' : isSignUp ? 'Sign Up' : 'Sign In'}
              </button>
            </form>
            <p className="toggle-auth">
              {isSignUp ? 'Have an account?' : "Don't have an account?"}{' '}
              <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="link-btn">
                {isSignUp ? 'Sign In' : 'Sign Up'}
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
