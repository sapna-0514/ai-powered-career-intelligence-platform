import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
    AlertTriangle,
    ExternalLink,
    Info,
    KeyRound,
    Loader2,
    Save,
    Settings as SettingsIcon,
    Trash2,
    User,
    Mail,
    Phone,
    Camera
} from "lucide-react";import API from "../services/api";

// Change these if your app stores the session under other keys or uses another login route
const TOKEN_KEY = "token";
const USER_KEY = "user";
const LOGIN_PATH = "/login";

const errMsg = (e, fallback) => e?.response?.data?.message || fallback;
const formatDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { dateStyle: "medium" }) : "");

function getPasswordStrength(password) {
    const checks = [
        password.length >= 8,
        /[A-Z]/.test(password),
        /[a-z]/.test(password),
        /[0-9]/.test(password),
        /[^A-Za-z0-9]/.test(password)
    ];

    const score = checks.filter(Boolean).length;

    return {
        score,
        label:
            score <= 2 ? "Weak" :
            score <= 4 ? "Medium" :
            "Strong"
    };
}

function syncStoredName(name) {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return;
    const u = JSON.parse(raw);
    if (u && typeof u === "object") localStorage.setItem(USER_KEY, JSON.stringify({ ...u, name }));
  } catch {
    // ignore a malformed stored user
  }
}

const cardCls = "rounded-xl border border-white/10 bg-white/5 p-5";
const inputCls =
  "w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-indigo-400 disabled:opacity-60";

function ErrorBox({ children }) {
  return (
    <p className="rounded-lg border border-red-300/30 bg-red-300/10 px-3 py-2 text-sm text-red-300" role="alert">
      {children}
    </p>
  );
}

/* ------------------------------ Profile tab ------------------------------ */
function ProfileTab() {
  return (
    <div className={`${cardCls} space-y-3`}>
      <h2 className="flex items-center gap-2 font-semibold text-slate-100">
        <User className="h-4 w-4 text-indigo-400" /> Your profile
      </h2>
      <p className="text-sm text-slate-400">
        Education, skills, interests, preferred career and academic details (CGPA, branch, graduation year) are edited on the
        profile form.
      </p>
      <Link
        to="/profile"
        className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-400"
      >
        <ExternalLink className="h-4 w-4" /> Open profile form
      </Link>
    </div>
  );
}

/* ------------------------------ Account tab ------------------------------ */

function AccountTab() {
    const [account, setAccount] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");

    const [savingName, setSavingName] = useState(false);
    const [savingEmail, setSavingEmail] = useState(false);
    const [savingPhone, setSavingPhone] = useState(false);
    const [uploadingPicture, setUploadingPicture] = useState(false);

    const [nameError, setNameError] = useState("");
    const [emailError, setEmailError] = useState("");
    const [phoneError, setPhoneError] = useState("");

    const [pw, setPw] = useState({
        current: "",
        next: "",
        confirm: ""
    });
    const [savingPw, setSavingPw] = useState(false);
    const [pwError, setPwError] = useState("");
    const [sessions, setSessions] = useState([]);
const [loadingSessions, setLoadingSessions] = useState(true);
const [revokingSession, setRevokingSession] = useState("");
const [revokingAll, setRevokingAll] = useState(false);

const loadSessions = useCallback(async () => {
    setLoadingSessions(true);

    try {
        const response = await API.get("/account/sessions");
        setSessions(response.data.sessions || []);
    } catch (error) {
        toast.error(errMsg(error, "Unable to load login sessions"));
    } finally {
        setLoadingSessions(false);
    }
}, []);

useEffect(() => {
    loadSessions();
}, [loadSessions]);

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(false);

        try {
            const accountRes = await API.get("/account");
            const accountData = accountRes.data.account;

            setAccount(accountData);
            setName(accountData.name || "");
            setEmail(accountData.email || "");

            // Profile is separate from the account document.
            try {
                const profileRes = await API.get("/profile");
                const profileData = profileRes.data.profile || {};

                setProfile(profileData);
                setPhone(profileData.personalInfo?.phone || "");
            } catch (profileError) {
                if (profileError.response?.status === 404) {
                    setProfile(null);
                    setPhone("");
                } else {
                    throw profileError;
                }
            }
        } catch (error) {
            setLoadError(true);
            toast.error(errMsg(error, "Failed to load your account"));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const saveName = async (e) => {
        e.preventDefault();

        const clean = name.trim().replace(/\s+/g, " ");

        if (clean.length < 2) {
            return setNameError("Name must be at least 2 characters");
        }

        if (clean.length > 60) {
            return setNameError("Name must be 60 characters or fewer");
        }

        setNameError("");
        setSavingName(true);

        try {
            const res = await API.put("/account/name", { name: clean });
            const updatedName = res.data.account.name;

            setAccount((previous) => ({
                ...previous,
                name: updatedName
            }));

            setName(updatedName);
            syncStoredName(updatedName);

            toast.success("Name updated successfully");
        } catch (error) {
            setNameError(errMsg(error, "Could not update your name"));
        } finally {
            setSavingName(false);
        }
    };

    const saveEmail = async (e) => {
        e.preventDefault();

        const clean = email.trim().toLowerCase();
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

        if (!emailPattern.test(clean)) {
            return setEmailError("Enter a valid email address");
        }

        if (clean === (account.email || "").toLowerCase()) {
            return setEmailError("Enter a different email address");
        }

        setEmailError("");
        setSavingEmail(true);

        try {
            const res = await API.put("/account/email", {
                email: clean
            });

            const updatedEmail = res.data.account.email;

            setAccount((previous) => ({
                ...previous,
                email: updatedEmail
            }));

            setEmail(updatedEmail);

            // Keep the locally stored user information in sync.
            try {
                const raw = localStorage.getItem(USER_KEY);
                if (raw) {
                    const storedUser = JSON.parse(raw);
                    localStorage.setItem(
                        USER_KEY,
                        JSON.stringify({
                            ...storedUser,
                            email: updatedEmail
                        })
                    );
                }
            } catch {
                // Ignore malformed local storage data.
            }

            toast.success("Email address updated successfully");
        } catch (error) {
            setEmailError(
                errMsg(error, "Could not update your email address")
            );
        } finally {
            setSavingEmail(false);
        }
    };

    const savePhone = async (e) => {
        e.preventDefault();

        const clean = phone.trim();
        const digits = clean.replace(/\D/g, "");

        if (clean && (digits.length < 7 || digits.length > 15)) {
            return setPhoneError(
                "Enter a valid phone number with 7 to 15 digits"
            );
        }

        setPhoneError("");
        setSavingPhone(true);

        try {
            const existingPersonalInfo = profile?.personalInfo || {};

            const res = await API.post("/profile", {
                personalInfo: {
                    ...existingPersonalInfo,
                    phone: clean
                }
            });

            setProfile(res.data.profile);
            setPhone(clean);

            toast.success("Mobile number updated successfully");
        } catch (error) {
            setPhoneError(
                errMsg(error, "Could not update your mobile number")
            );
        } finally {
            setSavingPhone(false);
        }
    };

    const handlePictureUpload = async (e) => {
        const file = e.target.files?.[0];

        // Allow selecting the same file again later.
        e.target.value = "";

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            toast.error("Please select a JPG, PNG, or WEBP image");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error("Image size must be 5 MB or less");
            return;
        }

        setUploadingPicture(true);

        try {
            const formData = new FormData();
            formData.append("image", file);

            const uploadRes = await API.post(
                "/upload/profile-picture",
                formData
            );

            const { imageUrl, publicId } = uploadRes.data;

            const existingPersonalInfo = profile?.personalInfo || {};

            const profileRes = await API.post("/profile", {
                personalInfo: {
                    ...existingPersonalInfo,
                    profilePicture: imageUrl,
                    profilePicturePublicId: publicId
                }
            });

            setProfile(profileRes.data.profile);

            toast.success("Profile picture updated successfully");
        } catch (error) {
            toast.error(
                errMsg(error, "Could not upload your profile picture")
            );
        } finally {
            setUploadingPicture(false);
        }
    };

    const savePassword = async (e) => {
        e.preventDefault();

        if (!pw.current) {
            return setPwError("Enter your current password");
        }

        if (pw.next.length < 8) {
            return setPwError(
                "New password must be at least 8 characters"
            );
        }

        if (pw.next === pw.current) {
            return setPwError(
                "New password must be different from the current one"
            );
        }

        if (pw.next !== pw.confirm) {
            return setPwError(
                "New password and confirmation do not match"
            );
        }

        setPwError("");
        setSavingPw(true);

        try {
            await API.put("/account/password", {
                currentPassword: pw.current,
                newPassword: pw.next
            });

            setPw({
                current: "",
                next: "",
                confirm: ""
            });

            toast.success("Password changed successfully");
        } catch (error) {
            setPwError(
                errMsg(error, "Could not change your password")
            );
        } finally {
            setSavingPw(false);
        }
    };

    const handleRevokeSession = async (sessionId) => {
    if (revokingSession) return;

    setRevokingSession(sessionId);

    try {
        await API.delete(`/account/sessions/${sessionId}`);

        setSessions((previous) =>
            previous.filter(
                (session) => session._id !== sessionId
            )
        );

        toast.success("Device signed out successfully");
    } catch (error) {
        toast.error(errMsg(error, "Unable to sign out this device"));
    } finally {
        setRevokingSession("");
    }
};

const handleLogoutAll = async () => {
    if (revokingAll) return;

    const confirmed = window.confirm(
        "This will sign out your account from all devices, including this one. Continue?"
    );

    if (!confirmed) return;

    setRevokingAll(true);

    try {
        await API.post("/account/logout-all");

        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);

        toast.success("You have been signed out from all devices");

        window.location.replace(LOGIN_PATH);
    } catch (error) {
        toast.error(errMsg(error, "Unable to sign out all devices"));
        setRevokingAll(false);
    }
};

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-2 py-12 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span className="text-sm">Loading your account...</span>
            </div>
        );
    }

    if (loadError || !account) {
        return (
            <div className={`${cardCls} text-center`}>
                <p className="text-slate-300">
                    Could not load your account.
                </p>
                <button
                    type="button"
                    onClick={load}
                    className="mt-4 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-400"
                >
                    Try again
                </button>
            </div>
        );
    }

    const profilePicture =
        profile?.personalInfo?.profilePicture || "";

    return (
        <div className="space-y-6">

            {/* Profile picture */}
            <div className={`${cardCls} space-y-4`}>
                <h2 className="flex items-center gap-2 font-semibold text-slate-100">
                    <Camera className="h-4 w-4 text-indigo-400" />
                    Profile picture
                </h2>

                <div className="flex flex-wrap items-center gap-4">
                    {profilePicture ? (
                        <img
                            src={profilePicture}
                            alt="Profile"
                            className="h-20 w-20 rounded-full border border-white/10 object-cover"
                        />
                    ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-700 text-slate-300">
                            <User className="h-9 w-9" />
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-400">
                            {uploadingPicture ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Camera className="h-4 w-4" />
                            )}

                            {uploadingPicture
                                ? "Uploading..."
                                : "Upload picture"}

                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handlePictureUpload}
                                disabled={uploadingPicture}
                                className="hidden"
                            />
                        </label>

                        <p className="text-xs text-slate-500">
                            JPG, PNG or WEBP. Maximum size: 5 MB.
                        </p>
                    </div>
                </div>
            </div>

            {/* Name */}
            <form
                onSubmit={saveName}
                className={`${cardCls} space-y-4`}
            >
                <h2 className="flex items-center gap-2 font-semibold text-slate-100">
                    <User className="h-4 w-4 text-indigo-400" />
                    Personal details
                </h2>

                <div>
                    <label className="mb-1 block text-sm text-slate-300">
                        Full name
                    </label>
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={60}
                        autoComplete="name"
                        className={inputCls}
                    />
                </div>

                {nameError && <ErrorBox>{nameError}</ErrorBox>}

                <button
                    type="submit"
                    disabled={
                        savingName ||
                        name.trim() === (account.name || "")
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-2 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {savingName ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <Save className="h-4 w-4" />
                    )}
                    Save name
                </button>
            </form>

            {/* Email */}
            <form
                onSubmit={saveEmail}
                className={`${cardCls} space-y-4`}
            >
                <h2 className="flex items-center gap-2 font-semibold text-slate-100">
                    <Mail className="h-4 w-4 text-indigo-400" />
                    Email address
                </h2>

                <div>
                    <label className="mb-1 block text-sm text-slate-300">
                        Email
                    </label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        required
                        className={inputCls}
                    />
                    <p className="mt-1 text-xs text-slate-500">
                        Enter a valid email address. Member since{" "}
                        {formatDate(account.createdAt)}.
                    </p>
                </div>

                {emailError && <ErrorBox>{emailError}</ErrorBox>}

                <button
                    type="submit"
                    disabled={savingEmail}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-2 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:opacity-50"
                >
                    {savingEmail ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <Save className="h-4 w-4" />
                    )}
                    Update email
                </button>

                <p className="text-xs text-slate-500">
                    Email format is validated. This does not verify ownership
                    of the new email address.
                </p>
            </form>

            {/* Mobile number */}
            <form
                onSubmit={savePhone}
                className={`${cardCls} space-y-4`}
            >
                <h2 className="flex items-center gap-2 font-semibold text-slate-100">
                    <Phone className="h-4 w-4 text-indigo-400" />
                    Mobile number
                </h2>

                <div>
                    <label className="mb-1 block text-sm text-slate-300">
                        Phone number
                    </label>
                    <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Enter your mobile number"
                        autoComplete="tel"
                        className={inputCls}
                    />
                </div>

                {phoneError && <ErrorBox>{phoneError}</ErrorBox>}

                <button
                    type="submit"
                    disabled={savingPhone}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-2 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:opacity-50"
                >
                    {savingPhone ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <Save className="h-4 w-4" />
                    )}
                    Save mobile number
                </button>
            </form>

            {/* Password */}
            <form
                onSubmit={savePassword}
                className={`${cardCls} space-y-4`}
            >
                <h2 className="flex items-center gap-2 font-semibold text-slate-100">
                    <KeyRound className="h-4 w-4 text-indigo-400" />
                    Change password
                </h2>

                <div>
                    <label className="mb-1 block text-sm text-slate-300">
                        Current password
                    </label>
                    <input
                        type="password"
                        value={pw.current}
                        onChange={(e) =>
                            setPw((p) => ({
                                ...p,
                                current: e.target.value
                            }))
                        }
                        autoComplete="current-password"
                        className={inputCls}
                    />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-sm text-slate-300">
                            New password (min 8 characters)
                        </label>
                        <input
                            type="password"
                            value={pw.next}
                            onChange={(e) =>
                                setPw((p) => ({
                                    ...p,
                                    next: e.target.value
                                }))
                            }
                            autoComplete="new-password"
                            className={inputCls}
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-sm text-slate-300">
                            Confirm new password
                        </label>
                        <input
                            type="password"
                            value={pw.confirm}
                            onChange={(e) =>
                                setPw((p) => ({
                                    ...p,
                                    confirm: e.target.value
                                }))
                            }
                            autoComplete="new-password"
                            className={inputCls}
                        />
                    </div>
                </div>

                {pw.next && (() => {
    const strength = getPasswordStrength(pw.next);

    const strengthColor =
        strength.label === "Weak"
            ? "bg-red-500"
            : strength.label === "Medium"
                ? "bg-yellow-500"
                : "bg-emerald-500";

    return (
        <div className="space-y-2">
            <div className="flex justify-between text-xs">
                <span className="text-slate-400">
                    Password strength
                </span>

                <span
                    className={
                        strength.label === "Weak"
                            ? "text-red-400"
                            : strength.label === "Medium"
                                ? "text-yellow-400"
                                : "text-emerald-400"
                    }
                >
                    {strength.label}
                </span>
            </div>

            <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((item) => (
                    <div
                        key={item}
                        className={`h-1.5 flex-1 rounded-full ${
                            item <= strength.score
                                ? strengthColor
                                : "bg-slate-700"
                        }`}
                    />
                ))}
            </div>

            <p className="text-xs text-slate-500">
                Use at least 8 characters, uppercase and lowercase
                letters, a number, and a special character.
            </p>
        </div>
    );
})()}

                <p className="flex items-start gap-2 text-xs text-slate-500">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Other active devices will be signed out automatically when you change your password.
                </p>

                {pwError && <ErrorBox>{pwError}</ErrorBox>}

                <button
                    type="submit"
                    disabled={savingPw}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-2 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:opacity-50"
                >
                    {savingPw ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <KeyRound className="h-4 w-4" />
                    )}
                    Change password
                </button>
            </form>
            {/* Active login sessions */}
<div className={`${cardCls} space-y-4`}>
    <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
            <h2 className="font-semibold text-slate-100">
                Active login sessions
            </h2>

            <p className="mt-1 text-sm text-slate-400">
                Review devices currently signed in to your account.
            </p>
        </div>

        <button
            type="button"
            onClick={loadSessions}
            disabled={loadingSessions}
            className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/10 disabled:opacity-50"
        >
            {loadingSessions ? "Refreshing..." : "Refresh"}
        </button>
    </div>

    {loadingSessions ? (
        <p className="text-sm text-slate-400">
            Loading sessions...
        </p>
    ) : sessions.length === 0 ? (
        <p className="text-sm text-slate-400">
            No active sessions found.
        </p>
    ) : (
        <div className="space-y-3">
            {sessions.map((session) => (
                <div
                    key={session._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-slate-900/60 p-4"
                >
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-slate-100">
                                {session.deviceName || "Unknown device"}
                            </p>

                            {session.isCurrent && (
                                <span className="rounded-full bg-emerald-500/15 px-2 py-1 text-xs text-emerald-400">
                                    This device
                                </span>
                            )}
                        </div>

                        <p className="mt-1 text-xs text-slate-400">
                            Signed in:{" "}
                            {formatDate(session.createdAt)}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                            Last active:{" "}
                            {session.lastActiveAt
                                ? new Date(session.lastActiveAt).toLocaleString()
                                : "Unknown"}
                        </p>
                    </div>

                    {!session.isCurrent && (
                        <button
                            type="button"
                            onClick={() => handleRevokeSession(session._id)}
                            disabled={Boolean(revokingSession)}
                            className="rounded-lg border border-red-400/30 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-400/10 disabled:opacity-50"
                        >
                            {revokingSession === session._id
                                ? "Signing out..."
                                : "Sign out"}
                        </button>
                    )}
                </div>
            ))}
        </div>
    )}

    <div className="border-t border-white/10 pt-4">
        <button
            type="button"
            onClick={handleLogoutAll}
            disabled={revokingAll || loadingSessions}
            className="rounded-lg bg-red-500/80 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
            {revokingAll
                ? "Signing out..."
                : "Sign out from all devices"}
        </button>

        <p className="mt-2 text-xs text-slate-500">
            This includes your current device. You will need to log in again.
        </p>
    </div>
</div>
        </div>
    );
}


/* ------------------------------ Danger zone ------------------------------ */
function DangerTab() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const ready = password.length > 0 && confirm === "DELETE";

  const submit = async (e) => {
    e.preventDefault();
    if (!ready || deleting) return;
    if (!window.confirm("This permanently deletes your account and all your data. This cannot be undone. Continue?")) return;
    setError("");
    setDeleting(true);
    try {
      await API.delete("/account", { data: { password, confirm } });
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      toast.success("Your account was deleted");
      window.location.replace(LOGIN_PATH);
    } catch (err) {
      setError(errMsg(err, "Could not delete your account"));
      setDeleting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-red-300/30 bg-red-300/5 p-5">
      <h2 className="flex items-center gap-2 font-semibold text-red-300">
        <AlertTriangle className="h-4 w-4" /> Delete account
      </h2>
      <p className="text-sm text-slate-300">This permanently removes your account and everything linked to it:</p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-slate-400">
        <li>Profile, resumes and resume analysis</li>
        <li>Career predictions and learning paths</li>
        <li>Mock interview and assessment history</li>
        <li>Certificates and their uploaded files</li>
        <li>Saved placement drives and support tickets</li>
      </ul>
      <p className="text-sm font-medium text-red-300">This cannot be undone.</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm text-slate-300">Your password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-slate-300">
            Type <span className="font-mono text-red-300">DELETE</span> to confirm
          </label>
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" className={inputCls} />
        </div>
      </div>

      {error && <ErrorBox>{error}</ErrorBox>}

      <button
        type="submit"
        disabled={!ready || deleting}
        className="inline-flex items-center gap-2 rounded-lg bg-red-500/80 px-5 py-2 text-sm font-medium text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        {deleting ? "Deleting..." : "Delete my account"}
      </button>
    </form>
  );
}

/* ------------------------------- Page ------------------------------- */
export default function Settings() {
  const [tab, setTab] = useState("profile"); // profile | account | danger

  const tabCls = (active, danger = false) =>
    `inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm transition ${
      active
        ? danger
          ? "bg-red-500/80 text-white"
          : "bg-indigo-500 text-white"
        : `border bg-white/5 hover:bg-white/10 ${danger ? "border-red-300/30 text-red-300" : "border-white/10 text-slate-300"}`
    }`;

  return (
    <div className="settings-page min-h-screen p-6 md:p-8 text-slate-100">
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <SettingsIcon className="h-6 w-6 text-indigo-400" />
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-400">Manage your profile, account and data.</p>
        </header>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setTab("profile")} className={tabCls(tab === "profile")}>
            <User className="h-4 w-4" /> Profile
          </button>
          <button type="button" onClick={() => setTab("account")} className={tabCls(tab === "account")}>
            <KeyRound className="h-4 w-4" /> Account
          </button>
          <button type="button" onClick={() => setTab("danger")} className={tabCls(tab === "danger", true)}>
            <AlertTriangle className="h-4 w-4" /> Danger zone
          </button>
        </div>

        {tab === "profile" && <ProfileTab />}
        {tab === "account" && <AccountTab />}
        {tab === "danger" && <DangerTab />}
      </div>
    </div>
  );
}
