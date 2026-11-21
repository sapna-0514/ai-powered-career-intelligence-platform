import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCircle2, X, Trash2, ArrowRight } from "lucide-react";
import {
  loadNotifications,
  saveNotifications,
  dispatchNotificationUpdate,
  timeAgo,
  typeIcon
} from "../utils/notifications";

export default function NotificationPanel({ className = "" }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState(loadNotifications);
  const panelRef = useRef(null);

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
    updateList(notifications.filter((n) => n.id !== id));
  };

  const clearAll = () => {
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
            <h4>Notifications {unread > 0 && <span className="notif-badge">{unread}</span>}</h4>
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

          {/* List */}
          <div className="notif-list">
            {notifications.length === 0 ? (
              <div className="notif-empty">
                <Bell size={28} />
                <p>No notifications</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`notif-item ${n.read ? "notif-read" : "notif-unread"}`}
                  onClick={() => handleItemClick(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      handleItemClick(n);
                    }
                  }}
                >
                  {typeIcon(n.type)}
                  <div className="notif-body">
                    <strong>{n.title}</strong>
                    <p>{n.message}</p>
                    <div className="notif-meta-row">
                      <span className="notif-time">{timeAgo(n.time)}</span>
                      {n.actionText && (
                        <span className="notif-action-tag">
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
              ))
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
