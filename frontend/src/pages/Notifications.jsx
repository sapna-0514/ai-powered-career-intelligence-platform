import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCircle2,
  Trash2,
  ArrowRight,
  Sparkles,
  PlusCircle,
  RotateCcw,
  Filter,
  Search,
  RefreshCw,
  Building2,
  MapPin,
  Clock,
  CalendarCheck2,
  CalendarX2,
} from "lucide-react";
import {
  loadNotifications,
  saveNotifications,
  SEED_NOTIFICATIONS,
  timeAgo,
  typeIcon,
  dispatchNotificationUpdate,
  syncLiveNotifications,
  recordDismissedId,
  clearDismissedIds,
  getNotificationTone,
} from "../utils/notifications";
import "./Notifications.css";

export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(loadNotifications);
  const [filter, setFilter] = useState("all"); // 'all' | 'unread' | 'read'
  const [typeFilter, setTypeFilter] = useState("all"); // 'all' | 'upcoming' | 'expired' | 'info' | 'success' | 'warning'
  const [searchQuery, setSearchQuery] = useState("");
  const [syncing, setSyncing] = useState(false);

  const hasToken =
    typeof window !== "undefined" && Boolean(localStorage.getItem("token"));

  // Sync live drives/certificates when logged in
  useEffect(() => {
    if (!hasToken) return;
    let active = true;
    setSyncing(true);
    syncLiveNotifications().finally(() => {
      if (active) setSyncing(false);
    });
    return () => {
      active = false;
    };
  }, [hasToken]);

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

  const toneCounts = useMemo(() => {
    const counts = { upcoming: 0, expired: 0, info: 0, success: 0, warning: 0 };
    notifications.forEach((n) => {
      const tone = getNotificationTone(n);
      if (counts[tone] !== undefined) counts[tone] += 1;
    });
    return counts;
  }, [notifications]);

  const updateList = (nextList) => {
    saveNotifications(nextList);
    setNotifications(nextList);
    dispatchNotificationUpdate();
  };

  const handleRefreshSync = async () => {
    setSyncing(true);
    await syncLiveNotifications();
    setSyncing(false);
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
    recordDismissedId(id);
    updateList(notifications.filter((n) => n.id !== id));
  };

  const clearAll = () => {
    notifications.forEach((n) => recordDismissedId(n.id));
    updateList([]);
  };

  const resetToSeed = () => {
    clearDismissedIds();
    updateList(SEED_NOTIFICATIONS);
  };

  const addTestNotification = () => {
    const samples = [
      {
        type: "upcoming",
        category: "drive",
        driveStatus: "upcoming",
        statusLabel: "Upcoming Drive",
        title: "Upcoming Drive: Orbitix Cloud — DevOps Engineer",
        message:
          "Remote (India) · ₹6–9 LPA. Registration open — apply before cutoff.",
        link: "/placement-drives",
        actionText: "View Drive",
        meta: {
          company: "Orbitix Cloud",
          location: "Remote (India)",
          ctc: "₹6–9 LPA",
          dateLabel: "Drive in 10d",
          deadlineLabel: "6d left to register",
        },
      },
      {
        type: "expired",
        category: "drive",
        driveStatus: "expired",
        statusLabel: "Expired",
        title: "Expired Drive: Vertex Dynamics — QA Engineer",
        message:
          "Registration deadline expired 2 days ago for Bengaluru drive (₹4–6 LPA).",
        link: "/placement-drives",
        actionText: "View History",
        meta: {
          company: "Vertex Dynamics",
          location: "Bengaluru",
          ctc: "₹4–6 LPA",
          dateLabel: "Expired 2d ago",
          deadlineLabel: "Registration closed",
        },
      },
      {
        type: "info",
        category: "interview",
        statusLabel: "Interview",
        title: "Interview Practice Ready",
        message:
          "Your AI mock interview feedback is prepared. Check your score now.",
        link: "/mock-interview",
        actionText: "Practice Interview",
      },
      {
        type: "warning",
        category: "skills",
        statusLabel: "Skill Alert",
        title: "Skill Gap Identified",
        message:
          "Your profile has 2 missing skills for Cloud Architect target role.",
        link: "/skill-analysis",
        actionText: "Analyze Skills",
      },
    ];

    const pick = samples[Math.floor(Math.random() * samples.length)];
    const newNotif = {
      id: "n_" + Date.now(),
      ...pick,
      time: new Date().toISOString(),
      read: false,
    };

    updateList([newNotif, ...notifications]);
  };

  const handleActionClick = (n) => {
    if (!n.read) {
      updateList(
        notifications.map((item) =>
          item.id === n.id ? { ...item, read: true } : item
        )
      );
    }
    if (n.link) {
      navigate(n.link);
    }
  };

  // Filter list
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notifications.filter((n) => {
      if (filter === "unread" && n.read) return false;
      if (filter === "read" && !n.read) return false;

      const tone = getNotificationTone(n);
      if (typeFilter !== "all" && tone !== typeFilter) return false;

      if (q) {
        const hay = [
          n.title,
          n.message,
          n.statusLabel,
          n.meta?.company,
          n.meta?.location,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [notifications, filter, typeFilter, searchQuery]);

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
          <button
            type="button"
            className={`notif-stat-pill upcoming-pill ${typeFilter === "upcoming" ? "active" : ""}`}
            onClick={() =>
              setTypeFilter((prev) => (prev === "upcoming" ? "all" : "upcoming"))
            }
            title="Filter upcoming drives"
          >
            <span>
              <CalendarCheck2 size={12} /> Upcoming
            </span>
            <strong>{toneCounts.upcoming}</strong>
          </button>

          <button
            type="button"
            className={`notif-stat-pill expired-pill ${typeFilter === "expired" ? "active" : ""}`}
            onClick={() =>
              setTypeFilter((prev) => (prev === "expired" ? "all" : "expired"))
            }
            title="Filter expired drives & alerts"
          >
            <span>
              <CalendarX2 size={12} /> Expired
            </span>
            <strong>{toneCounts.expired}</strong>
          </button>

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

      {/* Color Legend Banner */}
      <div className="notif-legend-bar">
        <div className="notif-legend-items">
          <span className="notif-legend-item notif-legend-upcoming">
            <span className="notif-legend-dot green" /> Upcoming Drives (Active &amp; Open)
          </span>
          <span className="notif-legend-item notif-legend-expired">
            <span className="notif-legend-dot red" /> Expired Drives &amp; Past Deadlines
          </span>
        </div>

        <div className="notif-search-box">
          <Search size={14} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company, role, or alert..."
            aria-label="Search notifications"
          />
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
            Unread{" "}
            <span className="notif-tab-count notif-tab-count-unread">
              {unreadCount}
            </span>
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
            className={`notif-type-btn notif-type-upcoming ${typeFilter === "upcoming" ? "active" : ""}`}
            onClick={() => setTypeFilter("upcoming")}
          >
            <span className="notif-type-dot green" /> Upcoming Drives
          </button>
          <button
            type="button"
            className={`notif-type-btn notif-type-expired ${typeFilter === "expired" ? "active" : ""}`}
            onClick={() => setTypeFilter("expired")}
          >
            <span className="notif-type-dot red" /> Expired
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
          {hasToken && (
            <button
              type="button"
              className="notif-btn notif-btn-outline"
              onClick={handleRefreshSync}
              disabled={syncing}
              title="Sync live placement drives"
            >
              <RefreshCw size={14} className={syncing ? "notif-spin" : ""} />
              {syncing ? "Syncing..." : "Sync Drives"}
            </button>
          )}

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
              {searchQuery.trim()
                ? `No notifications matched "${searchQuery.trim()}".`
                : filter === "unread"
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
              {(typeFilter !== "all" || filter !== "all" || searchQuery) && (
                <button
                  type="button"
                  className="notif-btn notif-btn-outline"
                  onClick={() => {
                    setFilter("all");
                    setTypeFilter("all");
                    setSearchQuery("");
                  }}
                >
                  Reset Filters
                </button>
              )}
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
          filtered.map((n) => {
            const tone = getNotificationTone(n);
            return (
              <div
                key={n.id}
                className={`notif-card notif-card-tone-${tone} ${n.read ? "notif-card-read" : "notif-card-unread"}`}
              >
                <div className={`notif-card-type-icon notif-card-icon-${tone}`}>
                  {typeIcon(n.type, 20)}
                </div>

                <div className="notif-card-main">
                  <div className="notif-card-title-row">
                    <div className="notif-card-title-wrap">
                      <h3>{n.title}</h3>
                      {n.statusLabel && (
                        <span className={`notif-card-status-badge notif-badge-${tone}`}>
                          {n.statusLabel}
                        </span>
                      )}
                      {!n.read && <span className={`notif-unread-dot notif-dot-${tone}`} />}
                    </div>
                    <span
                      className="notif-card-time"
                      title={new Date(n.time).toLocaleString()}
                    >
                      {timeAgo(n.time)}
                    </span>
                  </div>

                  <p className="notif-card-msg">{n.message}</p>

                  {n.meta && (
                    <div className="notif-card-meta-chips">
                      {n.meta.company && (
                        <span className="notif-meta-chip">
                          <Building2 size={12} /> {n.meta.company}
                        </span>
                      )}
                      {n.meta.location && (
                        <span className="notif-meta-chip">
                          <MapPin size={12} /> {n.meta.location}
                        </span>
                      )}
                      {n.meta.ctc && (
                        <span className="notif-meta-chip">{n.meta.ctc}</span>
                      )}
                      {n.meta.dateLabel && (
                        <span className={`notif-meta-chip notif-meta-chip-${tone}`}>
                          <Clock size={12} /> {n.meta.dateLabel}
                        </span>
                      )}
                      {n.meta.deadlineLabel && (
                        <span className={`notif-meta-chip notif-meta-chip-${tone}`}>
                          {n.meta.deadlineLabel}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="notif-card-footer">
                    {n.link && (
                      <button
                        type="button"
                        className={`notif-card-cta notif-cta-${tone}`}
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
            );
          })
        )}
      </div>
    </div>
  );
}
