import React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Info,
  CalendarCheck2,
  CalendarX2,
} from "lucide-react";
import API from "../services/api";

export const LS_KEY = "ci_notifications";
export const DISMISSED_LS_KEY = "ci_dismissed_notif_ids";

const DAY_MS = 24 * 60 * 60 * 1000;

export const SEED_NOTIFICATIONS = [
  {
    id: "n5_upcoming_1",
    type: "upcoming",
    category: "drive",
    driveStatus: "upcoming",
    statusLabel: "Upcoming Drive",
    title: "Upcoming Drive: Zephyr Systems — Software Engineer Trainee",
    message:
      "Campus drive in Bengaluru (₹4–6 LPA). Registration is open — 2 days left to apply.",
    time: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    read: false,
    link: "/placement-drives",
    actionText: "View Drive",
    meta: {
      company: "Zephyr Systems",
      location: "Bengaluru",
      ctc: "₹4–6 LPA",
      dateLabel: "Drive in 5d",
      deadlineLabel: "2d left to register",
    },
  },
  {
    id: "n5_upcoming_2",
    type: "upcoming",
    category: "drive",
    driveStatus: "upcoming",
    statusLabel: "Upcoming Drive",
    title: "Upcoming Drive: Lumora Technologies — Frontend Developer",
    message:
      "Hiring in Hyderabad (₹5–8 LPA) for React & JavaScript developers. Check your eligibility.",
    time: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    read: false,
    link: "/placement-drives",
    actionText: "Register Now",
    meta: {
      company: "Lumora Technologies",
      location: "Hyderabad",
      ctc: "₹5–8 LPA",
      dateLabel: "Drive in 8d",
      deadlineLabel: "4d left to register",
    },
  },
  {
    id: "n6_expired_1",
    type: "expired",
    category: "drive",
    driveStatus: "expired",
    statusLabel: "Expired",
    title: "Registration Expired: Harborline Networks — Systems Engineer",
    message:
      "Registration window closed 3 days ago for Kolkata drive (₹4–6 LPA). Drive takes place tomorrow.",
    time: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    read: false,
    link: "/placement-drives",
    actionText: "Check Status",
    meta: {
      company: "Harborline Networks",
      location: "Kolkata",
      ctc: "₹4–6 LPA",
      dateLabel: "Registration closed",
      deadlineLabel: "Closed 3d ago",
    },
  },
  {
    id: "n7_expired_2",
    type: "expired",
    category: "drive",
    driveStatus: "expired",
    statusLabel: "Expired",
    title: "Expired Drive: Cobaltway Solutions — Associate Developer",
    message:
      "This placement drive in Jaipur (₹3–5 LPA) concluded 4 days ago and is no longer accepting applications.",
    time: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
    read: true,
    link: "/placement-drives",
    actionText: "View History",
    meta: {
      company: "Cobaltway Solutions",
      location: "Jaipur",
      ctc: "₹3–5 LPA",
      dateLabel: "Expired 4d ago",
      deadlineLabel: "Completed",
    },
  },
  {
    id: "n1",
    type: "info",
    category: "system",
    statusLabel: "Getting Started",
    title: "Welcome to CareerInfinity!",
    message: "Complete your profile to get personalised career recommendations.",
    time: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    read: false,
    link: "/profile",
    actionText: "Complete Profile",
  },
  {
    id: "n2",
    type: "success",
    category: "profile",
    statusLabel: "Updated",
    title: "Profile updated",
    message: "Your skills and education have been saved successfully.",
    time: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    read: false,
    link: "/profile",
    actionText: "View Profile",
  },
  {
    id: "n3",
    type: "warning",
    category: "resume",
    statusLabel: "Action Needed",
    title: "Resume not uploaded",
    message: "Upload your resume so we can analyze your skills with AI.",
    time: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    read: false,
    link: "/resume-analyzer",
    actionText: "Upload Resume",
  },
  {
    id: "n4",
    type: "info",
    category: "assessment",
    statusLabel: "New Quiz",
    title: "New assessment available",
    message: "A JavaScript skill assessment has been added. Test yourself!",
    time: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    read: true,
    link: "/assessments",
    actionText: "Start Assessment",
  },
];

const STATIC_DRIVE_SEED_IDS = new Set([
  "n5",
  "n5_upcoming_1",
  "n5_upcoming_2",
  "n6_expired_1",
  "n7_expired_2",
]);

export function getNotificationTone(n) {
  const type = String(n?.type || "info").toLowerCase();
  const driveStatus = String(n?.driveStatus || n?.status || "").toLowerCase();

  if (
    type === "expired" ||
    type === "error" ||
    type === "danger" ||
    driveStatus === "expired" ||
    driveStatus === "closed" ||
    driveStatus === "completed"
  ) {
    return "expired";
  }

  if (
    type === "upcoming" ||
    driveStatus === "upcoming" ||
    driveStatus === "open" ||
    driveStatus === "closing_soon"
  ) {
    return "upcoming";
  }

  if (type === "success") return "success";
  if (type === "warning") return "warning";
  return "info";
}

function normalizeNotification(n) {
  if (!n || typeof n !== "object") return n;
  const normalized = { ...n };

  if (!normalized.link) {
    const seedMatch = SEED_NOTIFICATIONS.find((s) => s.id === normalized.id);
    if (seedMatch) {
      Object.assign(normalized, {
        ...seedMatch,
        ...normalized,
        link: seedMatch.link,
        actionText: seedMatch.actionText,
      });
    } else if (normalized.title?.toLowerCase().includes("profile")) {
      normalized.link = "/profile";
      normalized.actionText = "Profile";
    } else if (normalized.title?.toLowerCase().includes("resume")) {
      normalized.link = "/resume-analyzer";
      normalized.actionText = "Resume Analyzer";
    } else if (normalized.title?.toLowerCase().includes("assessment")) {
      normalized.link = "/assessments";
      normalized.actionText = "Assessments";
    } else if (
      normalized.title?.toLowerCase().includes("drive") ||
      normalized.title?.toLowerCase().includes("placement")
    ) {
      normalized.link = "/placement-drives";
      normalized.actionText = "Placement Drives";
    } else {
      normalized.link = "/notifications";
      normalized.actionText = "View";
    }
  }

  // Upgrade legacy n5 drive notice into an upcoming drive style if still present
  if (normalized.id === "n5" && normalized.type === "info") {
    normalized.type = "upcoming";
    normalized.category = "drive";
    normalized.driveStatus = "upcoming";
    normalized.statusLabel = "Upcoming Drive";
  }

  return normalized;
}

export function loadNotifications() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map(normalizeNotification);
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

export function loadDismissedIds() {
  try {
    const raw = localStorage.getItem(DISMISSED_LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {
    // ignore
  }
  return new Set();
}

export function saveDismissedIds(idSet) {
  try {
    localStorage.setItem(DISMISSED_LS_KEY, JSON.stringify([...idSet]));
  } catch {
    // ignore
  }
}

export function recordDismissedId(id) {
  if (!id) return;
  const set = loadDismissedIds();
  set.add(id);
  saveDismissedIds(set);
}

export function clearDismissedIds() {
  try {
    localStorage.removeItem(DISMISSED_LS_KEY);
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
  if (!Number.isFinite(diff)) return "";
  if (diff < 0) return "Upcoming";
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function typeIcon(type, size = 16) {
  switch (type) {
    case "upcoming":
      return React.createElement(CalendarCheck2, {
        size,
        className: "notif-icon notif-icon-upcoming",
      });
    case "expired":
    case "error":
    case "danger":
      return React.createElement(CalendarX2, {
        size,
        className: "notif-icon notif-icon-expired",
      });
    case "success":
      return React.createElement(CheckCircle2, {
        size,
        className: "notif-icon notif-icon-success",
      });
    case "warning":
      return React.createElement(AlertTriangle, {
        size,
        className: "notif-icon notif-icon-warning",
      });
    default:
      return React.createElement(Info, {
        size,
        className: "notif-icon notif-icon-info",
      });
  }
}

function formatCtc(min, max) {
  if (min == null && max == null) return "";
  if (min != null && max != null) {
    return min === max ? `₹${min} LPA` : `₹${min}–${max} LPA`;
  }
  return `₹${min ?? max} LPA`;
}

function formatShortDate(d) {
  if (!d) return "";
  return new Date(d).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function buildDriveNotification(drive, existingMap) {
  const id = `drive_${drive._id}`;
  const prev = existingMap.get(id);
  const isExpired = drive.status === "closed" || drive.status === "completed";
  const ctc = formatCtc(drive.ctcMinLpa, drive.ctcMaxLpa);
  const driveDateLabel = formatShortDate(drive.driveDate);
  const deadlineDateLabel = formatShortDate(drive.registrationDeadline);

  if (isExpired) {
    const isCompleted = drive.status === "completed";
    const statusLabel = isCompleted ? "Expired Drive" : "Registration Expired";
    const dateLabel = isCompleted
      ? `Ended ${driveDateLabel}`
      : drive.daysToDrive === 0
        ? "Drive today"
        : drive.daysToDrive === 1
          ? "Drive tomorrow"
          : `Drive on ${driveDateLabel}`;

    const message = isCompleted
      ? `${drive.role}${drive.location ? ` · ${drive.location}` : ""}${ctc ? ` · ${ctc}` : ""}. Concluded on ${driveDateLabel}.`
      : `Registration deadline (${deadlineDateLabel}) has expired for ${drive.role}${drive.location ? ` in ${drive.location}` : ""}.`;

    return {
      id,
      type: "expired",
      category: "drive",
      driveStatus: "expired",
      statusLabel,
      title: `${isCompleted ? "Expired Drive" : "Deadline Expired"}: ${drive.company} — ${drive.role}`,
      message,
      time: prev?.time || new Date(drive.registrationDeadline || drive.driveDate || Date.now()).toISOString(),
      read: prev ? !!prev.read : false,
      link: "/placement-drives",
      actionText: "View History",
      meta: {
        company: drive.company,
        location: drive.location || "",
        ctc,
        dateLabel,
        deadlineLabel: isCompleted ? "Completed" : "Registration closed",
      },
    };
  }

  const isClosingSoon = drive.status === "closing_soon";
  const driveCountdown =
    drive.daysToDrive === 0
      ? "Drive today"
      : drive.daysToDrive === 1
        ? "Drive tomorrow"
        : `Drive in ${drive.daysToDrive}d (${driveDateLabel})`;
  const deadlineCountdown =
    drive.daysToDeadline === 0
      ? "Last day to register!"
      : drive.daysToDeadline === 1
        ? "1d left to register"
        : `${drive.daysToDeadline}d left to register`;

  return {
    id,
    type: "upcoming",
    category: "drive",
    driveStatus: "upcoming",
    statusLabel: isClosingSoon ? "Closing Soon" : "Upcoming Drive",
    title: `Upcoming Drive: ${drive.company} — ${drive.role}`,
    message: `${drive.location || "Campus"}${ctc ? ` · ${ctc}` : ""}. ${driveCountdown} — ${deadlineCountdown}.`,
    time: prev?.time || new Date().toISOString(),
    read: prev ? !!prev.read : false,
    link: "/placement-drives",
    actionText: isClosingSoon ? "Apply Before Cutoff" : "View Drive",
    meta: {
      company: drive.company,
      location: drive.location || "",
      ctc,
      dateLabel: driveCountdown,
      deadlineLabel: deadlineCountdown,
    },
  };
}

function buildExpiredCertNotification(cert, existingMap) {
  if (!cert?.expiryDate) return null;
  const msLeft = new Date(cert.expiryDate).getTime() + DAY_MS - Date.now();
  if (msLeft > 0) return null;

  const id = `cert_expired_${cert._id}`;
  const prev = existingMap.get(id);
  const expDate = formatShortDate(cert.expiryDate);

  return {
    id,
    type: "expired",
    category: "certificate",
    driveStatus: "expired",
    statusLabel: "Expired Certificate",
    title: `Certificate Expired: ${cert.title}`,
    message: `Issued by ${cert.issuer || "provider"} expired on ${expDate}. Renew or upload an updated credential.`,
    time: prev?.time || new Date(cert.expiryDate).toISOString(),
    read: prev ? !!prev.read : false,
    link: "/certificates",
    actionText: "Renew Certificate",
    meta: {
      company: cert.issuer || "",
      dateLabel: `Expired ${expDate}`,
    },
  };
}

export async function syncLiveNotifications() {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const [drivesRes, certsRes] = await Promise.allSettled([
      API.get("/drives"),
      API.get("/certificates"),
    ]);

    const hasDrives =
      drivesRes.status === "fulfilled" && Array.isArray(drivesRes.value?.data?.drives);
    const hasCerts =
      certsRes.status === "fulfilled" && Array.isArray(certsRes.value?.data?.certificates);

    if (!hasDrives && !hasCerts) return null;

    const current = loadNotifications();
    const dismissed = loadDismissedIds();
    const existingMap = new Map(current.map((n) => [n.id, n]));

    const liveItems = [];

    if (hasDrives) {
      const drives = drivesRes.value.data.drives;
      // Show upcoming drives first (soonest first), then expired/closed drives
      const upcoming = drives
        .filter((d) => d.status === "open" || d.status === "closing_soon")
        .slice(0, 6);
      const expired = drives
        .filter((d) => d.status === "closed" || d.status === "completed")
        .slice(0, 4);

      [...upcoming, ...expired].forEach((d) => {
        const item = buildDriveNotification(d, existingMap);
        if (!dismissed.has(item.id)) liveItems.push(item);
      });
    }

    if (hasCerts) {
      certsRes.value.data.certificates.forEach((cert) => {
        const item = buildExpiredCertNotification(cert, existingMap);
        if (item && !dismissed.has(item.id)) liveItems.push(item);
      });
    }

    // Keep non-drive/non-expired-cert notifications; replace static drive seeds once live drives exist
    const preserved = current.filter((n) => {
      if (n.id?.startsWith("drive_") || n.id?.startsWith("cert_expired_")) return false;
      if (hasDrives && STATIC_DRIVE_SEED_IDS.has(n.id)) return false;
      return true;
    });

    const nextList = [...liveItems, ...preserved];
    saveNotifications(nextList);
    dispatchNotificationUpdate();
    return nextList;
  } catch {
    return null;
  }
}
