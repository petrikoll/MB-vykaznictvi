import React from 'react';

export const Card = ({ title, description, action, children, className = '' }) => (
  <section className={`card ${className}`}>
    {(title || action) && (
      <div className="card-head">
        <div>
          {title && <h2>{title}</h2>}
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>
    )}
    {children}
  </section>
);

export const Field = ({ label, children }) => (
  <label className="field">
    <span>{label}</span>
    {children}
  </label>
);

export const TextInput = (props) => <input className="input" {...props} />;

export const Select = ({ children, ...props }) => (
  <select className="input" {...props}>{children}</select>
);

export const Textarea = (props) => <textarea className="input textarea" {...props} />;

export const Button = ({ children, variant = 'primary', ...props }) => (
  <button className={`button ${variant}`} type="button" {...props}>{children}</button>
);

export const Badge = ({ children, tone = 'blue' }) => (
  <span className={`badge ${tone}`}>{children}</span>
);

export const Metric = ({ label, value }) => (
  <div className="metric">
    <span>{label}</span>
    <strong>{value}</strong>
  </div>
);

export const EmptyState = ({ children }) => (
  <div className="empty">{children}</div>
);

export const DetailRow = ({ label, value }) => (
  <div className="detail-row">
    <span>{label}</span>
    <strong>{value || 'neuvedeno'}</strong>
  </div>
);
