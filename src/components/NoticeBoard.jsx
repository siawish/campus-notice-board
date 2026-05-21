import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import NoticeCard from './NoticeCard';
import NoticeForm from './NoticeForm';
import './NoticeBoard.css';

export default function NoticeBoard({ session }) {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showForm, setShowForm] = useState(false);

  const categories = [
    { value: 'all', label: 'All Notices', icon: '📋' },
    { value: 'academic', label: 'Academic', icon: '📚' },
    { value: 'event', label: 'Events', icon: '🎉' },
    { value: 'urgent', label: 'Urgent', icon: '⚠️' },
    { value: 'general', label: 'General', icon: '📢' }
  ];

  useEffect(() => {
    fetchNotices();

    // Set up realtime subscription
    const channel = supabase
      .channel('notices-channel')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notices'
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setNotices((current) => [payload.new, ...current]);
          } else if (payload.eventType === 'DELETE') {
            setNotices((current) =>
              current.filter((notice) => notice.id !== payload.old.id)
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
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
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const { error } = await supabase.from('notices').delete().eq('id', id);
      if (error) throw error;
    } catch (error) {
      alert('Error deleting notice: ' + error.message);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const filteredNotices =
    selectedCategory === 'all'
      ? notices
      : notices.filter((notice) => notice.category === selectedCategory);

  const getCategoryStats = () => {
    return categories.map(cat => ({
      ...cat,
      count: cat.value === 'all' 
        ? notices.length 
        : notices.filter(n => n.category === cat.value).length
    }));
  };

  return (
    <div className="notice-board">
      <header className="board-header">
        <div className="header-content">
          <div className="header-left">
            <div className="logo">
              <span className="logo-icon">🎓</span>
              <div>
                <h1 className="logo-title">Campus Notice Board</h1>
                <p className="logo-subtitle">Stay updated with campus announcements</p>
              </div>
            </div>
          </div>
          <div className="header-right">
            <div className="user-info">
              <span className="user-icon">👤</span>
              <span className="user-email">{session.user.email}</span>
            </div>
            {session && (
              <button
                onClick={() => setShowForm(!showForm)}
                className="btn btn-post"
              >
                <span className="btn-icon">{showForm ? '✕' : '+'}</span>
                {showForm ? 'Cancel' : 'Post Notice'}
              </button>
            )}
            <button onClick={handleSignOut} className="btn btn-signout">
              <span className="btn-icon">🚪</span>
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {showForm && session && (
        <NoticeForm
          session={session}
          onSuccess={() => {
            setShowForm(false);
            fetchNotices();
          }}
        />
      )}

      <div className="board-container">
        <aside className="sidebar">
          <div className="sidebar-header">
            <h3>Categories</h3>
            <span className="badge">{notices.length} total</span>
          </div>
          <nav className="category-nav">
            {getCategoryStats().map((cat) => (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`category-item ${
                  selectedCategory === cat.value ? 'active' : ''
                }`}
              >
                <span className="category-icon">{cat.icon}</span>
                <span className="category-label">{cat.label}</span>
                <span className="category-count">{cat.count}</span>
              </button>
            ))}
          </nav>
        </aside>

        <main className="main-content">
          {loading ? (
            <div className="loading-state">
              <div className="spinner-large"></div>
              <p>Loading notices...</p>
            </div>
          ) : filteredNotices.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No notices found</h3>
              <p>
                {selectedCategory === 'all'
                  ? 'Be the first to post a notice!'
                  : `No notices in the ${selectedCategory} category yet.`}
              </p>
              {session && !showForm && (
                <button onClick={() => setShowForm(true)} className="btn btn-primary">
                  <span className="btn-icon">+</span>
                  Post the First Notice
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="content-header">
                <h2>
                  {selectedCategory === 'all' ? 'All Notices' : 
                   categories.find(c => c.value === selectedCategory)?.label}
                </h2>
                <span className="result-count">
                  {filteredNotices.length} {filteredNotices.length === 1 ? 'notice' : 'notices'}
                </span>
              </div>
              <div className="notices-grid">
                {filteredNotices.map((notice) => (
                  <NoticeCard
                    key={notice.id}
                    notice={notice}
                    session={session}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

