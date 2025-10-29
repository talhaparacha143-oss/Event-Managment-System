import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  GithubAuthProvider,
  User as FirebaseAuthUser,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserCircle,
  Briefcase,
  Users2,
  Shield,
  Loader2,
  AlertCircle,
  Building2,
  ArrowLeft,
} from "lucide-react";
import { auth, firestore } from "@/lib/firebase";

// Define a type for the pending social auth user data
interface PendingSocialUser {
  uid: string;
  email: string | null;
  fullName: string;
}

const AuthPage = () => {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(true);
  const [selectedRole, setSelectedRole] = useState("attendee");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [socialAuthPendingUser, setSocialAuthPendingUser] = useState<PendingSocialUser | null>(null);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    fullName: "",

  });

  // 1. Auth State Check for Redirection
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user: FirebaseAuthUser | null) => {
      if (user && !socialAuthPendingUser) {
        // Only redirect if the user is logged in AND is NOT currently completing social sign-up
        navigate("/dashboard", { replace: true });
      }
    });

    return () => unsubscribe(); // Cleanup subscription
  }, [navigate, socialAuthPendingUser]);

  const roles = [
    { id: "attendee", label: "Attendee", icon: User, description: "Discover and attend events" },
    { id: "client", label: "Client", icon: Briefcase, description: "Create and manage events" },
  ];
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const validateForm = () => {
    // Validation is slightly different based on whether it's a social sign-up completion
    const isSocialCompletion = !!socialAuthPendingUser;

    if (!formData.email && !isSocialCompletion) {
      setError("Email is required");
      return false;
    }

    if (!isSocialCompletion) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        setError("Please enter a valid email address");
        return false;
      }
    }

    if (!isSocialCompletion && !formData.password) {
      setError("Password is required");
      return false;
    }

    if (isSignUp && !isSocialCompletion) {
      if (formData.password.length < 6) {
        setError("Password must be at least 6 characters");
        return false;
      }

      if (!formData.fullName || formData.fullName.trim().length < 2) {
        setError("Please enter your full name");
        return false;
      }

      if (formData.password !== formData.confirmPassword) {
        setError("Passwords do not match");
        return false;
      }
    }

    // Role-specific validation
    if (isSignUp || isSocialCompletion) {
      const currentFullName = isSocialCompletion ? socialAuthPendingUser.fullName : formData.fullName;

      if (!currentFullName || currentFullName.trim().length < 2) {
        setError("Please enter your full name");
        return false;
      }

    }

    return true;
  };

  const createUserProfile = async (uid: string, email: string | null, fullName: string, role: string, organization?: string) => {
    const userData: any = {
      uid: uid,
      email: email,
      fullName: fullName,
      role: role,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: role === "vendor" ? "pending" : "active",
    };

    if (role === "organizer") {
      userData.eventsCreated = 0;
    } else if (role === "attendee") {
      userData.ticketsPurchased = 0;
      userData.eventsAttended = 0;
    }

    await setDoc(doc(firestore, "users", uid), userData);
    return userData.status;
  };

  const handleSocialSignUpComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!socialAuthPendingUser) return;

    // Use the name from form data if provided, otherwise use the one from social auth (if present)
    const finalFullName = formData.fullName || socialAuthPendingUser.fullName;

    // Check organization only if the role is organizer


    setLoading(true);

    try {
      const userStatus = await createUserProfile(
        socialAuthPendingUser.uid,
        socialAuthPendingUser.email,
        finalFullName,
        selectedRole,
      );

      setSocialAuthPendingUser(null);
      if (userStatus === "pending") {
        navigate("/dashboard?status=pending");
      } else {
        navigate("/dashboard");
      }
    } catch (err: any) {
      console.error("Social Sign-up Complete error:", err);
      setError(err.message || "An error occurred during profile creation. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!validateForm()) return;

    setLoading(true);

    try {
      if (isSignUp) {
        const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);

        const userStatus = await createUserProfile(
          userCredential.user.uid,
          formData.email,
          formData.fullName,
          selectedRole,
        );

        if (userStatus === "pending") {
          navigate("/dashboard?status=pending");
        } else {
          navigate("/dashboard");
        }
      } else {
        await signInWithEmailAndPassword(auth, formData.email, formData.password);
        navigate("/dashboard");
      }
    } catch (err: any) {
      console.error("Authentication error:", err);

      if (err.code === "auth/email-already-in-use") {
        setError("This email is already registered. Please sign in.");
      } else if (err.code === "auth/user-not-found") {
        setError("No account found with this email.");
      } else if (err.code === "auth/wrong-password") {
        setError("Incorrect password.");
      } else if (err.code === "auth/too-many-requests") {
        setError("Too many attempts. Please try again later.");
      } else if (err.code === "auth/network-request-failed") {
        setError("Network error. Please check your connection.");
      } else {
        setError(err.message || "An error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSocialAuth = async (provider: "google" | "github") => {
    setError("");
    setLoading(true);
    setSocialAuthPendingUser(null); // Clear previous state

    try {
      const authProvider = provider === "google" ? new GoogleAuthProvider() : new GithubAuthProvider();
      const result = await signInWithPopup(auth, authProvider);
      const user = result.user;
      const userDoc = await getDoc(doc(firestore, "users", user.uid));

      if (userDoc.exists()) {
        // Existing user, sign in complete
        navigate("/dashboard");
      } else {
        // New user, prompt for profile completion (Role selection, etc.)
        const initialFullName = user.displayName || "";

        // Populate the form data with the name from social auth for convenience
        setFormData((prev) => ({ ...prev, fullName: initialFullName }));

        setSocialAuthPendingUser({
          uid: user.uid,
          email: user.email,
          fullName: initialFullName,
        });
      }
    } catch (err: any) {
      console.error("Social auth error:", err);
      if (err.code === "auth/popup-closed-by-user") {
        setError("Sign in cancelled.");
      } else if (err.code === "auth/account-exists-with-different-credential") {
        setError("An account already exists with the same email address but different sign-in credentials.");
      } else if (err.code === "auth/network-request-failed") {
        setError("Network error. Please check your connection.");
      } else {
        setError("Social sign in failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const renderAuthForm = () => {
    const isSocialCompletion = !!socialAuthPendingUser;

    return (
      <form onSubmit={isSocialCompletion ? handleSocialSignUpComplete : handleSubmit}>
        {isSocialCompletion && (
          <div className="mb-6 space-y-2">
            <h2 className="text-xl font-bold text-foreground">Welcome! Complete your profile</h2>
            <p className="text-sm text-muted-foreground">
              Please select a role to finish setting up your account.
            </p>
          </div>
        )}

        {(isSignUp || isSocialCompletion) && (
          <div className="mb-6 space-y-3">
            <label className="text-sm font-semibold text-foreground">Select your role</label>
            <div className="grid grid-cols-2 gap-3">
              {roles.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRole(role.id)}
                  className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-center transition ${selectedRole === role.id ? "border-primary bg-primary/10" : "border-white/20 bg-background/40 hover:border-white/40"
                    }`}
                >
                  <role.icon className={`h-5 w-5 ${selectedRole === role.id ? "text-primary" : "text-muted-foreground"}`} />
                  <div>
                    <p className={`text-sm font-semibold ${selectedRole === role.id ? "text-foreground" : "text-muted-foreground"}`}>
                      {role.label}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{role.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-4">
          {(isSignUp || isSocialCompletion) && (
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Full Name</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-white/20 bg-background/60 py-3 pl-11 pr-4 text-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
          )}

          {/* Email only shown for manual sign-up/sign-in */}
          {!isSocialCompletion && (
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="your.email@example.com"
                  className="w-full rounded-xl border border-white/20 bg-background/60 py-3 pl-11 pr-4 text-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
          )}

          {/* Password fields only shown for manual sign-up/sign-in */}
          {!isSocialCompletion && (
            <>
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder={isSignUp ? "Create a password" : "Enter your password"}
                    className="w-full rounded-xl border border-white/20 bg-background/60 py-3 pl-11 pr-11 text-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {isSignUp && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">Confirm Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type={showPassword ? "text" : "password"}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      placeholder="Re-enter your password"
                      className="w-full rounded-xl border border-white/20 bg-background/60 py-3 pl-11 pr-4 text-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
              )}
            </>
          )}


          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-secondary py-3 text-sm font-semibold text-white shadow-lg transition hover:shadow-xl hover:shadow-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isSocialCompletion ? "Completing sign up..." : isSignUp ? "Creating account..." : "Signing in..."}
              </>
            ) : (
              <>{isSocialCompletion ? "Complete Sign Up" : isSignUp ? "Create Account" : "Sign In"}</>
            )}
          </button>

          {(isSignUp || isSocialCompletion) && (
            <p className="text-center text-xs text-muted-foreground">
              By signing up, you agree to our Terms of Service and Privacy Policy
            </p>
          )}
        </div>
      </form>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container flex min-h-screen items-center justify-center py-12">
        <div className="glass-panel w-full max-w-lg overflow-hidden p-8 lg:p-10">
          <div className="mb-8 flex items-center justify-center gap-2 text-2xl font-semibold text-foreground">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary">
              <UserCircle className="h-6 w-6 text-white" />
            </div>
            Festovate
          </div>

          {!socialAuthPendingUser ? (
            <>
              <div className="mb-8 flex gap-2 rounded-2xl border border-white/20 bg-background/60 p-1">
                <button
                  onClick={() => {
                    setIsSignUp(true);
                    setError("");
                    setFormData({ email: "", password: "", confirmPassword: "", fullName: "" });
                  }}
                  className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${isSignUp
                      ? "bg-gradient-to-r from-primary to-secondary text-white"
                      : "text-muted-foreground hover:text- fisher"
                    }`}
                >
                  Sign Up
                </button>
                <button
                  onClick={() => {
                    setIsSignUp(false);
                    setError("");
                    setFormData({ email: "", password: "", confirmPassword: "", fullName: "" });
                  }}
                  className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${!isSignUp
                      ? "bg-gradient-to-r from-primary to-secondary text-white"
                      : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                  Sign In
                </button>
              </div>

              {error && (
                <div className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              {renderAuthForm()}

              <div className="my-6 flex items-center gap-4">
                <div className="h-px flex-1 bg-white/20" />
                <span className="text-xs text-muted-foreground">OR</span>
                <div className="h-px flex-1 bg-white/20" />
              </div>


              <p className="mt-6 text-center text-sm text-muted-foreground">
                {isSignUp ? "Already have an account? " : "Don't have an account? "}
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(!isSignUp);
                    setError("");
                    setFormData({ email: "", password: "", confirmPassword: "", fullName: ""});
                  }}
                  className="font-semibold text-primary hover:underline"
                >
                  {isSignUp ? "Sign in" : "Sign up"}
                </button>
              </p>
            </>
          ) : (
            // Social Sign-up Completion Form
            <>
              <button
                type="button"
                onClick={() => {
                  setSocialAuthPendingUser(null);
                  setFormData({ email: "", password: "", confirmPassword: "", fullName: "" });
                  setError("");
                }}
                className="mb-4 flex items-center text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to sign in
              </button>
              {error && (
                <div className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                  {error}
                </div>
              )}
              {renderAuthForm()}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthPage;