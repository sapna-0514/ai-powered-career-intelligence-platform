import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCircle2, X, Trash2, ArrowRight, MapPin, Clock } from "lucide-react";
import {
  loadNotifications,
  saveNotifications,
  dispatchNotificationUpdate,
  recordDismissedId,
  syncLiveNotifications,
  getNotificationTone,
  timeAgo,
  typeIcon,
} from "../utils/notifications";

export default function NotificationPanel({ className = "" }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [quickFilter, setQuickFilter] = useState("all"); // 'all' | 'upcoming' | 'expired'
  const [notifications, setNotifications] = useState(loadNotifications);
  const panelRef = useRef(null);

  // Sync live drives/certificates when logged in
  useEffect(() => {
    syncLiveNotifications();
  }, []);

  // Persist on change
  useEffect(() => {
    saveNotifications(notifications);
  }, [notifications]);

  // Sync when notifications change elsewhere in app
  useEffect(() => {
    const handleSync = () => {
      const latest = loadNotifications();
      setNotifications((prev) => {
        if (JSON.stringify(prev) === JSON.stringify(latest)) return prev;
        return latest;
      });
    };
    window.addEventListener("ci:notifications-updated", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("ci:notifications-updated", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const unread = notifications.filter((n) => !n.read).length;

  const counts = useMemo(() => {
    let upcoming = 0;
    let expired = 0;
    notifications.forEach((n) => {
      const tone = getNotificationTone(n);
      if (tone === "upcoming") upcoming += 1;
      if (tone === "expired") expired += 1;
    });
    return { upcoming, expired };
  }, [notifications]);

  const visibleNotifications = useMemo(() => {
    if (quickFilter === "all") return notifications;
    return notifications.filter((n) => getNotificationTone(n) === quickFilter);
  }, [notifications, quickFilter]);

  const updateList = (nextList) => {
    saveNotifications(nextList);
    setNotifications(nextList);
    dispatchNotificationUpdate();
  };

  const markAllRead = () => {
    updateList(notifications.map((n) => ({ ...n, read: true })));
  };

  const markRead = (id) => {
    updateList(
      notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const removeOne = (id) => {
    recordDismissedId(id);
    updateList(notifications.filter((n) => n.id !== id));
  };

  const clearAll = () => {
    notifications.forEach((n) => recordDismissedId(n.id));
    updateList([]);
  };

  const handleItemClick = (n) => {
    markRead(n.id);
    setOpen(false);
    if (n.link) {
      navigate(n.link);
    }
  };

  const handleViewAll = () => {
    setOpen(false);
    navigate("/notifications");
  };

  return (
    <div className={`notif-wrapper ${className}`.trim()} ref={panelRef}>
      <button
        type="button"
        className="notification-button"
        title="Notifications"
        aria-label="Open notifications"
        onClick={() => setOpen((v) => !v)}
      >
        <Bell size={20} />
        {unread > 0 && <span className="notification-dot" />}
      </button>

      {open && (
        <div className="notif-panel">
          {/* Header */}
          <div className="notif-header">
            <div className="notif-header-title">
              <h4>
                Notifications
                {unread > 0 && <span className="notif-badge">{unread}</span>}
              </h4>
              {(counts.upcoming > 0 || counts.expired > 0) && (
                <div className="notif-header-pills">
                  {counts.upcoming > 0 && (
                    <span className="notif-mini-pill notif-mini-upcoming">
                      {counts.upcoming} upcoming
                    </span>
                  )}
                  {counts.expired > 0 && (
                    <span className="notif-mini-pill notif-mini-expired">
                      {counts.expired} expired
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="notif-header-actions">
              {unread > 0 && (
                <button type="button" onClick={markAllRead} title="Mark all as read">
                  <CheckCircle2 size={14} /> Mark all read
                </button>
              )}
              {notifications.length > 0 && (
                <button type="button" onClick={clearAll} title="Clear all notifications">
                  <Trash2 size={14} /> Clear all
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="notif-close"
                title="Close"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Quick filter bar */}
          {notifications.length > 0 && (
            <div className="notif-quick-filters" role="tablist" aria-label="Filter notifications">
              <button
                type="button"
                className={`notif-qf-btn ${quickFilter === "all" ? "active" : ""}`}
                onClick={() => setQuickFilter("all")}
              >
                All ({notifications.length})
              </button>
              <button
                type="button"
                className={`notif-qf-btn notif-qf-upcoming ${quickFilter === "upcoming" ? "active" : ""}`}
                onClick={() => setQuickFilter("upcoming")}
              >
                <span className="notif-dot-green" /> Upcoming ({counts.upcoming})
              </button>
              <button
                type="button"
                className={`notif-qf-btn notif-qf-expired ${quickFilter === "expired" ? "active" : ""}`}
                onClick={() => setQuickFilter("expired")}
              >
                <span className="notif-dot-red" /> Expired ({counts.expired})
              </button>
            </div>
          )}

          {/* List */}
          <div className="notif-list">
            {visibleNotifications.length === 0 ? (
              <div className="notif-empty">
                <Bell size={28} />
                <p>No notifications</p>
              </div>
            ) : (
              visibleNotifications.map((n) => {
                const tone = getNotificationTone(n);
                return (
                  <div
                    key={n.id}
                    className={`notif-item notif-tone-${tone} ${n.read ? "notif-read" : "notif-unread"}`}
                    onClick={() => handleItemClick(n)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        handleItemClick(n);
                      }
                    }}
                  >
                    <div className={`notif-icon-wrap notif-icon-wrap-${tone}`}>
                      {typeIcon(n.type, 16)}
                    </div>
                    <div className="notif-body">
                      <div className="notif-item-top">
                        <strong>{n.title}</strong>
                        {n.statusLabel && (
                          <span className={`notif-status-chip notif-status-${tone}`}>
                            {n.statusLabel}
                          </span>
                        )}
                      </div>
                      <p>{n.message}</p>
                      {n.meta && (n.meta.location || n.meta.dateLabel) && (
                        <div className="notif-item-details">
                          {n.meta.location && (
                            <span className="notif-detail-chip">
                              <MapPin size={10} /> {n.meta.location}
                            </span>
                          )}
                          {n.meta.dateLabel && (
                            <span className={`notif-detail-chip notif-detail-${tone}`}>
                              <Clock size={10} /> {n.meta.dateLabel}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="notif-meta-row">
                        <span className="notif-time">{timeAgo(n.time)}</span>
                        {n.actionText && (
                          <span className={`notif-action-tag notif-action-${tone}`}>
                            {n.actionText} →
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="notif-remove"
                      title="Dismiss"
                      aria-label="Dismiss notification"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeOne(n.id);
                      }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="notif-footer">
            <button
              type="button"
              className="notif-view-all-btn"
              onClick={handleViewAll}
            >
              View all notifications <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
