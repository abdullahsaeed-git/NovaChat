import React, { useState } from "react";
import { useStore } from "../services/store";
import { Sparkles, Eye, EyeOff } from "lucide-react";

const TEST_ACCOUNTS = [
  {
    label: "Ali Hassan",
    email: "ali@test.com", 
    password: "ali123",
    color: "bg-indigo-600",
    avatar: "AS",
  },
  {
    label: "Hamza Ray",
    email: "hamza@test.com",   
    password: "hamza123",
    color: "bg-emerald-500",
    avatar: "HR",
  },
];

export const Auth: React.FC = () => {
  const { loginWithPassword, signupWithPassword } = useStore();
  const [step, setStep] = useState<"landing" | "login" | "signup">("landing");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false); 
  
  // NEW: Toggle this to false to open up registration
  // const [isSignupBlocked, setIsSignupBlocked] = useState(false); 
  const isSignupBlocked = false;

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password.trim()) {
      setError("Email and password required");
      return;
    }
    try {
      await loginWithPassword(username, password);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleTestAccountClick = (account: typeof TEST_ACCOUNTS[0]) => {
    setStep("login");
    setUsername(account.email);
    setPassword(account.password);
    setShowPassword(false); 
    setError("");
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    if (!email.trim() || !username.trim() || !password.trim() || !name.trim()) {
      setError("All fields required");
      return;
    }
    
    try {
      await signupWithPassword(email, username, name, password);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const resetForm = () => {
    setStep("landing");
    setError("");
    setUsername("");
    setPassword("");
    setName("");
    setEmail("");
    setShowPassword(false);
  };

  return (
    <div className="h-screen w-full bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 font-sans text-slate-900 dark:text-slate-100 transition-colors duration-300">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl dark:shadow-slate-900/50 p-10 border border-slate-100 dark:border-slate-800 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-50 dark:bg-indigo-900/20 rounded-full blur-3xl opacity-50"></div>

        <div className="text-center mb-8 relative z-10">
          <div className="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center text-white mx-auto mb-6 shadow-xl">
            <Sparkles size={36} fill="white" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            NovaChat
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">
            Connect and communicate
          </p>
        </div>

        <div className="space-y-6 relative z-10">
          {step === "landing" ? (
            <div className="space-y-6">
              
              {/* UPDATED: Create Account button with disabled state and message */}
              <div className="space-y-2">
                <button
                  onClick={() => setStep("signup")}
                  disabled={isSignupBlocked}
                  className={`w-full font-black py-4 rounded-2xl transition-all 
                    ${isSignupBlocked 
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed' 
                      : 'bg-indigo-600 text-white shadow-lg hover:bg-indigo-700 hover:scale-[1.02]'}`}
                >
                  Create an Account
                </button>
                {isSignupBlocked && (
                  <p className="text-xs font-bold text-rose-500 dark:text-rose-400 text-center px-2 animate-in fade-in">
                    New account registration is temporarily disabled.
                  </p>
                )}
              </div>

              <button
                onClick={() => setStep("login")}
                className="w-full bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-black py-4 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
              >
                Log in
              </button>

              <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-400 text-center mb-4 uppercase tracking-wider">
                  Quick Login (Dev Mode)
                </p>
                <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
                  {TEST_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      onClick={() => handleTestAccountClick(acc)}
                      className="flex flex-col items-center p-3 bg-slate-50 dark:bg-slate-800 rounded-3xl border border-transparent hover:border-indigo-100 dark:hover:border-indigo-700 transition-all group"
                    >
                      <div
                        className={`w-10 h-10 ${acc.color} rounded-xl flex items-center justify-center text-white font-bold mb-2 shadow-sm group-hover:scale-110 transition-transform`}
                      >
                        {acc.avatar}
                      </div>
                      <span className="text-[10px] font-bold truncate w-full text-center text-slate-600 dark:text-slate-300">
                        {acc.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : step === "login" ? (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Email"
                className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-indigo-500 dark:focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 rounded-2xl p-4 font-bold outline-none transition-all text-slate-900 dark:text-white placeholder-slate-400"
              />
              
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-indigo-500 dark:focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 rounded-2xl p-4 pr-12 font-bold outline-none transition-all text-slate-900 dark:text-white placeholder-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              {error ? (
                <p className="text-xs text-rose-500 font-bold px-1">{error}</p>
              ) : null}
              <button className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700 shadow-lg">
                Enter
              </button>
              
              <button
                type="button"
                onClick={resetForm}
                className="w-full text-slate-500 dark:text-slate-400 font-bold text-sm hover:text-slate-700 dark:hover:text-slate-200"
              >
                Back
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="space-y-4">
              <p className="text-sm font-bold text-slate-600 dark:text-slate-400 text-center mb-4">
                Complete your profile
              </p>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-indigo-500 dark:focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 rounded-2xl p-4 font-bold outline-none transition-all text-slate-900 dark:text-white placeholder-slate-400"
              />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Display Name"
                className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-indigo-500 dark:focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 rounded-2xl p-4 font-bold outline-none transition-all text-slate-900 dark:text-white placeholder-slate-400"
              />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-indigo-500 dark:focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 rounded-2xl p-4 font-bold outline-none transition-all text-slate-900 dark:text-white placeholder-slate-400"
              />
              
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-indigo-500 dark:focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 rounded-2xl p-4 pr-12 font-bold outline-none transition-all text-slate-900 dark:text-white placeholder-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              {error && (
                <p className="text-xs text-rose-500 font-bold px-1">{error}</p>
              )}
              <button className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700 shadow-lg">
                Join
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="w-full text-slate-500 dark:text-slate-400 font-bold text-sm hover:text-slate-700 dark:hover:text-slate-200"
              >
                Back
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};