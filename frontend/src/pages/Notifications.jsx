import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCircle2,
  Trash2,
  ArrowRight,
  Sparkles,
  PlusCircle,
  RotateCcw,
  Filter
} from "lucide-react";
import {
  loadNotifications,
  saveNotifications,
  SEED_NOTIFICATIONS,
  timeAgo,
  typeIcon,
  dispatchNotificationUpdate
} from "../utils/notifications";
import "./Notifications.css";

export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(loadNotifications);
  const [filter, setFilter] = useState("all"); // 'all' | 'unread' | 'read'
  const [typeFilter, setTypeFilter] = useState("all"); // 'all' | 'info' | 'success' | 'warning'

  // Persist notifications on state change
  useEffect(() => {
    saveNotifications(notifications);
  }, [notifications]);

  // Sync when notifications are updated elsewhere (e.g., from topbar dropdown)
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

  const unreadCount = notifications.filter((n) => !n.read).length;
  const readCount = notifications.length - unreadCount;

  const updateList = (nextList) => {
    saveNotifications(nextList);
    setNotifications(nextList);
    dispatchNotificationUpdate();
  };

  const markAllRead = () => {
    updateList(notifications.map((n) => ({ ...n, read: true })));
  };

  const toggleRead = (id) => {
    updateList(
      notifications.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  const removeOne = (id) => {
    updateList(notifications.filter((n) => n.id !== id));
  };

  const clearAll = () => {
    updateList([]);
  };

  const resetToSeed = () => {
    updateList(SEED_NOTIFICATIONS);
  };

  const addTestNotification = () => {
    const samples = [
      {
        title: "Interview Practice Ready",
        message: "Your AI mock interview feedback is prepared. Check your score now.",
        type: "info",
        link: "/mock-interview",
        actionText: "Practice Interview"
      },
      {
        title: "New Placement Drive",
        message: "Microsoft campus recruitment drive added. Review eligibility.",
        type: "success",
        link: "/placement-drives",
        actionText: "View Drive"
      },
      {
        title: "Skill Gap Identified",
        message: "Your profile has 2 missing skills for Cloud Architect target role.",
        type: "warning",
        link: "/skill-analysis",
        actionText: "Analyze Skills"
      },
      {
        title: "New Learning Module",
        message: "A new roadmap for Full Stack Development has been tailored for you.",
        type: "info",
        link: "/learning-path",
        actionText: "View Roadmap"
      }
    ];

    const pick = samples[Math.floor(Math.random() * samples.length)];
    const newNotif = {
      id: "n_" + Date.now(),
      type: pick.type,
      title: pick.title,
      message: pick.message,
      time: new Date().toISOString(),
      read: false,
      link: pick.link,
      actionText: pick.actionText
    };

    updateList([newNotif, ...notifications]);
  };

  const handleActionClick = (n) => {
    if (!n.read) {
      updateList(
        notifications.map((item) => (item.id === n.id ? { ...item, read: true } : item))
      );
    }
    if (n.link) {
      navigate(n.link);
    }
  };

  // Filter list
  const filtered = notifications.filter((n) => {
    if (filter === "unread" && n.read) return false;
    if (filter === "read" && !n.read) return false;
    if (typeFilter !== "all" && n.type !== typeFilter) return false;
    return true;
  });

  return (
    <div className="notif-page-container">
      {/* Page Header */}
      <div className="notif-page-header">
        <div className="notif-page-title-row">
          <div className="notif-page-title-badge">
            <Bell size={24} />
          </div>
          <div>
            <h1>Notifications</h1>
            <p>
              Manage your career updates, assessment alerts, and placement reminders in one place.
            </p>
          </div>
        </div>

        <div className="notif-page-stats">
          <div className="notif-stat-pill unread-pill">
            <span>Unread</span>
            <strong>{unreadCount}</strong>
          </div>
          <div className="notif-stat-pill total-pill">
            <span>Total</span>
            <strong>{notifications.length}</strong>
          </div>
        </div>
      </div>

      {/* Control Toolbar */}
      <div className="notif-toolbar">
        {/* Read / Unread Tabs */}
        <div className="notif-tabs">
          <button
            type="button"
            className={`notif-tab ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            All <span className="notif-tab-count">{notifications.length}</span>
          </button>
          <button
            type="button"
            className={`notif-tab ${filter === "unread" ? "active" : ""}`}
            onClick={() => setFilter("unread")}
          >
            Unread <span className="notif-tab-count notif-tab-count-unread">{unreadCount}</span>
          </button>
          <button
            type="button"
            className={`notif-tab ${filter === "read" ? "active" : ""}`}
            onClick={() => setFilter("read")}
          >
            Read <span className="notif-tab-count">{readCount}</span>
          </button>
        </div>

        {/* Type Filter */}
        <div className="notif-type-filters">
          <Filter size={14} className="notif-filter-icon" />
          <button
            type="button"
            className={`notif-type-btn ${typeFilter === "all" ? "active" : ""}`}
            onClick={() => setTypeFilter("all")}
          >
            All Types
          </button>
          <button
            type="button"
            className={`notif-type-btn ${typeFilter === "info" ? "active" : ""}`}
            onClick={() => setTypeFilter("info")}
          >
            Info
          </button>
          <button
            type="button"
            className={`notif-type-btn ${typeFilter === "success" ? "active" : ""}`}
            onClick={() => setTypeFilter("success")}
          >
            Success
          </button>
          <button
            type="button"
            className={`notif-type-btn ${typeFilter === "warning" ? "active" : ""}`}
            onClick={() => setTypeFilter("warning")}
          >
            Alerts
          </button>
        </div>

        {/* Action Buttons */}
        <div className="notif-toolbar-actions">
          {unreadCount > 0 && (
            <button
              type="button"
              className="notif-btn notif-btn-outline"
              onClick={markAllRead}
              title="Mark all notifications as read"
            >
              <CheckCircle2 size={15} /> Mark all read
            </button>
          )}

          <button
            type="button"
            className="notif-btn notif-btn-primary"
            onClick={addTestNotification}
            title="Create a sample notification to test"
          >
            <PlusCircle size={15} /> Test Alert
          </button>

          {notifications.length > 0 && (
            <button
              type="button"
              className="notif-btn notif-btn-danger"
              onClick={clearAll}
              title="Clear all notifications"
            >
              <Trash2 size={15} /> Clear all
            </button>
          )}

          {notifications.length === 0 && (
            <button
              type="button"
              className="notif-btn notif-btn-outline"
              onClick={resetToSeed}
              title="Reset sample notifications"
            >
              <RotateCcw size={15} /> Restore Samples
            </button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      <div className="notif-page-list">
        {filtered.length === 0 ? (
          <div className="notif-page-empty">
            <div className="notif-empty-icon-wrap">
              <Bell size={42} />
            </div>
            <h3>No notifications here</h3>
            <p>
              {filter === "unread"
                ? "You have caught up with all your notifications!"
                : filter === "read"
                ? "No read notifications in this view."
                : "Your notifications inbox is completely clear."}
            </p>
            <div className="notif-empty-actions">
              <button
                type="button"
                className="notif-btn notif-btn-primary"
                onClick={addTestNotification}
              >
                <Sparkles size={15} /> Add Test Alert
              </button>
              {notifications.length === 0 && (
                <button
                  type="button"
                  className="notif-btn notif-btn-outline"
                  onClick={resetToSeed}
                >
                  <RotateCcw size={15} /> Restore Sample Alerts
                </button>
              )}
            </div>
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              className={`notif-card ${n.read ? "notif-card-read" : "notif-card-unread"}`}
            >
              <div className="notif-card-type-icon">{typeIcon(n.type)}</div>

              <div className="notif-card-main">
                <div className="notif-card-title-row">
                  <div className="notif-card-title-wrap">
                    <h3>{n.title}</h3>
                    {!n.read && <span className="notif-unread-dot" />}
                  </div>
                  <span className="notif-card-time" title={new Date(n.time).toLocaleString()}>
                    {timeAgo(n.time)}
                  </span>
                </div>

                <p className="notif-card-msg">{n.message}</p>

                <div className="notif-card-footer">
                  {n.link && (
                    <button
                      type="button"
                      className="notif-card-cta"
                      onClick={() => handleActionClick(n)}
                    >
                      {n.actionText || "View details"}
                      <ArrowRight size={14} />
                    </button>
                  )}

                  <div className="notif-card-actions">
                    <button
                      type="button"
                      className="notif-card-secondary-btn"
                      onClick={() => toggleRead(n.id)}
                      title={n.read ? "Mark as unread" : "Mark as read"}
                    >
                      {n.read ? "Mark unread" : "Mark read"}
                    </button>

                    <button
                      type="button"
                      className="notif-card-delete-btn"
                      onClick={() => removeOne(n.id)}
                      title="Delete notification"
                      aria-label="Delete notification"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
