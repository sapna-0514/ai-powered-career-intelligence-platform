import { CheckCircle2, AlertTriangle, Info } from "lucide-react";
import React from "react";

export const LS_KEY = "ci_notifications";

export const SEED_NOTIFICATIONS = [
  {
    id: "n1",
    type: "info",
    title: "Welcome to CareerInfinity!",
    message: "Complete your profile to get personalised career recommendations.",
    time: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    read: false,
    link: "/profile",
    actionText: "Complete Profile"
  },
  {
    id: "n2",
    type: "success",
    title: "Profile updated",
    message: "Your skills and education have been saved successfully.",
    time: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    read: false,
    link: "/profile",
    actionText: "View Profile"
  },
  {
    id: "n3",
    type: "warning",
    title: "Resume not uploaded",
    message: "Upload your resume so we can analyze your skills with AI.",
    time: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    read: false,
    link: "/resume-analyzer",
    actionText: "Upload Resume"
  },
  {
    id: "n4",
    type: "info",
    title: "New assessment available",
    message: "A JavaScript skill assessment has been added. Test yourself!",
    time: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    read: true,
    link: "/assessments",
    actionText: "Start Assessment"
  },
  {
    id: "n5",
    type: "info",
    title: "Placement drives updated",
    message: "New tech placement drives are accepting student applications.",
    time: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
    read: false,
    link: "/placement-drives",
    actionText: "View Drives"
  }
];

export function loadNotifications() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((n) => {
          if (!n.link) {
            const seedMatch = SEED_NOTIFICATIONS.find((s) => s.id === n.id);
            if (seedMatch) return { ...seedMatch, ...n, link: seedMatch.link, actionText: seedMatch.actionText };
            if (n.title?.toLowerCase().includes("profile")) return { ...n, link: "/profile", actionText: "Profile" };
            if (n.title?.toLowerCase().includes("resume")) return { ...n, link: "/resume-analyzer", actionText: "Resume Analyzer" };
            if (n.title?.toLowerCase().includes("assessment")) return { ...n, link: "/assessments", actionText: "Assessments" };
            if (n.title?.toLowerCase().includes("drive") || n.title?.toLowerCase().includes("placement")) return { ...n, link: "/placement-drives", actionText: "Placement Drives" };
            return { ...n, link: "/notifications", actionText: "View" };
          }
          return n;
        });
      }
    }
  } catch {
    // ignore
  }
  return SEED_NOTIFICATIONS;
}

export function saveNotifications(list) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function dispatchNotificationUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("ci:notifications-updated"));
  }
}

export function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function typeIcon(type) {
  switch (type) {
    case "success":
      return React.createElement(CheckCircle2, { size: 16, className: "notif-icon notif-icon-success" });
    case "warning":
      return React.createElement(AlertTriangle, { size: 16, className: "notif-icon notif-icon-warning" });
    default:
      return React.createElement(Info, { size: 16, className: "notif-icon notif-icon-info" });
  }
}
