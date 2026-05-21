import './NoticeCard.css';

export default function NoticeCard({ notice, session, onDelete }) {
  const isOwner = session && session.user.id === notice.user_id;

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getCategoryConfig = (category) => {
    const configs = {
      academic: { color: '#3b82f6', icon: '📚', label: 'Academic' },
      event: { color: '#10b981', icon: '🎉', label: 'Event' },
      urgent: { color: '#ef4444', icon: '⚠️', label: 'Urgent' },
      general: { color: '#8b5cf6', icon: '📢', label: 'General' }
    };
    return configs[category] || configs.general;
  };

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this notice? This action cannot be undone.')) {
      onDelete(notice.id);
    }
  };

  const config = getCategoryConfig(notice.category);

  return (
    <div className="notice-card">
      <div className="card-header">
        <div 
          className="category-badge"
          style={{ 
            backgroundColor: `${config.color}15`,
            color: config.color,
            borderColor: config.color
          }}
        >
          <span className="badge-icon">{config.icon}</span>
          <span className="badge-label">{config.label}</span>
        </div>
        <div className="card-meta">
          <span className="time-icon">🕐</span>
          <span className="notice-time">{formatDate(notice.created_at)}</span>
        </div>
      </div>

      <div className="card-body">
        <h3 className="notice-title">{notice.title}</h3>
        <p className="notice-body">{notice.body}</p>
      </div>

      {isOwner && (
        <div className="card-footer">
          <div className="owner-badge">
            <span>👤</span>
            <span>Your Notice</span>
          </div>
          <button onClick={handleDelete} className="btn-delete">
            <span>🗑️</span>
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );
}

