import { useState } from 'react';
import { supabase } from '../supabaseClient';
import './NoticeForm.css';

export default function NoticeForm({ session, onSuccess }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('general');
  const [loading, setLoading] = useState(false);

  const categories = [
    { value: 'academic', label: 'Academic', icon: '📚', color: '#3b82f6' },
    { value: 'event', label: 'Event', icon: '🎉', color: '#10b981' },
    { value: 'urgent', label: 'Urgent', icon: '⚠️', color: '#ef4444' },
    { value: 'general', label: 'General', icon: '📢', color: '#8b5cf6' }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from('notices').insert([
        {
          user_id: session.user.id,
          title: title.trim(),
          body: body.trim(),
          category
        }
      ]);

      if (error) throw error;

      setTitle('');
      setBody('');
      setCategory('general');
      onSuccess();
    } catch (error) {
      alert('Error posting notice: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const selectedCat = categories.find(c => c.value === category);

  return (
    <div className="notice-form-container">
      <form onSubmit={handleSubmit} className="notice-form">
        <div className="form-header">
          <h3>📝 Create New Notice</h3>
          <p>Share important information with the campus community</p>
        </div>

        <div className="form-body">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="title" className="form-label">
                Notice Title <span className="required">*</span>
              </label>
              <input
                id="title"
                type="text"
                className="form-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Enter a clear and concise title"
                maxLength={100}
              />
              <div className="char-count">{title.length}/100</div>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category" className="form-label">
                Category <span className="required">*</span>
              </label>
              <div className="category-selector">
                {categories.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategory(cat.value)}
                    className={`category-option ${
                      category === cat.value ? 'selected' : ''
                    }`}
                    style={{
                      borderColor: category === cat.value ? cat.color : '#e5e7eb',
                      background: category === cat.value ? `${cat.color}15` : 'white'
                    }}
                  >
                    <span className="category-option-icon">{cat.icon}</span>
                    <span className="category-option-label">{cat.label}</span>
                    {category === cat.value && (
                      <span className="check-icon">✓</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="body" className="form-label">
                Notice Details <span className="required">*</span>
              </label>
              <textarea
                id="body"
                className="form-textarea"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                placeholder="Provide detailed information about the notice..."
                rows={6}
                maxLength={1000}
              />
              <div className="char-count">{body.length}/1000</div>
            </div>
          </div>
        </div>

        <div className="form-footer">
          <div className="preview-badge" style={{ borderColor: selectedCat.color }}>
            <span>{selectedCat.icon}</span>
            <span>Preview: {selectedCat.label}</span>
          </div>
          <button type="submit" disabled={loading} className="btn btn-submit">
            {loading ? (
              <>
                <span className="spinner-small"></span>
                Posting...
              </>
            ) : (
              <>
                <span>📢</span>
                Post Notice
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

